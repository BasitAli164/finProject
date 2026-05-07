const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../auth/middleware');
const bcrypt = require('bcryptjs');

// List users
router.get('/', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  const users = await prisma.user.findMany({
    select: { id: true, email: true, name: true, role: { select: { name: true } } },
  });
  res.send(users);
});

// Get user by id
router.get('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== 'Admin' && req.user.role !== 'Manager' && req.user.userId != id) {
    return res.status(403).send({ error: 'Forbidden' });
  }
  const user = await prisma.user.findUnique({
    where: { id: Number(id) },
    select: { id: true, email: true, name: true, role: { select: { name: true } } },
  });
  if (!user) return res.status(404).send({ error: 'User not found' });
  res.send(user);
});

// Update user
router.put('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  if (req.user.role !== 'Admin' && req.user.userId != id) {
    return res.status(403).send({ error: 'Forbidden' });
  }
  const { name, email } = req.body;
  try {
    const user = await prisma.user.update({
      where: { id: Number(id) },
      data: { name, email },
      select: { id: true, email: true, name: true, role: { select: { name: true } } },
    });
    res.send(user);
  } catch (err) {
    res.status(404).send({ error: 'User not found' });
  }
});

// Delete user
router.delete('/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.user.delete({ where: { id: Number(id) } });
    res.send({ message: 'User deleted' });
  } catch (err) {
    res.status(404).send({ error: 'User not found' });
  }
});

// Change user role
router.patch('/:id/role', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { id } = req.params;
  const { roleName } = req.body;
  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) return res.status(400).send({ error: 'Invalid role' });
  try {
    const user = await prisma.user.update({
      where: { id: Number(id) },
      data: { roleId: role.id },
      select: { id: true, email: true, name: true, role: { select: { name: true } } },
    });
    res.send(user);
  } catch (err) {
    res.status(404).send({ error: 'User not found' });
  }
});

// Create user
router.post('/', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { email, password, name } = req.body;
  const roleName = req.body.roleName || req.body.role;
  if (!email || !password || !name || !roleName) {
    return res.status(400).send({ error: 'Missing required fields' });
  }
  const existingUser = await prisma.user.findUnique({ where: { email } });
  if (existingUser) {
    return res.status(409).send({ error: 'User already exists' });
  }
  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) {
    return res.status(400).send({ error: 'Invalid role' });
  }
  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      name,
      roleId: role.id,
    },
    select: { id: true, email: true, name: true, role: { select: { name: true } } },
  });
  res.status(201).send(user);
});

module.exports = router; 