const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const jwt = require("jsonwebtoken");
const registerHotelSocketEvents = (socket, io) => {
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
  // Get hotel info
  socket.on("get_hotel", async () => {
    try {
      const hotel = await prisma.hotel.findFirst({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("hotel_data", hotel);
    } catch (err) {
      socket.emit("hotel_error", err.message);
    }
  });
  // Update hotel info
  socket.on("update_hotel", async (data) => {
    try {
      if (data.id) {
        const hotel = await prisma.hotel.update({
          where: { id: data.id },
          data,
        });
        io.emit("hotel_updated", hotel);
      } else {
        const hotel = await prisma.hotel.create({
          data,
        });
        io.emit("hotel_updated", hotel);
      }
    } catch (err) {
      socket.emit("hotel_error", err.message);
      console.log(err);
    }
  });
};

module.exports = { registerHotelSocketEvents };
