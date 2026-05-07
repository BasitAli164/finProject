const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const bcrypt = require('bcryptjs');

async function seedRoomTypes(tenantId) {
  const types = [
    {
      name: 'Single',
      description: 'Single room with one bed',
      rate: 50,
      features: JSON.stringify(['WiFi', 'TV', 'Air Conditioning']),
      tenantId: tenantId
    },
    {
      name: 'Double',
      description: 'Double room with two beds',
      rate: 80,
      features: JSON.stringify(['WiFi', 'TV', 'Air Conditioning', 'Mini Bar']),
      tenantId: tenantId
    },
    {
      name: 'Suite',
      description: 'Luxury suite with living area',
      rate: 150,
      features: JSON.stringify(['WiFi', 'TV', 'Air Conditioning', 'Mini Bar', 'Jacuzzi']),
      tenantId: tenantId
    }
  ];
  for (const type of types) {
    await prisma.roomType.create({
      data: type,
    });
  }
}

//Seed OTA platforms
async function seedOtaPlatforms(tenantId) {
  const platforms = [
    { enabled: false, name: 'Booking.com', apiKey: 'BOOKING_API_KEY', hotelId: 'HOTEL_ID', tenantId: tenantId },
    { enabled: false, name: 'Hotels.com', apiKey: 'HOTELS_API_KEY', hotelId: 'HOTEL_ID', tenantId: tenantId },
    { enabled: false, name: 'Agoda', apiKey: 'AGODA_API_KEY', hotelId: 'HOTEL_ID', tenantId: tenantId },
  ];
  for (const platform of platforms) {
    await prisma.oTASettings.upsert({
      where: { name: platform.name, tenantId: tenantId },
      update: {},
      create: platform,
    });
  }
  console.log('Seeded OTA platforms!');
}

async function seedUsers() {
  const adminRole = await prisma.role.findUnique({ where: { name: 'Admin' } });
  const managerRole = await prisma.role.findUnique({ where: { name: 'Manager' } });
  const receptionistRole = await prisma.role.findUnique({ where: { name: 'Receptionist' } });
  const housekeepingRole = await prisma.role.findUnique({ where: { name: 'Housekeeping' } });
  const restaurantStaffRole = await prisma.role.findUnique({ where: { name: 'RestaurantStaff' } });
  const password = await bcrypt.hash('password', 10);
  const users = [ 
    { email: 'admin@hotel.com', password: password, role: {connect: {id: adminRole.id}} , name: 'Admin' },
    { email: 'manager@hotel.com', password: password, role: {connect: {id: managerRole.id}} , name: 'Manager' },
    { email: 'receptionist@hotel.com', password: password, role: {connect: {id: receptionistRole.id}} , name: 'Receptionist' },
    { email: 'housekeeping@hotel.com', password: password, role: {connect: {id: housekeepingRole.id}} , name: 'Housekeeping' },
    { email: 'restaurant@hotel.com', password: password, role: {connect: {id: restaurantStaffRole.id}} , name: 'RestaurantStaff' },
  ];
  for (const user of users) {
    await prisma.user.upsert({
      where: { email: user.email },
      update: {},
      create: user,
    });
  }
  console.log('Seeded users!');
}

async function seedRoles(tenantId) {
  // Define resources and actions for granular permissions
  const resources = [
    'users', 'roles', 'guests', 'rooms', 'reservations', 'housekeeping', 'restaurant', 'accounts', 'invoices', 'reports', 'settings'
  ];
  const actions = ['view', 'edit', 'delete','add','export'];
  const permissions = [
    ...resources.flatMap(resource => actions.map(action => `${action}_${resource}`)),
    // Add any special permissions if needed
    'manage_users',
    'manage_roles',
    'manage_settings',
  ];

  // Create permissions
  const permissionRecords = [];
for (const name of permissions) {
  const record = await prisma.permission.create({
    data: { name, tenantId: tenantId },
  });
  permissionRecords.push(record);
}
  // Define roles and their permissions
  const roles = [
    {
      name: 'Admin',
      permissions: permissions, // All permissions
    },
    {
      name: 'Manager',
      permissions: [
        // Managers can view/edit/delete most things except users/roles/settings
        ...permissions.filter(p =>
          !p.startsWith('manage_users') &&
          !p.startsWith('manage_roles') &&
          !p.startsWith('manage_settings') &&
          !p.startsWith('delete_users') &&
          !p.startsWith('delete_roles') &&
          !p.startsWith('edit_users') &&
          !p.startsWith('edit_roles')
        ),
        'view_users',
        'view_roles',
        'view_settings',
      ],
    },
    {
      name: 'Receptionist',
      permissions: [
        'view_guests', 'edit_guests', 'view_rooms', 'edit_rooms', 'view_reservations', 'edit_reservations',
        'view_housekeeping', 'view_accounts', 'view_invoices', 'view_reports',
        'view_restaurant',
      ],
    },
    {
      name: 'Housekeeping',
      permissions: [
        'view_housekeeping', 'edit_housekeeping',
      ],
    },
    {
      name: 'RestaurantStaff',
      permissions: [
        'view_restaurant', 'edit_restaurant',
      ],
    },
  ];

  // Create roles and assign permissions
  for (const role of roles) {
    const roleRecord = await prisma.role.create({
      data: { name: role.name, tenantId: tenantId },
    });
    for (const permName of role.permissions) {
      const perm = permissionRecords.find(p => p.name === permName);
      if (!perm) continue;
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId: roleRecord.id,
            permissionId: perm.id,
          },
          tenantId: tenantId
        },
        update: {},
        create: {
          roleId: roleRecord.id,
          permissionId: perm.id,
          tenantId: tenantId
        },
      });
    }
  }
  console.log('Seeded permissions!');
}

async function createFreeTrial(tenantId) {
  const trial = await prisma.subscription.create({
    data: {
      tenantId: tenantId,
      type: 'Free Trial',
      isActive: true,
      startDate: new Date(),
      endDate: new Date(new Date().setMonth(new Date().getMonth() + 6)),
    }
  });
  console.log('Created free trial subscription:', trial);
}

async function main(tenantId, planType) {
  await seedRoles(tenantId);
  // await seedUsers();
  if (planType === 'trial') {
    await createFreeTrial();
  }
  await seedRoomTypes(tenantId);
  // await seedOtaPlatforms(tenantId);
  console.log('Seeding complete!');
}

// main()
//   .catch(e => {
//     console.error(e);
//     process.exit(1);
//   })
//   .finally(async () => {
//     await prisma.$disconnect();
//   });

module.exports = {
  main
}