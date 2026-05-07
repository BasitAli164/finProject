const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const jwt = require('jsonwebtoken');
// Helper to get next invoice number
async function getNextInvoiceNumber(tenantId) {
  const lastInvoice = await prisma.invoice.findFirst({
    where: {tenantId: tenantId},
    orderBy: { number: 'desc' }
  });
  return lastInvoice ? 'INV-' + (Number(lastInvoice.number.split('-')[1]) + 1).toString().padStart(3, '0') : 'INV-001';
}

// Generate an invoice for a reservation
async function generateInvoiceForReservation(reservationId) {
  // Fetch reservation and related data
  const reservation = await prisma.reservation.findUnique({
    where: { id: Number(reservationId) },
    include: { guest: true, rooms: true }
  });
  if (!reservation) throw new Error('Reservation not found');

  const nextNumber = await getNextInvoiceNumber(reservation.tenantId);

  let rooms = [];
  if (reservation.rooms) {
    for(const room of reservation.rooms) {
      rooms.push({
        description: `Room ${room.number} (${room.type || room.type || 'Unknown'})`,
        qty: 1,
        unitPrice: room.rate || 0,
        total: room.rate || 0
      });
    };
  }
  // TODO: Add logic for calculating invoice items, taxes, etc.
  const invoiceData = {
    number: nextNumber,
    type: 'reservation',
    reservation: { connect: { id: reservation.id } },
    issuedTo: reservation.guest?.name || '',
    date: new Date(),
    status: 'unpaid',
    items: rooms,
    subtotal: reservation.total,
    tax: 0, // TODO: Calculate tax
    total: reservation.total, // TODO: Add tax/fees
  };
  invoiceData.user = { connect: { id: 1 } }; // TEMP: Default user
  console.log('Creating invoice with data:', invoiceData);
  const invoice = await prisma.invoice.create({ data: invoiceData });
  return invoice;
}

// Generate an invoice for a restaurant order
async function generateInvoiceForRestaurantOrder(orderId) {
  // Fetch restaurant order and related data
  const order = await prisma.restaurantOrder.findUnique({
    where: { id: Number(orderId) },
    include: { guest: true }
  });
  if (!order) throw new Error('Restaurant order not found');

  const nextNumber = await getNextInvoiceNumber();

  // TODO: Add logic for calculating invoice items, taxes, etc.
  const invoiceData = {
    number: nextNumber,
    type: 'restaurant',
    restaurantOrder: { connect: { id: order.id } },
    issuedTo: order.guest?.name || '',
    date: new Date(),
    status: 'unpaid',
    items: [
      {
        description: 'Restaurant Order',
        qty: 1,
        unitPrice: order.total,
        total: order.total
      }
    ],
    subtotal: order.total,
    tax: 0, // TODO: Calculate tax
    total: order.total, // TODO: Add tax/fees
  };
  invoiceData.user = { connect: { id: 1 } }; // TEMP: Default user
  console.log('Creating invoice with data:', invoiceData);
  const invoice = await prisma.invoice.create({ data: invoiceData });
  return invoice;
}

const generateInvoiceForCompleteReservation = async (reservationId) => {
  // Fetch reservation and related data
  try {
    const reservation = await prisma.reservation.findUnique({
      where: { id: Number(reservationId) },
      include: { 
        guest: true,
        rooms: true,  // Changed from 'room' to 'rooms'
        user: true
      }
    });
    
    if (!reservation) throw new Error('Reservation not found');

    const orders = await prisma.restaurantOrder.findMany({
      where: { guestId: Number(reservation.guestId), status: {not: 'paid'} },
      include: { guest: true }
    });

    const nextNumber = await getNextInvoiceNumber();
    const orderItems = await prisma.menuItem.findMany();

    // Calculate room total
    const roomTotal = reservation.rooms.reduce((sum, room) => sum + (room.rate || 0), 0);

    // Calculate orders total
    const ordersTotal = orders.reduce((sum, order) => sum + order.total, 0);

    const roomItems = [];
    for(const room of reservation.rooms) {
      roomItems.push({
        description: `Room ${room.number} (${room.type || room.type || 'Unknown'})`,
        qty: 1,
        unitPrice: room.rate || 0,
        total: room.rate || 0
        });
    }

    // Create invoice items
    const invoiceItems = [
      ...roomItems,
      ...orders.flatMap(order => 
        JSON.parse(order.items).map(item => ({
          description: item.name,
          qty: item.quantity,
          unitPrice: orderItems.find(i => i.id === Number(item.menuItemId))?.price || 0,
          total: (orderItems.find(i => i.id === Number(item.menuItemId))?.price || 0) * item.quantity
        }))
      )
    ];

    const subtotal = roomTotal + ordersTotal;
    const total = subtotal; // Add tax calculation if needed

    const invoiceData = {
      number: nextNumber,
      type: 'complete',
      reservation: { connect: { id: reservation.id } },
      issuedTo: reservation.guest?.name || '',
      date: new Date(),
      status: 'unpaid',
      items: invoiceItems,
      subtotal,
      tax: 0, // TODO: Calculate tax
      total,
      user: { connect: { id: 1 } } // TEMP: Default user
    };

    const invoice = await prisma.invoice.create({ data: invoiceData });
    return invoice;
  } catch (error) {
    console.error('Error generating invoice:', error.message);
    throw error; // Re-throw the error so it can be handled upstream
  }
}
module.exports = {
  generateInvoiceForReservation,
  generateInvoiceForRestaurantOrder,
  generateInvoiceForCompleteReservation,
}; 