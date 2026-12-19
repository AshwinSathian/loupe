import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFileSync, mkdtempSync, writeFileSync, copyFileSync, mkdirSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runAxe } from "../lib/runner.mjs";
import { toFindings, toLedger, toSarif, diff, mdEscape, mdCode, clean } from "../lib/findings.mjs";

const fixtures = new URL("./fixtures/", import.meta.url);
let server, base;
before(async () => {
  server = createServer((req, res) => {
    try { res.end(readFileSync(new URL("." + new URL(req.url, "http://x").pathname, fixtures))); }
    catch { res.statusCode = 404; res.end("<!doctype html><html lang='en'><p>Not found</p>"); }
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const cli = (...args) => new Promise((resolve) => {
  execFile(process.execPath, [new URL("../bin/loupe.mjs", import.meta.url).pathname, ...args], { timeout: 120000, cwd: fileURLToPath(new URL("..", import.meta.url)) }, (err, stdout, stderr) =>
    resolve({ code: err ? err.code : 0, stdout, stderr }));
});

test("cli: fails on measured problems, escapes page text, writes JSON", async () => {
  const dir = mkdtempSync(join(tmpdir(), "loupe-cli-"));
  const r = await cli(`${base}/cli.html`, "--only", "measure,interact", "--widths", "1440", "--json", join(dir, "out.json"));
  assert.equal(r.code, 1, r.stderr);
  assert.match(r.stdout, /\| fail \| 1\.4\.3 \|/);
  // A lone 16 px button passes 2.5.8 by the spacing exception. Apple's 44 pt goal is a touch goal:
  // never reported at a desktop width.
  assert.doesNotMatch(r.stdout, /44 pt/);
  assert.match(r.stdout, /\| fail \| 4\.1\.2 \|/);
  assert.match(r.stdout, /\| fail \| 2\.4\.11 \|/);
  assert.doesNotMatch(r.stdout, /\n## Fake/);
  assert.doesNotMatch(r.stdout, /!\[x\]\(/);
  const out = JSON.parse(readFileSync(join(dir, "out.json"), "utf8"));
  const f = out.pages[`${base}/cli.html`].findings;
  assert.ok(f.every((x) => /^[a-z0-9-]+-[0-9a-f]{12}$/.test(x.id)));
});

test("cli: --sarif writes SARIF 2.1.0, one result per finding, fingerprinted by finding id", async () => {
  const dir = mkdtempSync(join(tmpdir(), "loupe-cli-"));
  const r = await cli(`${base}/cli.html`, "--only", "measure,interact", "--widths", "1440", "--json", join(dir, "out.json"), "--sarif", join(dir, "out.sarif"));
  assert.equal(r.code, 1, r.stderr);
  const f = JSON.parse(readFileSync(join(dir, "out.json"), "utf8")).pages[`${base}/cli.html`].findings;
  const s = JSON.parse(readFileSync(join(dir, "out.sarif"), "utf8"));
  assert.equal(s.version, "2.1.0");
  const [run] = s.runs;
  assert.deepEqual(run.results.map((x) => x.partialFingerprints["loupeFindingId/v1"]), f.map((x) => x.id));
  assert.deepEqual(run.tool.driver.rules.map((x) => x.id), [...new Set(f.map((x) => x.rule))]);
  for (const x of run.results) {
    assert.equal(run.tool.driver.rules[x.ruleIndex].id, x.ruleId);
    assert.equal(x.locations[0].physicalLocation.artifactLocation.uri, `${base}/cli.html`);
    assert.ok(["error", "warning"].includes(x.level));
  }
  assert.equal(run.results.filter((x) => x.level === "error").length, f.filter((x) => x.severity === "fail").length);
});

test("cli: --sitemap reads an index one level deep, keeps the same origin, caps at --max-pages", async (t) => {
  const page = readFileSync(new URL("./fixtures/focus-clean.html", import.meta.url));
  const xml = (tag, locs) => `<?xml version="1.0"?><${tag} xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${locs.map((l) => `<${tag === "urlset" ? "url" : "sitemap"}><loc>${l}</loc></${tag === "urlset" ? "url" : "sitemap"}>`).join("")}</${tag}>`;
  let origin;
  const srv = createServer((req, res) => {
    if (req.url === "/sitemap.xml") return res.end(xml("sitemapindex", [`${origin}/pages.xml`, "https://elsewhere.example/sitemap.xml"]));
    if (req.url === "/pages.xml") return res.end(xml("urlset", [`${origin}/a?x=1&amp;y=2`, `${origin}/b`, `${origin}/c`, "https://elsewhere.example/d"]));
    res.setHeader("content-type", "text/html"); res.end(page);
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  t.after(() => srv.close());
  origin = `http://127.0.0.1:${srv.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), "loupe-cli-"));
  const r = await cli("--sitemap", `${origin}/sitemap.xml`, "--max-pages", "2", "--only", "measure", "--widths", "1440", "--json", join(dir, "out.json"));
  assert.equal(r.code, 0, r.stderr);
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(dir, "out.json"), "utf8")).pages), [`${origin}/a?x=1&y=2`, `${origin}/b`]);
  assert.match(r.stderr, /2 URLs on another origin left out/);
  assert.match(r.stderr, /sitemap lists 3 pages; measuring the first 2 \(--max-pages\)\. Not measured: http:\/\/127\.0\.0\.1:\d+\/c/);
  const bad = await cli("--sitemap", `${origin}/missing.xml`);
  assert.equal(bad.code, 2);
  assert.equal((await cli(`${base}/cli.html`, "--max-pages", "3")).code, 2);
});

test("cli: --sitemap skips a child sitemap that fails, and reads no more children once --max-pages pages are found", async (t) => {
  const page = readFileSync(new URL("./fixtures/focus-clean.html", import.meta.url));
  const xml = (tag, locs) => `<?xml version="1.0"?><${tag}>${locs.map((l) => `<${tag === "urlset" ? "url" : "sitemap"}><loc>${l}</loc></${tag === "urlset" ? "url" : "sitemap"}>`).join("")}</${tag}>`;
  let origin;
  const asked = [];
  const srv = createServer((req, res) => {
    asked.push(req.url);
    if (req.url === "/sitemap.xml") return res.end(xml("sitemapindex", [`${origin}/broken.xml`, `${origin}/pages.xml`, `${origin}/more.xml`]));
    if (req.url === "/broken.xml") { res.statusCode = 500; return res.end(); }
    if (req.url === "/pages.xml") return res.end(xml("urlset", [`${origin}/a`, `${origin}/b`]));
    if (req.url === "/more.xml") return res.end(xml("urlset", [`${origin}/c`]));
    res.setHeader("content-type", "text/html"); res.end(page);
  });
  await new Promise((r) => srv.listen(0, "127.0.0.1", r));
  t.after(() => srv.close());
  origin = `http://127.0.0.1:${srv.address().port}`;
  const dir = mkdtempSync(join(tmpdir(), "loupe-cli-"));
  const r = await cli("--sitemap", `${origin}/sitemap.xml`, "--max-pages", "2", "--only", "measure", "--widths", "1440", "--json", join(dir, "out.json"));
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stderr, /sitemap http:\/\/127\.0\.0\.1:\d+\/broken\.xml skipped: HTTP 500/);
  assert.deepEqual(Object.keys(JSON.parse(readFileSync(join(dir, "out.json"), "utf8")).pages), [`${origin}/a`, `${origin}/b`]);
  assert.ok(!asked.includes("/more.xml"), asked.join(" "));
});

test("cli: --axe merges axe-core from the working directory, drops duplicates, keeps loupe ids", async (t) => {
  // A stand-in for axe-core with its shape: a module exposing `source`, which defines axe.run and axe.version.
  const proj = mkdtempSync(join(tmpdir(), "loupe-axe-")), out = mkdtempSync(join(tmpdir(), "loupe-cli-"));
  const run = (cwd, ...args) => new Promise((resolve) => execFile(process.execPath, [new URL("../bin/loupe.mjs", import.meta.url).pathname, ...args], { timeout: 120000, cwd }, (err, stdout, stderr) => resolve({ code: err ? err.code : 0, stdout, stderr })));
  const args = (f) => [`${base}/cli.html`, "--only", "measure,interact", "--widths", "1440", "--json", join(out, f)];
  const missing = await run(proj, ...args("none.json"), "--axe");
  assert.equal(missing.code, 2);
  assert.equal(missing.stderr.trim().split("\n").length, 1);
  assert.match(missing.stderr, /npm install --save-dev axe-core/);
  const v = (id, tags, impact, target) => ({ id, tags, impact, help: `${id} help`, nodes: [{ target: [target], impact }] });
  const result = { violations: [v("button-name", ["wcag2a", "wcag412"], "critical", "body > button"), v("html-has-lang", ["wcag2a", "wcag311"], "serious", "html"), v("region", ["best-practice"], "moderate", "footer")],
    passes: [{ id: "document-title" }], incomplete: [], inapplicable: [] };
  mkdirSync(join(proj, "node_modules", "axe-core"), { recursive: true });
  writeFileSync(join(proj, "node_modules", "axe-core", "package.json"), JSON.stringify({ name: "axe-core", version: "0.0.0-test", main: "axe.js" }));
  writeFileSync(join(proj, "node_modules", "axe-core", "axe.js"), `module.exports.source = ${JSON.stringify(`window.axe = { version: "0.0.0-test", run: async () => (${JSON.stringify(result)}) };`)};`);
  t.after(() => rmSync(proj, { recursive: true, force: true }));
  const plain = await run(proj, ...args("plain.json"));
  const withAxe = await run(proj, ...args("axe.json"), "--axe");
  assert.equal(withAxe.code, 1, withAxe.stderr);
  assert.match(withAxe.stdout, /axe-core 0\\\.0\\\.0\\\-test ran 4 rules: 3 violating elements, 1 already reported by loupe and left out\./);
  const read = (f) => JSON.parse(readFileSync(join(out, f), "utf8")).pages[`${base}/cli.html`].findings;
  const a = read("axe.json"), p = read("plain.json");
  assert.deepEqual(a.filter((f) => !f.rule.startsWith("axe-")).map((f) => f.id), p.map((f) => f.id));
  assert.deepEqual(a.filter((f) => f.rule.startsWith("axe-")).map((f) => [f.rule, f.sc, f.severity]).sort(), [["axe-html-has-lang", "3.1.1", "fail"], ["axe-region", "axe", "warn"]]);
  assert.equal(plain.code, 1);
});

test("sarif: page text cannot form a link or break the line in a message", () => {
  const evil = "[click](https://evil.example)\nnext";
  const s = toSarif({ "http://x/": { findings: [{ id: "contrast-000000000000", rule: "contrast", sc: "1.4.3", severity: "fail", selector: `a[title="${evil}"]`, detail: `2:1 ${evil}`, text: evil }] } }, "0");
  const msg = s.runs[0].results[0].message.text;
  assert.doesNotMatch(msg, /\]\(|\n/);
  assert.match(msg, /\(click\)\(https/);
  assert.equal(s.runs[0].results[0].properties.selector, `a[title="${evil}"]`);
});

test("axe: results from a tampered axe are checked before use; no link syntax reaches markdown or SARIF", async () => {
  const got = { version: "1 [x](y)", rules: "lots", violations: [
    { id: "x](http://evil)", impact: "critical", tags: ["wcag2a", "wcag412"], help: "h", nodes: [{ selector: "a", impact: "critical", dup: false }] },
    { id: "ok-rule", impact: "bogus", tags: ["wcag2aa", "wcag143", {}, "x".repeat(99)], help: "see [here](http://evil)\nnext", nodes: [{ selector: "footer", impact: "bogus", dup: "yes" }, { selector: null }] },
    "junk"] };
  const ev = async (fn) => (typeof fn === "string" ? undefined : got);
  const a = await runAxe(ev, "", []);
  assert.deepEqual([a.version, a.rules, a.violations.map((v) => v.id)], ["unknown", 0, ["ok-rule"]]);
  assert.deepEqual(a.violations[0].tags, ["wcag2aa", "wcag143"]);
  assert.deepEqual(a.violations[0].nodes, [{ selector: "footer", impact: "minor", dup: false }]);
  const f = toFindings({ axe: { ...a, world: "page" } });
  assert.deepEqual(f.map((x) => [x.rule, x.severity]), [["axe-ok-rule", "warn"], ["coverage", "warn"]]);
  assert.doesNotMatch(f.map((x) => mdEscape(x.detail)).join(" "), /\]\(|\n/);
  assert.doesNotMatch(JSON.stringify(toSarif({ "http://x/": { findings: f } }, "0")), /\]\(/);
});

test("axe: a finding keeps its id when a sibling is inserted before its element", async (t) => {
  const { chromium } = await import("playwright");
  const browser = await chromium.launch();
  t.after(() => browser.close());
  const page = await browser.newPage();
  // A stand-in for axe-core, as above: it reports each img with no alt by axe's positional selector.
  const source = `window.axe = { version: "0.0.0-test", run: async () => ({ violations: [{ id: "image-alt", impact: "critical", tags: ["wcag2a", "wcag111"], help: "Images must have alt text",
    nodes: [...document.querySelectorAll("img:not([alt])")].map((el) => ({ impact: "critical", target: ["main > " + el.tagName.toLowerCase() + ":nth-child(" + ([...el.parentElement.children].indexOf(el) + 1) + ")"] })) }], passes: [], incomplete: [], inapplicable: [] }) };`;
  const ids = async (html) => {
    await page.setContent(`<main>${html}</main>`);
    const ev = (fn, arg) => page.evaluate(fn, arg);
    return toFindings({ axe: await runAxe(ev, source, []) }).map((f) => [f.rule, f.selector, f.id]);
  };
  const img = `<img id="tide-chart" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" title="Moon phase">`;
  const before = await ids(img), after = await ids(`<p>Inserted first</p>${img}`);
  assert.equal(before.length, 2);
  assert.notDeepEqual(before.map((f) => f[1]), after.map((f) => f[1])); // axe's selectors moved
  assert.deepEqual(before.map((f) => f[2]), after.map((f) => f[2]));
});

test("cli: baseline then --fail-on new passes; a new problem fails", async () => {
  const dir = mkdtempSync(join(tmpdir(), "loupe-cli-"));
  const bl = join(dir, "baseline.json");
  const w = await cli(`${base}/cli.html`, "--only", "measure", "--widths", "1440", "--baseline", bl, "--update-baseline");
  assert.equal(w.code, 0, w.stderr);
  const saved = JSON.parse(readFileSync(bl, "utf8"));
  assert.deepEqual([saved.version, saved.only, saved.widths], [2, ["measure"], [1440]]);
  const again = await cli(`${base}/cli.html`, "--only", "measure", "--widths", "1440", "--baseline", bl);
  assert.equal(again.code, 0, again.stdout + again.stderr);
  assert.match(again.stdout, /0 new, 0 fixed/);
  // A page with a problem the baseline lacks, checked against the same baseline file keyed by URL.
  const b = JSON.parse(readFileSync(bl, "utf8"));
  b.pages[`${base}/cli.html`].findings = b.pages[`${base}/cli.html`].findings.filter((x) => x.rule !== "contrast");
  writeFileSync(bl, JSON.stringify(b));
  const worse = await cli(`${base}/cli.html`, "--only", "measure", "--widths", "1440", "--baseline", bl);
  assert.equal(worse.code, 1);
  assert.match(worse.stdout, /\| new \| fail \| 1\.4\.3 \|/);
});

test("cli: an error page is a load error, not a pass; --allow-error-status measures it", async () => {
  const r = await cli(`${base}/missing.html`, "--only", "measure");
  assert.equal(r.code, 2, r.stdout);
  assert.match(r.stderr + r.stdout, /answered HTTP 404/);
  const ok = await cli(`${base}/missing.html`, "--only", "measure", "--allow-error-status");
  assert.equal(ok.code, 0, ok.stderr);
});

test("cli: a clean page exits 0; usage errors exit 2", async () => {
  assert.equal((await cli(`${base}/focus-clean.html`, "--only", "measure,interact", "--widths", "1440")).code, 0);
  const file = await cli("file:///etc/hosts");
  assert.equal(file.code, 2);
  assert.match(file.stderr, /--allow-file/);
  assert.equal((await cli("--fail-on", "new", `${base}/cli.html`)).code, 2);
  assert.equal((await cli("javascript:alert(1)")).code, 2);
});

test("findings: ids survive a renumbered selector; diff sorts new, fixed, still", () => {
  const row = (selector, text, fg = "#999999") => ({ selector, text, fg, bg: "#ffffff", ratio: 2.8, size: 16, large: false, status: "fail" });
  const m = (rows) => [{ width: 390, colorScheme: "light", reducedMotion: "reduce", contrast: rows, targets: [] }];
  const a = toFindings({ measure: m([row("ul > li:nth-of-type(2)", "Two")]) });
  const b = toFindings({ measure: m([row("ul > li:nth-of-type(3)", "Two"), row("p", "Other", "#aaaaaa")]) });
  assert.equal(a[0].id, b.find((f) => f.text === "Two").id);
  const d = diff(b, { findings: a });
  assert.deepEqual([d.new.length, d.still.length, d.fixed.length], [1, 1, 0]);
  assert.equal(diff([], { findings: a }).fixed.length, 1);
});

test("findings: two unnamed buttons are two findings; inserting an element before them keeps both ids", () => {
  const walk = (sels) => ({ unnamedFocusable: sels.map((selector) => ({ selector, anchor: "toolbar", role: "button", name: "" })) });
  const a = toFindings({ interact: walk(["div > button:nth-of-type(1)", "div > button:nth-of-type(2)"]) });
  assert.equal(a.length, 2);
  const b = toFindings({ interact: walk(["div > button:nth-of-type(2)", "div > button:nth-of-type(3)"]) });
  assert.deepEqual(b.map((f) => f.id), a.map((f) => f.id));
  const c = toFindings({ interact: walk(["div > button:nth-of-type(1)", "div > button:nth-of-type(2)", "div > button:nth-of-type(3)"]) });
  assert.equal(diff(c, { findings: a }).new.length, 1);
});

test("findings: disabled, unmeasurable and spacing-exempt rows are not failures", () => {
  const f = toFindings({ measure: [{ width: 390, colorScheme: "light", reducedMotion: "reduce",
    contrast: [{ selector: "a", text: "x", status: "fail", disabled: true }, { selector: "b", text: "y", status: "unmeasurable" }],
    targets: [{ selector: "c", role: "button", label: "", under24: true, under44: true, spacingOk: true }] }] });
  assert.deepEqual(f.map((x) => [x.rule, x.severity]), [["target-goal", "warn"]]);
  const h = toFindings({ measure: [{ width: 1280, colorScheme: "light", reducedMotion: "reduce",
    contrast: [{ selector: "p", text: "decor", status: "fail", ariaHidden: true, ratio: 1.2, fg: "#eee", bg: "#fff", size: 16 }] }] });
  assert.deepEqual(h.map((x) => [x.rule, x.severity]), [["contrast-hidden", "warn"]]);
  assert.match(h[0].detail, /aria-hidden, exempt only if decoration/);
});

test("ledger: per criterion, elements checked, failed, warned and not measurable; ids unchanged", () => {
  const raw = {
    measure: [1440, 390].map((width) => ({ width, colorScheme: "light", reducedMotion: "reduce",
      contrast: [{ selector: "p", text: "a", status: "ok" }, { selector: "h1", text: "b", status: "fail", ratio: 2, fg: "#999", bg: "#fff", size: 16 },
        { selector: "em", text: "c", status: width === 390 ? "ok" : "unmeasurable" }, { selector: "s", text: "d", status: "unmeasurable" }, { selector: "x", text: "e", status: "fail", disabled: true }],
      targets: [{ selector: "button", role: "button", label: "", under24: false, under44: false }] })),
    interact: { stops: 4, unnamedFocusable: [{ selector: "i", role: "button", key: "i" }], unnamed: [{ role: "button", count: 3 }], focusContrast: [], noVisibleFocus: [{ selector: "a", role: "link", name: "x" }] },
    stress: [{ mode: "reflow", width: 320, checked: 7, problems: [] }, { mode: "spacing", width: 390, checked: 9, problems: [] }, { mode: "spacing", width: 1440, checked: 8, problems: [] }],
  };
  const f = toFindings(raw);
  const L = toLedger(raw, f);
  assert.deepEqual(L["1.4.3"], { checked: 3, failed: 1, warned: 0, unmeasurable: 1 });
  assert.deepEqual(L["2.5.8"], { checked: 1, failed: 0, warned: 0, unmeasurable: 0 });
  assert.deepEqual(L["4.1.2"], { checked: 4, failed: 1, warned: 2, unmeasurable: 0 });
  assert.deepEqual([L["2.4.7"].warned, L["1.4.10"].checked, L["1.4.12"].checked], [1, 7, 9]);
  assert.deepEqual(Object.keys(L).slice(0, 2), ["1.4.3", "1.4.10"]);
  // The ledger reads findings, never changes them.
  assert.deepEqual(toFindings(raw), f);
});

test("findings: error text for a terminal loses control characters and bidi overrides", () => {
  assert.equal(clean("page.evaluate: Error: \x1b]0;PWNED\x07\x1b[31mRED\x1b[0m \u202eevil\u2066"), "page.evaluate: Error: RED evil");
});

test("findings: markdown escaping neutralises headings, links, autolinks, images, HTML and new lines", () => {
  assert.equal(mdEscape("## a ![i](u) <b>|"), "\\#\\# a \\!\\[i\\]\\(u\\) \\<b\\>\\|");
  assert.equal(mdEscape("see https://x.io"), "see https\\:\\/\\/x\\.io");
  assert.equal(mdEscape("a\n# b\u2028c"), "a \\# b c");
  assert.equal(mdEscape("x".repeat(400)).length, 300);
  assert.equal(mdCode("a`b|c\n## d"), "`a'b\\|c ## d`");
});

test("cli: a touch-goal warning only at widths under 600 px", async () => {
  const r = await cli(`${base}/cli.html`, "--only", "measure", "--widths", "390");
  assert.match(r.stdout, /\| warn \| Apple 44 pt \| 16x16 button\\, under the 44 px touch goal/);
});

test("cli: fixing one unnamed button and adding another reads as one fixed, one new", async () => {
  const dir = mkdtempSync(join(tmpdir(), "loupe-cli-"));
  const page = join(dir, "page.html"), bl = join(dir, "b.json");
  copyFileSync(new URL("./fixtures/engine/base-v1.html", import.meta.url), page);
  assert.equal((await cli(page, "--allow-file", "--only", "interact", "--baseline", bl, "--update-baseline")).code, 0);
  copyFileSync(new URL("./fixtures/engine/base-v2.html", import.meta.url), page);
  const r = await cli(page, "--allow-file", "--only", "interact", "--baseline", bl);
  assert.equal(r.code, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /1 new, 1 fixed, 1 still present/);
  // A baseline from another scope, or from loupe 2.x, stops with one line.
  const scope = await cli(page, "--allow-file", "--only", "measure", "--baseline", bl);
  assert.equal(scope.code, 2);
  assert.match(scope.stderr, /--only interact/);
  writeFileSync(bl, JSON.stringify({ version: 1, pages: {} }));
  const old = await cli(page, "--allow-file", "--only", "interact", "--baseline", bl);
  assert.equal(old.code, 2);
  assert.equal(old.stderr.trim().split("\n").length, 1, old.stderr);
  assert.match(old.stderr, /--update-baseline/);
});

test("cli: crashes and bad arguments exit 2 with one clean line; relative paths work with --allow-file", async () => {
  const one = (r) => { assert.equal(r.code, 2, r.stdout + r.stderr); assert.equal(r.stderr.trim().split("\n").length, 1, r.stderr); assert.doesNotMatch(r.stderr, /\bat .*:\d+:\d+|\x1b/); };
  one(await cli(`${base}/focus-clean.html`, "--only", "measure", "--widths", "1440", "--json", "/nonexistent-dir/x.json"));
  one(await cli(`${base}/focus-clean.html`, "--storage-state", "/nonexistent.json"));
  one(await cli(`${base}/focus-clean.html`, "--timeout", "abc"));
  one(await cli(`${base}/focus-clean.html`, "--widths", "390.5"));
  one(await cli("C:\\Users\\me\\page.html"));
  one(await cli(`${base}/engine/blank.html`, "--only", "measure"));
  const rel = await cli("test/fixtures/focus-clean.html", "--allow-file", "--only", "measure", "--widths", "1440");
  assert.equal(rel.code, 0, rel.stderr);
  assert.equal((await cli("test/fixtures/focus-clean.html", "--only", "measure")).code, 2);
});

// WebKit and Firefox run when installed (npx playwright install webkit firefox); CI installs Chromium only.
import pw from "playwright";
import { existsSync } from "node:fs";
for (const engine of ["webkit", "firefox"]) {
  const have = (() => { try { return existsSync(pw[engine].executablePath()); } catch { return false; } })();
  test(`cli: ${engine} finds the same keyboard problems`, { skip: !have && `${engine} not installed` }, async () => {
    const r = await cli(`${base}/cli.html`, "--only", "interact", "--browser", engine);
    assert.equal(r.code, 1, r.stderr);
    assert.match(r.stdout, /\| fail \| 2\.4\.11 \|/);
    assert.match(r.stdout, /\| fail \| 4\.1\.2 \|/);
    assert.doesNotMatch(r.stdout, /2\.1\.2/);
  });
}

test("findings: language and direction from measure.js's script field (3.2)", () => {
  const sc = (over) => ({ lang: "en", langKnown: true, letters: 400, dominant: "Arabic", langMismatch: { declared: "en", expects: ["Latin"], dominant: "Arabic", share: 98, letters: 400 },
    dir: null, direction: "ltr", rtlText: true, cursiveSpacing: [{ selector: "p.label", key: "p|الأكثر طلبًا", text: "الأكثر طلبًا", letterSpacing: "2.34px", fontSize: "13px" }], ...over });
  const run = (script) => toFindings({ measure: [1440, 390].map((width) => ({ width, colorScheme: "light", reducedMotion: "reduce", script })) });
  const f = run(sc());
  assert.deepEqual(f.map((x) => [x.rule, x.severity, x.sc]), [["lang-script-mismatch", "fail", "3.1.1"], ["cursive-letter-spacing", "warn", "CSS Text 3"], ["page-direction", "warn", "W3C i18n"]]);
  assert.match(f[0].detail, /lang="en" but 98% of 400 letters .* are Arabic script/);
  // one finding per page, whatever the number of widths
  assert.equal(f.filter((x) => x.rule === "lang-script-mismatch").length, 1);
  // no lang at all is its own failure; a lang outside the table is a coverage note, never a fail
  assert.deepEqual(run(sc({ lang: null, langMismatch: null, rtlText: false, cursiveSpacing: [] })).map((x) => [x.rule, x.severity]), [["lang-missing", "fail"]]);
  assert.deepEqual(run(sc({ lang: "xx", langKnown: false, langMismatch: null, rtlText: false, cursiveSpacing: [] })).map((x) => [x.rule, x.severity]), [["coverage", "warn"]]);
  // a correct right-to-left page: nothing
  assert.deepEqual(run(sc({ lang: "ar", langMismatch: null, dir: "rtl", direction: "rtl", cursiveSpacing: [] })), []);
  // an empty page (no letters) is not called languageless
  assert.deepEqual(run(sc({ lang: null, letters: 0, langMismatch: null, rtlText: false, cursiveSpacing: [] })), []);
  // the ledger counts 3.1.1 as checked once
  const raw = { measure: [{ width: 1440, colorScheme: "light", reducedMotion: "reduce", script: sc() }] };
  assert.deepEqual(toLedger(raw, toFindings(raw))["3.1.1"], { checked: 1, failed: 1, warned: 0, unmeasurable: 0 });
});

test("findings: a link told apart by colour alone is a 1.4.1 failure, one per link across widths and schemes (3.2)", () => {
  const craft = (link) => ({ linkColorOnly: [{ selector: "p > a", key: "a|terms", text: "terms of sale", link, around: "#333333", ratio: 1.69 }] });
  const f = toFindings({ measure: [["light", "#555555"], ["dark", "#aaaaaa"]].map(([colorScheme, c]) => ({ width: 1440, colorScheme, reducedMotion: "reduce", craft: craft(c) })) });
  assert.deepEqual(f.map((x) => [x.rule, x.severity, x.sc, x.in]), [["link-color-only", "fail", "1.4.1", ["1440/light/reduce", "1440/dark/reduce"]]]);
  assert.match(f[0].detail, /^link #555555 on text #333333 is 1\.69:1 with no underline/);
});
