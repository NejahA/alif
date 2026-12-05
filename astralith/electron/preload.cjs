const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('astralithDesktop', {
  isElectron: true,
  platform: 'desktop',
  version: '1.0.0'
});
