import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseChecks, loadChecks, checksFor, nearest, lookup, STEPS } from "../lib/checks.mjs";

const FIX = fileURLToPath(new URL("./fixtures/review/checks", import.meta.url));
const REAL = fileURLToPath(new URL("../references/checks", import.meta.url));

test("checks: parses a contract line into its fields", () => {
  const { checks, errors } = parseChecks('- `content.error-cause` [all] [max Major] [Research] [text] An error says what happened and what to do next. Breaks: "Something went wrong". Source: references/writing.md "Errors"', "x.md");
  assert.deepEqual(errors, []);
  assert.deepEqual(checks[0], { id: "content.error-cause", step: "content", targets: ["all"], max: "Major", basis: "Research", needs: ["text"],
    rule: 'An error says what happened and what to do next. Breaks: "Something went wrong".', source: 'references/writing.md "Errors"', file: "x.md", line: 1 });
});

test("checks: a malformed line or unknown value is an error with file and line, never silently dropped", () => {
  const { checks, errors } = parseChecks(["# heading", "- `visual.x` [all] [max Huge] [Taste] [text] Rule. Source: a", "- `visual.y` missing fields", "- plain bullet"].join("\n"), "v.md");
  assert.equal(checks.length, 0);
  assert.equal(errors.length, 2);
  assert.match(errors[0], /^v\.md:2: visual\.x: impact "Huge"/);
  assert.match(errors[1], /^v\.md:3: not a check line/);
});

test("checks: fixture checks load, filter by step and target", () => {
  const all = loadChecks(FIX);
  assert.deepEqual(all.errors, []);
  assert.ok(checksFor(all, "structure", "web").some((c) => c.id === "structure.landmarks"));
  assert.ok(!checksFor(all, "structure", "apple").some((c) => c.id === "structure.landmarks"));
  assert.deepEqual(nearest("content.error-cuase", all.byId.keys(), 1), ["content.error-cause"]);
});

test("checks: every line in references/checks parses and every step has checks", { skip: !existsSync(REAL) && "references/checks not written yet" }, () => {
  const all = loadChecks(REAL);
  assert.deepEqual(all.errors, []);
  for (const s of STEPS) assert.ok(checksFor(all, s, "web").length, `no web checks for ${s}`);
});

test("lookup: finds the section by heading words and stays within budget", () => {
  const r = lookup("rework bar");
  assert.match(r, /^## The rework bar \(references\/augment\/red-team\.md\)/);
  assert.ok(r.length <= 6200, `${r.length} characters`);
  assert.match(lookup("zzzqqq xxyyzz"), /Nothing in references/);
  assert.match(lookup(""), /Give a few words/);
});

test("lookup: a check id returns the check and the section its Source names", { skip: !existsSync(REAL) && "references/checks not written yet" }, () => {
  const c = [...loadChecks(REAL).byId.values()].find((x) => /^references\/.+\.md "/.test(x.source));
  const r = lookup(c.id);
  assert.ok(r.startsWith(`${c.id} [`), r.slice(0, 80));
  assert.match(r, /\n## /);
});

test("lookup: with target apple, the Apple chapter of the same name comes first", async () => {
  const { lookup } = await import("../lib/checks.mjs");
  assert.match(lookup("icons", undefined, 6000, "apple").split("\n")[0], /\(references\/apple\//);
  assert.match(lookup("icons").split("\n")[0], /\(references\/augment\/modern-web-/);
});

test("lookup palette: leads with the command and the palette file's shape", () => {
  const r = lookup("palette");
  assert.match(r.split("\n")[0], /^Usage: loupe palette <palette\.json>/);
  assert.match(r, /"roles": \{[\s\S]*"onAccent"/);
  assert.ok(r.length <= 6000);
});

test("brief: the checks for what is about to be built, as rule and how it breaks, capped", async () => {
  const { brief } = await import("../lib/checks.mjs");
  const b = brief("modal dialog", "web", REAL);
  assert.match(b, /^Get these right while building modal dialog \(web\)\./);
  assert.match(b, /^- Open dialogs and menus close with Esc\. Avoid: Esc does nothing .* \[interaction\.dialog-escape\]$/m);
  assert.ok(brief("button", "web", REAL).length <= 6100);
  assert.match(brief("zzqx", "web", REAL), /No check mentions "zzqx"/);
  assert.match(brief("", "web", REAL), /Name what you are about to build/);
});

test("brief: what is being built brings in the checks anyone building it needs first, by id and first clause", async () => {
  const { brief } = await import("../lib/checks.mjs");
  const first8 = (q) => brief(q, "web", REAL).split("\n").slice(1, 9).map((l) => l.match(/\[([a-z]+\.[a-z0-9-]+)\]$/)?.[1]);
  const signup = first8("signup form");
  for (const id of ["content.visible-label", "content.error-identification", "accessibility.auth"]) assert.ok(signup.includes(id), `${id} not in ${signup}`);
  const modal = first8("modal dialog");
  assert.ok(modal.includes("interaction.dialog-escape"), modal.join(" "));
  assert.ok(modal.includes("interaction.focus-after-action") || modal.includes("accessibility.trap"), modal.join(" "));
  assert.equal(first8("signup form").filter(Boolean).length, 8);
});
