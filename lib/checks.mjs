// Parses the check lines in references/checks/*.md and searches references/ for `loupe lookup`.
// A check line (docs/plans/loupe-3/PLAN.md, "Check line"):
//   - `content.error-cause` [all] [max Major] [Research] [text] The rule. Breaks: … Source: references/writing.md "Errors"
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { SKILL_DIR } from "./runner.mjs";
import { PALETTE_HELP } from "./palette.mjs";

export const STEPS = ["purpose", "structure", "visual", "interaction", "content", "accessibility", "distinctiveness", "redteam"];
export const IMPACTS = ["Blocker", "Major", "Minor", "Polish"];
export const BASES = ["MUST", "SHOULD", "CONSIDER", "Web", "Research", "House", "Taste"];
const TARGETS = ["all", "web", "apple"], NEEDS = ["text", "image", "flow", "source"];
const LINE = /^- `([a-z0-9-]+)\.([a-z0-9-]+)` \[([^\]]+)\] \[max ([A-Za-z]+)\] \[([A-Za-z]+)\] \[([^\]]+)\] (.+)$/;
const list = (s) => s.split(",").map((x) => x.trim()).filter(Boolean);

export function parseChecks(text, file = "") {
  const checks = [], errors = [];
  text.split("\n").forEach((raw, i) => {
    const line = raw.trimEnd();
    if (!line.startsWith("- `")) return;
    const m = LINE.exec(line);
    if (!m) return errors.push(`${file}:${i + 1}: not a check line (id, [targets], [max Impact], [Basis], [needs], rule)`);
    const [, step, slug, targets, max, basis, needs, rest] = m;
    const at = rest.lastIndexOf(" Source: ");
    const c = { id: `${step}.${slug}`, step, targets: list(targets), max, basis, needs: list(needs),
      rule: (at < 0 ? rest : rest.slice(0, at)).trim(), source: at < 0 ? "" : rest.slice(at + 9).trim(), file, line: i + 1 };
    const bad = [!STEPS.includes(step) && `step "${step}"`, c.targets.some((t) => !TARGETS.includes(t)) && `targets "${targets}"`,
      !IMPACTS.includes(max) && `impact "${max}"`, !BASES.includes(basis) && `basis "${basis}"`,
      c.needs.some((n) => !NEEDS.includes(n)) && `needs "${needs}"`, !c.source && "no Source:"].filter(Boolean);
    if (bad.length) errors.push(`${file}:${i + 1}: ${c.id}: ${bad.join(", ")}`);
    else checks.push(c);
  });
  return { checks, errors };
}

// LOUPE_CHECKS_DIR points tests and trial runs at other check files.
export const CHECKS_DIR = process.env.LOUPE_CHECKS_DIR || join(SKILL_DIR, "references", "checks");
const cache = new Map();
// Every check in a directory of <step>.md files, keyed by id. A repeated id is an error.
export function loadChecks(dir = CHECKS_DIR) {
  if (cache.has(dir)) return cache.get(dir);
  // intros: the prose under each file's title (what the step judges, and its restraint line).
  const out = { byId: new Map(), errors: [], intros: new Map() };
  if (existsSync(dir))
    for (const f of readdirSync(dir).filter((f) => f.endsWith(".md")).sort()) {
      const text = readFileSync(join(dir, f), "utf8");
      const { checks, errors } = parseChecks(text, relative(SKILL_DIR, join(dir, f)));
      const intro = text.split("\n- `")[0].split("\n").filter((l) => l.trim() && !l.startsWith("#") && !l.startsWith("- ")).join(" ").trim();
      if (intro) out.intros.set(f.replace(/\.md$/, ""), intro);
      out.errors.push(...errors);
      for (const c of checks) {
        if (out.byId.has(c.id)) out.errors.push(`${c.file}:${c.line}: duplicate id ${c.id}`);
        else out.byId.set(c.id, c);
      }
    }
  cache.set(dir, out);
  return out;
}

// The checks one step uses for a target ("web" or "apple").
export const checksFor = (all, step, target) => [...all.byId.values()].filter((c) => c.step === step && (c.targets.includes("all") || c.targets.includes(target)));

// Edit distance, for "did you mean" suggestions on a mistyped check id.
export function distance(a, b) {
  const d = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = d[0]; d[0] = i;
    for (let j = 1; j <= b.length; j++) { const t = d[j]; d[j] = Math.min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1)); prev = t; }
  }
  return d[b.length];
}
export const nearest = (id, ids, n = 3) => [...ids].map((x) => [x, Math.min(distance(id, x), distance(id, x.split(".")[1]) + 1)]).sort((a, b) => a[1] - b[1]).slice(0, n).map((x) => x[0]);

// ---- lookup: the reference sections that best match a few words ----
const STOP = new Set("a an and are as at be by do does for from how i in is it of on or the to what when where which with my this that should".split(" "));
export const words = (s) => String(s).toLowerCase().match(/[a-z0-9][a-z0-9-]*/g)?.filter((w) => !STOP.has(w) && w.length > 1).map((w) => w.replace(/(ies|es|s)$/, (m) => (m === "ies" ? "y" : ""))) || [];

function mdFiles(dir) {
  const out = [];
  for (const f of readdirSync(dir)) {
    const p = join(dir, f);
    if (statSync(p).isDirectory()) out.push(...mdFiles(p));
    else if (f.endsWith(".md")) out.push(p);
  }
  return out;
}
let sections = null;
function allSections(root) {
  if (sections && sections.root === root) return sections.list;
  const list = [];
  for (const p of mdFiles(root)) {
    let cur = null;
    for (const line of readFileSync(p, "utf8").split("\n")) {
      const h = /^(#{1,3}) (.+)$/.exec(line);
      if (h) { cur = { file: relative(SKILL_DIR, p), heading: h[2].trim(), level: h[1].length, body: [] }; list.push(cur); }
      else if (cur) cur.body.push(line);
    }
  }
  for (const s of list) { s.text = s.body.join("\n").trim(); s.hw = new Set(words(s.heading)); s.bw = new Set(words(s.text)); }
  sections = { root, list };
  return list;
}

// Scores by word overlap: a heading word counts 3, a body word 1, an exact `### id` heading match 20.
// Apple files lose 2 unless the target is apple, so a web guide id ("icons", "motion") is not beaten by
// the Apple chapter of the same name. Returns at most three sections and about 6,000 characters.
export function lookup(query, root = join(SKILL_DIR, "references"), budget = 6000, target = "web") {
  // A check id: the check, then the reference section its Source names.
  const c = loadChecks().byId.get(String(query).trim().replace(/^`|`$/g, ""));
  if (c) {
    const head = `${c.id} [${c.targets.join(", ")}] [max ${c.max}] [${c.basis}] [${c.needs.join(", ")}]\n${c.rule}\nSource: ${c.source}`;
    // Source: one or more `references/x.md "Heading"` pairs joined by "; ".
    const secs = [...c.source.matchAll(/(references\/[\w/.-]+\.md)\s+"([^"]+)"/g)]
      .map((m) => allSections(root).find((x) => x.file === m[1] && x.heading.startsWith(m[2]))).filter(Boolean);
    let out = head, room = budget - head.length;
    for (const sec of secs) {
      const per = Math.floor(room / secs.length) - 60;
      out += `\n\n## ${sec.heading} (${sec.file})\n${sec.text.length > per ? sec.text.slice(0, Math.max(per, 200)) + `\n[cut: more in ${sec.file}]` : sec.text}`;
    }
    return out;
  }
  // "palette": the command and the file shape first, then the references.
  if (/^\s*(colou?r )?palettes?\b/i.test(query)) return `${PALETTE_HELP}\n\n${lookup("colour roles contrast palette", root, budget - PALETTE_HELP.length - 2, target)}`;
  const q = [...new Set(words(query))];
  if (!q.length) return "Give a few words to look up, such as: focus visible, error message copy, dialog.";
  const exact = String(query).trim().toLowerCase();
  const scored = allSections(root).map((s) => ({ s, score: (s.heading.toLowerCase() === exact ? 20 : 0) - (target !== "apple" && s.file.startsWith("references/apple/") ? 2 : 0) + q.reduce((n, w) => n + (s.hw.has(w) ? 3 : 0) + (s.bw.has(w) ? 1 : 0), 0) }))
    .filter((x) => x.score > 0 && x.s.text).sort((a, b) => b.score - a.score);
  if (!scored.length) return `Nothing in references/ matches "${query}". Try other words.`;
  const top = scored.filter((x) => x.score >= scored[0].score * 0.6).slice(0, 3);
  const per = Math.floor(budget / top.length);
  return top.map(({ s }) => {
    const body = s.text.length > per ? s.text.slice(0, per - 40) + `\n[cut: ${s.text.length - per + 40} more characters in ${s.file}]` : s.text;
    return `## ${s.heading} (${s.file})\n${body}`;
  }).join("\n\n");
}

// What people build, and the words the checks for it use: "signup form" also asks for labels, errors,
// required fields, autocomplete and passwords, which plain word overlap would miss.
const BUILDS = [
  ["form signup sign-up register login log-in sign-in checkout", "field label error cause required autocomplete password signing need target size focus order"],
  ["modal dialog drawer sheet", "dialog esc escape focus close trap overlay action"],
  ["menu dropdown popover tooltip", "menu dialog esc hover focus keyboard popover"],
  ["table list grid", "table row column sort tabular figure empty overflow"],
  ["toast notification alert snackbar", "message messages status live duration timed dismiss"],
  ["tab tabs accordion", "tab selected expanded state role keyboard"],
  ["nav navigation header sidebar", "navigation nav landmark scent destination sticky hidden"],
  ["search filter", "search filter result empty"],
  ["button toggle switch", "button pressed state role target size label primary"],
  ["card", "hierarchy image target text"],
  ["empty loading error state skeleton spinner", "empty loading skeleton error spinner status state"],
  ["chart graph", "chart axis baseline color figure"],
  ["carousel slider", "autoplay pause motion gesture keyboard"],
  ["onboarding", "onboarding tour permission time value"],
  ["setting settings preferences", "setting toggle label preselected save"],
].map(([k, v]) => [new Set(words(k)), words(v)]);

// `loupe brief <words>` (MCP: brief): the checks that bear on what is about to be built, each as the thing to
// get right and the way it breaks, in about 1,500 tokens (at least eight checks when eight match). The query
// grows by the words of what it names (BUILDS). A word in a check's id or its rule's first clause counts 3, in
// its Breaks or Except text 1; ties go to the check with the higher max impact.
export function brief(query, target = "web", dir = CHECKS_DIR, budget = 6000) {
  const asked = words(query);
  if (!asked.length) return "Name what you are about to build, such as: modal dialog, signup form, data table.";
  const q = [...new Set([...asked, ...BUILDS.filter(([k]) => asked.some((w) => k.has(w))).flatMap(([, v]) => v)])];
  const scored = [...loadChecks(dir).byId.values()].filter((c) => c.targets.includes("all") || c.targets.includes(target)).map((c) => {
    const [first, ...rest] = c.rule.split(/\s*(?:Breaks|Except): /);
    const head = new Set([...words(c.id.split(".")[1].replace(/-/g, " ")), ...words(first)]), tail = new Set(words(rest.join(" ")));
    return { c, score: q.reduce((n, w) => n + (head.has(w) ? 3 : tail.has(w) ? 1 : 0), 0) };
  }).filter((x) => x.score > 0).sort((a, b) => b.score - a.score || IMPACTS.indexOf(a.c.max) - IMPACTS.indexOf(b.c.max));
  if (!scored.length) return `No check mentions "${query}". Try other words, or loupe lookup <words> for the references.`;
  const head = `Get these right while building ${query} (${target}). Each line: the rule, how it breaks, the check id (loupe lookup <id> gives its source).`;
  const out = [head];
  let used = head.length, left = 0;
  for (const { c } of scored) {
    const [rule, breaks] = c.rule.split(/\s*Breaks: /);
    const line = `- ${rule}${breaks ? ` Avoid: ${breaks}` : ""} [${c.id}]`;
    if (out.length > 8 && used + line.length > budget) { left++; continue; }
    out.push(line); used += line.length + 1;
  }
  if (left) out.push(`[${left} more check${left > 1 ? "s" : ""} match; use more specific words]`);
  return out.join("\n");
}
