// @ts-check
import assert from "node:assert/strict";
import { test } from "node:test";
import { baseOf, boundsFor, FIRST, HOME, inApp, inView, isOwnBlob, langOf, MIN, originsOf, outside, pathOf, startPath } from "./rules.js";

const site = originsOf(HOME);

test("the site is the app under both of its names, and nothing else is", () => {
  assert.equal(inApp("https://www.mback.uz/view", site), true);
  assert.equal(inApp("https://mback.uz/", site), true);
  assert.equal(inApp("https://api.mback.uz/health", site), false);
  assert.equal(inApp("https://www.mback.uz.evil.example/view", site), false);
  assert.equal(inApp("https://evil.example/?https://www.mback.uz", site), false);
  assert.equal(inApp("http://www.mback.uz/", site), false);
  assert.equal(inApp("javascript:alert(1)", site), false);
  assert.equal(inApp("not an address", site), false);
});

test("a window shows Mback View and no other page of the site", () => {
  assert.equal(inView("https://www.mback.uz/view", site), true);
  assert.equal(inView("https://mback.uz/view?symbol=XAUUSD#x", site), true);
  assert.equal(inView("https://www.mback.uz/view/chart", site), true);
  assert.equal(inView("https://www.mback.uz/", site), false);
  assert.equal(inView("https://www.mback.uz/profile", site), false);
  assert.equal(inView("https://www.mback.uz/viewer", site), false);
  assert.equal(inView("https://evil.example/view", site), false);
  assert.equal(inView("not an address", site), false);
});

test("a picture the page made is its own, another page's is not", () => {
  assert.equal(isOwnBlob("blob:https://www.mback.uz/3f0c", site), true);
  assert.equal(isOwnBlob("blob:https://evil.example/3f0c", site), false);
  assert.equal(isOwnBlob("https://www.mback.uz/view", site), false);
});

test("only links, mail and Telegram leave the app", () => {
  assert.equal(outside("https://t.me/MbackApp?start=web"), "https://t.me/MbackApp?start=web");
  assert.equal(outside("tg://resolve?domain=MbackApp"), "tg://resolve?domain=MbackApp");
  assert.equal(outside("mailto:a@b.c"), "mailto:a@b.c");
  for (const url of ["file:///etc/passwd", "javascript:alert(1)", "smb://host/share", "ms-msdt:/id", "data:text/html,x", "nothing"]) assert.equal(outside(url), null);
});

test("the site developed against is this computer's, and only before packaging", () => {
  assert.equal(baseOf(["electron", ".", "--url=http://localhost:3000"], false), "http://localhost:3000");
  assert.equal(baseOf(["electron", ".", "--url=http://127.0.0.1:3000/view"], false), "http://127.0.0.1:3000");
  assert.equal(baseOf(["Mback", "--url=http://localhost:3000"], true), HOME);
  assert.equal(baseOf(["electron", ".", "--url=https://evil.example"], false), HOME);
  assert.equal(baseOf(["electron", ".", "--url=nonsense"], false), HOME);
  assert.equal(baseOf(["electron", "."], false), HOME);
  assert.deepEqual([...originsOf("http://localhost:3000")], ["http://localhost:3000"]);
});

test("it opens where it was left, if that is a page of Mback View", () => {
  assert.equal(startPath("/view"), "/view");
  assert.equal(startPath("/view/chart"), "/view/chart");
  assert.equal(startPath("/"), FIRST);
  assert.equal(startPath("/history"), FIRST);
  assert.equal(startPath("/viewer"), FIRST);
  assert.equal(startPath("//evil.example"), FIRST);
  assert.equal(startPath("/view?token=1"), FIRST);
  assert.equal(startPath("https://evil.example"), FIRST);
  assert.equal(startPath(undefined), FIRST);
  assert.equal(pathOf("https://www.mback.uz/profile?tab=1#x"), "/profile");
});

test("the window comes back where a screen still shows it", () => {
  const laptop = { x: 0, y: 25, width: 1512, height: 919 };
  const beside = { x: 1512, y: 0, width: 2560, height: 1440 };
  const was = { x: 1700, y: 100, width: 1800, height: 1100 };
  assert.deepEqual(boundsFor(was, [laptop, beside]), was);
  // The second screen is gone: in the middle of the first, no larger than it.
  assert.deepEqual(boundsFor(was, [laptop]), { width: 1391, height: 845 });
  assert.deepEqual(boundsFor(null, [beside]), { width: 1440, height: 900 });
  assert.deepEqual(boundsFor({ x: 0, y: 25, width: 300, height: 200 }, [laptop]), { width: 1391, height: 845 });
  assert.deepEqual(boundsFor({ x: "0", y: 0, width: 1000, height: 700 }, [laptop]), { width: 1391, height: 845 });
  // A small screen: never under the least.
  assert.deepEqual(boundsFor(null, [{ x: 0, y: 0, width: 800, height: 500 }]), { width: MIN.width, height: MIN.height });
  assert.deepEqual(boundsFor(null, []), { width: 1440, height: 900 });
});

test("the menus speak the site's language, else the computer's", () => {
  assert.equal(langOf("ru", "en-US"), "ru");
  assert.equal(langOf(null, "uz-Latn-UZ"), "uz");
  assert.equal(langOf("de", "ru-RU"), "ru");
  assert.equal(langOf(undefined, "de-DE"), "en");
});
