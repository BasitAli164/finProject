const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const express = require('express');
const router = express.Router();
const { authenticateToken, authorizeRoles } = require('../auth/middleware');

// Monthly financial report
router.get('/financial/monthly', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  try {
    const { from, to } = req.query;
    const fromDate = new Date(from);
    const toDate = new Date(to);
    const revenueData = await prisma.revenue.groupBy({
      by: ['category'],
      _sum: { amount: true },
      where: { date: { gte: fromDate, lte: toDate } },
    });
    const lastYearFromDate = new Date(fromDate);
    lastYearFromDate.setFullYear(lastYearFromDate.getFullYear() - 1);
    const lastYearToDate = new Date(toDate);
    lastYearToDate.setFullYear(lastYearToDate.getFullYear() - 1);
    const lastYearRevenue = await prisma.revenue.groupBy({
      by: ['category'],
      _sum: { amount: true },
      where: { date: { gte: lastYearFromDate, lte: lastYearToDate } },
    });
    const totalRevenue = revenueData.reduce((sum, item) => sum + (item._sum.amount || 0), 0);
    const formattedRevenue = revenueData.map(item => {
      const lastYearItem = lastYearRevenue.find(ly => ly.category === item.category);
      const lastYearAmount = lastYearItem?._sum.amount || 0;
      const currentAmount = item._sum.amount || 0;
      const change = lastYearAmount ? ((currentAmount - lastYearAmount) / lastYearAmount) * 100 : 0;
      return {
        category: item.category,
        amount: currentAmount,
        percentage: totalRevenue ? (currentAmount / totalRevenue) * 100 : 0,
        change: Math.round(change * 10) / 10,
      };
    });
    res.send(formattedRevenue);
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch monthly financials', details: err.message });
  }
});

// Expense breakdown
router.get('/financial/expenses', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  try {
    const { from, to } = req.query;
    const fromDate = new Date(from);
    const toDate = new Date(to);
    const expenseData = await prisma.expense.groupBy({
      by: ['category'],
      _sum: { amount: true },
      where: { date: { gte: fromDate, lte: toDate } },
    });
    const lastYearFromDate = new Date(fromDate);
    lastYearFromDate.setFullYear(lastYearFromDate.getFullYear() - 1);
    const lastYearToDate = new Date(toDate);
    lastYearToDate.setFullYear(lastYearToDate.getFullYear() - 1);
    const lastYearExpenses = await prisma.expense.groupBy({
      by: ['category'],
      _sum: { amount: true },
      where: { date: { gte: lastYearFromDate, lte: lastYearToDate } },
    });
    const totalExpenses = expenseData.reduce((sum, item) => sum + (item._sum.amount || 0), 0);
    const formattedExpenses = expenseData.map(item => {
      const lastYearItem = lastYearExpenses.find(ly => ly.category === item.category);
      const lastYearAmount = lastYearItem?._sum.amount || 0;
      const currentAmount = item._sum.amount || 0;
      const change = lastYearAmount ? ((currentAmount - lastYearAmount) / lastYearAmount) * 100 : 0;
      return {
        category: item.category,
        amount: currentAmount,
        percentage: totalExpenses ? (currentAmount / totalExpenses) * 100 : 0,
        change: Math.round(change * 10) / 10,
      };
    });
    res.send(formattedExpenses);
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch expense breakdown', details: err.message });
  }
});

// Revenue & expenses trend
router.get('/financial/trend', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  try {
    const { from, to } = req.query;
    const fromDate = new Date(from);
    const toDate = new Date(to);
    const monthlyRevenue = await prisma.revenue.groupBy({
      by: ['date'],
      _sum: { amount: true },
      where: { date: { gte: fromDate, lte: toDate } },
    });
    const monthlyExpenses = await prisma.expense.groupBy({
      by: ['date'],
      _sum: { amount: true },
      where: { date: { gte: fromDate, lte: toDate } },
    });
    const trend = [];
    let currentDate = new Date(fromDate);
    while (currentDate <= toDate) {
      const monthKey = currentDate.toISOString().slice(0, 7); // YYYY-MM format
      const revenue = monthlyRevenue.find(r => r.date.toISOString().startsWith(monthKey))?._sum.amount || 0;
      const expenses = monthlyExpenses.find(e => e.date.toISOString().startsWith(monthKey))?._sum.amount || 0;
      trend.push({
        name: new Date(monthKey).toLocaleString('default', { month: 'short', year: 'numeric' }),
        revenue,
        expenses,
        profit: revenue - expenses,
      });
      currentDate.setMonth(currentDate.getMonth() + 1);
    }
    res.send(trend);
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch revenue & expenses trend', details: err.message });
  }
});

// Balance sheet
router.get('/financial/balance-sheet', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  try {
    const { date } = req.query;
    const asOfDate = new Date(date);
    const assets = await prisma.asset.groupBy({
      by: ['category'],
      _sum: { value: true },
      where: { date: { lte: asOfDate } },
    });
    const liabilities = await prisma.liability.groupBy({
      by: ['category'],
      _sum: { amount: true },
      where: { date: { lte: asOfDate } },
    });
    res.send({ assets, liabilities });
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch balance sheet', details: err.message });
  }
});

// Get cash flow statement
router.get('/financial/cash-flow', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  try {
    const { from, to } = req.query;
    const fromDate = new Date(from);
    const toDate = new Date(to);

    // Get operating cash flows
    const operatingCashFlows = await prisma.cashFlow.groupBy({
      by: ['category'],
      _sum: {
        amount: true,
      },
      where: {
        date: {
          gte: fromDate,
          lte: toDate,
        },
        type: 'OPERATING',
      },
    });

    // Get investing cash flows
    const investingCashFlows = await prisma.cashFlow.groupBy({
      by: ['category'],
      _sum: {
        amount: true,
      },
      where: {
        date: {
          gte: fromDate,
          lte: toDate,
        },
        type: 'INVESTING',
      },
    });

    // Get financing cash flows
    const financingCashFlows = await prisma.cashFlow.groupBy({
      by: ['category'],
      _sum: {
        amount: true,
      },
      where: {
        date: {
          gte: fromDate,
          lte: toDate,
        },
        type: 'FINANCING',
      },
    });

    // Calculate totals
    const totalOperating = operatingCashFlows.reduce((sum, item) => sum + (item._sum.amount || 0), 0);
    const totalInvesting = investingCashFlows.reduce((sum, item) => sum + (item._sum.amount || 0), 0);
    const totalFinancing = financingCashFlows.reduce((sum, item) => sum + (item._sum.amount || 0), 0);
    const netCashFlow = totalOperating + totalInvesting + totalFinancing;

    // Format the cash flow statement
    const cashFlowStatement = {
      operating: {
        items: operatingCashFlows.map(item => ({
          category: item.category,
          amount: item._sum.amount || 0,
        })),
        total: totalOperating,
      },
      investing: {
        items: investingCashFlows.map(item => ({
          category: item.category,
          amount: item._sum.amount || 0,
        })),
        total: totalInvesting,
      },
      financing: {
        items: financingCashFlows.map(item => ({
          category: item.category,
          amount: item._sum.amount || 0,
        })),
        total: totalFinancing,
      },
      netCashFlow,
    };

    res.send(cashFlowStatement);
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch cash flow statement', details: err.message });
  }
});

// Occupancy report (mock data)
router.get('/occupancy', authenticateToken, authorizeRoles('Admin', 'Manager', 'Receptionist'), (req, res) => {
  res.send({
    period: '2025-03',
    totalRooms: 50,
    occupiedRooms: 42,
    occupancyRate: 84,
    byRoomType: [
      { type: 'Standard', occupancy: 82 },
      { type: 'Deluxe', occupancy: 88 },
      { type: 'Suite', occupancy: 78 },
      { type: 'Presidential', occupancy: 65 },
    ],
    trends: [
      { date: '2025-03-01', occupancy: 72 },
      { date: '2025-03-02', occupancy: 68 },
      { date: '2025-03-03', occupancy: 70 },
      { date: '2025-03-04', occupancy: 75 },
      { date: '2025-03-05', occupancy: 78 },
    ],
  });
});

// Dashboard KPIs (real data)
router.get('/dashboard', authenticateToken, authorizeRoles('Admin', 'Manager', 'Receptionist'), async (req, res) => {
  try {
    // Total reservations
    const totalReservations = await prisma.reservation.count();
    // Total guests
    const totalGuests = await prisma.guest.count();
    // Total restaurant orders
    const restaurantOrders = await prisma.restaurantOrder.count();
    // Room occupancy: percentage of rooms with at least one active reservation (status != 'cancelled')
    const totalRooms = await prisma.room.count();
    const occupiedRooms = await prisma.reservation.findMany({
      where: { status: { not: 'cancelled' } },
      select: { roomId: true },
      distinct: ['roomId'],
    });
    const roomOccupancy = totalRooms > 0 ? Math.round((occupiedRooms.length / totalRooms) * 100) : 0;

    // --- Trends and breakdowns (last 12 months) ---
    const now = new Date();
    const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const twelveMonthsAgo = new Date(startOfThisMonth);
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);

    // Reservation Trends
    const reservationTrendsRaw = await prisma.reservation.findMany({
      where: { checkIn: { gte: twelveMonthsAgo } },
      select: { checkIn: true },
    });
    const reservationTrendsMap = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveMonthsAgo.getFullYear(), twelveMonthsAgo.getMonth() + i, 1);
      const key = d.toISOString().slice(0, 7);
      reservationTrendsMap[key] = 0;
    }
    reservationTrendsRaw.forEach(r => {
      const month = r.checkIn.toISOString().slice(0, 7);
      if (reservationTrendsMap[month] !== undefined) reservationTrendsMap[month]++;
    });
    const reservationTrends = Object.entries(reservationTrendsMap).map(([month, count]) => ({ month, count }));

    // Restaurant Order Trends
    const restaurantOrderTrendsRaw = await prisma.restaurantOrder.findMany({
      where: { createdAt: { gte: twelveMonthsAgo } },
      select: { createdAt: true },
    });
    const restaurantOrderTrendsMap = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveMonthsAgo.getFullYear(), twelveMonthsAgo.getMonth() + i, 1);
      const key = d.toISOString().slice(0, 7);
      restaurantOrderTrendsMap[key] = 0;
    }
    restaurantOrderTrendsRaw.forEach(r => {
      const month = r.createdAt.toISOString().slice(0, 7);
      if (restaurantOrderTrendsMap[month] !== undefined) restaurantOrderTrendsMap[month]++;
    });
    const restaurantOrderTrends = Object.entries(restaurantOrderTrendsMap).map(([month, orders]) => ({ month, orders }));

    // Expense Breakdown
    const expenseBreakdownRaw = await prisma.expense.groupBy({
      by: ['category'],
      _sum: { amount: true },
      where: { date: { gte: twelveMonthsAgo } },
    });
    const expenseBreakdown = expenseBreakdownRaw.map(e => ({
      name: e.category,
      value: e._sum.amount || 0,
    }));

    // Revenue Trends
    const revenueTrendsRaw = await prisma.revenue.findMany({
      where: { date: { gte: twelveMonthsAgo } },
      select: { date: true, amount: true },
    });
    const revenueTrendsMap = {};
    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveMonthsAgo.getFullYear(), twelveMonthsAgo.getMonth() + i, 1);
      const key = d.toISOString().slice(0, 7);
      revenueTrendsMap[key] = 0;
    }
    revenueTrendsRaw.forEach(r => {
      const month = r.date.toISOString().slice(0, 7);
      if (revenueTrendsMap[month] !== undefined) revenueTrendsMap[month] += Number(r.amount);
    });
    const revenueTrends = Object.entries(revenueTrendsMap).map(([month, revenue]) => ({ month, revenue }));

    // Recent reservations (last 5, most recent first) with room
    const recentReservations = await prisma.reservation.findMany({
      orderBy: { checkIn: 'desc' },
      take: 5,
      include: { guest: true, room: true },
    });
    const recentReservationsFormatted = recentReservations.map(r => ({
      id: r.id,
      guest: r.guest?.name || 'N/A',
      checkIn: r.checkIn.toISOString().split('T')[0],
      checkOut: r.checkOut.toISOString().split('T')[0],
      status: r.status,
      room: r.room?.number || r.roomId,
    }));

    // Housekeeping status: last 5 tasks, most recent first, with assignedTo and updatedAt
    const housekeepingTasks = await prisma.housekeepingTask.findMany({
      orderBy: { scheduledAt: 'desc' },
      take: 5,
      include: { room: true, user: true },
    });
    const housekeepingStatus = housekeepingTasks.map(t => ({
      room: t.room?.number || t.roomId,
      status: t.status,
      assignedTo: t.user?.name || null,
      updatedAt: t.updatedAt,
    }));

    // --- NEW: Compute check-ins today, check-outs today, and revenue (7 days) ---
    const today = new Date();
    const todayStr = today.toISOString().split('T')[0];
    // Check-ins today: status in ['confirmed', 'checked-in']
    const checkInsToday = await prisma.reservation.count({
      where: {
        checkIn: {
          gte: new Date(todayStr + 'T00:00:00.000Z'),
          lte: new Date(todayStr + 'T23:59:59.999Z'),
        },
        status: { in: ['confirmed', 'checked-in'] },
      },
    });
    // Check-outs today: status in ['confirmed', 'checked-in', 'checked-out']
    const checkOutsToday = await prisma.reservation.count({
      where: {
        checkOut: {
          gte: new Date(todayStr + 'T00:00:00.000Z'),
          lte: new Date(todayStr + 'T23:59:59.999Z'),
        },
        status: { in: ['confirmed', 'checked-in', 'checked-out'] },
      },
    });
    // Revenue (last 7 days):
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(today.getDate() - 6); // include today
    const revenueResult = await prisma.revenue.aggregate({
      _sum: {
        amount: true,
      },
      where: {
        date: {
          gte: new Date(sevenDaysAgo.toISOString().split('T')[0] + 'T00:00:00.000Z'),
          lte: new Date(todayStr + 'T23:59:59.999Z'),
        },
      },
    });
    const revenue = revenueResult._sum.amount || 0;
    // --- END NEW ---

    res.send({
      totalReservations,
      roomOccupancy,
      totalGuests,
      restaurantOrders,
      recentReservations: recentReservationsFormatted,
      housekeepingStatus,
      checkInsToday,
      checkOutsToday,
      revenue,
      reservationTrends,
      restaurantOrderTrends,
      expenseBreakdown,
      revenueTrends,
    });
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch dashboard data', details: err.message });
  }
});

// Booking Lead Time by Room Type
router.get('/booking-leadtime', authenticateToken, authorizeRoles('Admin', 'Manager', 'Receptionist'), async (req, res) => {
  try {
    // Get all room types
    const roomTypes = await prisma.roomType.findMany();
    const results = await Promise.all(roomTypes.map(async (type) => {
      // Find reservations for this room type
      const reservations = await prisma.reservation.findMany({
        where: { room: { roomTypeId: type.id } },
        select: { checkIn: true, createdAt: true },
      });
      // Calculate lead times
      const leadTimes = reservations.map(r => (r.checkIn - r.createdAt) / (1000 * 60 * 60 * 24));
      const avgLeadTime = leadTimes.length ? (leadTimes.reduce((a, b) => a + b, 0) / leadTimes.length) : 0;
      return {
        roomType: type.name,
        avgLeadTime: Number(avgLeadTime.toFixed(1)),
      };
    }));
    // All rooms
    const allReservations = await prisma.reservation.findMany({ select: { checkIn: true, createdAt: true, room: { select: { roomTypeId: true } } } });
    const allLeadTimes = allReservations.map(r => (r.checkIn - r.createdAt) / (1000 * 60 * 60 * 24));
    const avgAll = allLeadTimes.length ? (allLeadTimes.reduce((a, b) => a + b, 0) / allLeadTimes.length) : 0;
    results.push({ roomType: 'All Rooms', avgLeadTime: Number(avgAll.toFixed(1)) });
    res.send(results);
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch booking lead time', details: err.message });
  }
});

// Length of Stay by Room Type
router.get('/length-of-stay', authenticateToken, authorizeRoles('Admin', 'Manager', 'Receptionist'), async (req, res) => {
  try {
    // Get all room types
    const roomTypes = await prisma.roomType.findMany();
    const results = await Promise.all(roomTypes.map(async (type) => {
      // Find reservations for this room type
      const reservations = await prisma.reservation.findMany({
        where: { room: { roomTypeId: type.id } },
        select: { checkIn: true, checkOut: true },
      });
      // Calculate length of stay
      const stays = reservations.map(r => (r.checkOut - r.checkIn) / (1000 * 60 * 60 * 24));
      const avgStay = stays.length ? (stays.reduce((a, b) => a + b, 0) / stays.length) : 0;
      return {
        roomType: type.name,
        avgStay: Number(avgStay.toFixed(1)),
      };
    }));
    // All rooms
    const allReservations = await prisma.reservation.findMany({ select: { checkIn: true, checkOut: true, room: { select: { roomTypeId: true } } } });
    const allStays = allReservations.map(r => (r.checkOut - r.checkIn) / (1000 * 60 * 60 * 24));
    const avgAll = allStays.length ? (allStays.reduce((a, b) => a + b, 0) / allStays.length) : 0;
    results.push({ roomType: 'All Rooms', avgStay: Number(avgAll.toFixed(1)) });
    res.send(results);
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch length of stay', details: err.message });
  }
});

// Analytics dashboard endpoint
router.get('/analytics', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  try {
    const totalGuests = await prisma.guest.count();
    const totalRooms = await prisma.room.count();
    const totalReservations = await prisma.reservation.count();
    const totalRevenue = await prisma.revenue.aggregate({ _sum: { amount: true } });
    const totalExpenses = await prisma.expense.aggregate({ _sum: { amount: true } });
    // Occupancy rate: rooms with at least one active reservation / total rooms
    const occupiedRooms = await prisma.reservation.findMany({
      where: { status: { not: 'cancelled' } },
      select: { roomId: true },
      distinct: ['roomId'],
    });
    const occupancyRate = totalRooms > 0 ? Math.round((occupiedRooms.length / totalRooms) * 100) : 0;
    res.send({
      totalGuests,
      totalRooms,
      totalReservations,
      totalRevenue: totalRevenue._sum.amount || 0,
      totalExpenses: totalExpenses._sum.amount || 0,
      occupancyRate,
    });
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch analytics', details: err.message });
  }
});

// List all reports
router.get('/', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  const reports = await prisma.report.findMany();
  res.send(reports);
});

// Get report by id
router.get('/:id', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  const { id } = req.params;
  const report = await prisma.report.findUnique({ where: { id: Number(id) } });
  if (!report) return res.status(404).send({ error: 'Report not found' });
  res.send(report);
});

// Create report
router.post('/', authenticateToken, authorizeRoles('Admin', 'Manager'), async (req, res) => {
  try {
    const report = await prisma.report.create({ data: req.body });
    res.status(201).send(report);
  } catch (err) {
    res.status(400).send({ error: err.message });
  }
});

module.exports = router; 
