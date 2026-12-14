import { contextBridge, ipcRenderer } from "electron";

// Only a narrow, named API crosses into the window (contextIsolation stays on).
contextBridge.exposeInMainWorld("desktop", {
  exportReport: (format: string) => ipcRenderer.invoke("export-report", format),
});
