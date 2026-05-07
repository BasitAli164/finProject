const { contextBridge, ipcRenderer, clipboard } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Native notification
  notify: (title, body) => ipcRenderer.invoke('notify', { title, body }),

  // File system: export (save dialog), import (open dialog)
  exportFile: (defaultPath, data) => ipcRenderer.invoke('export-file', { defaultPath, data }),
  importFile: () => ipcRenderer.invoke('import-file'),

  // Clipboard
  copyToClipboard: (text) => clipboard.writeText(text),

  // Print
  print: () => ipcRenderer.invoke('print'),

  // Tray (show/hide window)
  showWindow: () => ipcRenderer.invoke('show-window'),
  hideWindow: () => ipcRenderer.invoke('hide-window'),
}); 