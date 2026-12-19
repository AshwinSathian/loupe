// Turns runner output into findings with stable ids, and diffs findings against a baseline.
// The CLI uses this; the skill reads runner output directly and applies its own Impact rules.
//
// Severity (CLI only; the review's Impact tags are decided by SKILL.md, not here):
//   fail  measured and not exempt: contrast below WCAG 1.4.3 (not disabled), a target under 24 px with
//         no spacing exception (2.5.8, not disabled), a focusable control with no accessible name
//         (4.1.2), a keyboard trap outside a modal dialog (2.1.2), focus entirely hidden by fixed or
//         sticky content (2.4.11) in the walk's own window, <html> with no lang (lang-missing, 3.1.1), or a lang
//         whose script is not the one at least 70% of the page's letters are in (lang-script-mismatch, 3.1.1;
//         ACT rule ucwvc8, proposed), or a link in running text told apart from it only by a colour under 3:1
//         against that text (link-color-only, 1.4.1; failure F73).
//         Contrast in a button's or link's hover state fails like the rest state (contrast-hover).
//   warn  heuristic or advisory: focus hidden only in the 640 px short window (focus-obscured-short),
//         under 44 px at widths under 600 px (Apple's touch goal), no visible
//         focus change (2.4.7, style diff), a focus indicator whose change is under 3:1 (1.4.11 and
//         2.4.13, from screenshots), positive tabindex, stress-mode clipping, overflow and page scroll,
//         text that does not grow with the root font size, low contrast on aria-hidden text
//         (contrast-hidden: exempt only if it is decoration), layout shift over 0.1 at load, and
//         right-to-left text on a page whose base direction is left to right (page-direction), letter spacing
//         on a joined script such as Arabic (cursive-letter-spacing), and
//         coverage: a run that measured less than the whole page (sampled, a capped keyboard walk,
//         unmeasured iframes, a capped pixel budget), which a gate must not read as a pass.
//   modern-*  (warn only, listed after the other warnings) legacy web patterns found in the DOM, each naming
//   the Modern Web Guidance guide that replaces it; always a lead for the review to confirm. Their ids come from
//   the rule, the guide and a name for the element (id, name, label, source file or text), not its position.
//   Unmeasurable contrast, template tells, type, motion and logical properties are not findings here:
//   they need judgement.
import { createHash } from "node:crypto";

const hash = (s) => createHash("sha1").update(s).digest("hex").slice(0, 12);
const norm = (s) => String(s ?? "").trim().replace(/\s+/g, " ").toLowerCase();
const combo = (r) => `${r.width}/${r.colorScheme}/${r.reducedMotion}`;

// measure: the measure-runner's { full: true } output (one result per combination).
// interact: interact-runner output. stress: stress-runner output.
export function toFindings({ measure = [], interact = null, stress = [], axe = null } = {}) {
  measure ||= [];
  stress ||= [];
  const byKey = new Map();
  // Distinct elements that share a key (two unnamed icon buttons in one toolbar) stay separate
  // findings: within one run (a combination, a stress mode, or the keyboard walk), the n-th distinct
  // element with a key gets "#n". The same element in other combinations gets the same n when the page
  // keeps its order, so it still merges into one finding.
  const occ = new Map();
  const add = (f, key, where) => {
    const base = `${f.rule}|${key}`, scope = `${where || "walk"}|${base}`;
    if (!occ.has(scope)) occ.set(scope, new Map());
    const els = occ.get(scope);
    if (!els.has(f.selector)) els.set(f.selector, els.size);
    const n = els.get(f.selector);
    const k = n ? `${base}#${n}` : base;
    if (!byKey.has(k)) byKey.set(k, { ...f, key: k, in: [], selectors: new Set() });
    const g = byKey.get(k);
    g.selectors.add(f.selector);
    if (where && !g.in.includes(where)) g.in.push(where);
  };
  // Colours in keys are hex, not the browser's serialisation (oklch(0.74 0.00004 none) would re-id
  // every finding when Chromium changes how it prints colours). The element's own id or name, when it
  // has one, keeps two same-looking elements apart.
  const own = (k) => (k ? String(k).split("|")[1] || "" : "");
  const contrastRow = (c, where, hover) => {
    if (c.status !== "fail" || c.disabled) return;
    // aria-hidden text is still seen, but WCAG exempts pure decoration, which only a reader can judge.
    const rule = c.ariaHidden ? "contrast-hidden" : hover ? "contrast-hover" : "contrast";
    add({ rule, sc: "1.4.3", severity: c.ariaHidden ? "warn" : "fail", selector: c.selector,
      detail: `${c.ratio}:1 ${c.fg} on ${c.bg}${hover ? " on hover" : ""}, ${c.size}px${c.large ? " large" : ""}, needs ${c.large ? 3 : 4.5}:1${c.measured === "pixels" ? " (measured from pixels)" : ""}${c.ariaHidden ? "; aria-hidden, exempt only if decoration" : ""}`, text: c.text },
    // A background read from pixels varies with the width (a gradient stretches): not part of the key.
    `${norm(c.text)}|${c.fgHex || c.fg}|${c.measured === "pixels" ? "pixels" : c.bg}`, where);
  };
  let sampled = null, skippedPixels = 0, frames = 0;
  for (const r of measure) {
    const where = combo(r);
    for (const c of r.contrast || []) contrastRow(c, where, false);
    for (const c of r.hover || []) contrastRow(c, where, true);
    if (r.sampled && !sampled) sampled = r;
    skippedPixels = Math.max(skippedPixels, r.pixelsSkipped || 0);
    const cov = r.coverage || {};
    frames = Math.max(frames, (cov.iframesSameOrigin || 0) + (cov.iframesCrossOrigin || 0) - (cov.iframesMeasured ?? 0));
    if (r.cls && r.cls.value > 0.1)
      add({ rule: "layout-shift", sc: "CLS", severity: "warn", selector: (r.cls.sources || [])[0] || "(page)", detail: `layout shift ${r.cls.value} at load (over 0.1)${r.cls.sources && r.cls.sources.length ? `: ${r.cls.sources.join(", ")}` : ""}` }, "page");
    // Modern Web Guidance patterns: leads, never a fail (references/augment/modern-web-*.md names the guide).
    for (const m of r.modern || [])
      for (const e of m.examples)
        add({ rule: `modern-${m.rule}`, sc: m.sc || `MWG ${m.guide}`, severity: "warn", selector: e.selector, detail: `${e.detail} (replacement: guide ${m.guide})` }, `${m.guide}|${norm(e.key || e.selector)}`, where);
    // Language and direction (measure.js "script"): the same on every combination, so keyed on the page.
    const sc = r.script;
    if (sc) {
      if (!sc.lang && sc.letters >= 1)
        add({ rule: "lang-missing", sc: "3.1.1", severity: "fail", selector: "html", detail: "<html> has no lang attribute, so assistive technology and the browser guess the page's language" }, "page");
      else if (sc.langMismatch)
        add({ rule: "lang-script-mismatch", sc: "3.1.1", severity: "fail", selector: "html", detail: `lang="${sc.langMismatch.declared}" but ${sc.langMismatch.share}% of ${sc.langMismatch.letters} letters outside elements with their own lang are ${sc.langMismatch.dominant} script, which ${sc.langMismatch.declared} is not written in` }, `${norm(sc.langMismatch.declared)}|${sc.langMismatch.dominant}`);
      else if (sc.lang && !sc.langKnown && sc.letters >= 20)
        add({ rule: "coverage", sc: "coverage", severity: "warn", selector: "(page)", detail: `lang="${sc.lang}" is not in loupe's language table: whether it matches the page's script was not checked` }, "lang");
      if (sc.rtlText && sc.direction !== "rtl")
        add({ rule: "page-direction", sc: "W3C i18n", severity: "warn", selector: "html", detail: `most text is right-to-left script (${sc.dominant}) but the page's base direction is ${sc.direction}${sc.dir ? ` (dir="${sc.dir}")` : " (no dir attribute on html)"}` }, "page");
      for (const c of sc.cursiveSpacing || [])
        add({ rule: "cursive-letter-spacing", sc: "CSS Text 3", severity: "warn", selector: c.selector, detail: `letter-spacing ${c.letterSpacing} at ${c.fontSize} on joined (cursive) script`, text: c.text }, `${norm(c.text)}|${norm(own(c.key))}`, where);
    }
    // Colours change with the scheme, so they stay out of the key: one link is one finding.
    for (const l of r.craft?.linkColorOnly || [])
      add({ rule: "link-color-only", sc: "1.4.1", severity: "fail", selector: l.selector, detail: `link ${l.link} on text ${l.around} is ${l.ratio}:1 with no underline, border, background or weight change (needs a non-colour cue, or 3:1 against the text with a cue on hover and focus)`, text: l.text }, `${norm(l.text)}|${norm(own(l.key))}`, where);
    for (const t of r.targets || []) {
      if (t.disabled) continue;
      const key = `${t.role}|${norm(t.label)}|${norm(own(t.key))}`;
      if (t.under24 && !t.spacingOk)
        add({ rule: "target-size", sc: "2.5.8", severity: "fail", selector: t.selector, detail: `${t.width}x${t.height} ${t.role}, no 24 px spacing`, text: t.label }, key, where);
      // Apple's 44 pt is a goal for touch: noise at desktop widths, where a pointer is the norm.
      else if (t.under44 && r.width < 600)
        add({ rule: "target-goal", sc: "Apple 44 pt", severity: "warn", selector: t.selector, detail: `${t.width}x${t.height} ${t.role}, under the 44 px touch goal`, text: t.label }, key, where);
    }
  }
  if (sampled)
    add({ rule: "coverage", sc: "coverage", severity: "warn", selector: "(page)", detail: `sampled: contrast and targets measured for the first 2000 of ${sampled.textNodes ?? "more"} text items; the rest is unchecked` }, "sampled");
  if (skippedPixels)
    add({ rule: "coverage", sc: "coverage", severity: "warn", selector: "(page)", detail: `pixel budget reached: ${skippedPixels} text rows over images, gradients or layers were left unmeasured` }, "pixels");
  if (frames > 0)
    add({ rule: "coverage", sc: "coverage", severity: "warn", selector: "(page)", detail: `${frames} iframe${frames > 1 ? "s" : ""} not measured (cross-origin): review their content separately` }, "frames");
  if (interact) {
    if (interact.complete === false)
      add({ rule: "coverage", sc: "coverage", severity: "warn", selector: "(page)", detail: `keyboard walk stopped after ${interact.stops} stops (stop or time limit, or a trap it could not pass); later controls are unchecked` }, "walk");
    for (const s of interact.unnamedFocusable || [])
      add({ rule: "name", sc: "4.1.2", severity: "fail", selector: s.selector, detail: `focusable ${s.role} with no accessible name` }, `${s.role}|${s.key ?? s.anchor ?? ""}`);
    for (const t of interact.traps || (interact.trap ? [interact.trap] : []))
      if (!t.inDialog)
        add({ rule: "keyboard-trap", sc: "2.1.2", severity: "fail", selector: t.selector, detail: t.kind === "cycle" ? `Tab cycles inside ${t.cycleLength} elements and cannot leave` : "focus does not move on Tab" }, `${t.kind}|${t.anchor ?? ""}`);
    for (const s of interact.obscured || []) {
      const at = s.height ? ` in a ${s.height} px tall window` : "";
      // The short window is the walk's window resized, not a fresh load: a bar sized by script at
      // load keeps its old height, so a stop hidden only there is a lead (warn), not a measured fail.
      add(s.height
        ? { rule: "focus-obscured-short", sc: s.obscured === "entirely" ? "2.4.11" : "2.4.12", severity: "warn", selector: s.selector, detail: `focused control ${s.obscured} hidden by fixed or sticky content${at}`, text: s.name }
        : s.obscured === "entirely"
        ? { rule: "focus-obscured", sc: "2.4.11", severity: "fail", selector: s.selector, detail: `focused control entirely hidden by fixed or sticky content${at}`, text: s.name }
        : { rule: "focus-partly-obscured", sc: "2.4.12", severity: "warn", selector: s.selector, detail: `focused control partly hidden by fixed or sticky content${at}`, text: s.name },
      `${s.role}|${norm(s.name)}|${norm(own(s.key))}`);
    }
    for (const s of interact.focusContrast || [])
      if (s.ratio < 3)
        add({ rule: "focus-contrast", sc: "1.4.11/2.4.13", severity: "warn", selector: s.selector, detail: `focus indicator changes the control by ${s.ratio}:1, under 3:1 (from screenshots, focused against blurred)`, text: s.name }, `${s.role}|${norm(s.name)}|${norm(own(s.key))}`);
    for (const s of interact.noVisibleFocus || [])
      add({ rule: "focus-visible", sc: "2.4.7", severity: "warn", selector: s.selector, detail: "no visible style change on focus (element or two ancestors)", text: s.name }, `${s.role}|${norm(s.name)}|${norm(own(s.key))}`);
    // Unnamed controls the walk did not reach (disabled, or a role on an element that takes no focus):
    // counted per role from the page's aria snapshot, which has no selectors, so warn level.
    for (const u of interact.unnamed || []) {
      const reached = (interact.unnamedFocusable || []).filter((s) => s.role === u.role).length;
      if (u.role !== "img" && u.count > reached)
        add({ rule: "name-unreached", sc: "4.1.2", severity: "warn", selector: "(aria snapshot)", detail: interact.complete === false
          ? `${u.count - reached} ${u.role} with no accessible name not reached by the keyboard walk (it stopped early) or outside the Tab order; find them in the aria snapshot`
          : `${u.count - reached} ${u.role} with no accessible name outside the Tab order (disabled or not focusable); find them in the aria snapshot` }, u.role);
    }
    for (const s of interact.positiveTabindex || [])
      add({ rule: "positive-tabindex", sc: "2.4.3", severity: "warn", selector: s.selector, detail: `tabindex=${s.tabindex}`, text: s.name }, `${s.role}|${norm(s.name)}|${norm(own(s.key))}`);
  }
  for (const r of stress) {
    const where = `${r.mode}@${r.width}`;
    for (const p of r.problems || []) {
      if (p.kind === "page-scroll")
        add({ rule: `${r.mode}-page-scroll`, sc: r.mode === "reflow" ? "1.4.10" : "stress", severity: "warn", selector: (p.examples || [])[0] || "html", detail: `page ${p.scrollWidth}px wide at ${p.viewport}px: ${(p.examples || []).join(", ")}` }, "page", where);
      else
        add({ rule: `${r.mode}-${p.kind}`, sc: { spacing: "1.4.12", reflow: "1.4.10", text200: "1.4.4" }[r.mode] || "stress", severity: "warn", selector: p.selector, detail: `${p.kind}${p.axis ? ` (${p.axis})` : ""} under ${r.mode}`, text: p.text }, `${p.kind}|${norm(p.text)}`, where);
    }
    for (const n of r.notes || [])
      if (n.kind === "text-did-not-grow")
        add({ rule: "text-fixed-px", sc: "1.4.4", severity: "warn", selector: "(page)", detail: `${n.count} of ${n.of} text elements did not grow at 200% root size: ${n.examples.join("; ")}` }, "page", where);
  }
  // axe-core violations (--axe): rule axe-<id>; fail for a WCAG A or AA rule at serious or critical impact,
  // else warn. Keyed on the node's id, name or role (runAxe's key), never axe's positional selector unless
  // the element could not be found. A node loupe already reports for the same criterion and element is dropped (dup).
  if (axe?.world === "page")
    add({ rule: "coverage", sc: "coverage", severity: "warn", selector: "(page)", detail: "axe-core ran in the page's own world (this browser has no isolated one): the page could have changed its results" }, "axe-world");
  for (const v of axe?.violations || []) {
    const sc = v.tags.map((t) => /^wcag(\d)(\d)(\d+)$/.exec(t)).filter(Boolean).map((m) => `${m[1]}.${m[2]}.${m[3]}`).join("/") || "axe";
    const aa = v.tags.some((t) => /^wcag2\d*aa?$/.test(t));
    for (const n of v.nodes)
      if (!n.dup) add({ rule: `axe-${v.id}`, sc, severity: aa && /^(serious|critical)$/.test(n.impact) ? "fail" : "warn", selector: n.selector, detail: `${v.help} (axe-core, ${n.impact})` }, n.key ? norm(n.key) : n.selector);
  }
  // Ids come from the key (rule, role, text, colours, or the nearest id or landmark), never from the
  // nth-of-type selector, so inserting an element before another does not make a new finding.
  // selectors: every element merged into the finding, when there is more than one (a mobile-only
  // and a desktop-only copy of the same text are one finding with two places to fix).
  return [...byKey.values()].map(({ key, selectors, ...f }) => ({ id: `${f.rule}-${hash(key)}`, ...f, in: f.in.length ? f.in : undefined, selectors: selectors.size > 1 ? [...selectors] : undefined })).sort((a, b) => (a.severity === b.severity ? (a.rule.startsWith("modern-") - b.rule.startsWith("modern-")) || a.rule.localeCompare(b.rule) : a.severity === "fail" ? -1 : 1));
}

export function diff(current, baseline) {
  const old = new Map((baseline?.findings || []).map((f) => [f.id, f]));
  const now = new Map(current.map((f) => [f.id, f]));
  return {
    new: current.filter((f) => !old.has(f.id)),
    still: current.filter((f) => old.has(f.id)),
    fixed: [...old.values()].filter((f) => !now.has(f.id)),
  };
}

// Page-controlled text goes into markdown. Control characters and line separators become spaces, the
// text is capped, and every ASCII punctuation character is backslash-escaped (valid CommonMark for all
// of them), so it cannot open headings, tables, links, autolinks (":" and "." are escaped), images or HTML.
// Bidi overrides and isolates are removed too: they reorder what a reader sees (Trojan Source).
const CTRL = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]+/g;
const flat = (s, cap) => { const t = String(s ?? "").replace(CTRL, " "); return t.length > cap ? t.slice(0, cap - 1) + "…" : t; };
// For one line on a terminal (stderr): no escape sequences (colour and title codes removed whole), no bidi reordering, one line.
export const clean = (s) => String(s ?? "").replace(/\x1b(\[[\d;?]*[A-Za-z]|\][^\x07\x1b]*(\x07|\x1b\\))/g, "").replace(CTRL, " ").replace(/\s+/g, " ").trim();
export const clip = (s, n) => { s = String(s ?? "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
// Page text that goes inside <page-data> (review packets): escape sequences and control characters removed,
// one line, capped, and a closing tag defused.
export const pageStr = (s, n = 80) => clip(clean(s), n).replace(/<\/?page-data/gi, "‹page-data");
export const mdEscape = (s, cap = 300) => flat(s, cap).replace(/[!-/:-@[-`{-~]/g, (c) => `\\${c}`);
// For a selector shown as a code span: no backticks, no pipes (they end a table cell even in code), capped.
export const mdCode = (s, cap = 160) => "`" + flat(s, cap).replace(/`/g, "'").replace(/\\/g, "\\\\").replace(/\|/g, "\\|") + "`";

// SARIF 2.1.0 for code scanning: one rule per loupe rule, one result per finding. A page has no file in the
// repository, so the location is the page URL and the selector goes in the message. partialFingerprints carry
// the finding id, so a scanner that tracks results across runs matches them the way a baseline does.
// pages: { url: { findings } } (a page with { error } has none).
// Page-controlled text in a SARIF message: one line, capped, and no square brackets, which GitHub would
// render as link syntax ([x](url)). Raw values stay in properties.
const sarifText = (s, cap) => flat(s, cap).replace(/\[/g, "(").replace(/\]/g, ")");
export function toSarif(pages, version) {
  const rules = new Map(), results = [];
  for (const [url, p] of Object.entries(pages))
    for (const f of p.findings || []) {
      if (!rules.has(f.rule)) rules.set(f.rule, { id: f.rule, shortDescription: { text: `loupe ${sarifText(f.rule, 80)} (${sarifText(f.sc, 40)})` }, helpUri: "https://github.com/AshwinSathian/loupe#what-it-measures" });
      results.push({
        ruleId: f.rule, ruleIndex: [...rules.keys()].indexOf(f.rule), level: f.severity === "fail" ? "error" : "warning",
        message: { text: `${sarifText(f.sc, 40)}: ${sarifText(f.detail, 400)}${f.text ? ` "${sarifText(f.text, 120)}"` : ""} at ${sarifText(f.selector, 300)}` },
        locations: [{ physicalLocation: { artifactLocation: { uri: url } } }],
        partialFingerprints: { "loupeFindingId/v1": f.id },
        properties: { criterion: f.sc, selector: f.selector, ...(f.selectors ? { selectors: f.selectors } : {}) },
      });
    }
  return { $schema: "https://json.schemastore.org/sarif-2.1.0.json", version: "2.1.0",
    runs: [{ tool: { driver: { name: "loupe", version, informationUri: "https://github.com/AshwinSathian/loupe", rules: [...rules.values()] } }, results }] };
}

// Ledger: per WCAG criterion, how many elements were checked, and how many failed (measured), were warned
// (heuristic) or could not be measured. Checked counts come from the runners; fail and warn counts are the
// elements in findings with that criterion. checked is null where no runner counts what it looked at
// (criteria that only a legacy-pattern check raises). Not a score: it shows how much was covered.
export function toLedger({ measure = [], interact = null, stress = [] } = {}, findings = []) {
  const L = {};
  const row = (sc) => (L[sc] ||= { checked: null, failed: 0, warned: 0, unmeasurable: 0 });
  if (measure?.length) {
    const seen = new Map(), targets = new Set();
    for (const r of measure) {
      for (const c of r.contrast || []) if (!c.disabled) seen.set(c.selector, seen.get(c.selector) === "measured" || c.status !== "unmeasurable" ? "measured" : "unmeasurable");
      for (const t of r.targets || []) if (!t.disabled) targets.add(t.selector);
    }
    const n = [...seen.values()];
    Object.assign(row("1.4.3"), { checked: n.filter((v) => v === "measured").length, unmeasurable: n.filter((v) => v === "unmeasurable").length });
    row("2.5.8").checked = targets.size;
    // 3.1.1: the page's language is checked once, when it has letters and either no lang or one in the table.
    const sc = measure[0]?.script;
    if (sc && sc.letters) Object.assign(row("3.1.1"), sc.langKnown ? { checked: 1 } : { checked: 0, unmeasurable: 1 });
  }
  if (interact) {
    for (const sc of ["2.1.2", "2.4.3", "2.4.7", "2.4.11", "2.4.12", "4.1.2"]) row(sc).checked = interact.stops;
    row("1.4.11/2.4.13").checked = (interact.focusContrast || []).length;
  }
  for (const [mode, sc] of [["reflow", "1.4.10"], ["spacing", "1.4.12"], ["text200", "1.4.4"]]) {
    const runs = (stress || []).filter((r) => r.mode === mode && r.checked != null);
    if (runs.length) row(sc).checked = Math.max(...runs.map((r) => r.checked));
  }
  for (const f of findings) {
    if (!/^\d\.\d+\.\d+/.test(f.sc)) continue;
    // A page-wide finding ("(page)", "(aria snapshot)") starts its detail with the element count.
    const n = f.selector.startsWith("(") ? parseInt(f.detail, 10) || 0 : f.selectors?.length || 1;
    row(f.sc)[f.severity === "fail" ? "failed" : "warned"] += n;
  }
  return Object.fromEntries(Object.entries(L).sort(([a], [b]) => a.localeCompare(b, "en", { numeric: true })));
}
