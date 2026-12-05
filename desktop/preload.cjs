const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("officeDesktop", {
  setLanguage: code => ipcRenderer.invoke("office:set-language", code),
  chooseFolder: () => ipcRenderer.invoke("office:choose-folder"),
  discoverAgents: () => ipcRenderer.invoke("office:discover-agents"),
});
