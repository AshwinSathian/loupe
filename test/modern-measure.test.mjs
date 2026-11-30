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
