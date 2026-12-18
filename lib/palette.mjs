// Checks a theming sketch's colour roles by script, so no model has to compute or police them:
// every role in both appearances, WCAG 2 contrast for every required pair, colour-vision separation of
// error from success and accent, and the distance to the default palettes in references/slop-catalog.md.
//
// checkPalette(sketch) -> { name, ok, errors[], pairs[], cvd[], nearest, markdown }
//   sketch: { name, roles: { base, surface, text, textMuted?, accent, onAccent, focus, selected, error,
//             disabled, ...extra }, pairs?: [{ fg, bg, need?, label? } | [fg, bg]] }
//   each role is { light, dark } (hex, rgb()/rgba() or oklch()) or "none" for a state the product lacks
//   (base, surface, text, accent and onAccent cannot be "none").
//   ok is false when there is an error or a pair that is not exempt fails in either appearance.

export const PALETTE_ROLES = ["base", "surface", "text", "textMuted", "accent", "onAccent", "focus", "selected", "error", "disabled"];
const REQUIRED = ["base", "surface", "text", "accent", "onAccent", "focus", "selected", "error", "disabled"];
const NEVER_NONE = new Set(["base", "surface", "text", "accent", "onAccent"]);
const APPEARANCES = ["light", "dark"];
const SUCCESS = /^(success|positive|ok|valid)$/i;

// ---- colour parsing and conversion (sRGB channels 0..1) ----
const toLin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLin = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
const clamp01 = (v) => Math.min(Math.max(v, 0), 1);

function oklabToSrgb(L, a, b) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((v) => Math.sign(v) * fromLin(Math.abs(v)));
}

export function toOklab({ r, g, b }) {
  const [R, G, B] = [r, g, b].map(toLin);
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}
export const toOklch = (c) => {
  const [L, a, b] = toOklab(c);
  return [L, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360];
};
const dE = (x, y) => Math.hypot(...toOklab(x).map((v, i) => v - toOklab(y)[i]));

const num = (s, pct) => {
  const v = s.endsWith("%") ? (parseFloat(s) / 100) * pct : Number(s);
  if (!Number.isFinite(v) || !/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?%?$/i.test(s)) throw new Error("not a number");
  return v;
};

// -> { r, g, b, a } or throws with a message saying what was wrong.
export function parseColor(input) {
  const t = String(input).trim().toLowerCase();
  let m = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(t);
  if (m) {
    let h = m[1];
    if (h.length <= 4) h = [...h].map((c) => c + c).join("");
    const v = [0, 2, 4, 6].map((i) => parseInt(h.slice(i, i + 2) || "ff", 16) / 255);
    return { r: v[0], g: v[1], b: v[2], a: v[3] };
  }
  m = /^(rgba?|oklch)\(([^)]*)\)$/.exec(t);
  if (!m) throw new Error(`${input}: not a colour this reads (hex, rgb(), oklch())`);
  const parts = m[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length !== 3 && parts.length !== 4) throw new Error(`${input}: needs 3 channels and an optional alpha`);
  let c;
  try {
    const alpha = parts.length === 4 ? num(parts[3], 1) : 1;
    if (m[1] === "oklch") {
      const L = num(parts[0], 1), C = num(parts[1], 0.4), H = parts[2] === "none" ? 0 : num(parts[2].replace(/deg$/, ""), 1);
      const rgb = oklabToSrgb(L, C * Math.cos((H * Math.PI) / 180), C * Math.sin((H * Math.PI) / 180));
      // A sketch ships sRGB hex for native catalogs and contrast tools, so a colour outside sRGB is an error,
      // not a silent clamp. 1e-4 absorbs rounding in values printed to 3 or 4 places.
      if (rgb.some((v) => v < -1e-4 || v > 1 + 1e-4)) throw new Error("gamut");
      c = { r: clamp01(rgb[0]), g: clamp01(rgb[1]), b: clamp01(rgb[2]), a: alpha };
    } else {
      const [r, g, b] = parts.slice(0, 3).map((p) => num(p, 255) / 255);
      c = { r, g, b, a: alpha };
    }
  } catch (e) {
    throw new Error(e.message === "gamut" ? `${input}: outside the sRGB gamut; give a colour sRGB can show` : `${input}: unreadable channel`);
  }
  if ([c.r, c.g, c.b, c.a].some((v) => v < 0 || v > 1)) throw new Error(`${input}: channel out of range`);
  return c;
}

export const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v * 255).toString(16).padStart(2, "0")).join("");
const oklchText = (c) => { const [L, C, h] = toOklch(c); return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${C < 0.005 ? 0 : h.toFixed(1)})`; };
const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
const lum = (c) => 0.2126 * toLin(c.r) + 0.7152 * toLin(c.g) + 0.0722 * toLin(c.b);
export const ratioOf = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
// Same display rule as scripts/contrast.py: 2 places, rounded down when rounding would reach a missed threshold.
const shown = (r) => { const v = Math.round(r * 100) / 100; return [3, 4.5, 7].some((t) => v >= t && r < t) ? Math.floor(r * 100) / 100 : v; };

// ---- colour-vision deficiency ----
// Machado, Oliveira & Fernandes 2009, "A Physiologically-based Model for Simulation of Color Vision
// Deficiency", severity 1.0 matrices, applied to linear sRGB. Their tritanopia is an approximation
// (references/augment/color.md prefers Brettel 1997 for it), so a tritan result is a lead.
const MACHADO = {
  protanopia: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
  deuteranopia: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.01182, 0.04294, 0.968881]],
  tritanopia: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.3039]],
};
const simulate = (c, M) => {
  const v = [c.r, c.g, c.b].map(toLin);
  const [r, g, b] = M.map((row) => fromLin(clamp01(row[0] * v[0] + row[1] * v[1] + row[2] * v[2])));
  return { r, g, b, a: 1 };
};
// Two status colours "collapse" when their OKLab distance falls under 0.1: five times the 0.02 that CSS
// Color 4 gamut mapping treats as just noticeable, because a status must read at a glance, not on
// comparison. Our heuristic. Distance includes lightness, so a hue collapse with a lightness gap survives.
const COLLAPSE = 0.1;

// ---- catalogued default palettes (references/slop-catalog.md) ----
// Each is a base and an accent family, as OKLCH boxes { L: [lo, hi], C: [lo, hi], h: [from, to] } (h may
// wrap past 360). A Tailwind or Material default is an exact value, so it is a box of one point; a trend
// family (second layer) is a range. Boxes were set from the catalogue's wording, then checked against the
// calibration palettes in test/palette.test.mjs.
const pt = (hx) => { const [L, C, h] = toOklch(parseColor(hx)); return { L: [L, L], C: [C, C], h: [h, h] }; };
const ANY = [0, 360];
const LIGHT_NEUTRAL = { L: [0.95, 1], C: [0, 0.02], h: ANY };
const DARK_NEUTRAL = { L: [0, 0.3], C: [0, 0.05], h: ANY };
const NEAR_BLACK = { L: [0, 0.22], C: [0, 0.03], h: ANY };
const TW_NEUTRALS = ["#ffffff", "#f8fafc", "#f9fafb", "#fafafa", "#f1f5f9", "#0f172a", "#020617", "#111827", "#030712", "#18181b", "#09090b"].map(pt);
export const DEFAULT_PALETTES = [
  { name: "indigo or violet accent on white or slate (AI-template SaaS, Tailwind legacy indigo)", layer: "first",
    base: [LIGHT_NEUTRAL, DARK_NEUTRAL], accent: [{ L: [0.4, 0.72], C: [0.13, 0.32], h: [268, 305] }] },
  { name: "Tailwind slate, gray or zinc neutrals with Tailwind blue", layer: "first",
    base: TW_NEUTRALS, accent: ["#3b82f6", "#2563eb", "#1d4ed8", "#60a5fa", "#0ea5e9", "#0284c7"].map(pt) },
  { name: "shadcn default (white or zinc-950 with a zinc-900 or zinc-50 primary)", layer: "first",
    base: ["#ffffff", "#09090b"].map(pt), accent: ["#18181b", "#fafafa", "#171717"].map(pt) },
  { name: "Angular Material indigo-pink prebuilt theme", layer: "first",
    base: ["#ffffff", "#fafafa", "#303030"].map(pt), accent: ["#3f51b5", "#ff4081"].map(pt) },
  { name: "cyan or neon accent on a dark body", layer: "first",
    base: [DARK_NEUTRAL], accent: [{ L: [0.7, 1], C: [0.11, 0.37], h: [190, 222] }, { L: [0.6, 1], C: [0.22, 0.37], h: [300, 350] }] },
  { name: "warm cream with a terracotta, clay or ochre accent (second-layer default)", layer: "second",
    base: [{ L: [0.88, 0.975], C: [0.012, 0.05], h: [55, 105] }], accent: [{ L: [0.4, 0.72], C: [0.08, 0.22], h: [25, 75] }] },
  { name: "near-black with one acid-green accent (second-layer default)", layer: "second",
    base: [NEAR_BLACK], accent: [{ L: [0.75, 1], C: [0.15, 0.37], h: [118, 150] }] },
  { name: "near-black with one vermilion accent (second-layer default)", layer: "second",
    base: [NEAR_BLACK], accent: [{ L: [0.55, 0.75], C: [0.15, 0.3], h: [28, 40] }] },
  { name: "beige with brass or oxblood as premium consumer (second-layer default)", layer: "second",
    base: [{ L: [0.82, 0.94], C: [0.02, 0.07], h: [55, 95] }], accent: [{ L: [0.55, 0.78], C: [0.07, 0.16], h: [75, 105] }, { L: [0.25, 0.45], C: [0.07, 0.17], h: [5, 30] }] },
];
// Distance to a box: the nearest point of the box, compared in OKLab, so hue counts in proportion to
// chroma and a grey's hue counts for nothing. Match within 0.015 (under the 0.02 OKLab just-noticeable
// difference), near within 0.05; calibration: test/palette.test.mjs.
const MATCH = 0.015, NEAR = 0.05;
const inArc = (h, [a, b]) => (a <= b ? h >= a && h <= b : h >= a || h <= b);
const arcGap = (h, x) => Math.min(Math.abs(h - x), 360 - Math.abs(h - x));
function boxDistance(c, box) {
  const [L, C, h] = toOklch(c);
  // A tinted family (cream, beige) is a hue: a greyer colour of another hue is not in it, however close
  // its OKLab distance (a cool off-white is not cream).
  if (box.C[0] > 0 && C < box.C[0] && !inArc(h, box.h)) return Infinity;
  const cl = (v, [a, b]) => Math.min(Math.max(v, a), b);
  const hh = inArc(h, box.h) ? h : (arcGap(h, box.h[0]) <= arcGap(h, box.h[1]) ? box.h[0] : box.h[1]);
  const [L2, C2] = [cl(L, box.L), cl(C, box.C)];
  const rad = Math.PI / 180;
  return Math.hypot(L - L2, C * Math.cos(h * rad) - C2 * Math.cos(hh * rad), C * Math.sin(h * rad) - C2 * Math.sin(hh * rad));
}
const famDistance = (c, boxes) => Math.min(...boxes.map((b) => boxDistance(c, b)));

// base and accent: { light, dark } opaque colours. -> nearest catalogued palette over both appearances.
export function nearestDefault(base, accent) {
  let best = null;
  for (const p of DEFAULT_PALETTES)
    for (const ap of APPEARANCES) {
      if (!base[ap] || !accent[ap]) continue;
      const db = famDistance(base[ap], p.base), da = famDistance(accent[ap], p.accent);
      const d = Math.max(db, da); // a combination matches only when both channels do
      if (!best || d < best.distance) best = { palette: p.name, layer: p.layer, appearance: ap, distance: Math.round(d * 1000) / 1000, base: Math.round(db * 1000) / 1000, accent: Math.round(da * 1000) / 1000 };
    }
  if (best) best.verdict = best.distance <= MATCH ? "match" : best.distance <= NEAR ? "near" : "clear";
  return best;
}

// ---- the check ----
const label = (fg, bg) => `${fg} on ${bg}`;
function defaultPairs(roles) {
  const has = (r) => roles[r] && roles[r] !== "none";
  const P = [];
  const add = (fg, bg, need, kind) => { if (has(fg) && has(bg)) P.push({ fg, bg, need, kind }); };
  for (const bg of ["base", "surface"]) { add("text", bg, 4.5, "text"); add("textMuted", bg, 4.5, "text"); }
  add("onAccent", "accent", 4.5, "text");
  add("accent", "base", 3, "non-text"); // a button fill or link underline; declare a 4.5 pair if accent is also text
  for (const bg of ["base", "surface"]) { add("focus", bg, 3, "focus ring"); add("error", bg, 4.5, "text"); }
  add("selected", "base", 3, "selected boundary");
  add("disabled", "base", 0, "disabled");
  add("disabled", "surface", 0, "disabled");
  for (const r of Object.keys(roles)) if (!REQUIRED.includes(r) && r !== "textMuted" && has(r)) add(r, "base", 3, "non-text");
  return P;
}

export function checkPalette(sketch) {
  const errors = [];
  const roles = (sketch && sketch.roles) || {};
  if (!sketch || !sketch.roles || typeof sketch.roles !== "object") errors.push('no "roles" object: give {"roles": {"base": {"light": "#ffffff", "dark": "#111111"}, "text": {"light": ..., "dark": ...}, ...}} with base, surface, text, accent, onAccent, focus, selected, error and disabled');
  else for (const r of REQUIRED) {
    if (!(r in roles)) errors.push(`missing role ${r}${NEVER_NONE.has(r) ? "" : ' (write "none" if the product has no such state)'}`);
    else if (roles[r] === "none" && NEVER_NONE.has(r)) errors.push(`role ${r} cannot be "none"`);
  }
  // Parse every role; alpha is composited: base over the canvas (white in light, black in dark), any
  // other role over base. Pairs composite their foreground over their own background.
  const parsed = {}, opaque = {};
  for (const [r, v] of Object.entries(roles)) {
    if (v === "none") continue;
    if (!v || typeof v !== "object") { errors.push(`role ${r}: give { light, dark } or "none"`); continue; }
    parsed[r] = {};
    for (const ap of APPEARANCES) {
      if (v[ap] === undefined) { errors.push(`role ${r}: missing ${ap} value`); continue; }
      try { parsed[r][ap] = parseColor(v[ap]); } catch (e) { errors.push(`role ${r} ${ap}: ${e.message}`); }
    }
  }
  const canvas = { light: { r: 1, g: 1, b: 1, a: 1 }, dark: { r: 0, g: 0, b: 0, a: 1 } };
  for (const ap of APPEARANCES) {
    const base = parsed.base && parsed.base[ap] && over(parsed.base[ap], canvas[ap]);
    for (const r of Object.keys(parsed)) {
      const c = parsed[r][ap];
      if (!c) continue;
      (opaque[r] ||= {})[ap] = r === "base" ? base : base ? over(c, base) : null;
    }
  }

  const declared = (sketch && sketch.pairs) || [];
  const pairs = defaultPairs(roles);
  for (const p of declared) {
    const [fg, bg, need] = Array.isArray(p) ? [p[0], p[1], 4.5] : [p.fg, p.bg, p.need ?? 4.5];
    if (!(fg in roles) || !(bg in roles)) { errors.push(`pair ${label(fg, bg)}: unknown role`); continue; }
    const i = pairs.findIndex((x) => x.fg === fg && x.bg === bg);
    const row = { fg, bg, need, kind: need === 0 ? "disabled" : need >= 4.5 ? "text" : "non-text", label: p.label };
    if (i >= 0) pairs[i] = row; else pairs.push(row);
  }
  const rows = [];
  for (const p of pairs) {
    const row = { pair: p.label || label(p.fg, p.bg), fg: p.fg, bg: p.bg, kind: p.kind, need: p.kind === "disabled" ? null : p.need, exempt: p.kind === "disabled" };
    for (const ap of APPEARANCES) {
      const bg = opaque[p.bg] && opaque[p.bg][ap], fgRaw = parsed[p.fg] && parsed[p.fg][ap];
      if (!bg || !fgRaw) { row[ap] = null; continue; }
      const fg = over(fgRaw, bg);
      const ratio = ratioOf(fg, bg);
      row[ap] = { fg: hex(fg), bg: hex(bg), ratio: shown(ratio), pass: row.exempt ? null : ratio >= p.need };
    }
    rows.push(row);
  }

  const cvd = [];
  if (opaque.error) {
    const others = Object.keys(opaque).filter((r) => SUCCESS.test(r)).concat(opaque.accent ? ["accent"] : []);
    for (const other of others)
      for (const ap of APPEARANCES) {
        const a = opaque.error[ap], b = opaque[other][ap];
        if (!a || !b) continue;
        const sep = { normal: Math.round(dE(a, b) * 1000) / 1000 };
        for (const [k, M] of Object.entries(MACHADO)) sep[k] = Math.round(dE(simulate(a, M), simulate(b, M)) * 1000) / 1000;
        cvd.push({ a: "error", b: other, appearance: ap, deltaEOK: sep, collapses: Object.keys(MACHADO).filter((k) => sep[k] < COLLAPSE),
          source: "Machado et al. 2009, severity 1.0, linear sRGB" });
      }
  }

  const nearest = opaque.base && opaque.accent ? nearestDefault(opaque.base, opaque.accent) : null;
  const ok = !errors.length && rows.every((r) => r.exempt || APPEARANCES.every((ap) => r[ap] && r[ap].pass));
  return { name: (sketch && sketch.name) || "", ok, errors, pairs: rows, cvd, nearest, markdown: toMarkdown(sketch, parsed, rows, cvd, nearest, errors) };
}

function toMarkdown(sketch, parsed, rows, cvd, nearest, errors) {
  const cell = (r, ap) => { const c = parsed[r] && parsed[r][ap]; return c ? `${oklchText(c)} ${hex(c)}${c.a < 1 ? ` α${c.a.toFixed(2)}` : ""}` : "none"; };
  const ratio = (row, ap) => { const x = row[ap]; if (!x) return "n/a"; return `${x.ratio}:1 ${row.exempt ? "(exempt)" : x.pass ? "pass" : `**fail** (needs ${row.need})`}`; };
  const out = [];
  if (sketch && sketch.name) out.push(`**${sketch.name}**`, "");
  if (errors.length) out.push(...errors.map((e) => `- Error: ${e}`), "");
  out.push("| Role | Light (OKLCH, hex) | Dark (OKLCH, hex) | Pair | Light ratio | Dark ratio |", "|---|---|---|---|---|---|");
  for (const row of rows) out.push(`| ${row.fg} | ${cell(row.fg, "light")} | ${cell(row.fg, "dark")} | ${row.pair} | ${ratio(row, "light")} | ${ratio(row, "dark")} |`);
  const roles = (sketch && sketch.roles) || {};
  for (const [r, v] of Object.entries(roles)) if (v === "none") out.push(`| ${r} | none | none | state not in the product | | |`);
  for (const c of cvd) out.push("", `${c.a} vs ${c.b} (${c.appearance}): ΔEOK normal ${c.deltaEOK.normal}, protanopia ${c.deltaEOK.protanopia}, deuteranopia ${c.deltaEOK.deuteranopia}, tritanopia ${c.deltaEOK.tritanopia}${c.collapses.length ? `; **collapses** under ${c.collapses.join(", ")}: add a second cue (icon, text, position)` : ""} (${c.source}).`);
  if (nearest) out.push("", `Nearest catalog combination: ${nearest.palette} (${nearest.layer} layer), ${nearest.appearance} appearance, OKLab distance ${nearest.distance} (base ${nearest.base}, accent ${nearest.accent}): **${nearest.verdict}**. Type, radius and hairlines are not checked here.`);
  return out.join("\n");
}

// The palette file's shape, for `loupe palette --help` and `loupe lookup palette`.
export const PALETTE_HELP = `Usage: loupe palette <palette.json>
Checks a palette's contrast pairs, colour-vision collapses and nearness to catalogued default palettes.
The file holds a "roles" object; each role is {"light": hex, "dark": hex}, or "none" where the product has no such state:
  {"name": "Harbour", "roles": {
    "base": {"light": "#f4f6f8", "dark": "#0b1620"}, "surface": {"light": "#ffffff", "dark": "#13212d"},
    "text": {"light": "#0b1620", "dark": "#e8eef2"}, "accent": {"light": "#a3126a", "dark": "#ff7ac0"},
    "onAccent": {"light": "#ffffff", "dark": "#0b1620"}, "focus": {"light": "#0b1620", "dark": "#ffd166"},
    "selected": {"light": "#4b6a82", "dark": "#6f93ad"}, "error": {"light": "#b3261e", "dark": "#ff9a8f"},
    "disabled": {"light": "#5b6b73", "dark": "#8fa1a8"}}}
textMuted is optional.`;
