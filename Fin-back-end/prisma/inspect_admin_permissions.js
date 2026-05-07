const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function inspectAndFixAdminPermissions() {
  // Find the admin role
  const adminRole = await prisma.role.findUnique({
    where: { name: 'Admin' },
    include: { permissions: { include: { permission: true } } },
  });
  if (!adminRole) {
    console.error('No Admin role found!');
    process.exit(1);
  }

  // Print current admin role permissions
  const currentPerms = adminRole.permissions.map(rp => rp.permission.name);
  console.log('Current Admin role permissions:', currentPerms);

  // Find all permissions in the system
  const allPermissions = await prisma.permission.findMany();
  const allPermissionNames = allPermissions.map(p => p.name);

  // Check if admin is missing any permissions
  const missing = allPermissionNames.filter(p => !currentPerms.includes(p));
  if (missing.length === 0) {
    console.log('Admin already has all permissions.');
  } else {
    console.log('Admin is missing these permissions:', missing);
    // Assign missing permissions to admin role
    for (const permName of missing) {
      const perm = allPermissions.find(p => p.name === permName);
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: adminRole.id,
            permissionId: perm.id,
          },
        },
        update: {},
        create: { 
          roleId: adminRole.id,
          permissionId: perm.id,
        },
      });
    }
    console.log('Added missing permissions to Admin role.');
  }

  // Print all admin users and their permissions
  const adminUsers = await prisma.user.findMany({
    where: { roleId: adminRole.id },
    include: {
      role: { include: { permissions: { include: { permission: true } } } },
    },
  });
  for (const user of adminUsers) {
    const perms = user.role.permissions.map(rp => rp.permission.name);
    console.log(`Admin user: ${user.email}, permissions:`, perms);
  }

  await prisma.$disconnect();
}

inspectAndFixAdminPermissions().catch(e => {
  console.error(e);
  process.exit(1);
}); 