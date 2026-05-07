const jwt = require("jsonwebtoken");
const registerRoomSocketEvents = (socket, io, prisma) => {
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
  // Send all rooms
  socket.on("get_rooms", async () => {
    try {
      const rooms = await prisma.room.findMany({
        include: { roomType: true },
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("rooms_data", rooms);
    } catch (err) {
      socket.emit("room_error", err.message);
    }
  });

  // Create room
  socket.on("create_room", async (data) => {
    try {
      const room = await prisma.room.create({
        data: {
          ...data,
          tenantId: socketUser.tenantId,
        },
        include: { roomType: true },
      });
      io.emit("room_updated", { action: "create", room });
    } catch (err) {
      socket.emit("room_error", err.message);
    }
  });

  // Update room
  socket.on("update_room", async ({ id, ...update }) => {
    try {
      const room = await prisma.room.update({
        where: { id: Number(id) },
        data: update,
        include: { roomType: true },
      });
      io.emit("room_updated", { action: "update", room });
    } catch (err) {
      socket.emit("room_error", err.message);
    }
  });

  // Delete room
  socket.on("delete_room", async (id) => {
    try {
      await prisma.room.delete({ where: { id: Number(id) } });
      io.emit("room_updated", { action: "delete", roomId: Number(id) });
    } catch (err) {
      socket.emit("room_error", err.message);
    }
  });

  // Create room type
  socket.on("create_room_type", async (data) => {
    try {
      const roomType = await prisma.roomType.create({
        ...data,
        tenantId: socketUser.tenantId,
      });
      io.emit("room_type_created", { action: "create", roomType });
    } catch (err) {
      socket.emit("room_type_error", err.message);
    }
  });

  // Get room types
  socket.on("get_room_types", async () => {
    try {
      const roomType = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("room_types_data", roomType);
    } catch (err) {
      socket.emit("room_types_error", err.message);
    }
  });

  // Get room type
  socket.on("get_room_type", async (name) => {
    try {
      const roomType = await prisma.roomType.findUnique({
        where: {
          name,
          tenantId: socketUser.tenantId,
        },
      });
      socket.emit("room_type_data", roomType);
    } catch (err) {
      socket.emit("room_type_error", err.message);
    }
  });
};

module.exports = { registerRoomSocketEvents };
