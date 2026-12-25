const { contextBridge, ipcRenderer } = require('electron');

const on = (channel) => (fn) => ipcRenderer.on(channel, (_e, data) => fn(data));

contextBridge.exposeInMainWorld('byte', {
  init: () => ipcRenderer.invoke('init'),
  act: (action, payload) => ipcRenderer.invoke('act', action, payload),
  autostart: (value) => ipcRenderer.invoke('autostart', value),
  open: (name) => ipcRenderer.send('open', name),
  close: () => ipcRenderer.send('close'),
  chat: (text) => ipcRenderer.invoke('chat', text),
  aiConfig: () => ipcRenderer.invoke('ai-view'),
  aiSet: (config) => ipcRenderer.invoke('ai-set', config),
  aiForget: (provider) => ipcRenderer.invoke('ai-forget', provider),
  aiModels: (provider) => ipcRenderer.invoke('ai-models', provider),
  mcpSet: (on) => ipcRenderer.invoke('mcp-set', on),
  factoryLoad: () => ipcRenderer.invoke('factory-load'),
  factorySave: (text) => ipcRenderer.invoke('factory-save', text),
  factorySaveNow: (text) => ipcRenderer.sendSync('factory-save-now', text), // al cerrar la ventana
  pointer: (type) => ipcRenderer.send('pointer', type),
  icon: (dataUrl) => ipcRenderer.send('icon', dataUrl),
  onState: on('state'),
  onEvent: on('event'),
  onMotion: on('motion'),
});
