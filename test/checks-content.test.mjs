// The check files in references/checks/ are what any model, small ones included, applies step by step.
// These tests keep every line machine-readable, honest about its basis and cap, and small enough per packet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";

const root = new URL("../", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const STEPS = ["purpose", "structure", "visual", "interaction", "content", "accessibility", "distinctiveness", "redteam"];
const LINE = /^- `([a-z]+)\.([a-z0-9-]+)` \[((?:all|web|apple)(?:,(?:web|apple))*)\] \[max (Blocker|Major|Minor|Polish)\] \[(MUST|SHOULD|CONSIDER|Web|Research|Taste)\] \[(text|image|flow|source)\] (.+?) Source: (.+)$/;
const SRC = /^(references\/[\w./-]+\.md) "([^"]+)"$/;
const RANK = { Polish: 0, Minor: 1, Major: 2, Blocker: 3 };

const files = Object.fromEntries(STEPS.map((s) => [s, read(`references/checks/${s}.md`)]));
const checks = [];
const headers = {};
for (const [step, text] of Object.entries(files)) {
  const lines = text.split("\n");
  const first = lines.findIndex((l) => l.startsWith("- "));
  headers[step] = lines.slice(0, first).join("\n");
  for (const l of lines.slice(first)) {
    if (!l.trim()) continue;
    const m = LINE.exec(l);
    checks.push(m
      ? { step, line: l, prefix: m[1], id: `${m[1]}.${m[2]}`, targets: m[3].split(","), max: m[4], basis: m[5], need: m[6], rule: m[7], sources: [...m[8].matchAll(/references\/[\w./-]+\.md "[^"]+"/g)].map((x) => x[0]), rawSource: m[8] }
      : { step, line: l, bad: true });
  }
}

// Headings of a reference file, H2 and H3 (H3 holds Modern Web Guidance ids).
const headingCache = new Map();
const sections = (path) => {
  if (!headingCache.has(path)) {
    const map = new Map();
    let cur = null;
    for (const l of read(path).split("\n")) {
      const h = /^#{2,3} (.+?)\s*$/.exec(l);
      if (h) { cur = []; map.set(h[1], cur); continue; }
      if (cur) cur.push(l);
    }
    headingCache.set(path, map);
  }
  return headingCache.get(path);
};

test("the checks folder holds exactly the eight steps", () => {
  const found = readdirSync(new URL("references/checks/", root)).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.md$/, "")).sort();
  assert.deepEqual(found, [...STEPS].sort());
});

test("every check line parses in the contract format and has a breaking condition", () => {
  assert.deepEqual(checks.filter((c) => c.bad).map((c) => c.line.slice(0, 90)), []);
  assert.deepEqual(checks.filter((c) => !/ Breaks: /.test(` ${c.rule}`)).map((c) => c.id), []);
});

test("ids are unique and carry their step as prefix", () => {
  const ids = checks.map((c) => c.id);
  assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), []);
  assert.deepEqual(checks.filter((c) => c.prefix !== c.step).map((c) => c.id), []);
});

test("every Source names a file that exists and a heading in it", () => {
  const bad = [];
  for (const c of checks) {
    if (c.sources.join("; ") !== c.rawSource) bad.push(`${c.id}: Source is not a "; " list of path "heading" pairs`);
  }
  for (const c of checks) for (const s of c.sources) {
    const m = SRC.exec(s);
    if (!m) { bad.push(`${c.id}: malformed source ${s}`); continue; }
    if (!existsSync(new URL(m[1], root))) { bad.push(`${c.id}: no file ${m[1]}`); continue; }
    if (!sections(m[1]).has(m[2])) bad.push(`${c.id}: no heading "${m[2]}" in ${m[1]}`);
  }
  assert.deepEqual(bad, []);
});

test("Apple tags only on Apple-only checks, copied from a tagged line in the cited Apple section", () => {
  const bad = [];
  for (const c of checks.filter((x) => ["MUST", "SHOULD", "CONSIDER"].includes(x.basis))) {
    if (c.targets.join() !== "apple") { bad.push(`${c.id}: Apple tag on a web-reachable check`); continue; }
    const [, path, head] = SRC.exec(c.sources[0]);
    if (!path.startsWith("references/apple/")) { bad.push(`${c.id}: Apple tag cites ${path}`); continue; }
    if (!sections(path).get(head).some((l) => l.includes(`[${c.basis}]`))) bad.push(`${c.id}: no [${c.basis}] line in "${head}"`);
  }
  assert.deepEqual(bad, []);
});

test("caps are honest: Taste stays at Major or below, Blockers need WCAG, an Apple MUST, or money, consent, data or a false claim", () => {
  const bad = [];
  for (const c of checks) {
    if (c.basis === "Taste" && RANK[c.max] > RANK.Major) bad.push(`${c.id}: Taste above Major`);
    if (c.max !== "Blocker") continue;
    if (c.basis === "Web" && !/WCAG \d\.\d\.\d+/.test(c.rule)) bad.push(`${c.id}: Web Blocker names no WCAG criterion`);
    if (["SHOULD", "CONSIDER"].includes(c.basis)) bad.push(`${c.id}: ${c.basis} cannot reach Blocker`);
    if (c.basis === "Research" && !/money|charge|pay|price|fee|consent|data|loss|lost|false|cancel|preselect|trial/i.test(c.rule)) bad.push(`${c.id}: Research Blocker outside money, consent, data or a false claim`);
  }
  assert.deepEqual(bad, []);
});

test("each step's packet for one target stays under 2,500 tokens and 25 checks", () => {
  const over = [];
  for (const step of STEPS) for (const target of ["web", "apple"]) {
    const mine = checks.filter((c) => c.step === step && (c.targets.includes("all") || c.targets.includes(target)));
    const tokens = Math.ceil((headers[step].length + mine.reduce((n, c) => n + c.line.length + 1, 0)) / 4);
    if (tokens > 2500 || mine.length > 25) over.push(`${step}/${target}: ${mine.length} checks, ${tokens} tokens`);
  }
  assert.deepEqual(over, []);
});

test("check files use plain separators (no em dashes)", () => {
  for (const [step, text] of Object.entries(files)) assert.ok(!text.includes("\u2014"), `${step}.md has an em dash`);
});
