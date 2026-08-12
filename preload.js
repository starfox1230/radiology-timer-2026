const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktop", {
  minimize: () => ipcRenderer.send("window:minimize"),
  close: () => ipcRenderer.send("window:close"),
  setControlsVisible: (visible) =>
    ipcRenderer.send("window:set-controls-visible", Boolean(visible)),
});
