const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("studio", {
  open: () => ipcRenderer.invoke("project:open"),
  approve: () => ipcRenderer.invoke("project:approve"),
  save: (project) => ipcRenderer.invoke("project:save", project),
});
