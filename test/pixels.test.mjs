import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";
import { measurePage, watchNetwork } from "../lib/runner.mjs";
import { decodePng } from "../lib/pixels.mjs";
import { toFindings } from "../lib/findings.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
let browser, page;
before(async () => { browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1280, height: 720 } }); });
after(() => browser.close());

// The engine path the CLI takes: isolated world, quiet wait, pixel checks. One width keeps it quick.
async function engine(html, opts = {}) {
  await page.setContent(html);
  return measurePage(page, { only: ["measure"], widths: [1280], ...opts });
}
const fx = (name) => read(`./fixtures/engine/${name}.html`);
const light = (raw) => raw.measure.find((r) => r.colorScheme === "light" && r.reducedMotion === "no-preference");
const row = (raw, t) => light(raw).contrast.find((x) => x.text.includes(t));

test("pixels: decodes a Chromium screenshot to RGBA", async () => {
  await page.setContent('<body style="margin:0"><div style="display:flex"><i style="width:2px;height:3px;background:#f00"></i><i style="width:2px;height:3px;background:#0f8"></i></div>');
  const png = decodePng(await page.screenshot({ clip: { x: 0, y: 0, width: 4, height: 3 } }));
  assert.deepEqual([png.width, png.height], [4, 3]);
  const px = (x, y) => [...png.data.subarray((y * 4 + x) * 4, (y * 4 + x) * 4 + 4)];
  assert.deepEqual(px(0, 0), [255, 0, 0, 255]);
  assert.deepEqual(px(3, 2), [0, 255, 136, 255]);
});

test("pixels: gradients, images, split backgrounds and halos are measured from the rendered page", async () => {
  const raw = await engine(fx("backgrounds"));
  for (const [t, status] of [["Grey text on a white", "fail"], ["Hello world split", "fail"], ["White on a dark gradient", "ok"], ["Some text with a halo", "fail"]]) {
    const r = row(raw, t);
    assert.equal(r.measured, "pixels", t);
    assert.equal(r.status, status, `${t}: ${r.ratio} on ${r.bg}`);
  }
  // The foreground of gradient text cannot be known: it stays unmeasurable.
  assert.equal(row(raw, "Gradient text").status, "unmeasurable");
});

test("pixels: layers outside the ancestor chain are settled by what is painted, above and below the fold", async () => {
  const hero = await engine(fx("below-fold-hero"));
  assert.equal(row(hero, "Above fold").status, "ok");
  assert.equal(row(hero, "Below fold: white").status, "ok");
  const ddd = row(hero, "Below fold: #ddd");
  assert.equal(ddd.status, "fail");
  assert.equal(ddd.measured, "pixels");
  assert.ok(ddd.ratio < 1.5, String(ddd.ratio));
  assert.deepEqual(await page.evaluate(() => [scrollX, scrollY]), [0, 0]);
  // Smooth scrolling (MDN sets it on html) must not move the page between the two screenshots.
  const smooth = await engine(fx("below-fold-hero").replace("<style>", "<style>html{scroll-behavior:smooth}"));
  assert.equal(row(smooth, "Below fold: white").status, "ok");
  assert.equal(row(smooth, "Below fold: #ddd").status, "fail");
  assert.deepEqual(await page.evaluate(() => [scrollX, scrollY]), [0, 0]);
  const pseudo = await engine(fx("pseudo-overlay"));
  assert.equal(row(pseudo, "#555").status, "fail");
  assert.equal(row(pseudo, "#444").status, "fail");
  const out = await engine(fx("outside-parent"));
  assert.equal(row(out, "Badge").status, "fail");
  assert.equal(row(out, "Translated").status, "fail");
});

test("animations: a finite reveal running at load is measured at its end state, not its first frame", async () => {
  const raw = await engine(fx("reveal"));
  assert.equal(row(raw, "Revealed by colour").status, "ok");
  assert.equal(row(raw, "Faded in").status, "fail");
});

test("isolated world: a page that rewrites getComputedStyle and getBoundingClientRect cannot hide failures", async () => {
  const raw = await engine(fx("hostile-lie"));
  const f = toFindings(raw);
  assert.ok(f.some((x) => x.rule === "contrast" && x.severity === "fail"), JSON.stringify(f));
  assert.equal(f.filter((x) => x.rule === "target-size").length, 2);
});

test("load: content rendered after a slow request is measured", async () => {
  await page.route("http://spa.test/data", async (r) => { await new Promise((d) => setTimeout(d, 800)); await r.fulfill({ body: "#bbb" }); });
  await page.route("http://spa.test/", (r) => r.fulfill({ contentType: "text/html", body: `<body style="background:#fff;font:16px sans-serif"><div id=app>Loading…</div><script>fetch('/data').then((r) => r.text()).then((c) => { app.innerHTML = '<p style="color:' + c + '">Rendered after the data came</p>'; })</script>` }));
  const network = watchNetwork(page);
  await page.goto("http://spa.test/");
  const raw = await measurePage(page, { only: ["measure"], widths: [1280], network });
  assert.equal(row(raw, "Rendered after").status, "fail");
  await page.unrouteAll();
});

test("load: a page with no text to measure is an error, not a pass", async () => {
  await assert.rejects(engine("<!doctype html><title>blank</title><body></body>"), /no text/);
});

test("coverage: caps raised to 2000; a sampled run and a capped pixel budget are reported", async () => {
  const many = (n) => `<body style="background:#fff;font:16px sans-serif">${Array.from({ length: n }, (_, i) => `<p>fine paragraph ${i}</p>`).join("")}<p style="color:#ccc">late low contrast</p>`;
  const f450 = toFindings(await engine(many(450)));
  assert.ok(f450.some((x) => x.rule === "contrast" && x.text.includes("late low")));
  assert.ok(!f450.some((x) => x.rule === "coverage"));
  const big = toFindings(await engine(many(2100)));
  assert.ok(big.some((x) => x.rule === "coverage" && /2000 of 2101/.test(x.detail)), JSON.stringify(big.filter((x) => x.rule === "coverage")));
  const capped = toFindings(await engine(fx("backgrounds"), { pixelBudget: 1 }));
  assert.ok(capped.some((x) => x.rule === "coverage" && /pixel/.test(x.detail)));
});

test("iframes: same-origin frames are measured; nothing is silently skipped", async () => {
  await page.setContent(fx("iframe"));
  await page.waitForFunction(() => document.querySelector("iframe").contentDocument?.body?.textContent.includes("#ddd"));
  const raw = await measurePage(page, { only: ["measure"], widths: [1280] });
  const r = row(raw, "inside a same-origin");
  assert.equal(r.status, "fail");
  assert.match(r.selector, /^iframe >>> /);
  assert.ok(!toFindings(raw).some((x) => x.rule === "coverage"));
});

test("layout shift at load is reported with its source", async () => {
  await page.goto(`data:text/html,${encodeURIComponent(fx("cls"))}`);
  const raw = await measurePage(page, { only: ["measure"], widths: [1280] });
  const cls = raw.measure[0].cls;
  assert.ok(cls.value > 0.1, JSON.stringify(cls));
  assert.ok(cls.sources.includes("#para"), JSON.stringify(cls));
  assert.ok(toFindings(raw).some((x) => x.rule === "layout-shift" && x.severity === "warn"));
});

test("hover: text contrast in the hover state of buttons and links", async () => {
  const raw = await engine(fx("hover"));
  const f = toFindings(raw).filter((x) => x.rule === "contrast-hover");
  assert.ok(f.some((x) => x.selector.includes("#bad") && x.severity === "fail"), JSON.stringify(f));
  assert.ok(f.some((x) => x.selector.includes("#tr")), "a hover colour reached through a transition");
  assert.ok(!f.some((x) => x.selector.includes("#fine")));
  assert.equal(await page.evaluate(() => document.querySelector("#bad").matches(":hover")), false);
});
