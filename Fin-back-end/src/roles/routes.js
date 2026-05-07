const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../auth/middleware');

router.get('/roles', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const roles = await prisma.role.findMany();
  res.send(roles);
});

router.get('/roles/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { id } = req.params;
  const role = await prisma.role.findUnique({ where: { id: Number(id) } });
  if (!role) return res.status(404).send({ error: 'Role not found' });
  res.send(role);
});

router.post('/roles', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  try {
    const role = await prisma.role.create({ data: req.body });
    res.status(201).send(role);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

router.put('/roles/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;
  try {
    const role = await prisma.role.update({ where: { id: Number(id) }, data: { name } });
    res.send({ message: 'Role updated', role });
  } catch (err) {
    res.status(404).send({ error: 'Role not found' });
  }
});

router.delete('/roles/:id', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { id } = req.params;
  try {
    await prisma.role.delete({ where: { id: Number(id) } });
    res.send({ message: 'Role deleted' });
  } catch (err) {
    res.status(404).send({ error: 'Role not found' });
  }
});

router.patch('/roles/:id/permissions', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { id } = req.params;
  const { permissions } = req.body; // array of permission names
  if (!Array.isArray(permissions)) return res.status(400).send({ error: 'Permissions must be an array' });
  try {
    await prisma.rolePermission.deleteMany({ where: { roleId: Number(id) } });
    for (const permName of permissions) {
      const perm = await prisma.permission.findUnique({ where: { name: permName } });
      if (perm) {
        await prisma.rolePermission.create({ data: { roleId: Number(id), permissionId: perm.id } });
      }
    }
    res.send({ message: 'Role permissions updated' });
  } catch (err) {
    res.status(404).send({ error: 'Role not found' });
  }
});

router.get('/permissions', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  const permissions = await prisma.permission.findMany();
  res.send(permissions);
});

module.exports = router; 