// Maintainer tool, not part of npm test: node tools/check-baseline.mjs
// Compares the dated Baseline claims in references/augment with webstatus.dev.
// A "widely" date is the widely-available (high) date, a "newly" date the newly-available (low) date.
// Each entry names an exact substring of the claim line, so a reworded claim shows up as a stale entry.
// Exit 0 when all match, 1 on any mismatch or stale entry, 2 when webstatus.dev cannot be reached.
import { readFileSync } from "node:fs";

const A = "references/augment/";
const MWB = A + "modern-web-behaviors.md", MWC = A + "modern-web-components.md", MWF = A + "modern-web-foundations.md";
const COLOR = A + "color.md";
const CLAIMS = [
  ["anchor-positioning", MWB, "Baseline: newly (`anchor()`, since 2026-12-08)", "newly", "2026-12-08"],
  ["anchor-positioning", MWC, "anchor positioning newly 2026-12-08 (Chrome 157, Firefox 162, Safari 27)", "newly", "2026-12-08"],
  ["anchor-positioning", MWF, "anchor positioning newly 2026-12-08;", "newly", "2026-12-08"],
  ["cross-document-view-transitions", MWB, "cross-document newly (2026-12-08, Firefox 162)", "newly", "2026-12-08"],
  ["cross-document-view-transitions", MWB, "Baseline: newly (cross-document view transitions, since 2026-12-08", "newly", "2026-12-08"],
  ["dialog-closedby", MWB, "Baseline: newly (`closedby`, since 2026-12-14: Chrome/Edge 134", "newly", "2026-12-14"],
  ["dialog-closedby", MWC, "`closedby` newly 2026-12-14", "newly", "2026-12-14"],
  ["popover-hint", MWB, "`popover=\"hint\"` newly 2026-12-14", "newly", "2026-12-14"],
  ["popover-hint", MWC, "`popover=\"hint\"` newly 2026-12-14", "newly", "2026-12-14"],
  ["text-wrap-balance", MWB, "`text-wrap: balance` widely since 2026-11-13", "widely", "2026-11-13"],
  ["text-wrap-balance", MWF, "`text-wrap: balance` widely since 2026-11-13", "widely", "2026-11-13"],
  ["text-wrap-balance", A + "typography.md", "Baseline widely since 2026-11-13", "widely", "2026-11-13"],
  ["light-dark", MWC, "`light-dark()` widely since 2026-11-13", "widely", "2026-11-13"],
  ["light-dark", MWF, "`light-dark()` widely since 2026-11-13", "widely", "2026-11-13"],
  ["light-dark", COLOR, "| `light-dark()` | Widely available since 2026-11-13", "widely", "2026-11-13"],
  ["text-box", MWF, "Baseline: newly (`text-box`, since 2026-08-18", "newly", "2026-08-18"],
  ["text-box", A + "typography.md", "`text-box` is newly Baseline (2026-08-18)", "newly", "2026-08-18"],
  ["linear-easing", MWB, "widely (`linear()` since 2026-06-11", "widely", "2026-06-11"],
  ["masks", MWC, "masks widely (since 2026-06-07)", "widely", "2026-06-07"],
  ["masks", MWF, "Baseline: widely (masks, since 2026-06-07)", "widely", "2026-06-07"],
  ["container-queries", MWC, "container queries widely since 2025-08-14", "widely", "2025-08-14"],
  ["container-queries", MWF, "widely (container size queries, since 2025-08-14)", "widely", "2025-08-14"],
  ["color-scheme", MWF, "`color-scheme` widely since 2024-08-03", "widely", "2024-08-03"],
  ["has", MWC, "`:has()` widely since 2026-06-19", "widely", "2026-06-19"],
  ["shadow-parts", MWF, "Shadow parts widely (since 2023-01-28)", "widely", "2023-01-28"],
  ["cascade-layers", MWF, "cascade layers widely (since 2024-09-14)", "widely", "2024-09-14"],
  ["aria-attribute-reflection", MWF, "ARIA attribute reflection widely (since 2026-04-24)", "widely", "2026-04-24"],
  ["form-associated-custom-elements", MWF, "Baseline: widely (since 2025-09-27; Chrome 77", "widely", "2025-09-27"],
  ["declarative-shadow-dom", MWF, "widely (Declarative Shadow DOM, since 2026-08-20", "widely", "2026-08-20"],
  ["user-pseudos", MWF, "`:user-valid`/`:user-invalid` since 2026-05-02", "widely", "2026-05-02"],
  ["overflow-clip", MWF, "`overflow: clip` widely (since 2025-03-12)", "widely", "2025-03-12"],
  ["individual-transforms", MWF, "Baseline: widely (since 2025-02-05) · Guide: css/individual-transform-properties", "widely", "2025-02-05"],
  ["enterkeyhint", MWF, "enterkeyhint since 2024-05-02", "widely", "2024-05-02"],
  ["inputmode", MWF, "inputmode since 2024-06-07", "widely", "2024-06-07"],
  ["lh", MWF, "`lh` unit since 2026-05-21", "widely", "2026-05-21"],
  ["scroll-snap", MWB, "Scroll snap itself widely (since 2022-07-15)", "widely", "2022-07-15"],
  ["details", MWB, "`<details>` widely (since 2022-07-15)", "widely", "2022-07-15"],
  ["scroll-driven-animations", A + "landscape.md", "scroll-driven animations (2026-10-27)", "newly", "2026-10-27"],
  ["oklab", COLOR, "| `oklch()`, `oklab()`, `color-mix()` | Widely available since 2025-11-09", "widely", "2025-11-09"],
  ["color-mix", COLOR, "| `oklch()`, `oklab()`, `color-mix()` | Widely available since 2025-11-09", "widely", "2025-11-09"],
  ["gradient-interpolation", COLOR, "Widely available 2026-12-11", "widely", "2026-12-11"],
  ["forced-colors", COLOR, "Widely available since 2025-03-12", "widely", "2025-03-12"],
  ["color-gamut", COLOR, "| `color-gamut` media query | Widely available since 2025-08-14", "widely", "2025-08-14"],
  ["relative-color", COLOR, "Newly available since 2024-09-16", "newly", "2024-09-16"],
  ["registered-custom-properties", COLOR, "Newly available since 2024-07-09", "newly", "2024-07-09"],
  ["contrast-color", COLOR, "Newly available since 2026-04-10", "newly", "2026-04-10"],
  ["accent-color", COLOR, "| `accent-color` | Limited", "limited", null],
  ["popover", MWC, "popover newly 2025-01-27", "newly", "2025-01-27"],
  ["view-transitions", MWB, "view transitions newly (2025-10-14)", "newly", "2025-10-14"],
  ["navigation", MWB, "Navigation API newly (2026-01-13)", "newly", "2026-01-13"],
  ["container-style-queries", MWC, "style queries newly 2026-05-19", "newly", "2026-05-19"],
  ["interest-invokers", MWB, "interest invokers Chrome/Edge 149", "limited", null],
];

const cache = new Map();
async function feature(id) {
  if (!cache.has(id)) {
    const r = await fetch(`https://api.webstatus.dev/v1/features/${id}`);
    if (!r.ok) throw new Error(`${id}: HTTP ${r.status}`);
    cache.set(id, (await r.json()).baseline || {});
  }
  return cache.get(id);
}

let bad = 0;
for (const [id, file, needle, status, date] of CLAIMS) {
  if (!readFileSync(file, "utf8").includes(needle)) { console.log(`stale map entry: ${file}: ${needle}`); bad++; continue; }
  let b;
  try { b = await feature(id); } catch (e) { console.error(`webstatus.dev unreachable: ${e.message}`); process.exit(2); }
  const real = b.status || "limited";
  const realDate = real === "widely" ? b.high_date : real === "newly" ? b.low_date : null;
  if (real !== status || (realDate ?? null) !== date) {
    console.log(`${file}: ${id} says ${status} ${date ?? ""}, webstatus.dev says ${real} ${realDate ?? ""}`.trim());
    bad++;
  }
}
console.log(`${CLAIMS.length} claims checked, ${bad} problem(s)`);
process.exit(bad ? 1 : 0);
