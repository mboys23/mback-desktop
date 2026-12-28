// @ts-check
// Mback for the desktop: Mback View in a window of its own. Nothing of the
// site is kept here, so what is deployed there is what the app shows, and the
// app itself changes only when this shell does.
//
// The page gets no more than a browser tab would: no Node, no preload, its
// own sandbox. It may go only to Mback View's pages; every other link, the
// rest of the site too, opens in the computer's browser (or Telegram, for the
// sign-in through the bot).
import { app, BrowserWindow, dialog, Menu, nativeTheme, screen, session, shell } from "electron";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildMenu } from "./menu.js";
import { baseOf, boundsFor, FIRST, HOME, inApp, inView, isOwnBlob, langOf, MIN, originsOf, outside, pathOf, startPath } from "./rules.js";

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

// Every page there is, a picture's window too: it stays in Mback View.
app.on("web-contents-created", (_event, contents) => {
  /** @param {Electron.Event} event @param {string} url */
  const stay = (event, url) => {
    if (inView(url, ORIGINS) || isOffline(url)) return;
    event.preventDefault();
    openOutside(url);
  };
  contents.on("will-navigate", stay);
  contents.on("will-redirect", stay);
  contents.setWindowOpenHandler(({ url }) => {
    // A snapshot of the chart, opened beside it.
    if (isOwnBlob(url, ORIGINS)) return { action: "allow", overrideBrowserWindowOptions: { backgroundColor: CANVAS, autoHideMenuBar: true, webPreferences: PAGE } };
    if (inView(url, ORIGINS)) openWindow(pathOf(url));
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
    if (inView(url, ORIGINS)) state.path = pathOf(url);
  };
  // A page of the site that is not Mback View's, reached without loading it
  // (the site's own links change the page in place): it goes to the browser,
  // and the window back to Mback View.
  // The way back is itself told of more than once: the browser opens the page once.
  let leaving = false;
  const back = (/** @type {string} */ url) => {
    if (!inApp(url, ORIGINS)) return false;
    if (inView(url, ORIGINS)) return (leaving = false);
    if (!leaving) openOutside(url);
    leaving = true;
    load(win, `${BASE}${FIRST}`);
    return true;
  };
  webContents.on("did-navigate", (_event, url, code) => {
    if (back(url)) return;
    // A page that is no more (the one remembered, perhaps): the first one.
    if (code === 404 && inView(url, ORIGINS) && pathOf(url) !== FIRST) load(win, `${BASE}${FIRST}`);
    else if (code < 400) remember(url);
  });
  webContents.on("did-navigate-in-page", (_event, url, isMainFrame) => {
    if (isMainFrame && !back(url)) remember(url);
  });
  // No network, or the site is down: a page of the app's own, which goes back
  // by itself. (-3: a load that another one took the place of.)
  webContents.on("did-fail-load", (_event, code, _description, url, isMainFrame) => {
    if (!isMainFrame || code === -3 || isOffline(url)) return;
    void win.loadFile(OFFLINE, { query: { to: inView(url, ORIGINS) ? url : `${BASE}${startPath(state.path)}` } }).catch(() => {});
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

// ---- The build for another kind of Mac ---------------------------------------------

// The Intel build on an Apple Silicon Mac runs through Rosetta, and every page
// in it is slow. Said at the start, with the way to the build that is for it.
const WRONG_BUILD = {
  uz: {
    message: "Bu Mback’ning Intel protsessorli Mac uchun versiyasi",
    detail: "Sizning Mac’ingiz Apple Silicon (M1 va undan yangi), bu versiya unda sekin ishlaydi va qotadi. Apple Silicon uchun versiyani yuklab oling.",
    get: "Yuklab olish",
    stay: "Shu holicha ochish",
  },
  ru: {
    message: "Это версия Mback для Mac с процессором Intel",
    detail: "У вас Mac на Apple Silicon (M1 и новее), на нём эта версия работает медленно и зависает. Скачайте версию для Apple Silicon.",
    get: "Скачать",
    stay: "Открыть как есть",
  },
  en: {
    message: "This is the Mback build for Intel Macs",
    detail: "Your Mac has Apple Silicon (M1 or later), and this build runs slowly and stutters on it. Download the build for Apple Silicon.",
    get: "Download",
    stay: "Open anyway",
  },
};
/** @param {Electron.BrowserWindow} win */
async function warnOfWrongBuild(win) {
  if (process.platform !== "darwin" || !app.runningUnderARM64Translation) return;
  const { message, detail, get, stay } = WRONG_BUILD[langOf(null, app.getLocale())];
  const { response } = await dialog.showMessageBox(win, { type: "warning", message, detail, buttons: [get, stay], defaultId: 0, cancelId: 1 });
  if (response === 0) openOutside(`${HOME}/download`);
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
    void warnOfWrongBuild(openWindow());
  });
}
