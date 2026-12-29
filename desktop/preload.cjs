const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('cinnamonDesktop', {
  isDesktop: true,
  platform: process.platform,
});
