const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const registerUsersSocketEvents = (socket, io) => {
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
  // Get all users
  socket.on("get_users", async () => {
    try {
      const users = await prisma.user.findMany({
        select: {
          id: true,
          email: true,
          name: true,
          role: { select: { name: true } },
        },
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("users_data", users);
    } catch (err) {
      socket.emit("users_error", err.message);
    }
  });
  // Get user by id
  socket.on("get_user", async (id) => {
    try {
      const user = await prisma.user.findUnique({
        where: { id: Number(id) },
        select: {
          id: true,
          email: true,
          name: true,
          role: { select: { name: true } },
        },
      });
      if (!user) return socket.emit("users_error", "User not found");
      socket.emit("user_data", user);
    } catch (err) {
      socket.emit("users_error", err.message);
    }
  });
  // Create user
  socket.on("create_user", async (data) => {
    try {
      const { email, password, name, roleName } = data;
      if (!email || !password || !name || !roleName) {
        return socket.emit("users_error", "Missing required fields");
      }
      const existingUser = await prisma.user.findUnique({
        where: { email, tenantId: socketUser.tenantId },
      });
      if (existingUser) {
        return socket.emit("users_error", "User already exists");
      }
      const role = await prisma.role.findUnique({
        where: { name: roleName, tenantId: socketUser.tenantId },
      });
      if (!role) {
        return socket.emit("users_error", "Invalid role");
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await prisma.user.create({
        data: {
          tenantId: socketUser.tenantId,
          email,
          password: hashedPassword,
          name,
          roleId: role.id,
        },
        select: {
          id: true,
          email: true,
          name: true,
          role: { select: { name: true } },
        },
      });
      io.emit("users_updated", { action: "create", user });
    } catch (err) {
      socket.emit("users_error", err.message);
    }
  });
  // Update user
  socket.on("update_user", async ({ id, ...update }) => {
    try {
      const user = await prisma.user.update({
        where: { id: Number(id) },
        data: update,
        select: {
          id: true,
          email: true,
          name: true,
          role: { select: { name: true } },
        },
      });
      io.emit("users_updated", { action: "update", user });
    } catch (err) {
      socket.emit("users_error", err.message);
    }
  });
  // Delete user
  socket.on("delete_user", async (id) => {
    try {
      await prisma.user.delete({ where: { id: Number(id) } });
      io.emit("users_updated", { action: "delete", userId: Number(id) });
    } catch (err) {
      socket.emit("users_error", err.message);
    }
  });
  // Change user role
  socket.on("change_user_role", async ({ id, roleName }) => {
    try {
      const role = await prisma.role.findUnique({
        where: { name: roleName, tenantId: socketUser.tenantId },
      });
      if (!role) return socket.emit("users_error", "Invalid role");
      const user = await prisma.user.update({
        where: { id: Number(id) },
        data: { roleId: role.id },
        select: {
          id: true,
          email: true,
          name: true,
          role: { select: { name: true } },
        },
      });
      io.emit("users_updated", { action: "role_changed", user });
    } catch (err) {
      socket.emit("users_error", err.message);
    }
  });
};

module.exports = { registerUsersSocketEvents };
