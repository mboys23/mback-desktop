// Draws the app's icons from build/icon.svg with Chrome, which is all it
// needs: `npm run icons`. electron-builder makes the .icns and .ico of them.
//   build/icon-mac.png  1024, the tile at 824 with room around it, as macOS
//                       draws its own (an icon that fills the square looks
//                       too large in the Dock)
//   build/icon-win.png  1024, the tile to the edges
//   build/appx/*.png    the Microsoft Store package's own pictures, by the
//                       names and at the sizes Windows asks for
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const build = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "build");
const CHROMES = ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome"];
const chrome = process.env.CHROME ?? CHROMES.find((c) => existsSync(c));
if (!chrome) throw new Error("Chrome was not found: set CHROME to its path");

// A picture: its file under build/, its size, and the side of the tile drawn in its middle.
/** @type {{ file: string, width: number, height: number, tile: number }[]} */
const icons = [
  { file: "icon-mac.png", width: 1024, height: 1024, tile: 824 },
  { file: "icon-win.png", width: 1024, height: 1024, tile: 1024 },
];

// The Store package. Windows takes the picture nearest to what the screen
// needs: ".scale-200" is for a screen at 200%, ".targetsize-24" is the icon
// 24 pixels wide, and "_altform-unplated" is the one drawn as it is, with no
// plate behind it (the taskbar, the list of all apps).
for (const scale of [100, 200]) {
  const k = scale / 100;
  // An icon is the tile to the edges; a Start tile has it in the middle, at three fifths of the tile's height.
  icons.push(
    { file: `appx/StoreLogo.scale-${scale}.png`, width: 50 * k, height: 50 * k, tile: 50 * k },
    { file: `appx/Square44x44Logo.scale-${scale}.png`, width: 44 * k, height: 44 * k, tile: 44 * k },
    { file: `appx/SmallTile.scale-${scale}.png`, width: 71 * k, height: 71 * k, tile: 43 * k },
    { file: `appx/Square150x150Logo.scale-${scale}.png`, width: 150 * k, height: 150 * k, tile: 90 * k },
    { file: `appx/Wide310x150Logo.scale-${scale}.png`, width: 310 * k, height: 150 * k, tile: 90 * k },
    { file: `appx/LargeTile.scale-${scale}.png`, width: 310 * k, height: 310 * k, tile: 186 * k },
  );
}
for (const size of [16, 24, 32, 48, 256]) {
  for (const form of ["", "_altform-unplated"]) icons.push({ file: `appx/Square44x44Logo.targetsize-${size}${form}.png`, width: size, height: size, tile: size });
}

const svg = readFileSync(path.join(build, "icon.svg"), "utf8");
const work = mkdtempSync(path.join(tmpdir(), "mback-icons-"));
// Only what is drawn here is in build/appx: a picture left from before would go into the package too.
rmSync(path.join(build, "appx"), { recursive: true, force: true });
mkdirSync(path.join(build, "appx"));
for (const { file, width, height, tile } of icons) {
  const page = path.join(work, `${path.basename(file)}.html`);
  const box = `left:${(width - tile) / 2}px;top:${(height - tile) / 2}px;width:${tile}px;height:${tile}px`;
  writeFileSync(page, `<body style="margin:0;background:transparent"><div style="position:absolute;${box}">${svg.replace("<svg ", '<svg width="100%" height="100%" ')}</div></body>`);
  const args = ["--headless=new", "--hide-scrollbars", "--force-device-scale-factor=1", "--default-background-color=00000000", `--window-size=${width},${height}`];
  execFileSync(chrome, [...args, `--user-data-dir=${path.join(work, "profile")}`, `--screenshot=${path.join(build, file)}`, `file://${page}`], { stdio: "ignore" });
  console.log(file);
}
rmSync(work, { recursive: true, force: true });
