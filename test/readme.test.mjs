import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(root + p, "utf8");
const readme = read("README.md");
const REPO = /^https:\/\/(?:github\.com\/AshwinSathian\/loupe\/(?:blob|tree)|raw\.githubusercontent\.com\/AshwinSathian\/loupe)\/main\/([^#?]*)/;
const urls = [...readme.matchAll(/\]\(([^)\s]+)\)|(?:src|href)="([^"]+)"/g)].map((m) => m[1] ?? m[2]);

// npm and Gemini render this file away from the repo, where a relative link breaks. Every link is absolute or an anchor.
test("every link and image is absolute or an in-page anchor", () => {
  assert.deepEqual(urls.filter((u) => !/^(https:\/\/|#)/.test(u)), []);
});

test("every link into this repository points at a file that exists", () => {
  const missing = urls.map((u) => REPO.exec(u)?.[1]).filter((p) => p !== undefined && p !== "" && !existsSync(root + decodeURIComponent(p)));
  assert.deepEqual(missing, []);
});

test("every in-page anchor matches a heading", () => {
  const slug = (h) => h.toLowerCase().replace(/[^\p{L}\p{N} -]/gu, "").trim().replace(/ /g, "-");
  const heads = new Set([...readme.matchAll(/^#{1,6} (.+)$/gm)].map((m) => slug(m[1])));
  assert.deepEqual(urls.filter((u) => u.startsWith("#") && !heads.has(u.slice(1))), []);
});

test("images have alt text and stay inside the size budget", () => {
  // Badges carry their label as alt text; every other image needs a description.
  for (const [, u] of readme.matchAll(/srcset="([^"]+)"/g)) assert.ok(statSync(root + REPO.exec(u)[1]).size <= 100 * 1024, `${u} is over 100 KB`);
  const imgs = [...readme.matchAll(/<img\b[^>]*>|!\[[^\]]*\]\([^)]*\)/g)].map((m) => m[0]).filter((i) => !/shields\.io|badge\.svg/.test(i));
  assert.ok(imgs.length >= 1);
  for (const i of imgs) {
    assert.ok(/alt="[^"]{20,}"|!\[[^\]]{20,}\]/.test(i), `alt text missing or short: ${i.slice(0, 60)}`);
    const src = /src="([^"]+)"|\]\(([^)]+)\)/.exec(i); const p = REPO.exec(src[1] ?? src[2])?.[1];
    assert.ok(p && statSync(root + p).size <= 100 * 1024, `${p} is over 100 KB`);
  }
});

test("one h1, and headings never skip a level", () => {
  const noFence = readme.replace(/```[\s\S]*?```/g, "");
  const levels = [...noFence.matchAll(/^(#{1,6}) /gm)].map((m) => m[1].length);
  assert.equal(levels.filter((l) => l === 1).length, 1);
  levels.reduce((prev, l) => { assert.ok(l <= prev + 1, `h${prev} then h${l}`); return l; });
});

// Name Apple for the HIG and for the non-affiliation line, not on every rule. MWG is named where it is first used.
test("Apple is named twice at most, and the HIG and MWG are defined", () => {
  assert.ok((readme.match(/Apple/g) ?? []).length <= 2, "Apple appears more than twice");
  assert.match(readme, /Apple's Human Interface Guidelines \(HIG\)/);
  assert.match(readme, /Modern Web Guidance \(MWG\)/);
  assert.ok(readme.indexOf("(MWG)") < readme.indexOf("## Quick start"), "MWG is named before Quick start");
});

test("badges stay few and real (CI, npm, licence)", () => {
  assert.ok([...readme.matchAll(/!\[[^\]]*\]\(https:\/\/(?:img\.shields\.io|github\.com\/[^)]*badge\.svg)/g)].length <= 4);
});

// Every number the README quotes about testing comes from a file in this repository.
test("quoted eval numbers match their source files", () => {
  const result = read("evals/heldout/result.md"), notes = read("evals/heldout/notes.md");
  const n = (re, src) => Number(re.exec(src)[1]);
  assert.equal(n(/\*\*(\d+) of 9\*\*/, result), 6);
  assert.match(readme, /in 6 of 9 pairs/);
  assert.match(notes, /numbered 24 for loupe and 38 without it, inflated 40 and 52/);
  assert.match(readme, /\(24 against 38\) or inflated \(40 against 52\)/);
  const act = JSON.parse(read("evals/act/result.json")).totals;
  assert.equal(`${act.caught} of ${act.failed}, ${act.falseAlarms} in ${act.notFailed}`, "57 of 62, 7 in 126");
  assert.match(readme, /caught 57 of 62 failing cases, with 7 false alarms in 126/);
  assert.equal(Object.values(JSON.parse(read("evals/act/result.json")).rules).filter((r) => !r.proposed).length, 12);
  const mut = JSON.parse(read("evals/mutation/result.json"));
  assert.equal(`${mut.defects.detected} of ${mut.defects.total}, ${mut.decoys.clean} of ${mut.decoys.total}`, "12 of 12, 8 of 8");
  assert.match(readme, /plants 12 defects[\s\S]*plus 8 decoys[\s\S]*detected 12 of 12 and stayed quiet on all 8/);
  assert.match(result, /0 \| yes/); // no Blockers on the control
  // The control (web-good): judges preferred the review without loupe in 2 of 3 pairs, and the README says so.
  const control = [...result.matchAll(/^\| pair\d+ \| \w+ \| web-good \| (\d) \| (\d) \|/gm)].map((m) => Number(m[1]) < Number(m[2]));
  assert.equal(control.filter(Boolean).length, 2);
  assert.match(readme, /in 2 of the 3 control pairs/);
  assert.match(readme, /in 2 of 3 pairs/);
  // ACT: the share caught and the false-alarm rate in the README match the totals.
  assert.equal(Math.round((100 * act.caught) / act.failed), 92);
  assert.equal(Math.round((100 * act.falseAlarms) / act.notFailed), 6);
  assert.match(readme, /92% caught, 6% false alarms/);
});

test("the lead sentence stays short, and the counts it leans on match their sources", () => {
  assert.match(readme, /covers 12 ACT rules/);
  assert.match(read("evals/heldout/notes.md"), /put 10 findings in their top severity tier|10 findings in their top severity tier/);
  assert.match(readme, /put 10 findings in their top tier/);
  assert.match(readme, /all 18 reports/);
  assert.equal(readdirSync(root + "evals/heldout/runs", { recursive: true }).filter((f) => /\.md$/.test(f)).length, 18);
  const lead = /^\*\*(.+?)\*\*/m.exec(readme)[1];
  assert.ok(lead.length < 120, `${lead.length} characters`);
});

test("the README installs the Playwright version and major the package uses", () => {
  const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
  const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
  for (const [, v] of readme.matchAll(/(?<![\w/-])playwright@([\d.]+)/g)) assert.equal(v, pkg.dependencies.playwright);
  for (const [, v] of readme.matchAll(/loupe-review@(\d+)/g)) assert.equal(v, pkg.version.split(".")[0]);
});

// Every option `loupe --help` lists has a row in the README's CLI options table.
test("the README's CLI options table lists every option in loupe --help", async () => {
  const { execFileSync } = await import("node:child_process");
  const help = execFileSync(process.execPath, [root + "bin/loupe.mjs", "--help"]).toString();
  const table = /<summary>CLI options<\/summary>([\s\S]*?)<\/details>/.exec(readme)[1];
  const missing = [...new Set(help.match(/--[a-z][a-z-]+/g))].filter((o) => !table.includes(`\`${o}`) && !table.includes(` ${o}`));
  assert.deepEqual(missing, []);
  assert.match(table, /loupe scan/);
});
