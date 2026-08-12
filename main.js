const path = require("path");
const { app, BrowserWindow, ipcMain } = require("electron");
const {
  MIN_WIDTH,
  MIN_HEIGHT_WITH_CONTROLS,
  sizingForControlVisibility,
} = require("./window-sizing");

let mainWindow;
let controlsVisible = true;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 320,
    height: 390,
    minWidth: MIN_WIDTH,
    minHeight: MIN_HEIGHT_WITH_CONTROLS,
    resizable: true,
    frame: false,
    show: false,
    alwaysOnTop: true,
    backgroundColor: "#0d0d11",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setAlwaysOnTop(true, "screen-saver");
  mainWindow.loadFile("index.html");
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.on("closed", () => { mainWindow = null; });
}

app.setAppUserModelId("com.starfox1230.radiology-timer-2026");
app.whenReady().then(createWindow);

ipcMain.on("window:minimize", () => mainWindow?.minimize());
ipcMain.on("window:close", () => mainWindow?.close());
ipcMain.on("window:set-controls-visible", (_event, visible) => {
  if (!mainWindow || visible === controlsVisible) return;
  controlsVisible = visible;
  const bounds = mainWindow.getBounds();
  const sizing = sizingForControlVisibility(bounds.height, visible);
  mainWindow.setMinimumSize(MIN_WIDTH, sizing.minHeight);
  mainWindow.setBounds({ ...bounds, height: sizing.height });
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
