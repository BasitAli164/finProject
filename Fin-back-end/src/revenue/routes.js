const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
router.get('/', async (req, res) => {
  try {
    const totalRevenue = await prisma.revenue.aggregate({
      _sum: { amount: true },
    });
    res.send({ total: totalRevenue._sum.amount || 0 });
  } catch (err) {
    res.status(500).send({ error: 'Failed to fetch revenue', details: err.message });
  }
});

module.exports = router; 