const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const express = require("express");
const router = express.Router();
const { main } = require("../../prisma/seed");
const {
  authenticateToken,
  authorizeRoles,
  authorizePermissions,
} = require("./middleware");

router.post("/register", async (req, res) => {
  try {
    const { email, password, name, roleName, plan } = req.body;
    if (!email || !password || !name || !roleName) {
      return res.status(400).send({ error: "Missing required fields" });
    }
    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      return res.status(409).send({ error: "User already exists" });
    }
    const lastUser = await prisma.user.findFirst({ orderBy: { id: "desc" } });
    const tenantId = lastUser ? lastUser.tenantId + 1 : 1;
    await main(tenantId, plan);
    const role = await prisma.role.findFirst({ where: { name: roleName, tenantId } });
    if (!role) {
      return res.status(400).send({ error: "Invalid role" });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    
    const user = await prisma.user.create({
      data: {
        email,
        tenantId,
        password: hashedPassword,
        name,
        roleId: role.id,
      },
    });
    
    const userWithRole = await prisma.user.findFirst({
      where: { id: user.id },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });
    const permissions = userWithRole.role.permissions.map(
      (rp) => rp.permission.name
    );
    const token = jwt.sign(
      { userId: user.id, tenantId, role: role.name, permissions },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );
    res
      .status(201)
      .send({
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: role.name,
          permissions,
        },
      });
  } catch (err) {
    res
      .status(500)
      .send({ error: "Registration failed", details: err.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).send({ error: "Missing email or password" });
    }
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        role: { include: { permissions: { include: { permission: true } } } },
      },
    });
    if (!user) {
      return res.status(401).send({ error: "Invalid credentials, username" });
    }
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) {
      return res.status(401).send({ error: "Invalid credentials" });
    }
    const permissions = user.role.permissions.map((rp) => rp.permission.name);
    const token = jwt.sign(
      { userId: user.id, tenantId: user.tenantId, role: user.role.name, permissions },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );
    res.send({
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role.name,
        permissions,
      },
    });
  } catch (err) {
    res.status(500).send({ error: "Login failed", details: err.message });
  }
});

router.get(
  "/protected/role-admin",
  authenticateToken,
  authorizeRoles("Admin"),
  (req, res) => {
    res.send({ message: "Hello Admin!", user: req.user });
  }
);

router.get(
  "/protected/perm-manage_users",
  authenticateToken,
  authorizePermissions("manage_users"),
  (req, res) => {
    res.send({ message: "You have manage_users permission!", user: req.user });
  }
);

module.exports = router;
