// Notification service for centralized notification creation

async function createNotification(prisma, userId, type, message) {
  return prisma.notification.create({
    data: {
      userId,
      type,
      message,
    },
  });
}

// Fetch notifications for a user, optionally only unread
async function getNotifications(prisma, { unreadOnly = false } = {}) {
  return prisma.notification.findMany({
    where: {
      
      ...(unreadOnly ? { read: false } : {}),
    },
    orderBy: { createdAt: 'desc' },
  });
}

// Mark a notification as read
async function markNotificationRead(prisma, notificationId) {
  return prisma.notification.update({
    where: { id: notificationId },
    data: { read: true },
  });
}

module.exports = { createNotification, getNotifications, markNotificationRead }; 