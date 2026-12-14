import { app, BrowserWindow, ipcMain } from "electron";
import path from "node:path";
import { mainTracker } from "./main-tracker";

const smoke = process.argv.includes("--smoke");
const userId = "electron_user";

function createWindow() {
  const win = new BrowserWindow({
    width: 640,
    height: 400,
    show: !smoke,
    webPreferences: { preload: path.join(__dirname, "preload.cjs"), contextIsolation: true },
  });
  void win.loadFile(path.join(__dirname, "..", "index.html"));
  return win;
}

app.whenReady().then(() => {
  mainTracker.track("electron_app_ready", { userId, properties: { version: app.getVersion() } });

  // The renderer asks the main process to send an event that needs the key it should not hold, or that
  // must survive the window closing. Each event name is written here, so the CLI reads it.
  ipcMain.handle("export-report", (_event, format: string) => {
    mainTracker.withUser(userId).track("electron_main_export", { properties: { format } });
    return { ok: true };
  });

  const win = createWindow();

  if (smoke) {
    // --smoke: click both buttons, wait for the renderer's batch timer, then quit.
    win.webContents.once("did-finish-load", async () => {
      await win.webContents.executeJavaScript(`document.getElementById("renderer").click(); document.getElementById("main").click();`);
      setTimeout(() => app.quit(), 7000);
    });
  }
});

// before-quit: the main process is about to exit; send what is queued first.
let flushed = false;
app.on("before-quit", async (event) => {
  if (flushed) return;
  event.preventDefault();
  mainTracker.track("electron_app_quit", { userId });
  const { delivered, pending } = await mainTracker.flush();
  console.log(`Eventra (main) flushed: ${delivered} delivered, ${pending} pending`);
  flushed = true;
  app.quit();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
