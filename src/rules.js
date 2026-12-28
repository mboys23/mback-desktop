// @ts-check
// What the window may open and where it goes: nothing of Electron here, so
// that node can test it (rules.test.js).

export const HOME = "https://www.mback.uz";
// The site answers under both names; the bare one redirects to the other.
const NAMES = [HOME, "https://mback.uz"];
// The app is Mback View alone: it opens there, and the rest of the site (the
// landing, Mback Cashback) is for the computer's browser.
export const FIRST = "/view";
/** Whether a page of the site is one of Mback View's. @param {string} path */
export const isView = (path) => path === FIRST || path.startsWith(`${FIRST}/`);

export const MIN = { width: 900, height: 600 };
const USUAL = { width: 1440, height: 900 };

/**
 * The site being developed against, while the app is not packaged:
 * `electron . --url=http://localhost:3000`. Only this computer's own.
 * @param {string[]} argv
 * @param {boolean} packaged
 */
export function baseOf(argv, packaged) {
  if (packaged) return HOME;
  const asked = argv.find((a) => a.startsWith("--url="))?.slice(6);
  if (!asked) return HOME;
  try {
    const url = new URL(asked);
    return url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname) ? url.origin : HOME;
  } catch {
    return HOME;
  }
}

/** The origins that are the app. @param {string} base */
export const originsOf = (base) => new Set(base === HOME ? NAMES : [base]);

/**
 * Whether an address is the app's own. A picture the page made ("blob:")
 * has its page's origin.
 * @param {string} url
 * @param {Set<string>} origins
 */
export function inApp(url, origins) {
  try {
    return origins.has(new URL(url).origin);
  } catch {
    return false;
  }
}

/**
 * Whether an address is a page of Mback View: the only pages a window shows.
 * @param {string} url
 * @param {Set<string>} origins
 */
export function inView(url, origins) {
  try {
    return inApp(url, origins) && isView(new URL(url).pathname);
  } catch {
    return false;
  }
}

/** A picture or a file the page itself made, opened in a window of its own. @param {string} url @param {Set<string>} origins */
export const isOwnBlob = (url, origins) => url.startsWith("blob:") && inApp(url, origins);

/**
 * What may be handed to the computer's browser, mail or Telegram: the
 * address, or null for anything else (a file, a script, another program).
 * @param {string} url
 */
export function outside(url) {
  try {
    const { protocol, href } = new URL(url);
    return ["https:", "http:", "mailto:", "tg:"].includes(protocol) ? href : null;
  } catch {
    return null;
  }
}

/** The page of an address, without what was asked of it. @param {string} url */
export const pathOf = (url) => new URL(url).pathname;

/** The page to open: the one remembered, if it is one of Mback View's. @param {unknown} saved */
export const startPath = (saved) => (typeof saved === "string" && /^\/(?!\/)[\w\-./]{0,200}$/.test(saved) && isView(saved) ? saved : FIRST);

/**
 * @typedef {{ x: number; y: number; width: number; height: number }} Box
 */

/**
 * Where the window goes: where it was, if a screen still shows it there;
 * else in the middle of the first screen, no larger than it.
 * @param {unknown} saved
 * @param {Box[]} areas the screens' working areas, the main one first
 * @returns {Partial<Box> & { width: number; height: number }}
 */
export function boundsFor(saved, areas) {
  const box = /** @type {Partial<Box> | null} */ (typeof saved === "object" ? saved : null);
  const whole = (/** @type {unknown} */ n) => typeof n === "number" && Number.isFinite(n);
  if (box && whole(box.x) && whole(box.y) && whole(box.width) && whole(box.height)) {
    const { x, y, width, height } = /** @type {Box} */ (box);
    const [cx, cy] = [x + width / 2, y + height / 2];
    const shown = areas.some((a) => cx >= a.x && cx < a.x + a.width && cy >= a.y && cy < a.y + a.height && width <= a.width + 32 && height <= a.height + 32);
    if (shown && width >= MIN.width && height >= MIN.height) return { x: Math.round(x), y: Math.round(y), width: Math.round(width), height: Math.round(height) };
  }
  const first = areas[0];
  if (!first) return USUAL;
  return { width: Math.max(MIN.width, Math.min(USUAL.width, Math.round(first.width * 0.92))), height: Math.max(MIN.height, Math.min(USUAL.height, Math.round(first.height * 0.92))) };
}

/**
 * The language of the menus: the one chosen on the site, else the computer's.
 * @param {unknown} chosen
 * @param {string} locale
 * @returns {"uz" | "ru" | "en"}
 */
export function langOf(chosen, locale) {
  if (chosen === "uz" || chosen === "ru" || chosen === "en") return chosen;
  const own = locale.toLowerCase();
  return own.startsWith("uz") ? "uz" : own.startsWith("ru") ? "ru" : "en";
}
