// Draws the app's icons from build/icon.svg with Chrome, which is all it
// needs: `npm run icons`. electron-builder makes the .icns and .ico of them.
//   build/icon-mac.png  1024, the tile at 824 with room around it, as macOS
//                       draws its own (an icon that fills the square looks
//                       too large in the Dock)
//   build/icon-win.png  1024, the tile to the edges
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const build = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "build");
const CHROMES = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome"];
const chrome = process.env.CHROME ?? CHROMES.find((c) => existsSync(c));
if (!chrome) throw new Error("Chrome was not found: set CHROME to its path");

const svg = readFileSync(path.join(build, "icon.svg"), "utf8");
const work = mkdtempSync(path.join(tmpdir(), "mback-icons-"));
for (const [name, tile] of /** @type {const} */ ([["icon-mac.png", 824], ["icon-win.png", 1024]])) {
  const page = path.join(work, `${name}.html`);
  const edge = (1024 - tile) / 2;
  writeFileSync(page, `<body style="margin:0;background:transparent"><div style="position:absolute;left:${edge}px;top:${edge}px;width:${tile}px;height:${tile}px">${svg.replace("<svg ", '<svg width="100%" height="100%" ')}</div></body>`);
  execFileSync(chrome, ["--headless=new", "--hide-scrollbars", "--force-device-scale-factor=1", "--default-background-color=00000000", "--window-size=1024,1024", `--user-data-dir=${path.join(work, "profile")}`, `--screenshot=${path.join(build, name)}`, `file://${page}`], { stdio: "ignore" });
  console.log(name);
}
