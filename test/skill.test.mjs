import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const root = new URL("..", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
const skill = read("SKILL.md");

test("SKILL.md stays inside Claude Code's 5,000-token compaction budget", () => {
  // Calibration: 1.0's SKILL.md was 16,230 characters and about 3,700 tokens (CHANGELOG 1.0.0), about
  // 4.4 characters per token. 19,000 characters is about 4,300 tokens, which leaves a margin for the
  // estimate being off.
  assert.ok(skill.length < 19000, `SKILL.md is ${skill.length} characters`);
});

test("frontmatter fits the Agent Skills spec (name, description up to 1,024 characters)", () => {
  const fm = /^---\n([\s\S]*?)\n---\n/.exec(skill)[1];
  const name = /^name: (.*)$/m.exec(fm)[1].trim();
  const description = /^description: (.*)$/m.exec(fm)[1].trim();
  assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/);
  assert.ok(name.length <= 64);
  assert.ok(description.length > 0 && description.length <= 1024, `${description.length} characters`);
  // Unquoted YAML: ": " or " #" inside the value makes strict parsers (npx skills, PyYAML) reject the file.
  // 2.4.0 shipped "each target: WCAG ..." and `npx skills add` found no skill.
  assert.ok(!/: | #/.test(description), "description must not contain ': ' or ' #' (invalid as plain YAML)");
  assert.ok(!/^["'&*!|>%@`{[]/.test(description), "description must not start with a YAML indicator");
});

test("every script and reference SKILL.md and the workflow files name exists", () => {
  const text = [skill, read("references/workflow-intake.md"), read("references/workflow-passes.md")].join("\n");
  const paths = new Set([...text.matchAll(/`(?:\$\{CLAUDE_SKILL_DIR\}\/)?((?:scripts|references|bin)\/[\w./-]+\.(?:js|py|mjs|md))`/g)].map((m) => m[1]));
  assert.ok(paths.size > 10);
  for (const p of paths) assert.ok(existsSync(new URL(p, root)), `${p} is named but missing`);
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
