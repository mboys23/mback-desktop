// Makes the Mac installers: `npm run dist:mac`. Signed and notarized where
// there is something to sign with, and as before ("ad hoc") where there is not.
//
// A certificate is one of:
//   CSC_LINK (+ CSC_KEY_PASSWORD)  the "Developer ID Application" certificate as a
//                                   .p12 file: its path, or the file in base64
//   the keychain                    the same certificate installed on this Mac
// Notarizing needs Apple's key as well, one of:
//   APPLE_API_KEY_P8 or APPLE_API_KEY, with APPLE_API_KEY_ID and APPLE_API_ISSUER
//                                   an App Store Connect API key: the .p8 file's
//                                   text, or its path
//   APPLE_ID, APPLE_APP_SPECIFIC_PASSWORD, APPLE_TEAM_ID
//   APPLE_KEYCHAIN_PROFILE          a profile kept by `xcrun notarytool store-credentials`
// README.md, "Imzolash va notarizatsiya", tells how to get them.
//
// Anything after `--` goes to electron-builder: `npm run dist:mac -- --dir`.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = { ...process.env };
// A secret that is not set comes from GitHub as an empty text: the same as none.
const KEYS = [
  "CSC_LINK",
  "CSC_KEY_PASSWORD",
  "CSC_NAME",
  "APPLE_API_KEY",
  "APPLE_API_KEY_P8",
  "APPLE_API_KEY_ID",
  "APPLE_API_ISSUER",
  "APPLE_ID",
  "APPLE_APP_SPECIFIC_PASSWORD",
  "APPLE_TEAM_ID",
  "APPLE_KEYCHAIN_PROFILE",
];
for (const key of KEYS) if (!env[key]?.trim()) delete env[key];

if (process.platform !== "darwin") {
  console.error("dist:mac: a Mac build is made on a Mac (or by GitHub: Actions > Installers).");
  process.exit(1);
}

const inKeychain = () => {
  try {
    return execFileSync("security", ["find-identity", "-v", "-p", "codesigning"], { encoding: "utf8" }).includes('"Developer ID Application:');
  } catch {
    return false;
  }
};
const given = Boolean(env.CSC_LINK);
const signed = env.CSC_IDENTITY_AUTO_DISCOVERY !== "false" && (given || inKeychain());

// notarytool reads the key from a file: the text given is kept in one for as long as the build runs.
let work = null;
if (signed && env.APPLE_API_KEY_P8 && !env.APPLE_API_KEY) {
  work = mkdtempSync(path.join(tmpdir(), "mback-notary-"));
  env.APPLE_API_KEY = path.join(work, `AuthKey_${env.APPLE_API_KEY_ID ?? "mback"}.p8`);
  writeFileSync(env.APPLE_API_KEY, `${env.APPLE_API_KEY_P8.trim()}\n`, { mode: 0o600 });
}
delete env.APPLE_API_KEY_P8;
const notarized = signed && Boolean(env.APPLE_API_KEY || env.APPLE_ID || env.APPLE_KEYCHAIN_PROFILE);
if (env.APPLE_API_KEY && !existsSync(env.APPLE_API_KEY)) {
  console.error(`dist:mac: APPLE_API_KEY is the path of the .p8 file, and there is none at ${env.APPLE_API_KEY}. (Its text goes to APPLE_API_KEY_P8.)`);
  process.exit(1);
}

console.log(
  !signed
    ? 'dist:mac: no "Developer ID Application" certificate: signed ad hoc, as a build of one\'s own. macOS will ask before it opens a downloaded copy.'
    : notarized
      ? `dist:mac: signing with the Developer ID certificate ${given ? "given as CSC_LINK" : "in the keychain"}, and notarizing with Apple.`
      : "dist:mac: signing with the Developer ID certificate, but NOT notarizing: Apple's key is not given (APPLE_API_KEY_P8, APPLE_API_KEY_ID, APPLE_API_ISSUER). macOS will still warn about a downloaded copy.",
);

const args = ["--mac", "--publish", "never", ...(signed ? ["-c.forceCodeSigning=true"] : ["--config", "electron-builder.adhoc.yml"]), ...process.argv.slice(2)];
const built = spawnSync(path.join(root, "node_modules", ".bin", "electron-builder"), args, { cwd: root, env, stdio: "inherit" });
if (work) rmSync(work, { recursive: true, force: true });
if (built.status !== 0) process.exit(built.status ?? 1);

// What was made is looked over as macOS will look it over.
if (signed) {
  const dist = path.join(root, "dist");
  for (const dir of readdirSync(dist).filter((d) => /^mac(-|$)/.test(d))) {
    const app = path.join(dist, dir, "Mback.app");
    if (!existsSync(app)) continue;
    const run = (/** @type {string} */ cmd, /** @type {string[]} */ list) => spawnSync(cmd, list, { encoding: "utf8" });
    const seal = run("codesign", ["--verify", "--deep", "--strict", app]);
    // Gatekeeper lets through only what is notarized.
    const gate = run("spctl", ["--assess", "--type", "execute", "-vv", app]);
    const said = `${gate.stdout}${gate.stderr}`.trim().split("\n").slice(0, 2).join("; ");
    console.log(`dist:mac: ${dir}: signature ${seal.status === 0 ? "valid" : `NOT valid (${seal.stderr.trim()})`}; Gatekeeper: ${said}`);
    if (seal.status !== 0 || (notarized && gate.status !== 0)) process.exitCode = 1;
  }
}
