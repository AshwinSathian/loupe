import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync } from "node:fs";
import { createServer } from "node:http";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { chromium } from "playwright";
import { toFindings } from "../lib/findings.mjs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const src = read("../scripts/measure.js");
const ids = JSON.parse(read("./fixtures/mwg-ids.json")).ids;
let browser, page, server, base;
before(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  server = createServer((req, res) => {
    try { res.end(readFileSync(new URL("./fixtures" + new URL(req.url, "http://x").pathname, import.meta.url))); } catch { res.statusCode = 404; res.end(); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await browser.close(); server.close(); });

const modern = async (name) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.setContent(read(`./fixtures/${name}.html`));
  return (await page.evaluate(`(${src})()`)).modern;
};
const rule = (m, r) => m.find((x) => x.rule === r);

test("modern: legacy page plants every measured rule", async () => {
  const m = await modern("legacy-web");
  const expected = ["viewport-zoom-disabled", "native-role-button", "native-role-dialog", "native-role-progressbar", "native-role-switch", "native-role-menubar", "img-no-size", "lazy-lcp", "autocomplete-missing", "card-or-otp-input", "overflow-x-clip", "color-scheme-undeclared", "vh-height", "sri-missing", "stacked-bars", "autoplay-no-control"];
  assert.deepEqual(expected.filter((r) => !rule(m, r)), [], "rules that did not fire");
  assert.equal(rule(m, "autocomplete-missing").count, 2); // email, and street with autocomplete=off
  assert.equal(rule(m, "card-or-otp-input").count, 2); // the number input, and the four single-character boxes
  assert.match(rule(m, "sri-missing").examples[0].detail, /floating version/);
  assert.match(rule(m, "img-no-size").examples[0].selector, /noattr/);
  assert.equal(rule(m, "img-no-size").count, 1);
});

test("modern: clean page fires nothing (DROP cases hold)", async () => {
  const m = await modern("modern-web");
  assert.deepEqual(m, []);
});

test("modern: every rule names a guide that exists in the MWG list", async () => {
  const m = await modern("legacy-web");
  for (const r of m) assert.ok(ids[r.guide], `${r.rule} names unknown guide ${r.guide}`);
});

test("modern: a finding keeps its id when a sibling is inserted before an element with no id", async () => {
  // Elements without an id: the old key (the selector, with positions) changed when a sibling was added before them.
  const px = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";
  const ids = async (extra) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.setContent(`<!doctype html><html><head><title>t</title></head><body><main>${extra}<div role="button" tabindex="0">Save</div><img alt="" src="${px}" style="width:5px"><form><input type="email" name="email" aria-label="Email"></form></main></body></html>`);
    const m = (await page.evaluate(`(${src})()`)).modern;
    return toFindings({ measure: [{ width: 1280, colorScheme: "light", reducedMotion: "no-preference", modern: m, contrast: [], targets: [] }] }).filter((f) => f.rule.startsWith("modern-")).map((f) => f.id).sort();
  };
  const before = await ids(""), after = await ids(`<div role="button" tabindex="0">Cancel</div><img alt="" src="${px}" style="width:7px"><p>new</p>`);
  assert.ok(before.length >= 3, `${before.length} findings`);
  assert.deepEqual(before.filter((i) => !after.includes(i)), [], "ids that disappeared when siblings were inserted before the elements");
});

test("modern: page-level findings do not take their id from the page text", async () => {
  const ids = async (title) => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.setContent(`<!doctype html><html><head><title>${title}</title><style>@media (prefers-color-scheme: dark){body{background:#111}}</style></head><body><h1>${title}</h1></body></html>`);
    const m = (await page.evaluate(`(${src})()`)).modern;
    return toFindings({ measure: [{ width: 1280, colorScheme: "light", reducedMotion: "no-preference", modern: m, contrast: [], targets: [] }] }).map((f) => f.id);
  };
  const a = await ids("First title"), b = await ids("A different title");
  assert.ok(a.length >= 1);
  assert.deepEqual(a, b);
});

test("modern: strings from the page are clipped", async () => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.setContent(`<meta name="viewport" content="user-scalable=no, ${"x".repeat(5000)}"><input type="email" aria-label="${"y".repeat(5000)}">`);
  const m = (await page.evaluate(`(${src})()`)).modern;
  for (const r of m) for (const e of r.examples) assert.ok(e.detail.length <= 160 && e.selector.length <= 160 && e.key.length <= 60, `${r.rule} ${e.detail.length}`);
  assert.ok(m.length >= 2);
});

test("modern: findings are warn only, ids are stable across runs", () => {
  const m = [{ rule: "vh-height", guide: "css-layout", sc: null, count: 1, examples: [{ selector: ".hero", detail: "height in vh" }] }];
  const measure = [{ width: 1440, colorScheme: "light", reducedMotion: "no-preference", modern: m, contrast: [], targets: [] }];
  const a = toFindings({ measure }), b = toFindings({ measure });
  assert.equal(a.length, 1);
  assert.equal(a[0].severity, "warn");
  assert.equal(a[0].rule, "modern-vh-height");
  assert.equal(a[0].id, b[0].id);
});

test("modern: the CLI reports them as warnings and does not fail the run", async () => {
  const dir = mkdtempSync(join(tmpdir(), "loupe-modern-"));
  const out = join(dir, "o.json");
  const r = await new Promise((res) => execFile(process.execPath, [new URL("../bin/loupe.mjs", import.meta.url).pathname, `${base}/legacy-web.html`, "--only", "measure", "--widths", "1280", "--json", out], { timeout: 120000 }, (err, stdout, stderr) => res({ code: err ? err.code : 0, stdout, stderr })));
  const f = JSON.parse(readFileSync(out, "utf8")).pages[`${base}/legacy-web.html`].findings.filter((x) => x.rule.startsWith("modern-"));
  assert.ok(f.length >= 10, `${f.length} modern findings`);
  assert.ok(f.every((x) => x.severity === "warn"));
  assert.match(r.stdout, /\| warn \| 1\.4\.4 \|/);
});


test("modern: modern warnings list after the other warnings", () => {
  const modern = [{ rule: "vh-height", guide: "css-layout", sc: null, count: 1, examples: [{ selector: ".h", key: "div|h", detail: "height in vh" }] }];
  const targets = [{ selector: "#b", role: "button", width: 30, height: 30, under24: false, under44: true, spacingOk: true, disabled: false, label: "b" }];
  const f = toFindings({ measure: [{ width: 1280, colorScheme: "light", reducedMotion: "no-preference", modern, contrast: [], targets }] });
  assert.deepEqual(f.map((x) => x.rule), ["target-goal", "modern-vh-height"]);
});
