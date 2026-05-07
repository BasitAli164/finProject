const jwt = require("jsonwebtoken");
const registerGuestSocketEvents = (socket, io, prisma) => {
  const cookie = socket.handshake.headers.cookie;
  let token;

  if (cookie) {
    const match = cookie.match(/token=([^;]+)/);
    if (match) {
      token = match[1];
    }
  }
  const socketUser = token
    ? jwt.verify(token, process.env.JWT_SECRET)
    : { tenantId: 1 };
  // Send all guests
  socket.on("get_guests", async () => {
    // console.log('[SOCKET] get_guests called');
    try {
      const guests = await prisma.guest.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("guests_data", guests);
      // console.log('[SOCKET] guests_data emitted');
    } catch (err) {
      socket.emit("guests_error", err.message);
      // console.error('[SOCKET] guests_error:', err);
    }
  });

  // Create guest
  socket.on("create_guest", async (data) => {
    // console.log('[SOCKET] create_guest called', data);
    try {
      const guest = await prisma.guest.create({
        data: {
          ...data,
          tenantId: socketUser.tenantId,
        }
      });
      io.emit("guest_updated", { action: "create", guest });
      // console.log('[SOCKET] guest_updated emitted (create)', guest);
    } catch (err) {
      socket.emit("guest_error", err.message);
      // console.error('[SOCKET] guest_error (create):', err);
    }
  });

  // Update guest
  socket.on("update_guest", async ({ id, ...update }) => {
    // console.log('[SOCKET] update_guest called', id, update);
    try {
      const guest = await prisma.guest.update({
        where: { id: Number(id) },
        data: update,
      });
      io.emit("guest_updated", { action: "update", guest });
      // console.log('[SOCKET] guest_updated emitted (update)', guest);
    } catch (err) {
      socket.emit("guest_error", err.message);
      // console.error('[SOCKET] guest_error (update):', err);
    }
  });

  // Delete guest
  // In src/guests/socket.js
  socket.on("delete_guest", async (id) => {
    try {
      // First delete all related reservations
      await prisma.reservation.deleteMany({
        where: { guestId: Number(id) },
      });

      // Then delete all related restaurant orders
      await prisma.restaurantOrder.deleteMany({
        where: { guestId: Number(id) },
      });

      // Finally delete the guest
      await prisma.guest.delete({
        where: { id: Number(id) },
      });

      io.emit("guest_updated", { action: "delete", guestId: Number(id) });
    } catch (err) {
      console.error("Error deleting guest:", err);
      socket.emit("guest_error", err.message);
    }
  });

  // Guest stats
  socket.on("get_guest_stats", async () => {
    // console.log('[SOCKET] get_guest_stats called');
    try {
      // Total guests
      const totalGuests = await prisma.guest.count({
        where: { tenantId: socketUser.tenantId },
      });
      // Active guests: guests with at least one active reservation (status: 'checked-in')
      const activeGuests = await prisma.reservation.count({
        where: { status: "checked-in", tenantId: socketUser.tenantId },
      });
      // New guests in last 30 days
      const date30d = new Date();
      date30d.setDate(date30d.getDate() - 30);
      const newGuests30d = await prisma.guest.count({
        where: { createdAt: { gte: date30d }, tenantId: socketUser.tenantId },
      });
      // Average spend per guest (sum of all reservations' total, divided by total guests)
      const allReservations = await prisma.reservation.findMany({
        select: { total: true },
        where: { tenantId: socketUser.tenantId },
      });
      const totalSpend = allReservations.reduce(
        (sum, r) => sum + (r.total || 0),
        0
      );
      const avgSpend =
        totalGuests > 0 ? Math.round(totalSpend / totalGuests) : 0;
      socket.emit("guest_stats_data", {
        totalGuests,
        activeGuests,
        newGuests30d,
        avgSpend,
      });
      // console.log('[SOCKET] guest_stats_data emitted');
    } catch (err) {
      socket.emit("guests_error", err.message);
      // console.error('[SOCKET] guests_error (stats):', err);
    }
  });
};

module.exports = { registerGuestSocketEvents };
