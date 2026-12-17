import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const src = read("../scripts/ruler.js");
let browser, page, r;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.setContent(read("./fixtures/outline/ruler.html"));
  r = await page.evaluate(`(${src})()`);
});
after(() => browser.close());

test("type: distinct sizes with counts and the 15/16 near-duplicate", () => {
  assert.ok(r.type.sizes.some(([px]) => px === 15));
  assert.deepEqual(r.type.nearDuplicates.find((d) => d.a === 15), { a: 15, b: 16, counts: [1, 12] });
});

test("text: a 1100 px paragraph at line height 1.2 is outside the ranges, with its values", () => {
  const ex = r.text.outside.examples.find((e) => e.selector === "#long");
  assert.ok(ex.ch > 90, ex);
  assert.equal(ex.lineHeight, 1.2);
  assert.equal(r.text.bodySize, 16);
});

test("colour: #6b7280 and #6b7281 are near-duplicate text colours", () => {
  const p = r.color.nearDuplicates.pairs.find((x) => x.a === "#6b7280" || x.b === "#6b7280");
  assert.equal(p.role, "text");
  assert.ok(p.deltaEOK < 0.02);
});

test("radius: inner 16 in outer 16 with an 8 px inset should be 8", () => {
  assert.deepEqual(r.radius.nested.examples[0], { selector: "#inner", outer: 16, inner: 16, inset: 8, concentric: 8 });
});

test("spacing: values in use, and either a base step or the best fits", () => {
  assert.ok(r.spacing.values.some(([v]) => v === 7));
  if (r.spacing.base) assert.ok(r.spacing.offBase.values.some(([v]) => v === 7));
  else assert.equal(r.spacing.fit.length, 3);
});

test("alignment: left edges at 100 and 102 with two members each", () => {
  assert.deepEqual(r.align.nearMiss.map((m) => [m.a, m.b, ...m.counts]), [[100, 102, 2, 2]]);
});

test("buttons: four slightly different primary variants, counted per viewport", () => {
  assert.equal(r.buttons.primaryVariants, 4);
  assert.equal(r.buttons.primary.count, 5);
  assert.ok(r.buttons.variants.find((v) => v.primary && v.height === 42));
});

test("headings, truncation, icons, motion", () => {
  assert.equal(r.headings.order, "1124");
  assert.equal(r.headings.h1, 2);
  assert.equal(r.headings.main, 0);
  assert.deepEqual(r.headings.skips.examples[0].selector, "h4");
  assert.equal(r.truncated.examples[0].selector, "#trunc");
  assert.deepEqual(r.icons.sizes.map(([s]) => s).sort(), ["16x16", "18x18"]);
  assert.deepEqual(r.motion.durations[0], ["transition 0.2s", 5]);
  assert.deepEqual(r.motion.easings[0], ["ease-out", 5]);
});

test("spacing base is inferred, not assumed: a page on 5 gets 5", async () => {
  const p = await browser.newPage();
  await p.setContent(`<body style="margin:0">${Array.from({ length: 12 }, (_, i) => `<div style="margin:${[5, 10, 15, 20, 30][i % 5]}px;padding:${[10, 20][i % 2]}px">x</div>`).join("")}</body>`);
  const q = await p.evaluate(`(${src})()`);
  assert.equal(q.spacing.base, 5);
  await p.close();
});

test("leaves no globals", async () => {
  const n = await page.evaluate(() => Object.keys(window).length);
  await page.evaluate(`(${src})()`);
  assert.equal(await page.evaluate(() => Object.keys(window).length), n);
});
