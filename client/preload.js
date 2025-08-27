const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Expose any Electron-specific APIs here if needed
  isElectron: true
});