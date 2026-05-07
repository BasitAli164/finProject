const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const jwt = require("jsonwebtoken");

const registerRoomTypesSocketEvents = (socket, io) => {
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
  // Get all room types
  socket.on("get_roomtypes", async () => {
    try {
      const types = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("roomtypes_data", types);
    } catch (err) {
      socket.emit("roomtypes_error", err.message);
    }
  });
  // Get room type by id
  socket.on("get_roomtype", async (id) => {
    try {
      const type = await prisma.roomType.findUnique({
        where: { id: Number(id) },
      });
      if (!type) return socket.emit("roomtypes_error", "Room type not found");
      socket.emit("roomtype_data", type);
    } catch (err) {
      socket.emit("roomtypes_error", err.message);
    }
  });
  // Create room type
  socket.on("create_roomtype", async (data) => {
    try {
      const type = await prisma.roomType.create({
        ...data,
        tenantId: socketUser.tenantId,
      });
      io.emit("roomtypes_updated", { action: "create", type });
    } catch (err) {
      socket.emit("roomtypes_error", err.message);
    }
  });
  // Update room type
  socket.on("update_roomtype", async ({ id, ...update }) => {
    try {
      const type = await prisma.roomType.update({
        where: { id: Number(id) },
        data: update,
      });
      io.emit("roomtypes_updated", { action: "update", type });
    } catch (err) {
      socket.emit("roomtypes_error", err.message);
    }
  });
  // Delete room type
  socket.on("delete_roomtype", async (id) => {
    try {
      await prisma.roomType.delete({ where: { id: Number(id) } });
      io.emit("roomtypes_updated", { action: "delete", typeId: Number(id) });
    } catch (err) {
      socket.emit("roomtypes_error", err.message);
    }
  });
};

module.exports = { registerRoomTypesSocketEvents };
