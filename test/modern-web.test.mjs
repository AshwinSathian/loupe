import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const mwg = JSON.parse(read("test/fixtures/mwg-ids.json"));
const WEB = ["components", "behaviors", "foundations", "platform"].map((n) => `references/augment/modern-web-${n}.md`);
const EXT = "references/augment/modern-web-extensions.md";
const ALL = [...WEB, EXT];

// Entries are "### <id>" blocks inside a file; an H2 starts a topic.
const entries = (file) => {
  const out = [];
  let h2 = null, cur = null;
  for (const line of read(file).split("\n")) {
    if (line.startsWith("## ")) { h2 = line.slice(3).trim(); cur = null; continue; }
    const m = /^### ([\w-]+)\s*$/.exec(line);
    if (m) { cur = { id: m[1], h2, file, lines: [] }; out.push(cur); continue; }
    if (cur) cur.lines.push(line);
  }
  return out;
};
const all = Object.fromEntries(ALL.map((f) => [f, entries(f)]));

test("every file exists", () => { for (const f of ALL) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), f); });

test("all 210 Modern Web Guidance ids are covered exactly once, none unknown", () => {
  const seen = new Map();
  for (const f of WEB) for (const e of all[f]) seen.set(e.id, (seen.get(e.id) || 0) + 1);
  const want = Object.keys(mwg.ids);
  assert.equal(want.length, 210);
  assert.deepEqual(want.filter((i) => !seen.has(i)), [], "ids with no entry");
  assert.deepEqual([...seen].filter(([i]) => !mwg.ids[i]).map(([i]) => i), [], "entries that are not guides");
  assert.deepEqual([...seen].filter(([, n]) => n > 1).map(([i]) => i), [], "ids covered twice");
  assert.ok(read("references/augment/modern-web-platform.md").includes("prompt-api"), "the prompt-api alias is named");
});

test("every Chrome extension guide is covered exactly once", () => {
  const ids = all[EXT].map((e) => e.id);
  assert.deepEqual([...ids].sort(), Object.keys(mwg.extensionIds).sort());
});

test("each entry carries Pass, Baseline, Legacy, Modern and at least one tagged, tested check", () => {
  const bad = [];
  for (const f of ALL) for (const e of all[f]) {
    const body = e.lines.join("\n");
    const pass = /^Pass: (.+?) · Baseline: (.+?) · Guide: (\S+)/m.exec(body);
    const notReviewed = /^Pass: none\b/m.test(body) && /Not reviewed:/.test(body);
    if (!pass && !notReviewed) { bad.push(`${e.id}: no Pass · Baseline · Guide line`); continue; }
    if (pass) {
      const nums = pass[1].split(/,\s*/);
      if (!nums.every((n) => /^[1-9]$/.test(n) || n === "none")) bad.push(`${e.id}: Pass ${pass[1]}`);
      if (!pass[3].endsWith(`/${e.id}`)) bad.push(`${e.id}: Guide ${pass[3]} does not end in the id`);
      if (!/^Legacy: \S/m.test(body)) bad.push(`${e.id}: no Legacy`);
      if (!/^Modern: \S/m.test(body)) bad.push(`${e.id}: no Modern`);
    }
    if (notReviewed) continue;
    const checks = body.split("\n").filter((l) => /^- \[(MUST|SHOULD|CONSIDER)\] /.test(l));
    if (!checks.length) bad.push(`${e.id}: no check line`);
    for (const c of checks) if (!/\((DOM|source|screenshot|manual)(, (DOM|source|screenshot|manual))*\)|\((DOM|source|screenshot|manual)\)/.test(c)) bad.push(`${e.id}: check without a test tag: ${c.slice(0, 60)}`);
  }
  assert.deepEqual(bad, []);
});

test("no check outranks WCAG: a MUST names a success criterion or a security hole", () => {
  const weak = [];
  for (const f of ALL) for (const e of all[f]) for (const l of e.lines)
    if (/^- \[MUST\] /.test(l) && !/\b[1-4]\.\d{1,2}\.\d{1,2}\b|WCAG|security|cross-site|XSS|injection|hole|origin|credential|exploit/i.test(l)) weak.push(`${e.id}: ${l.slice(0, 90)}`);
  assert.deepEqual(weak, []);
});

test("the four files carry the CC BY 4.0 attribution, and NOTICE and the Gemini archive carry it too", () => {
  for (const f of ALL) {
    const head = read(f).split("\n").slice(0, 12).join("\n");
    assert.match(head, /^Source: Modern Web Guidance, https:\/\/github\.com\/GoogleChrome\/modern-web-guidance, copyright Google, CC BY 4\.0 \(https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/\)/m, f);
    assert.match(head, /Summarised and modified by loupe/, f);
    assert.match(head, /^Snapshot: 2026-11-30 \(Modern Web Guidance skill version 2026_11_16-268fb9ea\)/m, f);
  }
  const notice = read("NOTICE");
  assert.match(notice, /Modern Web Guidance/);
  assert.match(notice, /CC BY 4\.0|Creative Commons Attribution 4\.0/);
  assert.match(notice, /MDN/);
  const items = /ITEMS = \[(.*?)\]/s.exec(read("tools/build_extension.py"))[1];
  assert.match(items, /"NOTICE"/);
  assert.match(items, /"LICENSE"/);
});

test("no entry tells the reader to run the MWG CLI or load an unpinned CDN file", () => {
  for (const f of ALL) {
    const t = read(f);
    assert.doesNotMatch(t, /npx -y modern-web-guidance|npx modern-web-guidance|pnpx modern-web-guidance/, f);
    for (const l of t.split("\n")) if (/@latest/.test(l)) assert.match(l, /unpinned|floating|pinned|never|override/i, `${f}: ${l.slice(0, 80)}`);
  }
});

// 3.0 has no per-pass load table: a reviewer reaches a guide through `loupe lookup <id>` (a lead or a
// check names the id), and a section with no guide entries must be named by a check's Source.
test("every guide entry is reachable through lookup by its id", async () => {
  const { lookup } = await import("../lib/checks.mjs");
  const missing = [];
  for (const f of ALL) for (const e of all[f]) if (!lookup(e.id).split("\n").includes(`## ${e.id} (${f})`)) missing.push(`${f}: ${e.id}`);
  assert.deepEqual(missing, []);
});

test("a guide id looked up ranks its own entry first", { todo: "lib/checks.mjs lookup: an exact ### id must outrank an Apple H2 of the same word (icons, motion, accessibility, privacy)" }, async () => {
  const { lookup } = await import("../lib/checks.mjs");
  const wrong = [];
  for (const f of WEB) for (const e of all[f]) {
    const first = lookup(e.id).split("\n")[0];
    if (!first.startsWith(`## ${e.id} (references/augment/modern-web-`)) wrong.push(`${e.id}: ${first}`);
  }
  assert.deepEqual(wrong, []);
});

test("no modern-web section is orphaned: it holds guide entries or a check cites it", async () => {
  const { loadChecks } = await import("../lib/checks.mjs");
  const sources = [...loadChecks().byId.values()].map((c) => c.source).join("\n");
  // Read at fix time from the file a lookup names; never a source of findings on its own.
  const FIX_TIME = new Set(["Where loupe overrides these guides", "Extension rules from the skill", "What loupe adds for extension surfaces"]);
  const orphans = [];
  for (const f of ALL) {
    const h2s = read(f).split("\n").filter((l) => l.startsWith("## ")).map((l) => l.slice(3).trim());
    for (const h of h2s) {
      if (FIX_TIME.has(h) || all[f].some((e) => e.h2 === h)) continue;
      if (!sources.includes(`${f} "${h}`)) orphans.push(`${f}: "${h}"`);
    }
    assert.ok(h2s.includes("Where loupe overrides these guides"), `${f} has no overrides section`);
  }
  assert.deepEqual(orphans, []);
  // And every modern-web section a check cites exists.
  const real = new Set(ALL.flatMap((f) => read(f).split("\n").filter((l) => /^#{2,3} /.test(l)).map((l) => `${f} "${l.replace(/^#+ /, "").trim()}`)));
  const cited = [...sources.matchAll(/(references\/augment\/modern-web-[\w-]+\.md) "([^"]+)"/g)].map((m) => `${m[1]} "${m[2]}`);
  assert.deepEqual(cited.filter((c) => ![...real].some((r) => r.startsWith(c))), []);
});

test("README and CHANGELOG quote the counts the tests enforce", () => {
  const scanRules = [...read("scripts/web_scan.py").matchAll(/^    \("([a-z-]+)", "/gm)].length;
  const legacy = JSON.parse(read("test/fixtures/mwg-legacy-rules.json")).rules.length;
  const guides = Object.keys(mwg.ids).length, ext = Object.keys(mwg.extensionIds).length;
  assert.equal([scanRules, legacy, guides, ext].join(), "51,52,210,23");
  const readme = read("README.md"), log = read("CHANGELOG.md").split("\n## 2.2.0")[0];
  for (const [name, text] of [["README", readme], ["CHANGELOG", log]]) {
    assert.match(text, new RegExp(`${guides} guides`), `${name}: guides`);
    assert.match(text, new RegExp(`${scanRules} (source rules|legacy patterns)`), `${name}: scan rules`);
    assert.match(text, new RegExp(`${legacy} \\x60?legacy-scan\\x60? rules`), `${name}: legacy rules`);
    assert.match(text, new RegExp(`${ext} Chrome-extension guides`), `${name}: extension guides`);
  }
});
