import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync, readdirSync } from "node:fs";

const root = new URL("..", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const skill = read("SKILL.md");

const OWN = ["SKILL.md", "references/workflow-intake.md", "references/report-template.md", "references/whole-app-split.md"];
const spans = (t) => [...t.matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);

test("SKILL.md stays at most 8,000 bytes", () => {
  // 3.0 moved measuring, check delivery, Impact caps and the report into the engine; SKILL.md keeps
  // only judgement, driving and talking to the user. Early rules win as instructions pile up.
  const n = Buffer.byteLength(skill);
  assert.ok(n <= 8000, `SKILL.md is ${n} bytes`);
});

test("frontmatter fits the Agent Skills spec (name, description up to 1,000 characters)", () => {
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(skill)[1];
  const name = /^name: (.*)$/m.exec(fm)[1].trim();
  const description = /^description: (.*)$/m.exec(fm)[1].trim();
  assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(name.length <= 64);
  assert.ok(description.length > 0 && description.length <= 1000, `${description.length} characters`);
  assert.equal(fm.split("\n").length, 2, "frontmatter is exactly name and description, one line each");
  // Unquoted YAML: ": " or " #" inside the value makes strict parsers (npx skills, PyYAML) reject the file.
  // 2.4.0 shipped "each target: WCAG ..." and `npx skills add` found no skill.
  assert.ok(!/: | #/.test(description), "description must not contain ': ' or ' #' (invalid as plain YAML)");
  assert.ok(!/^["'&*!|>%@`{[]/.test(description), "description must not start with a YAML indicator");
});

test("every file SKILL.md and the workflow files name exists", () => {
  const paths = new Set();
  for (const f of OWN) for (const s of spans(read(f)))
    for (const m of s.matchAll(/(?:^|[\s(=])(?:<skill dir>\/|\$\{CLAUDE_SKILL_DIR\}\/)?((?:scripts|references|bin|lib)\/[\w./-]+\.(?:js|py|mjs|md|json))/g)) paths.add(m[1]);
  assert.ok(paths.size > 10, `only ${paths.size} paths found`);
  for (const p of paths) assert.ok(existsSync(new URL(p, root)), `${p} is named but missing`);
  assert.ok(!existsSync(new URL("references/workflow-passes.md", root)), "workflow-passes.md was replaced by references/checks and lookup");
});

test("the steps SKILL.md names are the checks files, in the engine's order", async () => {
  const loop = skill.slice(skill.indexOf("## The loop"));
  const line = loop.split("\n").find((l) => /step 1 of 8/.test(l));
  const steps = [...line.matchAll(/`([a-z]+)`/g)].map((m) => m[1]);
  assert.equal(steps.length, 8, line);
  const files = readdirSync(new URL("references/checks/", root)).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3));
  assert.deepEqual([...steps].sort(), files.sort());
  steps.forEach((s, i) => assert.match(read(`references/checks/${s}.md`), new RegExp(`^Step ${i + 1} of 8\\.`, "m"), s));
});

test("every command SKILL.md shows is one the CLI accepts", () => {
  // Usage lines of the review CLI, and of the 2.x measuring CLI for `loupe <url> ...`.
  const review = /const HELP = `([\s\S]*?)`/.exec(read("lib/cli-review.mjs"))[1].split("\n").map((l) => l.trim()).filter((l) => l.startsWith("loupe "));
  const measure = /const HELP = `([\s\S]*?)`;/.exec(read("bin/loupe.mjs"))[1];
  const lead = (l) => { const w = l.split(/\s+/); const i = w.findIndex((x) => /^[<[]/.test(x)); return (i < 0 ? w : w.slice(0, i)).join(" "); };
  const cmds = spans(skill).filter((s) => /^(loupe |node <skill dir>\/bin\/loupe\.mjs |npx -y loupe-review@\d+ )/.test(s))
    .map((s) => "loupe " + s.replace(/^(loupe|node <skill dir>\/bin\/loupe\.mjs|npx -y loupe-review@\d+) /, ""));
  assert.ok(cmds.length >= 5, cmds.join("; "));
  for (const c of cmds) {
    const words = c.replace(/<[^>]*>/g, "<x>").split(/\s+/);
    const flags = words.filter((w) => w.startsWith("--"));
    if (words[1] === "<x>") { for (const f of flags) assert.ok(measure.match(/--[\w-]+/g).includes(f), `${c}: ${f} is not a loupe option`); continue; }
    const usage = review.find((u) => { const l = lead(u).split(" "); return l.every((w, i) => words[i] === w); });
    assert.ok(usage, `${c}: no such command in lib/cli-review.mjs`);
    for (const f of flags) assert.ok(usage.match(/--[\w-]+/g).includes(f), `${c}: ${f} is not an option of "${usage}"`);
  }
  // A bare option SKILL.md mentions (`--source <repo>`) belongs to some review command.
  const all = review.join(" ").match(/--[\w-]+/g);
  for (const s of spans(skill).filter((x) => x.startsWith("--"))) assert.ok(all.includes(s.split(/\s/)[0]), `${s} is not a review option`);
  // The MCP tools SKILL.md names exist.
  for (const t of ["review_start", "review_step", "review_report", "lookup", "check_palette"]) {
    assert.ok(skill.includes(`\`${t}\``), `SKILL.md does not name ${t}`);
    assert.match(read("lib/mcp.mjs"), new RegExp(`name: "${t}"`));
  }
});

test("the question cap and the 26 gate are defined once, in SKILL.md", () => {
  assert.match(skill, /at most 4 questions/);
  assert.match(skill, /\*\*26 gate\.\*\*/);
  for (const f of OWN.slice(1)) assert.doesNotMatch(read(f), /at most (four|4|five|5) questions/, f);
});

test("Gemini extension manifest is valid, and no copy of the skill is committed under skills/", () => {
  const m = JSON.parse(read("gemini-extension.json"));
  assert.match(m.name, /^[a-z0-9-]+$/); // Gemini CLI: lowercase letters, numbers, dashes
  assert.equal(m.version, JSON.parse(read("package.json")).version);
  assert.ok(m.description.length > 20);
  // A committed skills/loupe/ would be installed inside the skill by `npx skills add` and listed twice by Codex.
  assert.ok(!existsSync(new URL("skills", root)), "skills/ must not exist; the extension ships as a release asset");
});

test("plugin, marketplace and package versions agree", () => {
  const v = JSON.parse(read("package.json")).version;
  assert.equal(JSON.parse(read(".claude-plugin/plugin.json")).version, v);
  assert.equal(JSON.parse(read(".claude-plugin/marketplace.json")).plugins[0].version, v);
  assert.match(read("CHANGELOG.md"), new RegExp(`^## ${v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")} `, "m"));
});
