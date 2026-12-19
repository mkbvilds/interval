// The small bridge between Interval's pages and macOS.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("intervalDesktop", {
  /** Opens the native folder picker; resolves to the chosen paths ([] if cancelled). */
  pickFolders: () => ipcRenderer.invoke("pick-folders"),
});
