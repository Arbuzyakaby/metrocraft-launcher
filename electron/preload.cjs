const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('metroApi', {
  isElectron: true,
  window: {
    minimize: () => ipcRenderer.invoke('window:minimize'),
    maximize: () => ipcRenderer.invoke('window:maximize'),
    isMaximized: () => ipcRenderer.invoke('window:isMaximized'),
    onMaximizedChange: (callback) => {
      const listener = (_event, isMax) => callback(Boolean(isMax));
      ipcRenderer.on('window:maximized', listener);
      return () => ipcRenderer.removeListener('window:maximized', listener);
    },
    close: () => ipcRenderer.invoke('window:close'),
  },
  system: {
    getInfo: () => ipcRenderer.invoke('system:info'),
  },
  config: {
    load: () => ipcRenderer.invoke('config:load'),
    save: (data) => ipcRenderer.invoke('config:save', data),
  },
  fs: {
    openGameDir: (dirPath) => ipcRenderer.invoke('fs:openGameDir', dirPath),
    openExternal: (url) => ipcRenderer.invoke('fs:openExternal', url),
  },
  fabric: {
    getLoaders: () => ipcRenderer.invoke('fabric:loaders'),
    getGames: () => ipcRenderer.invoke('fabric:games'),
    installProfile: (payload) => ipcRenderer.invoke('fabric:installProfile', payload),
  },
  modrinth: {
    search: (params) => ipcRenderer.invoke('modrinth:search', params),
    install: (payload) => ipcRenderer.invoke('modrinth:install', payload),
  },
  news: {
    getWikiHtml: () => ipcRenderer.invoke('news:wikiHtml'),
  },
  mc: {
    getManifest: () => ipcRenderer.invoke('mc:manifest'),
    scanInstances: (gameDir) => ipcRenderer.invoke('mc:scanInstances', gameDir),
    pingServer: (host, port) => ipcRenderer.invoke('mc:pingServer', host, port),
    launch: (payload) => ipcRenderer.invoke('mc:launch', payload),
    onLog: (callback) => {
      const listener = (_event, entry) => callback(entry);
      ipcRenderer.on('mc:log', listener);
      return () => ipcRenderer.removeListener('mc:log', listener);
    },
  },
});
