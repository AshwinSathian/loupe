#!/usr/bin/env node
// loupe CLI: runs loupe's measurement scripts on one or more pages without a model. The subcommands that
// drive a review (review, lookup, palette, mcp) live in lib/cli-review.mjs.
// Usage: loupe [measure] <url>... [options]; `loupe --help` lists the options.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { parseArgs } from "node:util";
import { platform, arch } from "node:os";
import { pathToFileURL } from "node:url";
import { dirname, resolve } from "node:path";
import { measurePage, watchNetwork } from "../lib/runner.mjs";
import { createRequire } from "node:module";
import { toFindings, toLedger, toSarif, diff, mdEscape, mdCode, clean } from "../lib/findings.mjs";

const VERSION = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
const HELP = `loupe ${VERSION}: measure pages the way a loupe review does, without a model.

Usage: loupe [measure] <url>... [options]

  loupe review start <url>...   a design review, step by step, for any agent or model
  loupe mcp                     the same review as an MCP server on stdio
  loupe lookup <words>          the reference section for a check, a guide id or a topic
  loupe brief <words>           the checks to get right before building something (modal dialog, signup form)
  loupe palette <file.json>     check a colour scheme: contrast, both appearances, default palettes
  (loupe review --help lists the options of these)
  loupe scan <dir> [--json]     scan source for legacy web and Swift patterns, no browser (loupe scan --help)

Measuring options:
  --only <list>          measure,interact,stress (default: all three)
  --widths <list>        widths for measure and stress (default: measure 390,820,1440; stress 390,1440)
  --browser <name>       chromium (default), webkit or firefox
  --storage-state <file> Playwright storage state for pages behind a sign-in
  --wait-for <selector>  wait for this selector after load, before measuring
  --timeout <ms>         navigation timeout (default 30000)
  --json <file>          write every finding and the raw summary as JSON
  --md <file>            write the markdown summary to a file (default: stdout)
  --sitemap <url>        also measure the pages a sitemap lists (a sitemap index is read one level deep;
                         same-origin URLs only)
  --max-pages <n>        how many sitemap pages to measure (default 25); the rest are named as not measured
  --axe                  also run axe-core from this project (npm i -D axe-core) and merge its violations
  --sarif <file>         write SARIF 2.1.0 for code scanning (location: the page URL; selector in the message)
  --baseline <file>      compare with a baseline; report new, fixed and still-present findings
  --update-baseline      write the current findings to --baseline and exit 0
  --fail-on <level>      new (default with --baseline), any (default without), none
  --allow-file           allow file: URLs and file paths (off by default)
  --allow-error-status   measure pages that answer HTTP 400 or higher (default: such a page is a load error)
  -h, --help, -v, --version

Exit codes: 0 pass, 1 findings at the --fail-on level, 2 usage, load or browser error.
Only measured, non-exempt problems are "fail"; heuristics are "warn" and never fail a run.
Coverage warnings say what a run could not measure (sampled, capped, iframes): read them before a pass.
Run baselines and checks on the same machine image: fonts change text widths and target sizes.`;

// Every message is one line with no control characters: page-controlled text reaches it.
const die = (msg) => { process.stderr.write(`loupe: ${clean(msg)}\n`); process.exit(2); };
// Anything that escapes (a write that fails, a browser that dies) is exit 2, never 1 ("findings").
process.on("uncaughtException", (e) => die(e && e.message || String(e)));
process.on("unhandledRejection", (e) => die(e && e.message || String(e)));
if (process.argv[2] === "scan") process.exit(await (await import("../lib/scan.mjs")).main(process.argv.slice(3)));
if (["review", "lookup", "brief", "palette", "mcp"].includes(process.argv[2])) process.exit(await (await import("../lib/cli-review.mjs")).main(process.argv.slice(2)));
let args;
try {
  args = parseArgs({
    allowPositionals: true,
    options: {
      only: { type: "string" }, widths: { type: "string" }, browser: { type: "string", default: "chromium" },
      "storage-state": { type: "string" }, "wait-for": { type: "string" }, timeout: { type: "string", default: "30000" },
      json: { type: "string" }, md: { type: "string" }, sarif: { type: "string" }, sitemap: { type: "string" }, axe: { type: "boolean" }, "max-pages": { type: "string" }, baseline: { type: "string" }, "update-baseline": { type: "boolean" },
      "fail-on": { type: "string" }, "allow-file": { type: "boolean" }, "allow-error-status": { type: "boolean" },
      help: { type: "boolean", short: "h" }, version: { type: "boolean", short: "v" },
    },
  });
} catch (e) { die(`${e.message} (loupe --help lists the options)`); }
const o = args.values;
if (o.help) { console.log(HELP); process.exit(0); }
if (o.version) { console.log(VERSION); process.exit(0); }
const urls = args.positionals[0] === "measure" ? args.positionals.slice(1) : args.positionals;
if (!urls.length && !o.sitemap) die("no URL given (loupe --help lists the options)");
// A path to an existing file (relative, absolute, or C:\\...) becomes a file: URL.
for (const [i, u] of urls.entries()) {
  if (!/^[a-z][a-z0-9+.-]+:\/\//i.test(u) && !/^(javascript|data|about|blob):/i.test(u) && existsSync(u)) {
    if (!o["allow-file"]) die(`${u} is a file: add --allow-file to measure it`);
    urls[i] = pathToFileURL(u).href;
  }
}
for (const u of urls) {
  let p;
  try { p = new URL(u); } catch { die(`not a URL or an existing file: ${u}`); }
  if (/^[a-z]:$/i.test(p.protocol)) die(`not a URL or an existing file: ${u} (a Windows path needs to exist here, or use file:///${u.replace(/\\/g, "/")} with --allow-file)`);
  if (p.protocol === "file:" && !o["allow-file"]) die(`file: URLs need --allow-file: ${u}`);
  if (!["http:", "https:", "file:"].includes(p.protocol)) die(`only http, https and file URLs: ${u}`);
}
const only = new Set((o.only || "measure,interact,stress").split(",").map((s) => s.trim()));
for (const s of only) if (!["measure", "interact", "stress"].includes(s)) die(`unknown --only value: ${s}`);
if (!["chromium", "webkit", "firefox"].includes(o.browser)) die(`unknown --browser: ${o.browser}`);
const failOn = o["fail-on"] || (o.baseline ? "new" : "any");
if (!["new", "any", "none"].includes(failOn)) die(`unknown --fail-on: ${failOn}`);
if (o["update-baseline"] && !o.baseline) die("--update-baseline needs --baseline <file>");
if (failOn === "new" && !o.baseline) die("--fail-on new needs --baseline <file>");
const widths = o.widths ? o.widths.split(",").map(Number) : null;
if (widths && widths.some((w) => !Number.isInteger(w) || w < 200 || w > 4000)) die(`--widths must be whole numbers from 200 to 4000: ${o.widths}`);
const timeout = Number(o.timeout);
if (!Number.isInteger(timeout) || timeout <= 0) die(`--timeout must be a whole number of milliseconds: ${o.timeout}`);
if (o["storage-state"] && !existsSync(o["storage-state"])) die(`--storage-state file not found: ${o["storage-state"]}`);
for (const k of ["json", "md", "sarif"]) if (o[k] && !existsSync(dirname(resolve(o[k])))) die(`--${k}: folder not found for ${o[k]}`);
const maxPages = Number(o["max-pages"] ?? 25);
if (!Number.isInteger(maxPages) || maxPages < 1) die(`--max-pages must be a whole number from 1: ${o["max-pages"]}`);
if (o["max-pages"] && !o.sitemap) die("--max-pages needs --sitemap <url>");
if (o.sitemap) {
  let sm;
  try { sm = new URL(o.sitemap); } catch { die(`--sitemap is not a URL: ${o.sitemap}`); }
  if (!["http:", "https:"].includes(sm.protocol)) die(`--sitemap needs an http or https URL: ${o.sitemap}`);
  // <loc> values, entities decoded. A sitemap index lists sitemaps: read those once, never deeper.
  // A child sitemap that fails (soft) is a warning and is skipped; the top one is required.
  const locs = async (u, soft = false) => {
    const fail = (why) => { if (!soft) die(`cannot read sitemap ${u}: ${why}`); process.stderr.write(`loupe: sitemap ${clean(u)} skipped: ${clean(why)}\n`); return null; };
    let res;
    try { res = await fetch(u, { signal: AbortSignal.timeout(timeout) }); } catch (e) { return fail(e.cause?.message || e.message); }
    if (!res.ok) return fail(`HTTP ${res.status}`);
    const xml = await res.text();
    const ent = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
    const list = [...xml.matchAll(/<loc>\s*(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?\s*<\/loc>/g)].map((m) => m[1].trim().replace(/&(amp|lt|gt|quot|apos);/g, (_, k) => ent[k]));
    return { index: /<sitemapindex[\s>]/.test(xml), list };
  };
  const top = await locs(sm.href);
  const sameOrigin = (u) => { try { const x = new URL(u); return x.origin === sm.origin ? x.href : null; } catch { return null; } };
  let other = 0;
  const keep = (list) => list.map(sameOrigin).filter((u) => u || (other++, false));
  let found = keep(top.list);
  // Children are read only until --max-pages pages are found.
  if (top.index) {
    const all = new Set();
    for (const s of found) { if (all.size >= maxPages) break; for (const u of keep((await locs(s, true))?.list || [])) if (!urls.includes(u)) all.add(u); }
    found = [...all];
  }
  found = [...new Set(found)].filter((u) => !urls.includes(u));
  if (!found.length && !urls.length) die(`no same-origin page URLs in sitemap ${o.sitemap}`);
  if (other > 0) process.stderr.write(`loupe: sitemap: ${other} URL${other > 1 ? "s" : ""} on another origin left out\n`);
  if (found.length > maxPages) process.stderr.write(`loupe: sitemap lists ${found.length} pages; measuring the first ${maxPages} (--max-pages). Not measured: ${clean(found.slice(maxPages, maxPages + 5).join(", "))}${found.length > maxPages + 5 ? ", ..." : ""}\n`);
  urls.push(...found.slice(0, maxPages));
}
// axe-core comes from the project being checked (D1: never bundled), resolved from the working directory.
let axe = null;
if (o.axe) {
  try { axe = createRequire(pathToFileURL(resolve("noop.js")).href)("axe-core"); }
  catch { die("--axe needs axe-core in this project: run npm install --save-dev axe-core here, or leave out --axe"); }
  if (typeof axe.source !== "string") die("--axe: the axe-core found here has no source text; install axe-core 4 or later");
}
const scope = { only: ["measure", "interact", "stress"].filter((x) => only.has(x)), widths, ...(o.axe ? { axe: true } : {}) };
// The baseline is read before any page loads, so a wrong one costs nothing. Version 2 (loupe 3) keys
// findings differently from 2.x and records the scope it was made with.
let base = null;
if (o.baseline && !o["update-baseline"]) {
  if (!existsSync(o.baseline)) process.stderr.write(`loupe: baseline ${clean(o.baseline)} not found; every finding counts as new\n`);
  else {
    try { base = JSON.parse(readFileSync(o.baseline, "utf8")); } catch (e) { die(`cannot read baseline ${o.baseline}: ${e.message}`); }
    if (base.version !== 2) die(`baseline ${o.baseline} was written by loupe 2.x; finding ids changed in loupe 3, so re-create it with --update-baseline`);
    const fmt = (x) => `--only ${x.only.join(",")}${x.widths ? ` --widths ${x.widths.join(",")}` : ""}${x.axe ? " --axe" : ""}`;
    if (fmt(base) !== fmt(scope)) die(`baseline ${o.baseline} was made with ${fmt(base)}; run with the same options, or re-create it with --update-baseline`);
  }
}

let pw, pwVersion = "unknown";
try {
  pw = await import("playwright");
  pwVersion = JSON.parse(readFileSync(createRequire(import.meta.url).resolve("playwright/package.json"), "utf8")).version;
} catch { die("Playwright is not installed. Run: npm install playwright"); }
let browser;
try { browser = await pw[o.browser].launch(); }
catch (e) { die(`could not start ${o.browser}. Install the build this Playwright (${pwVersion}) expects: npx -y playwright@${pwVersion} install ${o.browser}\n${e.message.split("\n")[0]}`); }

const env = { tool: `loupe ${VERSION}`, browser: `${o.browser} ${browser.version()}`, playwright: pwVersion, platform: `${platform()}-${arch()}` };
const pages = {};
let loadError = false;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...(o["storage-state"] ? { storageState: o["storage-state"] } : {}) });
  for (const url of urls) {
    const page = await context.newPage();
    try {
      const network = watchNetwork(page);
      const response = await page.goto(url, { waitUntil: "load", timeout });
      // A 404 or 500 page has few problems of its own and would pass: treat it as a load error instead.
      if (response && response.status() >= 400 && !o["allow-error-status"]) throw new Error(`the page answered HTTP ${response.status()} (use --allow-error-status to measure it anyway)`);
      if (o["wait-for"]) await page.waitForSelector(o["wait-for"], { timeout });
      const raw = await measurePage(page, { only: scope.only, widths: widths || undefined, interact: { width: 1440 }, network, axe: axe?.source });
      const findings = toFindings(raw);
      pages[url] = { findings, ledger: toLedger(raw, findings), raw };
    } catch (e) {
      loadError = true;
      pages[url] = { error: clean(e.message.split("\n")[0]) };
      process.stderr.write(`loupe: ${clean(url)}: ${pages[url].error}\n`);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

if (base) for (const k of ["browser", "platform"]) if (base.env && base.env[k] !== env[k]) process.stderr.write(`loupe: baseline ${k} was "${clean(base.env[k])}", now "${env[k]}"; text widths may differ\n`);

if (o["update-baseline"]) {
  if (loadError) die("a page failed to load; baseline not written");
  const out = { version: 2, created: new Date().toISOString(), env, ...scope, pages: Object.fromEntries(Object.entries(pages).map(([u, p]) => [u, { findings: p.findings.map(({ id, rule, sc, severity, selector, detail }) => ({ id, rule, sc, severity, selector, detail })) }])) };
  writeFileSync(o.baseline, JSON.stringify(out, null, 2) + "\n");
  console.log(`loupe: baseline written to ${o.baseline} (${Object.values(out.pages).reduce((n, p) => n + p.findings.length, 0)} findings)`);
  process.exit(0);
}

// Markdown summary. Every page-controlled string goes through mdEscape.
const lines = [`## loupe ${VERSION}`, "", `${env.browser}, ${env.platform}. Fail = measured and not exempt; warn = heuristic or advisory.`, ""];
let failing = 0;
for (const [url, p] of Object.entries(pages)) {
  lines.push(`### ${mdEscape(url)}`, "");
  if (p.error) { lines.push(`Could not measure: ${mdEscape(p.error)}`, ""); continue; }
  const d = base ? diff(p.findings, base.pages?.[url]) : null;
  const fails = p.findings.filter((f) => f.severity === "fail");
  const counted = failOn === "none" ? [] : failOn === "new" ? (d ? d.new : p.findings).filter((f) => f.severity === "fail") : fails;
  failing += counted.length;
  lines.push(`${fails.length} fail, ${p.findings.length - fails.length} warn` + (d ? `; against the baseline: ${d.new.length} new, ${d.fixed.length} fixed, ${d.still.length} still present` : ""), "");
  if (p.raw.axe) { const a = p.raw.axe, nodes = a.violations.flatMap((v) => v.nodes), dup = nodes.filter((n) => n.dup).length;
    lines.push(`axe-core ${mdEscape(a.version)} ran ${a.rules} rules: ${nodes.length} violating element${nodes.length === 1 ? "" : "s"}, ${dup} already reported by loupe and left out.`, ""); }
  const isNew = d ? new Set(d.new.map((f) => f.id)) : null;
  const row = (f) => `| ${isNew ? (isNew.has(f.id) ? "new" : "") + " | " : ""}${f.severity} | ${f.sc} | ${mdEscape(f.detail)}${f.text ? ` "${mdEscape(f.text)}"` : ""} | ${mdCode(f.selector)} |`;
  if (p.findings.length) {
    lines.push(isNew ? "| | Severity | Criterion | Finding | Where |" : "| Severity | Criterion | Finding | Where |", isNew ? "|---|---|---|---|---|" : "|---|---|---|---|");
    for (const f of p.findings.slice(0, 60)) lines.push(row(f));
    if (p.findings.length > 60) lines.push("", `and ${p.findings.length - 60} more in the JSON output.`);
    lines.push("");
  }
  const led = Object.entries(p.ledger);
  if (led.length) {
    lines.push("Ledger: elements checked per criterion, and how many failed, were warned or could not be measured. Not a score.", "", "| Criterion | Checked | Fail | Warn | Not measurable |", "|---|---|---|---|---|");
    for (const [sc, c] of led) lines.push(`| ${sc} | ${c.checked ?? "not counted"} | ${c.failed} | ${c.warned} | ${c.unmeasurable} |`);
    lines.push("");
  }
  if (d && d.fixed.length) lines.push(`Fixed since the baseline: ${d.fixed.map((f) => `${mdEscape(f.sc)} ${mdEscape(f.detail)}`).slice(0, 20).join("; ")}`, "");
}
const md = lines.join("\n");
if (o.md) writeFileSync(o.md, md + "\n"); else console.log(md);
if (o.json) writeFileSync(o.json, JSON.stringify({ env, failOn, pages }, null, 2) + "\n");
if (o.sarif) writeFileSync(o.sarif, JSON.stringify(toSarif(pages, VERSION), null, 2) + "\n");
process.exit(loadError ? 2 : failing ? 1 : 0);
