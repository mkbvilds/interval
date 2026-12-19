// Interval for Mac: starts Interval's own server on this machine (127.0.0.1
// only, on a free port) and shows it in a native window.

const { app, BrowserWindow, Menu, dialog, ipcMain, shell, utilityProcess } = require("electron");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const net = require("node:net");
const path = require("node:path");

const serverDir = app.isPackaged
  ? path.join(process.resourcesPath, "server")
  : path.join(__dirname, "server-bundle");
const dataDir = path.join(app.getPath("userData"), "data");
const logDir = path.join(app.getPath("userData"), "logs");
const controlToken = randomBytes(24).toString("hex");

let server = null;
let origin = null;
let win = null;
let quitting = false;

// Pages use this to leave room for the window buttons.
app.userAgentFallback = `${app.userAgentFallback} IntervalDesktop/${app.getVersion()}`;
// Previews on the home screen start without a click, like a TV app.
app.commandLine.appendSwitch("autoplay-policy", "no-user-gesture-required");

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (!win) return createWindow();
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(main);
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on("error", reject);
    srv.listen(0, "127.0.0.1", () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

async function waitForServer(url, timeoutMs) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {}
    if (!server) throw new Error("The server stopped while starting.");
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("The server took too long to start.");
}

async function startServer() {
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(logDir, { recursive: true });
  const log = fs.createWriteStream(path.join(logDir, "server.log"), { flags: "w" });
  const port = await freePort();
  origin = `http://127.0.0.1:${port}`;

  server = utilityProcess.fork(path.join(serverDir, "server.js"), [], {
    cwd: serverDir,
    serviceName: "Interval Server",
    stdio: "pipe",
    env: {
      ...process.env,
      NODE_ENV: "production",
      PORT: String(port),
      HOSTNAME: "127.0.0.1",
      INTERVAL_DATA_DIR: dataDir,
      INTERVAL_DESKTOP: "1",
      INTERVAL_CONTROL_TOKEN: controlToken,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  });
  server.stdout?.pipe(log);
  server.stderr?.pipe(log);
  server.on("exit", (code) => {
    server = null;
    if (quitting) return;
    dialog.showErrorBox(
      "Interval stopped unexpectedly",
      `The built-in server exited (code ${code}). Details are in:\n${path.join(logDir, "server.log")}`,
    );
    app.quit();
  });

  await waitForServer(`${origin}/api/health`, 90_000);
}

function isOurs(url) {
  return origin && (url === origin || url.startsWith(origin + "/"));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: "Interval",
    titleBarStyle: "hiddenInset",
    trafficLightPosition: { x: 20, y: 24 },
    backgroundColor: "#09090a",
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  win.once("ready-to-show", () => win.show());
  win.on("closed", () => (win = null));

  // Links to other sites (archive.org, TMDB…) open in the default browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (isOurs(url) || url.startsWith("file:")) return;
    event.preventDefault();
    if (/^https?:/.test(url)) shell.openExternal(url);
  });

  if (origin) win.loadURL(origin);
  else win.loadFile(path.join(__dirname, "splash.html"));
  return win;
}

function go(pathname) {
  if (!origin) return;
  const w = win ?? createWindow();
  w.loadURL(origin + pathname);
  w.show();
}

function buildMenu() {
  const back = () => win?.webContents.navigationHistory.canGoBack() && win.webContents.navigationHistory.goBack();
  const forward = () =>
    win?.webContents.navigationHistory.canGoForward() && win.webContents.navigationHistory.goForward();

  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Interval",
        submenu: [
          { role: "about" },
          { type: "separator" },
          { label: "Settings…", accelerator: "Cmd+,", click: () => go("/settings") },
          { type: "separator" },
          { role: "services" },
          { type: "separator" },
          { role: "hide" },
          { role: "hideOthers" },
          { role: "unhide" },
          { type: "separator" },
          { role: "quit" },
        ],
      },
      { role: "editMenu" },
      {
        label: "View",
        submenu: [
          { role: "reload" },
          { role: "forceReload" },
          { type: "separator" },
          { role: "resetZoom" },
          { role: "zoomIn" },
          { role: "zoomOut" },
          { type: "separator" },
          { role: "togglefullscreen" },
          { type: "separator" },
          { role: "toggleDevTools" },
        ],
      },
      {
        label: "Go",
        submenu: [
          { label: "Back", accelerator: "Cmd+[", click: back },
          { label: "Forward", accelerator: "Cmd+]", click: forward },
          { type: "separator" },
          { label: "Home", accelerator: "Cmd+1", click: () => go("/browse") },
          { label: "Films", accelerator: "Cmd+2", click: () => go("/films") },
          { label: "My List", accelerator: "Cmd+3", click: () => go("/my-list") },
          { type: "separator" },
          { label: "Library", accelerator: "Cmd+L", click: () => go("/admin") },
          { label: "Internet Archive", click: () => go("/admin/archive") },
          { label: "Search", accelerator: "Cmd+F", click: () => go("/search") },
        ],
      },
      { role: "windowMenu" },
      {
        role: "help",
        submenu: [
          { label: "Open Data Folder", click: () => shell.openPath(dataDir) },
          { label: "Open Server Log", click: () => shell.openPath(path.join(logDir, "server.log")) },
        ],
      },
    ]),
  );
}

async function main() {
  buildMenu();

  ipcMain.handle("pick-folders", async (event) => {
    if (!isOurs(event.senderFrame?.url ?? "")) return [];
    const parent = BrowserWindow.fromWebContents(event.sender) ?? undefined;
    const result = await dialog.showOpenDialog(parent, {
      title: "Choose movie folders",
      message: "Choose the folders where you keep films. Sub-folders are included.",
      buttonLabel: "Add",
      properties: ["openDirectory", "multiSelections"],
    });
    return result.canceled ? [] : result.filePaths;
  });

  createWindow(); // shows the splash while the server starts
  try {
    await startServer();
  } catch (err) {
    dialog.showErrorBox(
      "Interval couldn't start",
      `${err.message}\n\nDetails are in:\n${path.join(logDir, "server.log")}`,
    );
    quitting = true;
    server?.kill();
    app.quit();
    return;
  }
  if (win) win.loadURL(origin);
  else createWindow();

  app.on("activate", () => {
    if (!win) createWindow();
  });
}

// Keep running with no windows open, like other Mac apps; quit with Cmd+Q.
app.on("window-all-closed", () => {});

app.on("before-quit", async (event) => {
  if (!server || quitting) return;
  // Close the database cleanly before the server stops.
  event.preventDefault();
  quitting = true;
  try {
    await fetch(`${origin}/api/shutdown`, {
      method: "POST",
      headers: { "x-interval-control": controlToken },
      signal: AbortSignal.timeout(4000),
    });
  } catch {}
  server?.kill();
  app.quit();
});
