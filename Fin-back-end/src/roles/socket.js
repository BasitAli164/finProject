const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const jwt = require("jsonwebtoken");
const registerRolesSocketEvents = (socket, io) => {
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
  // Get all roles
  socket.on("get_roles", async () => {
    try {
      const roles = await prisma.role.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("roles_data", roles);
    } catch (err) {
      socket.emit("roles_error", err.message);
    }
  });
  // Get role by id
  socket.on("get_role", async (id) => {
    try {
      const role = await prisma.role.findUnique({ where: { id: Number(id) } });
      if (!role) return socket.emit("roles_error", "Role not found");
      socket.emit("role_data", role);
    } catch (err) {
      socket.emit("roles_error", err.message);
    }
  });
  // Create role
  socket.on("create_role", async (data) => {
    try {
      const role = await prisma.role.create({
        ...data,
        tenantId: socketUser.tenantId,
      });
      io.emit("roles_updated", { action: "create", role });
    } catch (err) {
      socket.emit("roles_error", err.message);
    }
  });
  // Update role
  socket.on("update_role", async ({ id, ...update }) => {
    try {
      const role = await prisma.role.update({
        where: { id: Number(id) },
        data: update,
      });
      io.emit("roles_updated", { action: "update", role });
    } catch (err) {
      socket.emit("roles_error", err.message);
    }
  });
  // Delete role
  socket.on("delete_role", async (id) => {
    try {
      await prisma.role.delete({ where: { id: Number(id) } });
      io.emit("roles_updated", { action: "delete", roleId: Number(id) });
    } catch (err) {
      socket.emit("roles_error", err.message);
    }
  });
  // Assign permissions to role
  socket.on("assign_role_permissions", async ({ id, permissions }) => {
    try {
      await prisma.rolePermission.deleteMany({ where: { roleId: Number(id) } });
      for (const permName of permissions) {
        const perm = await prisma.permission.findUnique({
          where: { name: permName },
        });
        if (perm) {
          await prisma.rolePermission.create({
            data: {
              roleId: Number(id),
              permissionId: perm.id,
              tenantId: socketUser.tenantId,
            },
          });
        }
      }
      socket.emit("role_permissions_updated", {
        roleId: Number(id),
        permissions,
      });
    } catch (err) {
      socket.emit("roles_error", err.message);
    }
  });
  // Get all permissions
  socket.on("get_permissions", async () => {
    try {
      const permissions = await prisma.permission.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("permissions_data", permissions);
    } catch (err) {
      socket.emit("roles_error", err.message);
    }
  });
};

module.exports = { registerRolesSocketEvents };
