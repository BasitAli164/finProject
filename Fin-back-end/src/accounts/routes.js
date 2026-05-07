const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const yup = require('yup');
const { authenticateToken, authorizeRoles, authorizePermissions } = require('../auth/middleware');
const { v4: uuidv4 } = require('uuid');
const PDFDocument = require('pdfkit');
const nodemailer = require('nodemailer');
const express = require('express');
const router = express.Router();

// Validation Schemas
const expenseSchema = yup.object({
  amount: yup.number().required(),
  category: yup.string().required(),
  description: yup.string().nullable(),
  createdBy: yup.number().required(),
  date: yup.date().nullable(),
});
const incomeSchema = yup.object({
  amount: yup.number().required(),
  source: yup.string().required(),
  description: yup.string().nullable(),
  createdBy: yup.number().required(),
  date: yup.date().nullable(),
});
const liabilitySchema = yup.object({
  amount: yup.number().required(),
  type: yup.string().required(),
  description: yup.string().nullable(),
  dueDate: yup.date().nullable(),
  createdBy: yup.number().required(),
  date: yup.date().nullable(),
});
const transactionSchema = yup.object({
  type: yup.string().required(),
  amount: yup.number().required(),
  description: yup.string().nullable(),
  referenceId: yup.number().nullable(),
  createdBy: yup.number().required(),
  date: yup.date().nullable(),
});

function validate(schema) {
  return async (req, res, next) => {
    try {
      req.body = await schema.validate(req.body, { abortEarly: false, stripUnknown: true });
      next();
    } catch (err) {
      return res.status(400).send({ error: 'Validation error', details: err.errors });
    }
  };
}

// All routes require authentication
router.use(authenticateToken);

// ----------- Expense Routes -----------
router.get('/expenses', async (req, res) => {
  try {
    const expenses = await prisma.expense.findMany({ include: { user: true } });
    res.send(expenses);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

router.post('/expenses', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(expenseSchema)], async (req, res) => {
  try {
    const expense = await prisma.expense.create({ data: req.body });
    res.status(201).send(expense);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.put('/expenses/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(expenseSchema)], async (req, res) => {
  try {
    const { id } = req.params;
    const expense = await prisma.expense.update({
      where: { id: Number(id) },
      data: req.body,
    });
    res.send(expense);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.delete('/expenses/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts')], async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.expense.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

// ----------- Revenue Routes -----------
router.get('/revenues', async (req, res) => {
  try {
    const revenues = await prisma.revenue.findMany({ include: { user: true } });
    res.send(revenues);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

router.post('/revenues', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(incomeSchema)], async (req, res) => {
  try {
    const revenue = await prisma.revenue.create({ data: req.body });
    res.status(201).send(revenue);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.put('/revenues/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(incomeSchema)], async (req, res) => {
  try {
    const { id } = req.params;
    const revenue = await prisma.revenue.update({
      where: { id: Number(id) },
      data: req.body,
    });
    res.send(revenue);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.delete('/revenues/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts')], async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.revenue.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

// ----------- Liability Routes -----------
router.get('/liabilities', async (req, res) => {
  try {
    const liabilities = await prisma.liability.findMany({ include: { user: true } });
    res.send(liabilities);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

router.post('/liabilities', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(liabilitySchema)], async (req, res) => {
  try {
    const liability = await prisma.liability.create({ data: req.body });
    res.status(201).send(liability);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.put('/liabilities/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(liabilitySchema)], async (req, res) => {
  try {
    const { id } = req.params;
    const liability = await prisma.liability.update({
      where: { id: Number(id) },
      data: req.body,
    });
    res.send(liability);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.delete('/liabilities/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts')], async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.liability.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

// ----------- Transaction Routes -----------
router.get('/transactions', async (req, res) => {
  try {
    const transactions = await prisma.transaction.findMany({ include: { user: true } });
    res.send(transactions);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

router.post('/transactions', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(transactionSchema)], async (req, res) => {
  try {
    const transaction = await prisma.transaction.create({ data: req.body });
    res.status(201).send(transaction);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.put('/transactions/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts'), validate(transactionSchema)], async (req, res) => {
  try {
    const { id } = req.params;
    const transaction = await prisma.transaction.update({
      where: { id: Number(id) },
      data: req.body,
    });
    res.send(transaction);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.delete('/transactions/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts')], async (req, res) => {
  try {
    const { id } = req.params;
    await prisma.transaction.delete({ where: { id: Number(id) } });
    res.status(204).send();
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

// ----------- Invoice Endpoints -----------
router.post('/invoices/generate', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts', 'manage_invoices')], async (req, res) => {
  const { type, reservationId, restaurantOrderId } = req.body;
  try {
    let invoiceData = {};
    if (type === 'reservation') {
      const reservation = await prisma.reservation.findUnique({
        where: { id: reservationId },
        include: { guest: true, user: true }
      });
      if (!reservation) return res.status(404).send({ error: 'Reservation not found' });
      const items = [
        {
          description: `Room ${reservation.roomId}`,
          qty: 1,
          unitPrice: reservation.total,
          total: reservation.total
        }
      ];
      const subtotal = reservation.total;
      const tax = 0; // TODO: fetch from settings
      const total = subtotal + tax;
      invoiceData = {
        number: `INV-${Date.now()}-${uuidv4().slice(0, 6)}`,
        type: 'reservation',
        reservationId,
        guestId: reservation.guestId,
        issuedTo: reservation.guest?.firstName + ' ' + reservation.guest?.lastName,
        issuedBy: req.user.userId,
        items,
        subtotal,
        tax,
        total,
        status: 'draft'
      };
    } else if (type === 'restaurant') {
      const order = await prisma.restaurantOrder.findUnique({
        where: { id: restaurantOrderId },
        include: { guest: true }
      });
      if (!order) return res.status(404).send({ error: 'Order not found' });
      let parsedItems = [];
      try {
        parsedItems = JSON.parse(order.items);
      } catch {
        parsedItems = [];
      }
      const items = parsedItems.map(i => ({
        description: `Menu Item ${i.id}`,
        qty: i.qty,
        unitPrice: i.price,
        total: i.qty * i.price
      }));
      const subtotal = order.total;
      const tax = 0; // TODO: fetch from settings
      const total = subtotal + tax;
      invoiceData = {
        number: `INV-${Date.now()}-${uuidv4().slice(0, 6)}`,
        type: 'restaurant',
        restaurantOrderId,
        guestId: order.guestId,
        issuedTo: order.guest?.firstName + ' ' + order.guest?.lastName,
        issuedBy: req.user.userId,
        items,
        subtotal,
        tax,
        total,
        status: 'draft'
      };
    } else {
      return res.status(400).send({ error: 'Invalid type' });
    }
    const invoice = await prisma.invoice.create({ data: invoiceData });
    res.send(invoice);
  } catch (err) {
    res.status(500).send({ error: 'Failed to generate invoice', details: err.message });
  }
});

router.get('/invoices/:id', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts', 'manage_invoices')], async (req, res) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: Number(req.params.id) },
      include: { user: true, reservation: true, restaurantOrder: true }
    });
    if (!invoice) return res.status(404).send({ error: 'Invoice not found' });
    const hotel = await prisma.hotel.findFirst();
    res.send({ ...invoice, hotel });
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch invoice', details: err.message });
  }
});

router.get('/invoices/:id/pdf', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts', 'manage_invoices')], async (req, res) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: Number(req.params.id) },
      include: { user: true, reservation: true, restaurantOrder: true }
    });
    if (!invoice) return res.status(404).send({ error: 'Invoice not found' });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=invoice-${invoice.number}.pdf`);
    const doc = new PDFDocument();
    doc.pipe(res);
    doc.fontSize(20).text(`Invoice #${invoice.number}`);
    doc.moveDown();
    doc.fontSize(12).text(`Issued To: ${invoice.issuedTo || ''}`);
    doc.text(`Date: ${new Date(invoice.date).toLocaleDateString()}`);
    doc.text(`Status: ${invoice.status}`);
    doc.moveDown();
    doc.text('Items:');
    invoice.items.forEach(item => {
      doc.text(`${item.description} | Qty: ${item.qty} | Unit: ${item.unitPrice} | Total: ${item.total}`);
    });
    doc.moveDown();
    doc.text(`Subtotal: ${invoice.subtotal}`);
    doc.text(`Tax: ${invoice.tax}`);
    doc.font('Helvetica-Bold').text(`Total: ${invoice.total}`);
    doc.end();
  } catch (err) {
    res.status(500).send({ error: 'Failed to generate PDF', details: err.message });
  }
});

router.post('/invoices/:id/email', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts', 'manage_invoices')], async (req, res) => {
  try {
    const invoice = await prisma.invoice.findUnique({
      where: { id: Number(req.params.id) },
      include: { user: true, reservation: true, restaurantOrder: true }
    });
    if (!invoice) return res.status(404).send({ error: 'Invoice not found' });
    const { email } = req.body;
    if (!email) return res.status(400).send({ error: 'Recipient email required' });
    // Generate PDF in memory
    const doc = new PDFDocument();
    let buffers = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', async () => {
      const pdfData = Buffer.concat(buffers);
      // Configure nodemailer (stub config)
      let transporter = nodemailer.createTransport({
        host: 'smtp.example.com',
        port: 587,
        secure: false,
        auth: { user: 'user@example.com', pass: 'password' }
      });
      // Send email
      await transporter.sendMail({
        from: 'hotel@example.com',
        to: email,
        subject: `Invoice #${invoice.number}`,
        text: 'Please find your invoice attached.',
        attachments: [{ filename: `invoice-${invoice.number}.pdf`, content: pdfData }]
      });
      res.send({ success: true });
    });
    doc.fontSize(20).text(`Invoice #${invoice.number}`);
    doc.moveDown();
    doc.fontSize(12).text(`Issued To: ${invoice.issuedTo || ''}`);
    doc.text(`Date: ${new Date(invoice.date).toLocaleDateString()}`);
    doc.text(`Status: ${invoice.status}`);
    doc.moveDown();
    doc.text('Items:');
    invoice.items.forEach(item => {
      doc.text(`${item.description} | Qty: ${item.qty} | Unit: ${item.unitPrice} | Total: ${item.total}`);
    });
    doc.moveDown();
    doc.text(`Subtotal: ${invoice.subtotal}`);
    doc.text(`Tax: ${invoice.tax}`);
    doc.font('Helvetica-Bold').text(`Total: ${invoice.total}`);
    doc.end();
  } catch (err) {
    res.status(500).send({ error: 'Failed to send invoice email', details: err.message });
  }
});

router.get('/invoices', [authorizeRoles('Admin', 'Manager'), authorizePermissions('manage_accounts', 'manage_invoices')], async (req, res) => {
  try {
    const invoices = await prisma.invoice.findMany({
      orderBy: { date: 'desc' },
      include: { user: true, reservation: true, restaurantOrder: true }
    });
    const hotel = await prisma.hotel.findFirst();
    res.send(invoices.map(inv => ({ ...inv, hotel })));
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch invoices', details: err.message });
  }
});

// ----------- Payment Endpoints -----------
// Get all payments for a reservation
router.get('/payments', async (req, res) => {
  try {
    const { reservationId } = req.query;
    let where = {};
    if (reservationId) {
      where = { reservationId: Number(reservationId) };
    }
    const payments = await prisma.revenue.findMany({
      where,
      orderBy: { date: 'desc' },
      include: { user: true, reservation: true },
    });
    res.send(payments);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Record a new payment for a reservation
router.post('/payments', [authorizeRoles('Admin', 'Manager', 'Receptionist'), authorizePermissions('manage_accounts')], async (req, res) => {
  try {
    const { amount, method, status, reservationId, notes } = req.body;
    if (!amount || !reservationId || !method) {
      return res.status(400).send({ error: 'amount, method, and reservationId are required' });
    }
    const payment = await prisma.revenue.create({
      data: {
        amount: Number(amount),
        category: 'Room Revenue',
        description: notes || '',
        createdBy: req.user.userId,
        reservationId: Number(reservationId),
        source: method,
      },
      include: { user: true, reservation: true },
    });
    res.status(201).send(payment);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

// ----------- Dashboard & Analytics Endpoints -----------
// (All dashboard/report endpoints can be migrated similarly, using router.get and res.send)
// ...

// List all accounts
router.get('/', [authenticateToken, authorizeRoles('Admin', 'Manager')], async (req, res) => {
  const accounts = await prisma.account.findMany();
  res.send(accounts);
});

// Get account by id
router.get('/:id', [authenticateToken, authorizeRoles('Admin', 'Manager')], async (req, res) => {
  const { id } = req.params;
  const account = await prisma.account.findUnique({ where: { id: Number(id) } });
  if (!account) return res.status(404).send({ error: 'Account not found' });
  res.send(account);
});

// Create account
router.post('/', [authenticateToken, authorizeRoles('Admin', 'Manager')], async (req, res) => {
  try {
    const account = await prisma.account.create({ data: req.body });
    res.status(201).send(account);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

module.exports = router; 