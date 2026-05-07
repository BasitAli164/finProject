require('dotenv').config();
const express = require('express');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
const { PrismaClient } = require('@prisma/client');
const { registerAnalyticsSocketEvents } = require('./src/reports/analytics-socket');
const { registerAccountsSocketEvents, authenticateSocket } = require('./src/accounts/socket');
const { registerAuthSocketEvents } = require('./src/auth/socket'); 
const { registerRolesSocketEvents } = require('./src/roles/socket');
const { registerSettingsSocketEvents } = require('./src/settings/socket');
const { registerUsersSocketEvents } = require('./src/users/socket');

const app = express();
app.use(cors({
  origin: true, // or specify your frontend URL
  methods: ['GET', 'PUT', 'POST', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true
}));
app.use(express.json());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "http://localhost:3000",
    methods: ['GET', 'PUT', 'POST', 'DELETE', 'OPTIONS'],
    credentials: true
  }
});
app.set('io', io); // Make io accessible in routes

const prisma = new PrismaClient();

const isFirstTime = async () => {
  const isNotFirst = await prisma.setting.findUnique({
    where: {
      key: 'isFirstTime',
    },
  });
  if (isNotFirst) {
    return false;
  }
  const { main } = require('./prisma/seed');
  await prisma.setting.create({
      data: {
        key: 'isFirstTime',
        value: JSON.stringify(false),
      },
    });
  return true;
}

// io.use(authenticateSocket); // TEMPORARILY DISABLED FOR DEBUGGING

io.on('connection', (socket) => {
  // console.log('[SOCKET] New connection:', socket.id);
  // Join user room for notifications
  socket.on('join_user_room', (userId) => {
    socket.join(`user_${userId}`);
  });

  // Register modular socket event handlers
  registerAccountsSocketEvents(socket, io, prisma);

  // Register analytics/reporting socket events
  registerAnalyticsSocketEvents(socket);

  // Register new socket event handlers
  registerAuthSocketEvents(socket, io);
  registerSettingsSocketEvents(socket, io);
  registerUsersSocketEvents(socket, io);

});
app.get('/', (req, res) => {
  res.send('Hotel Management System API is running.');
});
app.use('/api/auth', require('./src/auth/routes'));
app.use('/api/users', require('./src/users/routes'));
app.use('/api/admin', require('./src/roles/routes'));
app.use('/api/reports', require('./src/reports/routes'));
app.use('/api/accounts', require('./src/accounts/routes'));
app.use('/api/settings', require('./src/settings/routes'));

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  // isFirstTime();
  console.log(`Server running on port ${PORT}`);
});

module.exports = app;
