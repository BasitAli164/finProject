const jwt = require("jsonwebtoken");
const registerReservationSocketEvents = (socket, io, prisma) => {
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
  // Send all reservations
  socket.on("get_reservations", async () => {
    const reservations = await prisma.reservation.findMany({
      include: { guest: true, rooms: true, user: true },
      where: { tenantId: socketUser.tenantId },
    });
    socket.emit("reservations_data", reservations);
  });

  // Create reservation
  socket.on("create_reservation", async (data) => {
    try {
      // Validate input first
      if (!data.rooms || !Array.isArray(data.rooms)) {
        throw new Error("Invalid rooms data provided");
      }

      // Get rooms with proper error handling
      const rooms = await Promise.all(
        data.rooms.map(async (roomId) => {
          if (typeof roomId !== "number") {
            throw new Error(`Invalid room ID: ${roomId}`);
          }

          const room = await prisma.room.findUnique({
            where: { id: roomId },
          });

          if (!room) {
            throw new Error(`Room not found: ${roomId}`);
          }
          return room;
        })
      );

      // Update room statuses
      await Promise.all(
        rooms.map((room) =>
          prisma.room.update({
            where: { id: room.id },
            data: { status: "reserved" },
          })
        )
      );

      // Create reservation
      const reservation = await prisma.reservation.create({
        data: {
          ...data,
          rooms: {
            connect: rooms.map((room) => ({ id: room.id })),
          },
          tenantId: socketUser.tenantId,
        },
        include: { guest: true, rooms: true, user: true },
      });

      // Update guest stay history if guest exists
      if (data.guestId) {
        const guest = await prisma.guest.findUnique({
          where: { id: data.guestId },
        });

        if (guest) {
          // Safely handle stayHistory - it might be null, string, or already an object
          let previousStayHistory = [];

          try {
            if (guest.stayHistory) {
              previousStayHistory =
                typeof guest.stayHistory === "string"
                  ? JSON.parse(guest.stayHistory)
                  : guest.stayHistory;
            }

            if (!Array.isArray(previousStayHistory)) {
              previousStayHistory = [];
            }
          } catch (err) {
            console.error("Error parsing stayHistory:", err);
            previousStayHistory = [];
          }

          const newStayEntry = {
            rooms: reservation.rooms.map((r) => r.number),
            checkIn: reservation.checkIn,
            checkOut: reservation.checkOut,
            totalSpent: reservation.total,
            reservationId: reservation.id,
          };

          await prisma.guest.update({
            where: { id: data.guestId },
            data: {
              stayHistory: JSON.stringify([
                ...previousStayHistory,
                newStayEntry,
              ]),
            },
          });
        }
      }

      io.emit("reservation_updated", { action: "create", reservation });
    } catch (err) {
      console.error("Reservation creation error:", err);
      socket.emit("reservation_error", err.message);
    }
  });

  // Update reservation
  socket.on("update_reservation", async ({ id, ...update }) => {
    console.log("Received update request:", { id, update }); // Debug logging

    try {
      // Start transaction
      const result = await prisma.$transaction(async (tx) => {
        // 1. Update rooms status - handle both room IDs and room objects
        if (update.rooms && Array.isArray(update.rooms)) {
          const roomUpdatePromises = update.rooms.map((roomId) => {
            // Handle both room ID (number) and room object with id property
            const roomIdToUpdate =
              typeof roomId === "number" ? roomId : roomId.id;

            if (!roomIdToUpdate) {
              throw new Error(`Invalid room ID: ${roomId}`);
            }

            return tx.room.update({
              where: { id: roomIdToUpdate },
              data: { status: "reserved" },
            });
          });
          await Promise.all(roomUpdatePromises);
        }

        // 2. Update reservation
        const updatedReservation = await tx.reservation.update({
          where: { id: Number(id) },
          data: {
            guest: update.guestId
              ? { connect: { id: Number(update.guestId) } }
              : undefined,
            user: update.userId
              ? { connect: { id: Number(update.userId) } }
              : undefined,
            checkIn: update.checkIn,
            checkOut: update.checkOut,
            status: update.status || "confirmed",
            total: update.total,
            paymentMethod: update.paymentMethod,
            adults: update.adults,
            children: update.children,
            specialRequests: update.specialRequests,
            rooms: update.rooms
              ? {
                  set: update.rooms.map((roomId) => {
                    // Handle both room ID (number) and room object with id property
                    const roomIdToConnect =
                      typeof roomId === "number" ? roomId : roomId.id;
                    return { id: roomIdToConnect };
                  }),
                }
              : undefined,
          },
          include: { guest: true, rooms: true, user: true },
        });

        return updatedReservation;
      });

      // Emit success event
      console.log("Update successful, emitting event");
      io.emit("reservation_updated", {
        action: "update",
        reservation: result,
      });
    } catch (err) {
      console.error("Update error:", err);
      socket.emit("reservation_error", err.message);
    }
  });

  // Delete reservation
  socket.on("delete_reservation", async (id) => {
    try {
      const reservation = await prisma.reservation.findUnique({
        where: { id: Number(id) },
        include: { rooms: true },
      });

      if (!reservation) {
        throw new Error("Reservation not found");
      }

      // Update room statuses to available
      await Promise.all(
        reservation.rooms.map((room) =>
          prisma.room.update({
            where: { id: room.id },
            data: { status: "available" },
          })
        )
      );

      await prisma.reservation.delete({ where: { id: Number(id) } });
      io.emit("reservation_updated", {
        action: "delete",
        reservationId: Number(id),
      });
    } catch (err) {
      socket.emit("reservation_error", err.message);
    }
  });

  // Process checkout
  socket.on("process_checkout", async ({ id, paidAmount, paymentMethod }) => {
    try {
      const reservation = await prisma.reservation.findUnique({
        where: { id: Number(id) },
        include: {
          rooms: true,
          user: true,
          guest: true,
        },
      });
      await prisma.reservation.update({
        where: { id: Number(id) },
        data: {
          status: "checked-out",
          total: paidAmount,
          paymentStatus: "paid",
          paymentMethod,
          paymentHistory: [
            {
              status: "paid",
              amount: paidAmount,
              date: new Date(),
              method: paymentMethod,
            },
          ],
        },
      });

      // Update room status
      await Promise.all(
        reservation.rooms.map(async (room) => {
          await prisma.room.update({
            where: { id: room.id },
            data: { status: "available" },
          });
        })
      );

      // Get restaurant orders for this reservation/guest
      const orders = await prisma.restaurantOrder.findMany({
        where: {
          guestId: Number(reservation.guestId),
          status: { not: "paid" },
        },
        include: { guest: true },
      });

      if (orders.length > 0) {
        await prisma.revenue.create({
          data: {
            tenantId: socketUser.tenantId,
            category: "Restaurant",
            amount: orders.reduce((sum, order) => sum + order.total, 0),
            description: `Restaurant orders for ${reservation.guest.firstName} ${reservation.guest.lastName}`,
            createdBy: reservation.userId,
            source: "restaurant",
          },
        });
        for (const order of orders) {
          await prisma.restaurantOrder.update({
            where: { id: order.id },
            data: { status: "paid" },
          });
        }

        await prisma.revenue.create({
          data: {
            tenantId: socketUser.tenantId,
            category: "Reservation",
            amount: paidAmount,
            description: `Rooms ${reservation.rooms
              .map((r) => r.number)
              .join(", ")} for ${reservation.guest.firstName} ${
              reservation.guest.lastName
            }`,
            createdBy: reservation.userId,
            reservationId: reservation.id,
            source: reservation.source ? "ota" : "reservation",
          },
        });
      } else {
        // Add revenue
        await prisma.revenue.create({
          data: {
            tenantId: socketUser.tenantId,
            category: "Reservation",
            amount: paidAmount,
            description: `Rooms ${reservation.rooms
              .map((r) => r.number)
              .join(", ")} for ${reservation.guest.firstName} ${
              reservation.guest.lastName
            }`,
            createdBy: reservation.userId,
            reservationId: reservation.id,
            source: reservation.source ? "ota" : "reservation",
          },
        });
      }
      io.emit("reservation_updated", {
        action: "process_checkout",
        reservation,
      });
    } catch (err) {
      socket.emit("reservation_error", err.message);
      console.log("Error in process_checkout:", err);
    }
  });
};

module.exports = { registerReservationSocketEvents };
