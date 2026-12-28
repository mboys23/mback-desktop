// @ts-check
// Mback for the desktop: the site in a window of its own. Nothing of the site
// is kept here, so what is deployed there is what the app shows, and the app
// itself changes only when this shell does.
//
// The page gets no more than a browser tab would: no Node, no preload, its
// own sandbox. It may go only to the site's own pages; every other link opens
// in the computer's browser (or Telegram, for the sign-in through the bot).
import { app, BrowserWindow, Menu, nativeTheme, screen, session, shell } from "electron";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildMenu } from "./menu.js";
import { baseOf, boundsFor, inApp, isOwnBlob, langOf, MIN, originsOf, outside, pathOf, startPath } from "./rules.js";

const BASE = baseOf(process.argv, app.isPackaged);
const ORIGINS = originsOf(BASE);
const OFFLINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "offline.html");
// Black, as the site is: no white flash while it loads.
const CANVAS = "#000000";
// What a page of the site may ask the computer for.
const GRANTED = new Set(["notifications", "clipboard-read", "clipboard-sanitized-write", "fullscreen"]);

// ---- What is remembered between runs: the window's place and the page ---------------

/** @typedef {{ bounds?: unknown; maximized?: boolean; path?: unknown }} State */
const stateFile = () => path.join(app.getPath("userData"), "window.json");
/** @returns {State} */
function readState() {
  try {
    const saved = JSON.parse(readFileSync(stateFile(), "utf8"));
    return typeof saved === "object" && saved !== null ? saved : {};
  } catch {
    return {};
  }
}
/** @type {State} */
let state = {};
function writeState() {
  try {
    mkdirSync(path.dirname(stateFile()), { recursive: true });
    writeFileSync(stateFile(), JSON.stringify(state));
  } catch {
    // Not remembered this time: it opens as the first time.
  }
}

// ---- Links -------------------------------------------------------------------------

/** @param {string} url */
function openOutside(url) {
  const safe = outside(url);
  if (safe) void shell.openExternal(safe);
}
const isOffline = (/** @type {string} */ url) => url.startsWith("file:") && fileURLToPath(new URL(url)) === OFFLINE;

// Every page there is, a picture's window too: it stays on the site.
app.on("web-contents-created", (_event, contents) => {
  /** @param {Electron.Event} event @param {string} url */
  const stay = (event, url) => {
    if (inApp(url, ORIGINS) || isOffline(url)) return;
    event.preventDefault();
    openOutside(url);
  };
  contents.on("will-navigate", stay);
  contents.on("will-redirect", stay);
  contents.setWindowOpenHandler(({ url }) => {
    // A snapshot of the chart, opened beside it.
    if (isOwnBlob(url, ORIGINS)) return { action: "allow", overrideBrowserWindowOptions: { backgroundColor: CANVAS, autoHideMenuBar: true, webPreferences: PAGE } };
    if (inApp(url, ORIGINS)) openWindow(pathOf(url));
    else openOutside(url);
    return { action: "deny" };
  });
  contents.on("will-attach-webview", (event) => event.preventDefault());
});

// ---- Windows -----------------------------------------------------------------------

/** @type {Electron.WebPreferences} */
const PAGE = { sandbox: true, contextIsolation: true, nodeIntegration: false, webSecurity: true, spellcheck: false };

// A load that fails is told by "did-fail-load", which shows the page for it.
/** @param {Electron.BrowserWindow} win @param {string} url */
const load = (win, url) => void win.loadURL(url).catch(() => {});

/** @param {string} [page] the page to open; the one remembered without it */
function openWindow(page) {
  const from = BrowserWindow.getFocusedWindow();
  const areas = [screen.getPrimaryDisplay(), ...screen.getAllDisplays().filter((d) => d.id !== screen.getPrimaryDisplay().id)].map((d) => d.workArea);
  // A second window steps aside from the first.
  const [x, y] = from?.getPosition() ?? [];
  const bounds = from && x !== undefined && y !== undefined ? { ...from.getNormalBounds(), x: x + 28, y: y + 28 } : boundsFor(state.bounds, areas);
  const win = new BrowserWindow({
    ...bounds,
    minWidth: MIN.width,
    minHeight: MIN.height,
    title: "Mback",
    backgroundColor: CANVAS,
    // Windows and Linux: the menu shows with Alt, the chart keeps the room.
    autoHideMenuBar: true,
    webPreferences: PAGE,
  });
  if (!from && state.maximized) win.maximize();

  const { webContents } = win;
  const remember = (/** @type {string} */ url) => {
    if (inApp(url, ORIGINS)) state.path = pathOf(url);
  };
  webContents.on("did-navigate", (_event, url, code) => {
    // A page that is no more (the one remembered, perhaps): the first one.
    if (code === 404 && inApp(url, ORIGINS) && pathOf(url) !== "/") load(win, `${BASE}/`);
    else if (code < 400) remember(url);
  });
  webContents.on("did-navigate-in-page", (_event, url, isMainFrame) => {
    if (isMainFrame) remember(url);
  });
  // No network, or the site is down: a page of the app's own, which goes back
  // by itself. (-3: a load that another one took the place of.)
  webContents.on("did-fail-load", (_event, code, _description, url, isMainFrame) => {
    if (!isMainFrame || code === -3 || isOffline(url)) return;
    void win.loadFile(OFFLINE, { query: { to: inApp(url, ORIGINS) ? url : `${BASE}${startPath(state.path)}` } }).catch(() => {});
  });
  webContents.on("did-finish-load", () => void speak(webContents));
  // The page's process died: once more, and no more than that in a minute.
  let died = 0;
  webContents.on("render-process-gone", (_event, { reason }) => {
    if (reason === "clean-exit" || Date.now() - died < 60_000) return;
    died = Date.now();
    webContents.reload();
  });

  win.on("close", () => {
    state.bounds = win.getNormalBounds();
    state.maximized = win.isMaximized();
    writeState();
  });
  load(win, `${BASE}${page ?? startPath(state.path)}`);
  return win;
}

// ---- Menus, in the language chosen on the site --------------------------------------

/** @type {import("./menu.js").Lang | null} */
let spoken = null;
/** @param {import("./menu.js").Lang} lang */
function setMenu(lang) {
  if (lang === spoken) return;
  spoken = lang;
  const page = () => BrowserWindow.getFocusedWindow()?.webContents;
  Menu.setApplicationMenu(
    buildMenu(lang, {
      newWindow: () => void openWindow(startPath(state.path)),
      go: (to) => {
        const win = BrowserWindow.getFocusedWindow();
        if (win) load(win, `${BASE}${to}`);
        else openWindow(to);
      },
      back: () => page()?.navigationHistory.goBack(),
      forward: () => page()?.navigationHistory.goForward(),
      open: openOutside,
    }),
  );
}
/** @param {Electron.WebContents} contents */
async function speak(contents) {
  if (!inApp(contents.getURL(), ORIGINS)) return;
  const chosen = await contents.executeJavaScript('(() => { try { return localStorage.getItem("mback.lang"); } catch { return null; } })()').catch(() => null);
  setMenu(langOf(chosen, app.getLocale()));
}

// ---- The app -----------------------------------------------------------------------

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.setName("Mback");
  // Windows: its notifications and taskbar go by this name.
  app.setAppUserModelId("com.mback.desktop");
  nativeTheme.themeSource = "dark";
  // The site sees a browser, and which Mback this is.
  app.userAgentFallback = `${app.userAgentFallback.replace(/\s(?:Electron|mback-desktop|Mback)\/\S+/gi, "")} MbackDesktop/${app.getVersion()}`;

  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows();
    if (!win) return void openWindow();
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) openWindow();
  });

  void app.whenReady().then(() => {
    state = readState();
    const own = (/** @type {string | undefined} */ url) => url !== undefined && inApp(url, ORIGINS);
    session.defaultSession.setPermissionRequestHandler((contents, permission, grant, details) => grant(GRANTED.has(permission) && own(details.requestingUrl ?? contents?.getURL())));
    session.defaultSession.setPermissionCheckHandler((_contents, permission, origin) => GRANTED.has(permission) && own(origin));
    app.setAboutPanelOptions({ applicationName: "Mback", applicationVersion: app.getVersion(), copyright: "© Mback" });
    setMenu(langOf(null, app.getLocale()));
    openWindow();
  });
}
