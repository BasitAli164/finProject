const { app: electronApp, BrowserWindow, ipcMain, Notification, dialog, Tray, Menu, protocol } = require('electron');
const path = require('path');
const fs = require('fs');
const express = require('express');

const { execSync } = require("child_process");

function initDb() {
  const userDataPath = electronApp.getPath("userData");
  const dbPath = path.join(userDataPath, "hotel.db");

  // DATABASE_URL ko userData ke DB path par set karo
  process.env.DATABASE_URL = `file:${dbPath}`;

  // Agar DB file pehli dafa ban rahi hai
  if (!fs.existsSync(dbPath)) {
    console.log("📦 First run detected → creating new database...");
    fs.writeFileSync(dbPath, "");
  }

  // Har run (first ho ya update) → pending migrations apply karo
  try {
    console.log("🚀 Applying Prisma migrations...");
    execSync("npx prisma migrate deploy", { stdio: "inherit" });
    console.log("✅ Database ready");
  } catch (err) {
    console.error("❌ Failed to run migrations", err);
  }
}

// Start Express backend
const api = require('./app');
const http = require('http');

const API_PORT = process.env.PORT || 3001;
const frontendPort = 3002; // or any free port

const frontendApp = express();
frontendApp.use(express.static(path.join(__dirname, '../frontend/out')));
frontendApp.get(/^\/(?!.*\.).*$/, (req, res) => {
  res.sendFile(path.join(__dirname, '../frontend/out/login.html'));
});
frontendApp.listen(frontendPort, () => {
  console.log(`Frontend static server running at http://localhost:${frontendPort}`);
});

let server;
let tray = null;
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
      webSecurity: false,
    },
  });

  // In development, load Next.js dev server
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:3000');
  } else {
    // In production, load the built Next.js frontend via the local static server
    mainWindow.loadURL(`http://localhost:${frontendPort}/login`);
  }

  // Open DevTools in development
  if (process.env.NODE_ENV === 'development') {
    mainWindow.webContents.openDevTools();
  }
}

// Native notification
ipcMain.handle('notify', (event, { title, body }) => {
  new Notification({ title, body }).show();
});

// File export (save dialog)
ipcMain.handle('export-file', async (event, { defaultPath, data }) => {
  const { filePath } = await dialog.showSaveDialog({ defaultPath });
  if (filePath) {
    fs.writeFileSync(filePath, data, 'utf8');
    return { success: true, filePath };
  }
  return { success: false };
});

// File import (open dialog)
ipcMain.handle('import-file', async () => {
  const { canceled, filePaths } = await dialog.showOpenDialog({ properties: ['openFile'] });
  if (!canceled && filePaths.length > 0) {
    const data = fs.readFileSync(filePaths[0], 'utf8');
    return { success: true, data, filePath: filePaths[0] };
  }
  return { success: false };
});

// Print
ipcMain.handle('print', () => {
  if (mainWindow) mainWindow.webContents.print();
});

// Tray window control
ipcMain.handle('show-window', () => { if (mainWindow) mainWindow.show(); });
ipcMain.handle('hide-window', () => { if (mainWindow) mainWindow.hide(); });

function createTray() {
  tray = new Tray(path.join(__dirname, 'icons', 'icon.ico'));
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show', click: () => { if (mainWindow) mainWindow.show(); } },
    { label: 'Hide', click: () => { if (mainWindow) mainWindow.hide(); } },
    { label: 'Quit', click: () => { electronApp.quit(); } },
  ]);
  tray.setToolTip('Hotel Management System');
  tray.setContextMenu(contextMenu);
}

electronApp.whenReady().then(() => {
  // Start Express API server (backend)
  // server = http.createServer(api);
  api.listen(API_PORT, () => {
  console.log(`Server running on port ${API_PORT}`);
});

  // Start frontend static server
  // (already started above)
  initDb();
  createWindow();
  createTray();

  electronApp.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

electronApp.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    electronApp.quit();
  }
  if (server) {
    server.close();
  }
});
