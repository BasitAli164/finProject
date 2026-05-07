const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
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

function registerAnalyticsSocketEvents(socket) {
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
  // Revenue trends
  socket.on("get_revenue_trends", async (params) => {
    // console.log('[SOCKET] get_revenue_trends called', params);
    try {
      const reservationRevenue = await prisma.revenue.findMany({
        where: {
          source: "reservation",
          tenantId: socketUser.tenantId,
        },
      });
      const restaurantRevenue = await prisma.revenue.findMany({
        where: {
          source: "restaurant",
          tenantId: socketUser.tenantId,
        },
      });
      const otherRevenue = await prisma.revenue.findMany({
        where: {
          source: { in: ["other", "events", "spa"] },
          tenantId: socketUser.tenantId,
        },
      });

      let trends = [];
      for (let i = 0; i < 12; i++) {
        const data = {
          reservation: reservationRevenue.reduce((acc, curr) => {
            if (curr.date.getMonth() === i) acc += curr.amount;
            return acc;
          }, 0),
          restaurant: restaurantRevenue.reduce((acc, curr) => {
            if (curr.date.getMonth() === i) acc += curr.amount;
            return acc;
          }, 0),
          other: otherRevenue.reduce((acc, curr) => {
            if (curr.date.getMonth() === i) acc += curr.amount;
            return acc;
          }, 0),
        };
        const month = monthsNames[i];
        trends.push({ month, ...data });
      }
      socket.emit("revenue_trends_data", trends);
    } catch (err) {
      socket.emit("accounts_error", err.message);
      console.error("[SOCKET] accounts_error (get_revenue_trends):", err);
    }
  });

  // Revenue & expenses trend
  socket.on("get_revenue_expenses_trend", async (params) => {
    // console.log('[SOCKET] get_revenue_expenses_trend called', params);
    try {
      const revenue = await prisma.revenue.aggregate({
        _sum: { amount: true },
        where:
          params?.from && params?.to
            ? {
                date: { gte: new Date(params.from), lte: new Date(params.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
      });
      const expenses = await prisma.expense.aggregate({
        _sum: { amount: true },
        where:
          params?.from && params?.to
            ? {
                date: { gte: new Date(params.from), lte: new Date(params.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
      });

      const data = {
        revenue: revenue._sum.amount || 0,
        expenses: expenses._sum.amount || 0,
        profit: revenue._sum.amount - expenses._sum.amount || 0,
      };
      socket.emit("revenue_expenses_trend_data", data);
    } catch (err) {
      socket.emit("accounts_error", err.message);
      // console.error('[SOCKET] accounts_error (get_revenue_expenses_trend):', err);
    }
  });

  // Dashboard KPIs
  socket.on("get_dashboard_kpis", async () => {
    try {
      // Total reservations
      const totalReservations = await prisma.reservation.count({
        where: { tenantId: socketUser.tenantId },
      });
      // Total guests
      const totalGuests = await prisma.guest.count({
        where: { tenantId: socketUser.tenantId },
      });
      // Total restaurant orders
      const restaurantOrders = await prisma.restaurantOrder.count({
        where: { tenantId: socketUser.tenantId },
      });
      // Room occupancy: percentage of rooms with at least one active reservation (status != 'cancelled')
      const totalRooms = await prisma.room.count({
        where: { tenantId: socketUser.tenantId },
      });
      const occupiedRooms = await prisma.reservation.findMany({
        where: { status: { not: "cancelled" }, tenantId: socketUser.tenantId },
        select: {
          rooms: {
            select: { id: true },
            distinct: ["id"],
          },
        },
      });
      const roomOccupancy =
        totalRooms > 0
          ? Math.round((occupiedRooms.length / totalRooms) * 100)
          : 0;

      // --- Trends and breakdowns (last 12 months) ---
      const now = new Date();
      const startOfThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const twelveMonthsAgo = new Date(startOfThisMonth);
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 11);

      // Reservation Trends
      const reservationTrendsRaw = await prisma.reservation.findMany({
        where: { tenantId: socketUser.tenantId },
        select: { checkIn: true },
      });
      const reservationTrends = [];
      for (let i = 0; i < 12; i++) {
        const monthlyRes = reservationTrendsRaw.filter(
          (res) => res.checkIn.getMonth() === i
        );
        reservationTrends.push({
          month: monthsNames[i],
          count: monthlyRes.length,
        });
      }
      // Restaurant Order Trends
      const restaurantOrderTrendsRaw = await prisma.restaurantOrder.findMany({
        where: {
          createdAt: { gte: twelveMonthsAgo },
          tenantId: socketUser.tenantId,
        },
        select: { createdAt: true },
      });
      const restaurantOrderTrendsMap = {};
      for (let i = 0; i < 12; i++) {
        const d = new Date(
          twelveMonthsAgo.getFullYear(),
          twelveMonthsAgo.getMonth() + i,
          1
        );
        const key = d.toISOString().slice(0, 7);
        restaurantOrderTrendsMap[key] = 0;
      }
      restaurantOrderTrendsRaw.forEach((r) => {
        const month = r.createdAt.toISOString().slice(0, 7);
        if (restaurantOrderTrendsMap[month] !== undefined)
          restaurantOrderTrendsMap[month]++;
      });
      const restaurantOrderTrends = Object.entries(
        restaurantOrderTrendsMap
      ).map(([month, orders]) => ({ month, orders }));

      // Expense Breakdown
      const expenseBreakdownRaw = await prisma.expense.groupBy({
        by: ["category"],
        _sum: { amount: true },
        where: {
          date: { gte: twelveMonthsAgo },
          tenantId: socketUser.tenantId,
        },
      });
      const expenseBreakdown = expenseBreakdownRaw.map((e) => ({
        name: e.category,
        value: e._sum.amount || 0,
      }));

      // Revenue Trends
      const revenueTrendsRaw = await prisma.revenue.findMany({
        where: {
          date: { gte: twelveMonthsAgo },
          tenantId: socketUser.tenantId,
        },
        select: { date: true, amount: true },
      });
      const revenueTrends = [];
      for (let i = 0; i < 12; i++) {
        const monthly = revenueTrendsRaw.filter((r) => r.date.getMonth() === i);
        const total = monthly.reduce((acc, cur) => acc + cur.amount, 0);
        revenueTrends.push({ month: monthsNames[i], revenue: total });
      }

      // Recent reservations (last 5, most recent first) with room
      const recentReservations = await prisma.reservation.findMany({
        where: { tenantId: socketUser.tenantId },
        orderBy: { checkIn: "desc" },
        take: 5,
        include: { guest: true, rooms: true },
      });
      const recentReservationsFormatted = recentReservations.map((r) => ({
        id: r.id,
        guest: r.guest?.name || "N/A",
        checkIn: r.checkIn.toISOString().split("T")[0],
        checkOut: r.checkOut.toISOString().split("T")[0],
        status: r.status,
        rooms: r.rooms,
      }));

      // Housekeeping status: last 5 tasks, most recent first, with assignedTo and updatedAt
      const housekeepingTasks = await prisma.housekeepingTask.findMany({
        orderBy: { scheduledAt: "desc" },
        take: 5,
        include: { room: true, user: true },
        where: { tenantId: socketUser.tenantId },
      });
      const housekeepingStatus = housekeepingTasks.map((t) => ({
        room: t.room,
        status: t.status,
        assignedTo: t.user?.name || null,
        updatedAt: t.updatedAt,
      }));

      // --- NEW: Compute check-ins today, check-outs today, and revenue (7 days) ---
      const today = new Date(); // Server's current date/time

      // Calculate the start and end of "today" in the server's local timezone
      // Then convert these local Date objects to UTC strings for Prisma comparison
      const startOfTodayLocal = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
      );
      const endOfTodayLocal = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate(),
        23,
        59,
        59,
        999
      );

      const startOfTodayUTC = startOfTodayLocal.toISOString();
      const endOfTodayUTC = endOfTodayLocal.toISOString();

      // Check-ins today: status in ['confirmed', 'checked-in']
      const checkInsToday = await prisma.reservation.count({
        where: {
          checkIn: {
            gte: startOfTodayUTC,
            lte: endOfTodayUTC,
          },
          tenantId: socketUser.tenantId,
          status: { in: ["confirmed", "checked-in"] },
        },
      });
      // Check-outs today: status in ['confirmed', 'checked-in', 'checked-out']
      const checkOutsToday = await prisma.reservation.count({
        where: {
          checkOut: {
            gte: startOfTodayUTC,
            lte: endOfTodayUTC,
          },
          status: { in: ["confirmed", "checked-in", "checked-out"] },
          tenantId: socketUser.tenantId,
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
            gte: new Date(
              sevenDaysAgo.toISOString().split("T")[0] + "T00:00:00.000Z"
            ),
            lte: new Date(endOfTodayUTC),
          },
          tenantId: socketUser.tenantId,
        },
      });
      const revenue = revenueResult._sum.amount || 0;
      // --- END NEW ---

      // Calculate active guests (guests with current active reservations)
      const activeReservations = await prisma.reservation.count({
        where: {
          checkIn: { lte: today },
          checkOut: { gte: today },
          status: { not: "cancelled" },
          tenantId: socketUser.tenantId,
        },
      });
      const activeGuests = activeReservations;

      socket.emit("dashboard_kpis_data", {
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
        activeGuests,
      });
      // console.log('[SOCKET] dashboard_kpis_data emitted');
    } catch (err) {
      socket.emit("reports_error", err.message);
      console.error("[SOCKET] reports_error (get_dashboard_kpis):", err);
    }
  });

  // Analytics dashboard
  socket.on("get_analytics_dashboard", async () => {
    // console.log('[SOCKET] get_analytics_dashboard called');
    try {
      const totalRevenue = await prisma.revenue.aggregate({
        _sum: { amount: true },
        where: { tenantId: socketUser.tenantId },
      });
      const totalExpenses = await prisma.expense.aggregate({
        _sum: { amount: true },
        where: { tenantId: socketUser.tenantId },
      });
      const totalReservations = await prisma.reservation.count({
        where: { tenantId: socketUser.tenantId },
      });
      const totalGuests = await prisma.guest.count({
        where: { tenantId: socketUser.tenantId },
      });
      const totalRestaurants = await prisma.restaurantOrder.count({
        where: { tenantId: socketUser.tenantId },
      });

      socket.emit("analytics_dashboard_data", {
        totalRevenue: {
          title: "Total Revenue",
          value: totalRevenue._sum.amount || 0,
        },
        totalExpenses: {
          title: "Total Expenses",
          value: totalExpenses._sum.amount || 0,
        },
        totalReservations: {
          title: "Total Reservations",
          value: totalReservations,
        },
        totalGuests: {
          title: "Total Guests",
          value: totalGuests,
        },
        totalRestaurants: {
          title: "Total Restaurants Orders",
          value: totalRestaurants,
        },
      });
      // console.log('[SOCKET] analytics_dashboard_data emitted');
    } catch (err) {
      socket.emit("reports_error", err.message);
      // console.error('[SOCKET] reports_error (get_analytics_dashboard):', err);
    }
  });

  // Monthly financials
  socket.on("get_monthly_financials", async (params) => {
    try {
      const revenue = await prisma.revenue.groupBy({
        by: ["date"],
        _sum: { amount: true },
        where: { tenantId: socketUser.tenantId },
      });
      const expenses = await prisma.expense.groupBy({
        by: ["date"],
        _sum: { amount: true },
        where: { tenantId: socketUser.tenantId },
      });

      // Aggregate by month - MODIFY THIS SECTION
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

      // Initialize array with all months
      const monthlyFinancials = monthsNames.map((month) => ({
        month,
        revenue: 0,
        expenses: 0,
        profit: 0,
      }));

      // Get current year
      const currentYear = new Date().getFullYear();

      // Process revenue
      revenue.forEach((r) => {
        const d = new Date(r.date);
        // Only count records from current year
        if (d.getFullYear() === currentYear) {
          const m = d.getMonth();
          monthlyFinancials[m].revenue += Number(r._sum.amount) || 0;
        }
      });

      // Process expenses
      expenses.forEach((e) => {
        const d = new Date(e.date);
        // Only count records from current year
        if (d.getFullYear() === currentYear) {
          const m = d.getMonth();
          monthlyFinancials[m].expenses += Number(e._sum.amount) || 0;
        }
      });

      // Calculate profit
      monthlyFinancials.forEach((mf) => {
        mf.profit = mf.revenue - mf.expenses;
      });

      socket.emit("monthly_financials_data", monthlyFinancials);
      // console.log('[SOCKET] monthly_financials_data emitted', monthlyFinancials);
    } catch (err) {
      socket.emit("accounts_error", err.message);
      console.error("[SOCKET] accounts_error (get_monthly_financials):", err);
    }
  });

  // Expense breakdown
  socket.on("get_expense_breakdown", async (params) => {
    // console.log('[SOCKET] get_expense_breakdown called', params);
    try {
      const data = await prisma.expense.groupBy({
        by: ["category"],
        _sum: { amount: true },
        where:
          params?.from && params?.to
            ? {
                date: { gte: new Date(params.from), lte: new Date(params.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
      });

      const expenseBreakdown = data.map((e) => ({
        name: e.category,
        value: e._sum.amount || 0,
      }));

      socket.emit("expense_breakdown_data", expenseBreakdown);
      // console.log('[SOCKET] expense_breakdown_data emitted');
    } catch (err) {
      socket.emit("accounts_error", err.message);
      // console.error('[SOCKET] accounts_error (get_expense_breakdown):', err);
    }
  });

  // Dashboard stats
  socket.on("get_reports_dashboard_stats", async (params) => {
    try {
      const totalRevenue = await prisma.reservation.aggregate({
        _sum: { total: true },
        where: { tenantId: socketUser.tenantId },
      });

      const occupancy = await prisma.reservation.findMany({
        select: {
          rooms: {
            select: { id: true },
            distinct: ["id"],
          },
        },
        where: { tenantId: socketUser.tenantId },
      });

      const averageOccupancy = Math.round(
        (occupancy.length /
          (await prisma.room.count({
            where: { tenantId: socketUser.tenantId },
          }))) *
          100
      );
      const revPAR = await prisma.reservation.aggregate({
        _avg: { total: true },
        where: { tenantId: socketUser.tenantId },
      });

      const stats = {
        totalRevenue: totalRevenue._sum.total,
        averageOccupancy: averageOccupancy || 0,
        revPAR: Math.round(revPAR._avg.total) || 0,
      };

      socket.emit("reports_dashboard_stats_data", stats);
    } catch (err) {
      socket.emit("accounts_error", err.message);
    }
  });

  // Guest source breakdown
  socket.on("get_guest_source_breakdown", async (params) => {
    try {
      const reservations = await prisma.reservation.groupBy({
        by: ["source"],
        _count: { _all: true },
        where: { tenantId: socketUser.tenantId },
      });
      const totalReservations = await prisma.reservation.count({
        where: { tenantId: socketUser.tenantId },
      });
      const data = reservations.map((r) => ({
        name: r.source || "System",
        percent: Math.round((r._count._all / totalReservations) * 100),
      }));

      socket.emit("guest_source_breakdown_data", data);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Room type distribution
  socket.on("get_room_type_distribution", async (params) => {
    try {
      const reservations = await prisma.reservation.findMany({
        include: { rooms: true },
        where: { tenantId: socketUser.tenantId },
      });
      const roomTypes = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      let result = [];
      for (let roomType of roomTypes) {
        const roomtTypeReservations = reservations.filter((r) =>
          r.rooms.some((room) => room.type === roomType.name)
        );
        result.push({
          name: roomType.name,
          value: roomtTypeReservations.reduce(
            (acc, curr) => acc + curr.total,
            0
          ),
        });
      }
      socket.emit("room_type_distribution_data", result);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Seasonal trends
  socket.on("get_seasonal_trends", async (params) => {
    try {
      // Group by month (derived from checkIn date)
      const reservations = await prisma.revenue.findMany({
        select: { date: true, amount: true },
        where: { tenantId: socketUser.tenantId },
      });
      // Aggregate by month
      const data = [];
      for (let i = 0; i < 12; i++) {
        monthlyRevenue = reservations
          .filter((r) => r.date.getMonth() === i)
          .reduce((acc, curr) => acc + curr.amount, 0);

        monthlyOccupancy = Math.round(
          (reservations.filter((r) => r.date.getMonth() === i).length /
            reservations.length) *
            100
        );

        data.push({
          month: monthsNames[i],
          revenue: monthlyRevenue || 0,
          occupancy: monthlyOccupancy || 0,
          adr: monthlyRevenue || 0,
        });
      }

      socket.emit("seasonal_trends_data", data);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Guest satisfaction
  socket.on("get_guest_satisfaction", async (params) => {
    try {
      const data = await prisma.review.groupBy({
        by: ["rating"],
        _count: { _all: true },
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("guest_satisfaction_data", data);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Booking leadtime vs stay
  socket.on("get_booking_leadtime_vs_stay", async (params) => {
    try {
      const reservations = await prisma.reservation.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      const analytics = reservations.map((res) => {
        const leadTime = Math.round(
          (new Date(res.checkIn).getTime() -
            new Date(res.createdAt).getTime()) /
            (1000 * 60 * 60 * 24)
        );

        const lengthOfStay = Math.round(
          (new Date(res.checkOut).getTime() - new Date(res.checkIn).getTime()) /
            (1000 * 60 * 60 * 24)
        );

        return {
          reservationId: res.id,
          source: res.source || "unknown",
          leadTime,
          stayLength: lengthOfStay,
          revenue: res.total,
        };
      });

      socket.emit("booking_leadtime_vs_stay_data", analytics);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Guest demographics
  socket.on("get_guest_demographics", async (params) => {
    try {
      const guests = await prisma.guest.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      let data = [];
      for (let i = 0; i < 12; i++) {
        let newGuests = guests.filter((g) => g.createdAt.getMonth() === i);
        let oldGuests = guests.filter((g) => g.createdAt.getMonth() < i);
        let returningGuests = [];

        for (let guest of oldGuests) {
          const reservations = await prisma.reservation.findMany({
            where: {
              guestId: guest.id,
            },
          });
          if (reservations.length > 0) {
            const thisMonthReservations = reservations.filter(
              (r) => r.checkIn.getMonth() === i
            );
            if (thisMonthReservations.length > 0) {
              returningGuests.push(guest);
            }
          }
        }
        const avgSpend = await prisma.reservation.aggregate({
          _avg: { total: true },
          where: {
            checkIn: {
              gte: new Date(new Date().getFullYear(), i, 1),
              lt: new Date(new Date().getFullYear(), i + 1, 0),
            },
            tenantId: socketUser.tenantId,
          },
        });

        const totalStays = await prisma.reservation.findMany({
          where: {
            checkIn: {
              gte: new Date(new Date().getFullYear(), i, 1),
              lt: new Date(new Date().getFullYear(), i + 1, 0),
            },
            tenantId: socketUser.tenantId,
          },
        });

        const avgStay = Math.round(
          totalStays.reduce((acc, curr) => {
            const checkIn = new Date(curr.checkIn);
            const checkOut = new Date(curr.checkOut);
            return (
              acc +
              (checkOut.getTime() - checkIn.getTime()) / (1000 * 60 * 60 * 24)
            );
          }, 0) / totalStays.length
        );

        data.push({
          date: monthsNames[i],
          new: newGuests.length,
          returning: returningGuests.length,
          total: newGuests.length + returningGuests.length,
          stay: avgStay,
          spend: avgSpend._avg.total,
        });
      }

      socket.emit("guest_demographics_data", data);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Room type occupancy
  socket.on("get_room_type_occupancy", async () => {
    try {
      const reservations = await prisma.reservation.findMany({
        include: { rooms: true },
        where: { tenantId: socketUser.tenantId },
      });
      const roomTypes = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      let occupancy = [];
      for (let roomType of roomTypes) {
        const count = reservations.filter((r) =>
          r.rooms.some((room) => room.type === roomType.name)
        ).length;
        occupancy.push({
          name: roomType.name,
          occupancy: Math.round((count / reservations.length) * 100),
        });
      }

      socket.emit("room_type_occupancy_data", occupancy);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Room type occupancy trends
  socket.on("get_room_type_occupancy_trends", async () => {
    try {
      const reservations = await prisma.reservation.findMany({
        include: { rooms: true },
        where: { tenantId: socketUser.tenantId },
      });
      const roomTypes = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      let occupancy = [];
      for (let i = 0; i < 12; i++) {
        let monthlyOccupancy = [];
        for (let roomType of roomTypes) {
          const count = reservations.filter(
            (r) =>
              r.rooms.some((room) => room.type === roomType.name) &&
              r.checkIn.getMonth() === i
          ).length;
          monthlyOccupancy.push({
            name: roomType.name,
            occupancy: Math.round((count / reservations.length) * 100),
          });
        }

        let roomTypeOccupancy = monthlyOccupancy.reduce((acc, curr) => {
          acc[curr.name] = curr.occupancy;
          return acc;
        }, {});

        occupancy.push({
          month: monthsNames[i],
          ...roomTypeOccupancy,
          overall: Math.round(
            (reservations.filter((r) => r.checkIn.getMonth() === i).length /
              reservations.length) *
              100
          ),
        });
      }
      socket.emit("room_type_occupancy_trends_data", occupancy);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Booking lead time
  socket.on("get_booking_lead_time", async (params) => {
    try {
      // Fetch reservations and calculate lead time (days between createdAt and checkIn)
      const reservations = await prisma.reservation.findMany({
        select: { createdAt: true, checkIn: true, rooms: true },
        where: { tenantId: socketUser.tenantId },
      });
      // Group by lead time (in days)
      const roomTypes = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      const leadTimeData = [];

      roomTypes.forEach((roomType) => {
        const res = reservations.filter((r) =>
          r.rooms.some((room) => room.type === roomType.name)
        );
        const avgLeadTime = res.reduce((acc, curr) => {
          if (!curr.createdAt || !curr.checkIn) return acc;
          const leadTime = Math.max(
            0,
            Math.round(
              (curr.checkIn.getTime() - curr.createdAt.getTime()) /
                (1000 * 60 * 60 * 24) /
                res.length
            )
          );
          return acc + leadTime;
        }, 0);

        leadTimeData.push({ roomType: roomType.name, avgLeadTime });
      });
      socket.emit("booking_lead_time_data", leadTimeData);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Length of stay
  socket.on("get_length_of_stay", async (params) => {
    try {
      // Fetch reservations and calculate length of stay
      const reservations = await prisma.reservation.findMany({
        select: { checkOut: true, checkIn: true, rooms: true },
        where: { tenantId: socketUser.tenantId },
      });
      // Group by lead time (in days)
      const roomTypes = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      const stayLengthData = [];

      roomTypes.forEach((roomType) => {
        const res = reservations.filter((r) =>
          r.rooms.some((room) => room.type === roomType.name)
        );
        const avgStayLength = res.reduce((acc, curr) => {
          if (!curr.checkOut || !curr.checkIn) return acc;
          const stayLength = Math.max(
            0,
            Math.round(
              (curr.checkOut.getTime() - curr.checkIn.getTime()) /
                (1000 * 60 * 60 * 24) /
                res.length
            )
          );
          return acc + stayLength;
        }, 0);

        stayLengthData.push({
          roomType: roomType.name,
          avgStay: avgStayLength,
        });
      });
      socket.emit("length_of_stay_data", stayLengthData);
    } catch (err) {
      socket.emit("reports_error", err.message);
    }
  });

  // Get Transactions
  socket.on("get_transactions", async () => {
    try {
      const income = await prisma.revenue.findMany({
        where: {
          date: { gte: new Date(new Date() - 7), lte: new Date() },
          tenantId: socketUser.tenantId,
        },
        include: { user: true },
      });

      const expense = await prisma.expense.findMany({
        where: {
          date: { gte: new Date(new Date() - 7), lte: new Date() },
          tenantId: socketUser.tenantId,
        },
        include: { user: true },
      });
      console.log("Income:", income);
      let data = [];
      income.forEach((i) => {
        data.push({
          date: i.date,
          amount: i.amount,
          category: "Income",
          description: i.description,
          createdBy: i.user?.name || "N/A",
          status: "received",
          type: "income",
          user: i.user,
          createdAt: i.createdAt,
          updatedAt: i.updatedAt,
        });
      });
      expense.forEach((e) => {
        data.push({
          date: e.date,
          amount: e.amount,
          category: "Expense",
          description: e.description,
          createdBy: e.user?.name || "N/A",
          status: "received",
          type: "expense",
          user: e.user,
          createdAt: e.createdAt,
          updatedAt: e.updatedAt,
        });
      });
      socket.emit("transactions_data", data);
    } catch (err) {
      socket.emit("accounts_error", err.message);
      console.log(err);
    }
  });

  // Get Expense
  socket.on("get_expense_data", async (params) => {
    try {
      const data = await prisma.expense.findMany({
        where:
          params?.from && params?.to
            ? {
                date: { gte: new Date(params.from), lte: new Date(params.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
        orderBy: { date: "desc" },
        include: { user: true },
      });
      socket.emit("expense_data", data);
    } catch (err) {
      socket.emit("accounts_error", err.message);
      console.log(err);
    }
  });

  // Get Liability
  socket.on("get_liabilities", async () => {
    try {
      const data = await prisma.liability.findMany({
        orderBy: { date: "desc" },
        include: { user: true },
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit("liabilities_data", data);
    } catch (err) {
      socket.emit("accounts_error", err.message);
      console.log(err);
    }
  });

  // Get Liability Breakdown
  socket.on("get_liability_breakdown", async () => {
    try {
      const data = await prisma.liability.groupBy({
        by: ["category"],
        _count: { _all: true },
        where: { tenantId: socketUser.tenantId },
      });
      socket.emit(
        "liability_breakdown_data",
        data.map((e) => ({
          name: e.category,
          value: e._count._all,
        }))
      );
    } catch (err) {
      socket.emit("accounts_error", err.message);
      console.log(err);
    }
  });

  // Get All Invoices
  socket.on("get_all_invoices", async (params) => {
    try {
      const data = await prisma.invoice.findMany({
        where:
          params?.from && params?.to
            ? {
                date: { gte: new Date(params.from), lte: new Date(params.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
        orderBy: { date: "desc" },
        include: { user: true },
      });
      socket.emit("all_invoices_data", data);
    } catch (err) {
      socket.emit("invoices_error", err.message);
      console.log(err);
    }
  });

  // Get Balance Sheet
  socket.on("get_balance_sheet", async (params) => {
    try {
      const assests = await prisma.asset.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      const liabilities = await prisma.liability.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      const equity = await prisma.ownerEquity.findFirst({
        where: { tenantId: socketUser.tenantId },
      });
      const totalAssets = await prisma.asset.aggregate({
        _sum: { value: true },
        where: { tenantId: socketUser.tenantId },
      });
      const totalLiabilities = await prisma.liability.aggregate({
        _sum: { amount: true },
        where: { tenantId: socketUser.tenantId },
      });

      const data = {
        assets: assests.map((a) => ({
          category: a.category,
          amount: a.value,
          percentage: (a.value / totalAssets._sum.value) * 100,
        })),
        liabilities: liabilities.map((l) => ({
          category: l.category,
          amount: l.amount,
          percentage: (l.amount / totalLiabilities._sum.amount) * 100,
        })),
        totalAssets: totalAssets._sum.value,
        totalLiabilities: totalLiabilities._sum.amount,
        equity: {
          amount: equity?.amount || 0,
        },
      };
      socket.emit("balance_sheet_data", data);
    } catch (err) {
      socket.emit("financial_reports_error", err.message);
      console.log(err);
    }
  });

  // Get Profit and Loss
  socket.on("get_profit_and_loss", async (data) => {
    try {
      const revenue_data = await prisma.revenue.groupBy({
        by: ["category"],
        _sum: { amount: true },
        where:
          data?.from && data?.to
            ? {
                date: { gte: new Date(data.from), lte: new Date(data.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
      });

      const expense_data = await prisma.expense.groupBy({
        by: ["category"],
        _sum: { amount: true },
        where:
          data?.from && data?.to
            ? {
                date: { gte: new Date(data.from), lte: new Date(data.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
      });

      const totalRevenue = await prisma.revenue.aggregate({
        _sum: { amount: true },
        where:
          data?.from && data?.to
            ? {
                date: { gte: new Date(data.from), lte: new Date(data.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
      });
      const totalExpenses = await prisma.expense.aggregate({
        _sum: { amount: true },
        where:
          data?.from && data?.to
            ? {
                date: { gte: new Date(data.from), lte: new Date(data.to) },
                tenantId: socketUser.tenantId,
              }
            : { tenantId: socketUser.tenantId },
      });

      const revenue = revenue_data.map((r) => ({
        amount: r._sum.amount,
        category: r.category,
        percentage: (r._sum.amount / totalRevenue._sum.amount) * 100,
      }));
      const expense = expense_data.map((e) => ({
        amount: e._sum.amount,
        category: e.category,
        percentage: (e._sum.amount / totalExpenses._sum.amount) * 100,
      }));
      const profit_loss = {
        revenue: revenue,
        expenses: expense,
        totalRevenue: totalRevenue._sum.amount,
        totalExpenses: totalExpenses._sum.amount,
        totalProfit: totalRevenue._sum.amount - totalExpenses._sum.amount,
      };
      socket.emit("profit_and_loss_data", profit_loss);
    } catch (err) {
      socket.emit("financial_reports_error", err.message);
      console.log(err);
    }
  });

  //Get Cash Flow Statement
  socket.on("getCashFlowStatement", async ({ startDate, endDate }) => {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);

      // --- Operating Activities (Revenues & Expenses) ---
      const revenues = await prisma.revenue.findMany({
        where: {
          date: { gte: start, lte: end },
          where: { tenantId: socketUser.tenantId },
        },
      });

      const expenses = await prisma.expense.findMany({
        where: {
          date: { gte: start, lte: end },
          where: { tenantId: socketUser.tenantId },
        },
      });

      const operatingInflow = revenues.reduce((sum, r) => sum + r.amount, 0);
      const operatingOutflow = expenses.reduce((sum, e) => sum + e.amount, 0);
      const netOperatingCash = operatingInflow - operatingOutflow;

      // --- Investing Activities (Assets: acquisitions/disposals) ---
      const assets = await prisma.asset.findMany({
        where: {
          date: { gte: start, lte: end },
          where: { tenantId: socketUser.tenantId },
        },
      });

      const investingOutflow = assets
        .filter((a) => a.assetType === "Fixed" || a.assetType === "Intangible")
        .reduce((sum, a) => sum + a.value, 0);

      const investingInflow = assets
        .filter((a) => a.status === "disposed")
        .reduce((sum, a) => sum + (a.value || 0), 0);

      const netInvestingCash = investingInflow - investingOutflow;

      // --- Financing Activities (Liabilities: borrowings & repayments) ---
      const liabilities = await prisma.liability.findMany({
        where: {
          date: { gte: start, lte: end },
          where: { tenantId: socketUser.tenantId },
        },
      });

      const financingInflow = liabilities
        .filter((l) => l.status === "active" || l.status === "pending")
        .reduce((sum, l) => sum + l.amount, 0);

      const financingOutflow = liabilities
        .filter((l) => l.status === "paid" || l.status === "cancelled")
        .reduce((sum, l) => sum + l.amount, 0);

      const netFinancingCash = financingInflow - financingOutflow;

      // --- Net Cash Flow ---
      const netCashFlow =
        netOperatingCash + netInvestingCash + netFinancingCash;

      // --- Opening Cash Balance ---
      const openingAssets = await prisma.asset.findMany({
        where: {
          category: "Cash & Equivalents",
          date: { lt: start },
          where: { tenantId: socketUser.tenantId },
        },
      });
      const openingBalance = openingAssets.reduce((sum, a) => sum + a.value, 0);

      // --- Closing Cash Balance (calculated) ---
      const closingBalance = openingBalance + netCashFlow;

      // --- Structured Cash Flow Statement ---
      const cashFlowStatement = {
        period: { startDate, endDate },
        openingBalance,
        operating: {
          inflow: operatingInflow,
          outflow: operatingOutflow,
          net: netOperatingCash,
        },
        investing: {
          inflow: investingInflow,
          outflow: investingOutflow,
          net: netInvestingCash,
        },
        financing: {
          inflow: financingInflow,
          outflow: financingOutflow,
          net: netFinancingCash,
        },
        netCashFlow,
        closingBalance,
      };

      socket.emit("cashFlowStatement", cashFlowStatement);
    } catch (error) {
      console.error("Error generating cash flow statement:", error);
      socket.emit("cashFlowError", {
        message: "Failed to generate cash flow statement",
      });
    }
  });

  // Get Room Type Seasonal Trends
  socket.on("get_room_type_seasonal_trends", async () => {
    try {
      const reservations = await prisma.reservation.findMany({
        include: {
          rooms: {
            select: {
              type: true,
            },
          },
        },
        where: { tenantId: socketUser.tenantId },
      });
      const roomTypes = await prisma.roomType.findMany({
        where: { tenantId: socketUser.tenantId },
      });
      const seasonalData = [];
      for (let type of roomTypes) {
        const totalCurrent = reservations.filter(
          (r) => r.checkIn.getFullYear() === new Date().getFullYear()
        ).length;
        const totalPrevious = reservations.filter(
          (r) => r.checkIn.getFullYear() === new Date().getFullYear() - 1
        ).length;
        const current = reservations.filter(
          (r) =>
            r.rooms.some((room) => room.type === type.name) &&
            r.checkIn.getFullYear() === new Date().getFullYear()
        );
        const previous = reservations.filter(
          (r) =>
            r.rooms.some((room) => room.type === type.name) &&
            r.checkIn.getFullYear() === new Date().getFullYear() - 1
        );
        console.log(
          type.name,
          current.map((r) => r.rooms)
        );
        seasonalData.push({
          name: type.name,
          current: Math.round((current.length / totalCurrent) * 100),
          previous: Math.round((previous.length / totalPrevious) * 100),
        });
      }
      socket.emit("room_type_seasonal_trends_data", seasonalData);
    } catch (err) {
      socket.emit("accounts_error", err.message);
      console.error(
        "[SOCKET] accounts_error (get_room_type_seasonal_trends):",
        err
      );
    }
  });
}

module.exports = { registerAnalyticsSocketEvents };
