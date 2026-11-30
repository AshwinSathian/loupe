import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";

const url = (f) => new URL(`./fixtures/${f}`, import.meta.url).href;
const bookmark = execFileSync("node", [new URL("../tools/make-bookmarklet.mjs", import.meta.url).pathname], { encoding: "utf8" }).trim();
let browser, page;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1024, height: 700 } });
  // The panel's shadow root is closed; open it for the test only.
  await page.addInitScript(() => { const a = Element.prototype.attachShadow; Element.prototype.attachShadow = function (o) { return a.call(this, { ...o, mode: "open" }); }; });
});
after(() => browser.close());

test("the bookmarklet is a javascript: URL that runs on a page and reports contrast failures", async () => {
  assert.equal(bookmark.slice(0, 11), "javascript:");
  assert.doesNotMatch(bookmark, /\s/);
  await page.goto(url("contrast.html"));
  await page.evaluate(decodeURIComponent(bookmark.slice("javascript:".length)));
  const text = await page.evaluate(() => document.getElementById("loupe-panel-host")?.shadowRoot?.textContent ?? "");
  assert.match(text, /Text failing contrast\s*[1-9]/);
});

test("Escape closes the panel and a second run replaces it", async () => {
  await page.evaluate(decodeURIComponent(bookmark.slice("javascript:".length)));
  assert.equal(await page.locator("#loupe-panel-host").count(), 1);
  await page.keyboard.press("Escape");
  assert.equal(await page.locator("#loupe-panel-host").count(), 0);
});
