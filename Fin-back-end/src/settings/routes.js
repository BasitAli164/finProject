const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../auth/middleware');
const { OTAService } = require('../shared/ota');
const { createNotification, getNotifications, markNotificationRead } = require('../shared/notification');

router.get('/', async (req, res) => {
  // Example: return settings
  const settings = await prisma.setting.findFirst();
  res.send(settings);
});

// Get OTA integration settings
router.get('/ota', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const otaSetting = await prisma.setting.findUnique({ where: { key: 'ota_integrations' } });
  res.send(otaSetting ? otaSetting.value : { enabled: false, platforms: {} });
});

// Update OTA integration settings (enable/disable, add/update/remove API keys)
router.post('/ota', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  const { enabled, platforms } = req.body;
  if (typeof enabled !== 'boolean' || typeof platforms !== 'object') {
    return res.status(400).send({ error: 'Invalid payload' });
  }
  const value = { enabled, platforms };
  const updated = await prisma.setting.upsert({
    where: { key: 'ota_integrations' },
    update: { value },
    create: { key: 'ota_integrations', value },
  });
  res.send(updated.value);
});

// OTA webhook endpoint (for OTA platforms to notify us of changes)
router.post('/ota/webhook/:platform', async (req, res) => {
  const platform = req.params.platform;
  // Get OTA settings from DB
  const otaSetting = await prisma.setting.findUnique({ where: { key: 'ota_integrations' } });
  if (!otaSetting || !otaSetting.value?.enabled) {
    return res.status(400).send({ error: 'OTA integration not enabled' });
  }
  // Callback to process OTA event and update reservation
  const onOTAEvent = async (eventPayload, config) => {
    console.log(`[OTA EVENT][${platform}]`, eventPayload);
    // Handle new booking event
    if (eventPayload.type === 'new_booking') {
      // Parse guest, room, and reservation details from eventPayload
      const { guest, room, checkIn, checkOut, total, adults, children, specialRequests } = eventPayload;
      // Find or create guest
      let dbGuest = await prisma.guest.findFirst({
        where: { email: guest.email },
      });
      if (!dbGuest) {
        dbGuest = await prisma.guest.create({
          data: {
            firstName: guest.firstName || guest.name || '',
            lastName: guest.lastName || '',
            email: guest.email,
            phone: guest.phone,
            source: platform,
          },
        });
      }
      // Find available room by number or id
      let dbRoom = null;
      if (room && room.number) {
        dbRoom = await prisma.room.findFirst({ where: { number: room.number } });
      } else if (room && room.id) {
        dbRoom = await prisma.room.findUnique({ where: { id: room.id } });
      }
      if (!dbRoom) {
        throw new Error('Room not found for OTA reservation');
      }
      // Find a receptionist user to assign as creator
      const receptionistRole = await prisma.role.findUnique({ where: { name: 'Receptionist' } });
      const receptionists = await prisma.user.findMany({ where: { roleId: receptionistRole.id } });
      const assignedUser = receptionists[0];
      if (!assignedUser) throw new Error('No receptionist user found');
      // Create reservation
      const reservation = await prisma.reservation.create({
        data: {
          guestId: dbGuest.id,
          roomId: dbRoom.id,
          userId: assignedUser.id,
          checkIn: new Date(checkIn),
          checkOut: new Date(checkOut),
          status: 'confirmed',
          total: total || 0,
          adults: adults || 1,
          children: children || 0,
          specialRequests: specialRequests || '',
          source: platform,
        },
        include: { guest: true, room: true, user: true },
      });
      // Create notification for all receptionists
      for (const user of receptionists) {
        const notif = await createNotification(prisma, user.id, 'ota_reservation', `New reservation from ${platform}: ${dbGuest.firstName} ${dbGuest.lastName} in room ${dbRoom.number}`);
        // Emit real-time notification to the user
        const io = req.app.get('io');
        if (io) {
          io.to(`user_${user.id}`).emit('notification', notif);
        }
      }
      // Emit real-time event to frontend
      const io = req.app.get('io');
      if (io) {
        io.emit('ota_event', { platform, event: eventPayload, reservation });
      }
    }
    // Handle reservation cancellation
    else if (eventPayload.type === 'cancel') {
      // Find reservation by OTA reference (assume eventPayload.reservationId or guest+room+date)
      let reservation = null;
      if (eventPayload.reservationId) {
        reservation = await prisma.reservation.findUnique({ where: { id: eventPayload.reservationId } });
      } else if (eventPayload.guest && eventPayload.room && eventPayload.checkIn) {
        // Fallback: match by guest email, room number, and checkIn
        const guest = await prisma.guest.findFirst({ where: { email: eventPayload.guest.email } });
        const room = await prisma.room.findFirst({ where: { number: eventPayload.room.number } });
        if (guest && room) {
          reservation = await prisma.reservation.findFirst({
            where: {
              guestId: guest.id,
              roomId: room.id,
              checkIn: new Date(eventPayload.checkIn),
            },
          });
        }
      }
      if (reservation) {
        await prisma.reservation.update({
          where: { id: reservation.id },
          data: { status: 'cancelled' },
        });
        // Notify all receptionists
        const receptionistRole = await prisma.role.findUnique({ where: { name: 'Receptionist' } });
        const receptionists = await prisma.user.findMany({ where: { roleId: receptionistRole.id } });
        for (const user of receptionists) {
          const notif = await createNotification(prisma, user.id, 'ota_reservation', `Reservation cancelled from ${platform}: Room ${eventPayload.room?.number || ''}`);
          const io = req.app.get('io');
          if (io) {
            io.to(`user_${user.id}`).emit('notification', notif);
          }
        }
        // Emit real-time event
        const io = req.app.get('io');
        if (io) {
          io.emit('ota_event', { platform, event: eventPayload, reservation });
        }
      }
    }
    // Handle reservation update
    else if (eventPayload.type === 'update') {
      // Find reservation by OTA reference (assume eventPayload.reservationId or guest+room+date)
      let reservation = null;
      if (eventPayload.reservationId) {
        reservation = await prisma.reservation.findUnique({ where: { id: eventPayload.reservationId } });
      } else if (eventPayload.guest && eventPayload.room && eventPayload.checkIn) {
        const guest = await prisma.guest.findFirst({ where: { email: eventPayload.guest.email } });
        const room = await prisma.room.findFirst({ where: { number: eventPayload.room.number } });
        if (guest && room) {
          reservation = await prisma.reservation.findFirst({
            where: {
              guestId: guest.id,
              roomId: room.id,
              checkIn: new Date(eventPayload.checkIn),
            },
          });
        }
      }
      if (reservation) {
        // Update reservation fields if provided
        const updateData = {};
        if (eventPayload.checkOut) updateData.checkOut = new Date(eventPayload.checkOut);
        if (eventPayload.status) updateData.status = eventPayload.status;
        if (eventPayload.total) updateData.total = eventPayload.total;
        if (eventPayload.adults) updateData.adults = eventPayload.adults;
        if (eventPayload.children) updateData.children = eventPayload.children;
        if (eventPayload.specialRequests) updateData.specialRequests = eventPayload.specialRequests;
        await prisma.reservation.update({
          where: { id: reservation.id },
          data: updateData,
        });
        // Notify all receptionists
        const receptionistRole = await prisma.role.findUnique({ where: { name: 'Receptionist' } });
        const receptionists = await prisma.user.findMany({ where: { roleId: receptionistRole.id } });
        for (const user of receptionists) {
          const notif = await createNotification(prisma, user.id, 'ota_reservation', `Reservation updated from ${platform}: Room ${eventPayload.room?.number || ''}`);
          const io = req.app.get('io');
          if (io) {
            io.to(`user_${user.id}`).emit('notification', notif);
          }
        }
        // Emit real-time event
        const io = req.app.get('io');
        if (io) {
          io.emit('ota_event', { platform, event: eventPayload, reservation });
        }
      }
    }
  };
  const otaService = new OTAService(otaSetting.value, onOTAEvent);
  const adapter = otaService.getAdapter(platform);
  if (!adapter) {
    return res.status(404).send({ error: 'OTA platform not configured' });
  }
  try {
    // Pass the event payload to the adapter
    await adapter.syncFromOTA(req.body);
    res.send({ status: 'ok' });
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Fetch notifications for the current user
router.get('/notifications', authenticateToken, async (req, res) => {
  try {
    const notifications = await getNotifications(prisma, req.user.userId, { unreadOnly: req.query.unread === 'true' });
    res.send(notifications);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Mark a notification as read
router.post('/notifications/:id/read', authenticateToken, async (req, res) => {
  try {
    const notification = await markNotificationRead(prisma, Number(req.params.id));
    res.send(notification);
  } catch (err) {
    res.status(500).send({ error: err.message });
  }
});

// Example: create a notification on a settings update event
router.post('/settings/update', authenticateToken, authorizeRoles('Admin'), async (req, res) => {
  // ... perform settings update logic ...
  const notif = await createNotification(prisma, req.user.userId, 'system', 'Settings were updated.');
  const io = req.app.get('io');
  if (io) {
    io.to(`user_${req.user.userId}`).emit('notification', notif);
  }
  res.send({ status: 'Settings updated and notification sent.' });
});

// Add more endpoints as needed, following the same pattern

module.exports = router; 