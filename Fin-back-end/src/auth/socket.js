const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { main } = require('../../prisma/seed')

const registerAuthSocketEvents = (socket, io) => {
  // Register
  socket.on('register', async (data) => {
    try {
      const { email, password, name, roleName } = data;
      if (!email || !password || !name || !roleName) {
        return socket.emit('register_error', 'Missing required fields');
      }
      const existingUser = await prisma.user.findUnique({ where: { email } });
      if (existingUser) {
        return socket.emit('register_error', 'User already exists');
      }
      const role = await prisma.role.findUnique({ where: { name: roleName } });
      if (!role) {
        return socket.emit('register_error', 'Invalid role');
      }
      const hashedPassword = await bcrypt.hash(password, 10);
      const lastUser = await prisma.user.findFirst({ orderBy: { id: 'desc' } });
      const tenantId = lastUser ? lastUser.tenantId + 1 : 1;
      const user = await prisma.user.create({ data: { email, tenantId, password: hashedPassword, name, roleId: role.id } });
      main(tenantId, data.plan); // Seed data for the new tenant
      const userWithRole = await prisma.user.findUnique({ where: { id: user.id, tenantId }, include: { role: { include: { permissions: { include: { permission: true } } } } } });
      const permissions = userWithRole.role.permissions.map(rp => rp.permission.name);
      const token = jwt.sign({ userId: user.id, tenantId, role: role.name, permissions }, process.env.JWT_SECRET, { expiresIn: '8h' });
      socket.emit('register_success', { token, user: { id: user.id, email: user.email, name: user.name, role: role.name, permissions } });
    } catch (err) {
      socket.emit('register_error', err.message);
    }
  });
  // Login
  socket.on('login', async (data) => {
    try {
      const { email, password } = data;
      if (!email || !password) {
        return socket.emit('login_error', 'Missing email or password');
      }
      const user = await prisma.user.findUnique({ where: { email }, include: { role: { include: { permissions: { include: { permission: true } } } } } });
      if (!user) {
        return socket.emit('login_error', 'Invalid credentials');
      }
      const valid = await bcrypt.compare(password, user.password);
      if (!valid) {
        return socket.emit('login_error', 'Invalid credentials');
      }
      const permissions = user.role.permissions.map(rp => rp.permission.name);
      const token = jwt.sign({ userId: user.id, tenantId: user.tenantId, role: user.role.name, permissions }, process.env.JWT_SECRET, { expiresIn: '8h' });
      socket.emit('login_success', { token, user: { id: user.id, email: user.email, name: user.name, role: user.role.name, permissions } });
    } catch (err) {
      socket.emit('login_error', err.message);
    }
  });
  // Protected test events (optional)
  socket.on('auth_test_role_admin', (data) => {
    // This would require token validation on the client
    socket.emit('auth_test_role_admin', { message: 'Hello Admin!' });
  });
  socket.on('auth_test_perm_manage_users', (data) => {
    socket.emit('auth_test_perm_manage_users', { message: 'You have manage_users permission!' });
  });
};

module.exports = { registerAuthSocketEvents }; 