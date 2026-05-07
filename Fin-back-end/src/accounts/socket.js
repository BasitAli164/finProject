const { generateInvoiceForReservation, generateInvoiceForRestaurantOrder, generateInvoiceForCompleteReservation } = require('./invoice-service');
const jwt = require('jsonwebtoken');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

// Helper: authenticate and attach user to socket
async function authenticateSocket(socket, next) {
  try {
    const cookie = socket.handshake.headers.cookie;
    let token;

    if (cookie) {
      const match = cookie.match(/token=([^;]+)/);
      if (match) {
        token = match[1];
      }
    }
    if (!token) return next(new Error("No token provided"));
    const user = jwt.verify(token, process.env.JWT_SECRET);
    
    // Fetch permissions from DB if not present
    if (!user.permissions) {
      const dbUser = await prisma.user.findUnique({
        where: { id: user.userId },
        include: {
          role: { include: { permissions: { include: { permission: true } } } },
        },
      });
      if (!dbUser || !dbUser.role)
        return next(new Error("User or role not found"));
      user.permissions = dbUser.role.permissions.map(
        (rp) => rp.permission.name
      );
      user.role = dbUser.role.name;
    }
    socket.user = user;
    next();
  } catch (err) {
    next(new Error("Invalid or expired token"));
  }
}

function requireRole(socket, roles = []) {
  if (!socket.user || !roles.includes(socket.user.role)) {
    console.log('requireRole failed:', { user: socket.user, required: roles });
    socket.emit('auth_error', 'Forbidden: insufficient role');
    return false;
  }
  return true;
}
function requirePermissions(socket, permissions = []) {
  if (!socket.user || !permissions.every(p => socket.user.permissions.includes(p))) {
    console.log('requirePermissions failed:', { user: socket.user, required: permissions });
    socket.emit('auth_error', 'Forbidden: insufficient permissions');
    return false;
  }
  return true;
}


const registerAccountsSocketEvents = (socket, io, prisma) => {
  // INVOICES
  socket.on('get_invoices', async (data = {}) => {
    try {
      let where = {};
      if (data.reservationId) where.reservationId = Number(data.reservationId);
      const invoices = await prisma.invoice.findMany({ where });
      socket.emit('invoices_data', invoices);
    } catch (err) {
      socket.emit('invoices_error', err.message);
    }
  });
  socket.on('create_invoice', async (data) => {
    // if (!requireRole(socket, ['Admin', 'Manager'])) return;
    // if (!requirePermissions(socket, ['manage_accounts', 'manage_invoices'])) return;
    try {
      const invoice = await prisma.invoice.create({ data });
      io.emit('invoice_updated', { action: 'create', invoice });
    } catch (err) {
      socket.emit('invoice_error', err.message);
    }
  });
  socket.on('update_invoice', async ({ id, ...update }) => {
    if (!requireRole(socket, ['Admin', 'Manager'])) return;
    if (!requirePermissions(socket, ['manage_accounts', 'manage_invoices'])) return;
    try {
      const invoice = await prisma.invoice.update({ where: { id: Number(id) }, data: update });
      io.emit('invoice_updated', { action: 'update', invoice });
    } catch (err) {
      socket.emit('invoice_error', err.message);
    }
  });
  socket.on('delete_invoice', async (id) => {
    if (!requireRole(socket, ['Admin', 'Manager'])) return;
    if (!requirePermissions(socket, ['manage_accounts', 'manage_invoices'])) return;
    try {
      await prisma.invoice.delete({ where: { id: Number(id) } });
      io.emit('invoice_updated', { action: 'delete', invoiceId: Number(id) });
    } catch (err) {
      socket.emit('invoice_error', err.message);
    }
  });
  socket.on('get_invoice', async (id) => {
    if (!requireRole(socket, ['Admin', 'Manager'])) return;
    if (!requirePermissions(socket, ['manage_accounts', 'manage_invoices'])) return;
    try {
      const invoice = await prisma.invoice.findUnique({ where: { id: Number(id) } });
      socket.emit('invoice_data', invoice);
    } catch (err) {
      socket.emit('invoices_error', err.message);
    }
  });
  // Generate Invoice (Reservation or Restaurant Order)
  socket.on('generate_invoice', async (data) => {
    // if (!requireRole(socket, ['Admin', 'Manager'])) return;
    // if (!requirePermissions(socket, ['manage_accounts', 'manage_invoices'])) return;
    try {
      let invoice;
      if (data.type === 'reservation' && data.reservationId) {
        invoice = await generateInvoiceForReservation(data.reservationId);
      } else if (data.type === 'restaurant' && data.restaurantOrderId) {
        invoice = await generateInvoiceForRestaurantOrder(data.restaurantOrderId);
      }else if (data.type === 'complete') {
        invoice = await generateInvoiceForCompleteReservation(data.reservationId);
      } else {
        throw new Error('Invalid invoice generation request');
      }
      socket.emit('invoice_generated', invoice);
    } catch (err) {
      socket.emit('invoices_error', { message: err.message, stack: err.stack });
    }
  });
  // PAYMENTS
socket.on('get_income_data', async (data) => {
    try {
      const { reservationId } = data || {};
      let where = {};
      if (reservationId) {
        where = { reservationId: Number(reservationId) };
      }
      const payments = await prisma.revenue.findMany({
        where,
        orderBy: { date: 'desc' },
        include: { user: true, reservation: true },
      });
      socket.emit('income_data', payments);
    } catch (err) {
      socket.emit('income_error', err.message);
    }
  });
  socket.on('create_payment', async (data) => {
    if (!requireRole(socket, ['Admin', 'Manager', 'Receptionist'])) return;
    if (!requirePermissions(socket, ['manage_accounts'])) return;
    try {
      const { amount, method, status, reservationId, notes, userId } = data;
      if (!amount || !reservationId || !method) {
        return socket.emit('payments_error', 'amount, method, and reservationId are required');
      }
      console.log("Amount: ",amount)
      const payment = await prisma.revenue.create({
        data: {
          amount: Number(amount), 
          category: 'Room Revenue',
          source: 'reservation',
          description: notes || '',
          createdBy: userId || (socket.user && socket.user.userId) || 1, // fallback
          reservationId: Number(reservationId),
        },
        include: { user: true, reservation: true },
      });
      io.emit('payment_created', payment);
    } catch (err) {
      socket.emit('payments_error', err.message);
    }
  });

  // === EXPENSE CRUD (Regenerated to match INCOME section) ===
  socket.on('get_expenses', async (data = {}) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      let where = { tenantId: user.tenantId };
      if (data.from && data.to) {
        where.date = {
          gte: new Date(data.from),
          lte: new Date(data.to),
        };
      }
      const expenses = await prisma.expense.findMany({
        where,
        orderBy: { date: "desc" },
        include: { user: true },
      });
      socket.emit("expenses_data", expenses);
    } catch (err) {
      socket.emit("expenses_error", err.message);
    }
  });

  socket.on("create_expense", async (data) => {
    try {
      const expense = await prisma.expense.create({ data:{
        ...data,
      } });
      io.emit('expense_updated', { action: 'create', expense });
    } catch (err) {
      socket.emit("expenses_error", err.message);
    }
  });

  socket.on('update_expense', async ({ id, ...update }) => {
    try {
      const expense = await prisma.expense.update({ where: { id: Number(id) }, data: {
        ...update,
        
      } });
      io.emit('expense_updated', { action: 'update', expense });
    } catch (err) {
      socket.emit('expenses_error', err.message);
    }
  });

  socket.on("delete_expense", async (id) => {
    try {
      const deleted = await prisma.expense.delete({ where: { id: Number(id) } });
      io.emit('expense_updated', { action: 'delete', expenseId: Number(id) });
    } catch (err) {
      socket.emit("expenses_error", err.message);
    }
  });

  // === LIABILITY CRUD (Regenerated to match EXPENSE/INCOME section) ===
  socket.on('get_liabilities', async (data = {}) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      let where = { tenantId: user.tenantId };
      if (data.from && data.to) {
        where.date = {
          gte: new Date(data.from),
          lte: new Date(data.to),
        };
      }
      const liabilities = await prisma.liability.findMany({
        where,
        orderBy: { date: "desc" },
        include: { user: true },
      });
      socket.emit("liabilities_data", liabilities);
    } catch (err) {
      socket.emit("liabilities_error", err.message);
    }
  });

  socket.on("create_liability", async (data) => {
    try {
      const liability = await prisma.liability.create({ data });
      io.emit('liability_updated', { action: 'create', liability });
    } catch (err) {
      socket.emit("liabilities_error", err.message);
    }
  });

  socket.on("update_liability", async ({ id, ...update }) => {
    try {
      const liability = await prisma.liability.update({ where: { id: Number(id) }, data: update });
      io.emit('liability_updated', { action: 'update', liability });
    } catch (err) {
      socket.emit("liabilities_error", err.message);
    }
  });

  socket.on("delete_liability", async (id) => {
    try {
      const deleted = await prisma.liability.delete({ where: { id: Number(id) } });
      io.emit('liability_updated', { action: 'delete', liabilityId: Number(id) });
    } catch (err) {
      socket.emit("liabilities_error", err.message);
    }
  });

  // ASSET CRUD
  socket.on('get_assets', async (data = {}) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      let where = { tenantId: user.tenantId };
      if (data.from && data.to) {
        where.date = {
          gte: new Date(data.from),
          lte: new Date(data.to),
        };
      }
      const assets = await prisma.asset.findMany({ orderBy: { date: 'desc' }, where, include: { user: true } });
      socket.emit('assets_data', assets);
    } catch (err) {
      socket.emit("assets_error", err.message);
    }
  });
  socket.on('create_asset', async (data) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      const asset = await prisma.asset.create({
        data: {
          ...data,
          tenantId: user.tenantId,
          createdBy:
            data.createdBy ||
            (socket.user && (socket.user.userId || socket.user.id)),
        },
      });
      io.emit("asset_updated", { action: "create", asset });
    } catch (err) {
      socket.emit("assets_error", err.message);
    }
  });
  socket.on('update_asset', async ({ id, ...update }) => {
    try {
      const asset = await prisma.asset.update({
        where: { id: Number(id) },
        data: update,
      });
      io.emit("asset_updated", { action: "update", asset });
    } catch (err) {
      socket.emit("assets_error", err.message);
    }
  });
  socket.on('delete_asset', async (id) => {
    try {
      await prisma.asset.delete({ where: { id: Number(id) } });
      io.emit("asset_updated", { action: "delete", assetId: Number(id) });
    } catch (err) {
      socket.emit("assets_error", err.message);
    }
  });

  // OWNER EQUITY CRUD
  socket.on('get_owner_equities', async (data = {}) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      let where = { tenantId: user.tenantId };
      if (data.from && data.to) {
        where.date = {
          gte: new Date(data.from),
          lte: new Date(data.to),
        };
      }
      const equities = await prisma.ownerEquity.findMany({ orderBy: { date: 'desc' }, where, include: { user: true } });
      socket.emit('owner_equities_data', equities);
    } catch (err) {
      socket.emit("owner_equities_error", err.message);
    }
  });
  socket.on('create_owner_equity', async (data) => {
    try {
      const equity = await prisma.ownerEquity.create({ data });
      console.log('New Owner Equity created:', equity);
      io.emit('owner_equity_updated', { action: 'create', equity });
    } catch (err) {
      socket.emit("owner_equities_error", err.message);
    }
  });
  socket.on('update_owner_equity', async ({ id, ...update }) => {
    try {
      const equity = await prisma.ownerEquity.update({ where: { id: Number(id) }, data: update });
      io.emit('owner_equity_updated', { action: 'update', equity });
    } catch (err) {
      socket.emit("owner_equities_error", err.message);
    }
  });
  socket.on('delete_owner_equity', async (id) => {
    try {
      await prisma.ownerEquity.delete({ where: { id: Number(id) } });
      io.emit("owner_equity_updated", {
        action: "delete",
        equityId: Number(id),
      });
    } catch (err) {
      socket.emit("owner_equities_error", err.message);
    }
  });

  // CATEGORY CRUD (dynamic)
  socket.on('get_categories', async (type) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      const where = type
        ? { type, tenantId: user.tenantId }
        : { tenantId: user.tenantId };
      const categories = await prisma.category.findMany({ where });
      socket.emit("categories_data", categories);
    } catch (err) {
      socket.emit("categories_error", err.message);
    }
  });
  socket.on('create_category', async (data) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      const category = await prisma.category.create({
        ...data,
        tenantId: user.tenantId,
      });
      io.emit("category_updated", { action: "create", category });
    } catch (err) {
      socket.emit("categories_error", err.message);
    }
  });

  // PAYMENT METHOD CRUD (dynamic)
  socket.on('get_payment_methods', async () => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      const methods = await prisma.paymentMethod.findMany({
        where: { tenantId: user.tenantId },
      });
      socket.emit("payment_methods_data", methods);
    } catch (err) {
      socket.emit("payment_methods_error", err.message);
    }
  });
  socket.on('create_payment_method', async (data) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers &&
          socket.handshake.headers.authorization &&
          socket.handshake.headers.authorization.split(" ")[1]);
      const user = jwt.verify(token, process.env.JWT_SECRET);
      const method = await prisma.paymentMethod.create({
        data,
        tenantId: user.tenantId,
      });
      io.emit("payment_method_updated", { action: "create", method });
    } catch (err) {
      socket.emit("payment_methods_error", err.message);
    }
  });

  // ENHANCED DASHBOARD STATS (Balance Sheet logic)
  socket.on('get_accounts_dashboard_stats', async () => {
    try {
      const totalRevenue = await prisma.revenue.aggregate({ _sum: { amount: true } });
      const totalExpenses = await prisma.expense.aggregate({ _sum: { amount: true } });
      const totalLiabilities = await prisma.liability.aggregate({ _sum: { amount: true } });
      const totalAssets = await prisma.asset.aggregate({ _sum: { value: true } });
      const totalOwnerEquity = await prisma.ownerEquity.aggregate({ _sum: { amount: true } });
      // Net profit = Revenue - Expenses
      const netProfit = (totalRevenue._sum.amount || 0) - (totalExpenses._sum.amount || 0);
      const pendingPayments = await prisma.reservation.aggregate({
        _sum: { total: true },
        where: { paymentStatus: { not: 'paid' } },
      });
      io.emit('dashboard_stats_data', {
        totalRevenue: totalRevenue._sum.amount || 0,
        totalExpenses: totalExpenses._sum.amount || 0,
        totalLiabilities: totalLiabilities._sum.amount || 0,
        totalAssets: totalAssets._sum.value || 0,
        totalOwnerEquity: totalOwnerEquity._sum.amount || 0,
        netProfit,
        pendingPayments: 0, // No hotel reservations
        pendingInvoices: 0, // No hotel invoices
      });
    } catch (err) {
      socket.emit('dashboard_stats_error', err.message);
      console.log('Error in get_accounts_dashboard_stats:', err);
    }
  });

  // GENERAL INCOME CRUD (not tied to reservation)
  socket.on('create_income', async (data) => {
    try {
      const income = await prisma.revenue.create({
        data: {
          ...data,
          createdBy: data.createdBy || (socket.user && (socket.user.userId || socket.user.id)),
          source: data.category === 'Room Booking' ? 'reservation' : data.category === 'Restaurant' ? 'restaurant' : 'other',
        }
      });
      io.emit('income_updated', { action: 'create', income });
    } catch (err) {
      socket.emit('income_error', err.message);
    }
  });

  // Add update_income handler
  socket.on('update_income', async ({ id, ...update }) => {
    try {
      const income = await prisma.revenue.update({ where: { id: Number(id) }, data: {
        ...update,
        source: update.category === 'Room Booking' ? 'reservation' : update.category === 'Restaurant' ? 'restaurant' : 'other',
      } });
      io.emit('income_updated', { action: 'update', income });
    } catch (err) {
      socket.emit('income_error', err.message);
    }
  });

  // Add delete_income handler
  socket.on('delete_income', async (id) => {
    try {
      await prisma.revenue.delete({ where: { id: Number(id) } });
      io.emit('income_updated', { action: 'delete', incomeId: Number(id) });
    } catch (err) {
      socket.emit('income_error', err.message);
    }
  });
};

// To use: io.use(authenticateSocket) before connection event in app.js
module.exports = { registerAccountsSocketEvents, authenticateSocket }; 