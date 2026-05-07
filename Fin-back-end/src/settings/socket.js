const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const {
  createNotification,
  getNotifications,
  markNotificationRead,
} = require("../shared/notification");
const jwt = require("jsonwebtoken");

const registerSettingsSocketEvents = (socket, io) => {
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
  // Get settings
  socket.on("get_settings", async () => {
    try {
      const settings = await prisma.setting.findFirst({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("settings_data", settings);
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });
  // Update settings
  socket.on("update_settings", async (key, data) => {
    try {
      delete data.id;
      const settings = await prisma.setting.update({ where: { key }, data });
      io.emit("settings_updated", settings);
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });
  // OTA integration settings
  socket.on("get_ota_settings", async () => {
    try {
      const otaSetting = await prisma.setting.findUnique({
        where: { key: "ota_integrations", tenantId: socketUser.tenantId },
      });
      socket.emit(
        "ota_settings_data",
        otaSetting ? otaSetting.value : { enabled: false }
      );
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });
  socket.on("update_ota_settings", async (data) => {
    try {
      const updated = await prisma.setting.upsert({
        where: { key: "ota_integrations" },
        update: { value: data },
        create: { key: "ota_integrations", value: data },
      });
      io.emit("ota_settings_updated", updated.value);
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });

  socket.on("get_ota_platform_settings", async () => {
    try {
      const otaSetting = await prisma.oTASettings.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("ota_platform_settings_data", otaSetting);
    } catch (err) {
      socket.emit("settings_error", err.message);
      console.log(err);
    }
  });
  socket.on("update_ota_platform_settings", async (platform, data) => {
    try {
      const updated = await prisma.oTASettings.update({
        where: { id: platform },
        data,
      });
      io.emit("ota_platform_settings_updated", updated.value);
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });
  // Notifications
  socket.on("get_notifications", async () => {
    try {
      const notifications = await getNotifications(prisma);
      socket.emit("notifications_data", notifications);
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });
  socket.on("mark_notification_read", async (id) => {
    try {
      const notification = await markNotificationRead(prisma, Number(id));
      socket.emit("notification_read", notification);
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });

  // Billing settings
  socket.on("get_billing_settings", async () => {
    try {
      let billingSetting = await prisma.billingSettings.findFirst({
        where: { tenantId: socketUser.tenantId },
      });

      if (!billingSetting) {
        // Return default billing settings if none exist
        billingSetting = {
          acceptedPaymentMethods: JSON.stringify([]),
          taxRate: 0,
          additionalFees: JSON.stringify([]),
          invoicePrefix: "",
          invoiceFooter: "",
          currency: "PKR",
        };
      }

      socket.emit("billing_settings_data", billingSetting);
    } catch (err) {
      socket.emit("settings_error", err.message);
    }
  });
  socket.on("update_billing_settings", async (data) => {
    try {
      // Ensure required fields have defaults
      const completeData = {
        acceptedPaymentMethods:
          data.acceptedPaymentMethods || JSON.stringify([]),
        taxRate: data.taxRate || 0,
        additionalFees: data.additionalFees || JSON.stringify([]),
        invoicePrefix: data.invoicePrefix || "",
        invoiceFooter: data.invoiceFooter || "",
        currency: data.currency || "PKR",
      };

      const billing_settings = await prisma.billingSettings.findFirst({
        where: { tenantId: socketUser.tenantId },
      });
      if (!billing_settings) {
        await prisma.billingSettings.create({
          data: {
            ...completeData,
            tenantId: socketUser.tenantId,
          },
        });
      } else {
        await prisma.billingSettings.update({
          where: { id: billing_settings.id },
          data: completeData,
        });
      }

      io.emit("billing_settings_updated", completeData);
    } catch (err) {
      socket.emit("settings_error", err.message);
      console.log(err);
    }
  });
  socket.on("check_subscription", async () => {
    try {
      const subscription = await prisma.subscription.findFirst({
        where: {
          isActive: true,
          tenantId: socketUser.tenantId,
        },
      });
      if (!subscription) {
        socket.emit("subscription_error", "No active subscription found");
        return;
      }
      if (subscription.endDate && new Date() >= subscription.endDate) {
        socket.emit("subscription_expired", subscription);
        return;
      }
      if (subscription.startDate && new Date() - subscription.startDate <= 7) {
        createNotification(
          prisma,
          1,
          "subscription",
          `Your ${subscription.type} is about to expire in ${Math.ceil(
            (subscription.endDate - new Date()) / 86400000
          )} days`
        );
      }
      socket.emit("subscription_active", subscription);
    } catch (err) {
      socket.emit("settings_error", err.message);
      console.log(err);
    }
  });

  socket.on("create_subscription", async (data) => {
    try {
      const activeSubscription = await prisma.subscription.findMany({
        where: {
          isActive: true,
          tenantId: socketUser.tenantId,
        },
      });
      if (activeSubscription.length > 0) {
        activeSubscription.forEach(async (sub) => {
          await prisma.subscription.update({
            where: { id: sub.id },
            data: { isActive: false },
          });
        });
      }
      const subscription = await prisma.subscription.create({
        data: {
          tenantId: socketUser.tenantId,
          type: data.type,
          startDate: data.startDate,
          endDate: data.endDate,
        },
      });
      createNotification(
        prisma,
        1,
        "subscription",
        `You have successfully activated a ${subscription.type}.`
      );
      io.emit("subscription_created", subscription);
    } catch (err) {
      socket.emit("settings_error", err.message);
      console.log(err);
    }
  });
};

module.exports = { registerSettingsSocketEvents };
