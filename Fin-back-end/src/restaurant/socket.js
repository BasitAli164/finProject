const jwt = require("jsonwebtoken");
const monthsNames = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const registerRestaurantSocketEvents = (socket, io, prisma) => {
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
  // RESTAURANT ORDERS
  socket.on("get_restaurant_orders", async () => {
    const orders = await prisma.restaurantOrder.findMany({
      include: { guest: true, table: true },
      orderBy: { createdAt: "desc" },
      where: { tenantId: socketUser.tenantId },
    });
    socket.emit("restaurant_orders_data", orders);
  });
  socket.on("create_restaurant_order", async (data) => {
    try {
      console.log("create_restaurant_order data:", data);
      const order = await prisma.restaurantOrder.create({
        data: {
          ...data,
          items: JSON.stringify(data.items),
          tenantId: socketUser.tenantId,
        },
      });
      io.emit("restaurant_order_updated", { action: "create", order });
    } catch (err) {
      console.log("create_restaurant_order error:", err);
      socket.emit("restaurant_order_error", err.message);
    }
  });
  socket.on("update_restaurant_order", async ({ id, ...update }) => {
    try {
      if (update.items) update.items = JSON.stringify(update.items);
      const order = await prisma.restaurantOrder.update({
        where: { id: Number(id) },
        data: update,
      });
      io.emit("restaurant_order_updated", { action: "update", order });
    } catch (err) {
      socket.emit("restaurant_order_error", err.message);
    }
  });
  socket.on("delete_restaurant_order", async (id) => {
    try {
      await prisma.restaurantOrder.delete({ where: { id: Number(id) } });
      io.emit("restaurant_order_updated", {
        action: "delete",
        orderId: Number(id),
      });
    } catch (err) {
      socket.emit("restaurant_order_error", err.message);
    }
  });

  // MENU
  socket.on("get_menu", async () => {
    const menu = await prisma.menuItem.findMany({
      where: { tenantId: socketUser.tenantId },
    });
    socket.emit("menu_data", menu);
  });
  socket.on("create_menu_item", async (data) => {
    try {
      const item = await prisma.menuItem.create({
        ...data,
        tenantId: socketUser.tenantId,
      });
      io.emit("menu_updated", { action: "create", item });
    } catch (err) {
      socket.emit("menu_error", err.message);
    }
  });
  socket.on("update_menu_item", async ({ id, ...update }) => {
    try {
      const item = await prisma.menuItem.update({
        where: { id: Number(id) },
        data: update,
      });
      io.emit("menu_updated", { action: "update", item });
    } catch (err) {
      socket.emit("menu_error", err.message);
    }
  });
  socket.on("delete_menu_item", async (id) => {
    try {
      await prisma.menuItem.delete({ where: { id: Number(id) } });
      io.emit("menu_updated", { action: "delete", itemId: Number(id) });
    } catch (err) {
      socket.emit("menu_error", err.message);
    }
  });

  // TABLES
  socket.on("get_tables", async () => {
    const tables = await prisma.restaurantTable.findMany({
      include: {
        orders: {
          where: { status: { not: "Completed" } },
          orderBy: { createdAt: "desc" },
          take: 1,
        },
      },
      where: { tenantId: socketUser.tenantId },
    });
    socket.emit("tables_data", tables);
  });
  socket.on("create_table", async (data) => {
    try {
      const table = await prisma.restaurantTable.create({
        ...data,
        tenantId: socketUser.tenantId,
      });
      io.emit("table_updated", { action: "create", table });
    } catch (err) {
      socket.emit("table_error", err.message);
    }
  });
  socket.on("update_table", async ({ id, ...update }) => {
    try {
      const table = await prisma.restaurantTable.update({
        where: { id: Number(id) },
        data: update,
      });
      io.emit("table_updated", { action: "update", table });
    } catch (err) {
      socket.emit("table_error", err.message);
    }
  });
  socket.on("delete_table", async (id) => {
    try {
      await prisma.restaurantTable.delete({ where: { id: Number(id) } });
      io.emit("table_updated", { action: "delete", tableId: Number(id) });
    } catch (err) {
      socket.emit("table_error", err.message);
    }
  });

  socket.on("get_charts_data", async () => {
    try {
      const mealTimeSales = [];
      const salesByCategory = await prisma.restaurantOrder.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      const monthlySales = await prisma.restaurantOrder.groupBy({
        by: ["createdAt"],
        _sum: { total: true },
        where: { tenantId: socketUser.tenantId },
      });

      let data = [];
      mealTimeSales.forEach((m) => {
        data.push({
          mealTime: m.mealTime,
        });
      });

      let categoryData = [];
      // salesByCategory.forEach(s => {
      //   categoryData.push({
      //     [s.category]: s._sum.total,
      //   });
      // });

      let monthlyData = [];
      for (let i = 0; i < 12; i++) {
        monthlyData.push({
          month: monthsNames[i],
          sales: monthlySales.reduce(
            (sum, m) => sum + (m.createdAt.getMonth() === i ? m._sum.total : 0),
            0
          ),
        });
      }
      io.emit("charts_data", {
        mealTimeSales: data,
        salesByCategory: categoryData,
        monthlySales: monthlyData,
      });
    } catch (err) {
      socket.emit("charts_error", err.message);
      console.error("[SOCKET] charts_error (get_charts_data):", err);
    }
  });
};

module.exports = { registerRestaurantSocketEvents };
