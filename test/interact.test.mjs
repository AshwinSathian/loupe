import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runScript, measurePage } from "../lib/runner.mjs";
import { toFindings } from "../lib/findings.mjs";
import { chromium } from "playwright";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
let browser, page;
before(async () => { browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1024, height: 700 } }); });
after(() => browser.close());

// Run the way Playwright MCP's browser_run_code_unsafe does: a vm context holding only `page`.
async function walk(fixture, opts = {}) {
  await page.setContent(read(`./fixtures/${fixture}.html`));
  return runScript("interact-runner.js", page, opts);
}
const sels = (list) => list.map((x) => x.selector || x);

test("interact: no ring, positive tabindex, unnamed icon button, focus under a fixed footer", async () => {
  const r = await walk("focus");
  assert.deepEqual(sels(r.noVisibleFocus), ["#none"]);
  assert.deepEqual(r.positiveTabindex.map((x) => [x.selector, x.tabindex]), [["#jump", 3]]);
  assert.deepEqual(r.unnamed, [{ role: "button", count: 1 }]);
  assert.deepEqual(r.unnamedFocusable, [{ selector: "#icon", anchor: "body", key: "button|icon", role: "button", name: "" }]);
  assert.deepEqual(r.obscured, [{ selector: "#under", anchor: "body", key: "a|under", role: "link", name: "Under footer", obscured: "entirely" }]);
  assert.equal(r.trap, null);
  assert.equal(r.complete, true);
  assert.equal(await page.evaluate(() => document.activeElement === document.body), true);
});

test("interact: a widget that swallows Tab is a trap, and the walk continues past it", async () => {
  const r = await walk("trap");
  assert.equal(r.trap.kind, "cycle");
  assert.equal(r.trap.inDialog, false);
  assert.equal(r.trap.walkContinued, true);
  assert.ok(r.order.some((o) => o.endsWith("#after")), r.order.join("\n"));
  assert.equal(r.traps.length, 1);
});

test("interact: a blur handler that pulls focus back on a timer is a trap; unreached unnamed fields are counted", async () => {
  const r = await walk("trap-timer");
  assert.equal(r.trap?.selector, "#b", JSON.stringify(r.trap));
  assert.deepEqual(r.unnamed, [{ role: "textbox", count: 1 }]);
});

test("interact: focus cycling inside an open modal dialog is not a trap", async () => {
  const r = await walk("dialog");
  assert.equal(r.trap?.inDialog ?? true, true, JSON.stringify(r.trap));
  assert.deepEqual(r.order.map((o) => o.split(" ").pop()), ["#d1", "#d2"]);
  assert.equal(r.complete, true);
});

test("interact: a ring drawn by :focus-within on the parent counts as visible", async () => {
  const r = await walk("focus-within");
  assert.deepEqual(r.noVisibleFocus, []);
});

test("interact: width option is applied for the walk and the viewport restored", async () => {
  await walk("focus-clean", { width: 400 });
  assert.equal(page.viewportSize().width, 1024);
});

test("interact: controls inside a shadow root are separate stops, not a trap", async () => {
  const r = await walk("shadow-focus");
  assert.equal(r.trap, null, JSON.stringify(r.trap));
  assert.equal(r.stops, 6);
  assert.ok(r.order.some((o) => o.includes("#x >>> button:nth-of-type(5)")), r.order.join("\n"));
  assert.equal(r.complete, true);
});

test("interact: an autofocused field does not hide the controls before it", async () => {
  const r = await walk("autofocus");
  assert.deepEqual(r.unnamedFocusable.map((s) => [s.role, s.anchor]), [["button", "nav"]]);
  assert.equal(r.stops, 3);
});

test("interact: two buttons passing focus back and forth trap it, even from the first stop", async () => {
  const r = await walk("pingpong");
  assert.equal(r.trap?.kind, "cycle", JSON.stringify(r));
  assert.equal(r.trap.inDialog, false);
});

test("interact: a clean page reports nothing", async () => {
  const r = await walk("focus-clean");
  assert.equal(r.stops, 4);
  assert.deepEqual([r.noVisibleFocus, r.obscured, r.unnamedFocusable, r.positiveTabindex], [[], [], [], []]);
  assert.deepEqual(r.unnamed, []);
  assert.equal(r.trap, null);
});

// ---- loupe 3 engine fixes (test/fixtures/engine) ----
const walkFx = async (name, opts = {}) => { await page.setContent(read(`./fixtures/engine/${name}.html`)); return runScript("interact-runner.js", page, opts); };

test("interact: a control inside a shadow root in a sticky header is not covered by its own header", async () => {
  const r = await walkFx("shadow-sticky");
  assert.deepEqual(r.obscured, []);
});

test("interact: a fixed bar with pointer-events:none still covers focus", async () => {
  const r = await walkFx("pe-footer-none");
  assert.ok(r.obscured.filter((s) => s.obscured === "entirely").length >= 3, JSON.stringify(r.obscured));
});

test("interact: a ring drawn by ::after counts as visible focus", async () => {
  assert.deepEqual((await walkFx("focus-pseudo")).noVisibleFocus, []);
});

test("interact: a fixed bottom bar that hides footer links in a short window is caught", async () => {
  const r = await walkFx("footer-bar");
  const terms = r.obscured.find((s) => s.selector === "#terms");
  assert.equal(terms?.obscured, "entirely", JSON.stringify(r.obscured));
  assert.equal(terms.height, 640);
  assert.deepEqual(page.viewportSize(), { width: 1024, height: 700 });
  // The window is resized, not reloaded (bars sized by script at load keep their size): a lead, a warning.
  const f = toFindings({ interact: r }).find((x) => x.selector === "#terms");
  assert.deepEqual([f.rule, f.severity, f.sc], ["focus-obscured-short", "warn", "2.4.11"]);
});

test("interact: stops carry the element's own name for ids; a capped walk says it is incomplete", async () => {
  const r = await walkFx("base-v2");
  assert.ok(r.unnamedFocusable.some((s) => s.key === "button|del"), JSON.stringify(r.unnamedFocusable));
  await page.setContent(`${Array.from({ length: 30 }, (_, i) => `<a href="#${i}">Link ${i}</a>`).join(" ")}<button><svg width=20 height=20></svg></button>`);
  const capped = await runScript("interact-runner.js", page, { maxStops: 10 });
  assert.equal(capped.complete, false);
  const f = toFindings({ interact: capped });
  assert.ok(f.some((x) => x.rule === "coverage" && /10 stops/.test(x.detail)), JSON.stringify(f));
  assert.match(f.find((x) => x.rule === "name-unreached").detail, /not reached/);
});

test("interact: focus indicators whose change is under 3:1 are reported; the browser's own ring passes", async () => {
  await page.setContent(read("./fixtures/engine/focusring.html"));
  const raw = await measurePage(page, { only: ["interact"] });
  const f = toFindings(raw).filter((x) => x.rule === "focus-contrast");
  assert.equal(f.length, 3, JSON.stringify(f));
  assert.ok(f.every((x) => x.severity === "warn"));
  await page.setContent('<a href="#a">UA ring</a> <button>UA ring button</button>');
  assert.deepEqual(toFindings(await measurePage(page, { only: ["interact"] })).filter((x) => x.rule === "focus-contrast"), []);
});

test("interact: empty names the browser papers over (image button, area, summary, menu item checkbox) are unnamed", async () => {
  const img = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'/%3E";
  await page.setContent(`<input type="image" id="i1" src="${img}"><input type="image" id="i2" src="${img}" alt="Search">
    <img src="${img}" width="40" height="40" alt="Map" usemap="#m"><map name="m"><area id="a1" shape="rect" coords="0,0,20,20" href="#x"><area id="a2" shape="rect" coords="20,20,40,40" href="#y" alt="Sun"></map>
    <details><summary id="s1" role="none"></summary><summary>Second</summary><p>x</p></details><details><summary id="s2">Times</summary><p>y</p></details>
    <div role="menu" aria-label="Dips"><input type="checkbox" id="c1" role="menuitemcheckbox"><span aria-hidden="true">Ketchup</span><input type="checkbox" id="c2" role="menuitemcheckbox" aria-label="Mayo"></div>`);
  const r = await runScript("interact-runner.js", page, {});
  assert.deepEqual(r.unnamedFocusable.map((x) => `${x.role} ${x.selector}`).sort(), ["button #i1", "button #s1", "link #a1", "menuitemcheckbox #c1"]);
});
