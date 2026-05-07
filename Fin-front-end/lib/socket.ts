import { io, Socket } from "socket.io-client";

const SOCKET_URL = process.env.NEXT_PUBLIC_SOCKET_URL || "ws://127.0.0.1:3001";

function getToken() {
  if (typeof window !== 'undefined') {
    return localStorage.getItem('token');
  }
  return null;
}

export let socket: Socket = io(SOCKET_URL, {
  path: "/",
  transports: ['websocket'],
  withCredentials: true,
  autoConnect: true,
  auth: { token: getToken()},
});

socket.on('connect', () => {
  console.log('Socket connected:', socket.id);
});

export function reconnectSocket() {
  if (socket && socket.connected) socket.disconnect();
  socket = io(SOCKET_URL, {
    auth: { token: getToken() },
    transports: ['websocket'],
    withCredentials: true,
    autoConnect: true,

  });
} 

// Fetch paid reservations (income)
export function getReservationIncome(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_reservations');
    const onData = (data: any[]) => {
      socket.off('reservations_data', onData);
      // Filter for paid reservations
      const paid = data.filter(r => r.paymentStatus === 'paid');
      // Map to transaction format
      const mapped = paid.map(r => ({
        id: `reservation-${r.id}`,
        date: r.checkIn || r.createdAt,
        amount: r.total,
        category: 'Reservation',
        description: `Room booking for ${r.guest?.name || 'Guest'}`,
        paymentMethod: r.paymentMethod || '-',
        reference: r.id,
        source: 'Reservation',
        user: r.user ? { id: r.user.id, name: r.user.name } : null,
        createdBy: r.user ? { id: r.user.id, name: r.user.name } : null,
      }));
      console.log('Fetched reservation income:', mapped);
      resolve(mapped);
    };
    socket.on('reservations_data', onData);
  });
}

// Fetch paid restaurant orders (income)
export function getRestaurantIncome(): Promise<any[]> {
  return new Promise((resolve, reject) => {
    socket.emit('get_restaurant_orders');
    const onData = (data: any[]) => {
      socket.off('restaurant_orders_data', onData);
      // Filter for paid/completed orders (adjust status as needed)
      const paid = data.filter(o => o.status === 'paid' || o.status === 'Completed');
      // Map to transaction format
      const mapped = paid.map(o => ({
        id: `restaurant-${o.id}`,
        date: o.createdAt,
        amount: o.total,
        category: 'Restaurant',
        description: `Restaurant order for ${o.guest?.name || 'Guest'}`,
        paymentMethod: o.paymentMethod || '-',
        reference: o.id,
        source: 'Restaurant',
        user: o.user ? { id: o.user.id, name: o.user.name } : null,
        createdBy: o.user ? { id: o.user.id, name: o.user.name } : null,
      }));
      console.log('Fetched restaurant income:', mapped);
      resolve(mapped);
    };
    socket.on('restaurant_orders_data', onData);
  });
} 
