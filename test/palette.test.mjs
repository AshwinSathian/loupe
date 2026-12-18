import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPalette, nearestDefault, parseColor, hex } from "../lib/palette.mjs";

const both = (light, dark = light) => ({ light, dark });
const sketch = (over = {}) => ({
  name: "Tide chart",
  roles: {
    base: both("#ffffff", "#101418"), surface: both("#f3f5f7", "#1a2026"), text: both("#15191d", "#eef1f4"),
    accent: both("#0b6e69", "#5cc8c0"), onAccent: both("#ffffff", "#0b1214"), focus: both("#0b6e69", "#5cc8c0"),
    selected: both("#0b6e69", "#5cc8c0"), error: both("#b3261e", "#ffb4ab"), disabled: both("#9aa3ab", "#4a525a"),
    ...over,
  },
});
const pal = (b, a, bd = b, ad = a) => nearestDefault({ light: parseColor(b), dark: parseColor(bd) }, { light: parseColor(a), dark: parseColor(ad) });

test("parseColor: hex, rgb(), oklch(), alpha; rejects junk and out-of-gamut", () => {
  assert.equal(hex(parseColor("#abc")), "#aabbcc");
  assert.equal(parseColor("#00000080").a.toFixed(2), "0.50");
  assert.equal(hex(parseColor("rgb(255 0 0 / 50%)")), "#ff0000");
  assert.equal(hex(parseColor("oklch(62.796% 0.25768 29.234)")), "#ff0000");
  assert.throws(() => parseColor("tomato"), /not a colour/);
  assert.throws(() => parseColor("rgb(1, 2)"), /3 channels/);
  assert.throws(() => parseColor("oklch(0.7 0.35 145)"), /sRGB gamut/);
});

test("a complete sketch: every pair in both appearances, disabled exempt, ok", () => {
  const r = checkPalette(sketch());
  assert.deepEqual(r.errors, []);
  const by = (p) => r.pairs.find((x) => x.pair === p);
  assert.equal(by("text on base").light.pass, true);
  assert.equal(by("text on base").dark.ratio > 15, true);
  assert.equal(by("focus on surface").need, 3);
  assert.equal(by("disabled on base").exempt, true);
  assert.equal(by("disabled on base").light.pass, null);
  assert.equal(r.ok, true);
  assert.match(r.markdown, /\| text \| oklch\(.*\) #15191d \|.*\| text on base \|/);
});

test("errors: missing role, \"none\" where not allowed, missing appearance, unparseable", () => {
  const roles = sketch().roles;
  delete roles.selected;
  const r = checkPalette({ roles: { ...roles, text: "none", error: { light: "#b3261e" }, focus: both("blue") } });
  assert.equal(r.ok, false);
  assert.ok(r.errors.some((e) => /missing role selected .*none/.test(e)), r.errors);
  assert.ok(r.errors.includes('role text cannot be "none"'));
  assert.ok(r.errors.includes("role error: missing dark value"));
  assert.ok(r.errors.some((e) => /role focus light: blue: not a colour/.test(e)));
});

test("a state the product lacks is \"none\": no pair, listed in the table", () => {
  const r = checkPalette(sketch({ selected: "none" }));
  assert.deepEqual(r.errors, []);
  assert.equal(r.pairs.some((p) => p.fg === "selected"), false);
  assert.match(r.markdown, /\| selected \| none \| none \| state not in the product/);
});

test("thresholds on the unrounded ratio: #777 text on white fails at 4.48", () => {
  const r = checkPalette(sketch({ textMuted: both("#777777", "#a0a8b0") }));
  const row = r.pairs.find((p) => p.pair === "textMuted on base");
  assert.equal(row.light.ratio, 4.48);
  assert.equal(row.light.pass, false);
  assert.equal(r.ok, false);
  assert.match(r.markdown, /4\.48:1 \*\*fail\*\* \(needs 4\.5\)/);
});

test("declared pairs override a default pair's threshold and add new ones", () => {
  const r = checkPalette({ ...sketch(), pairs: [{ fg: "accent", bg: "base", need: 4.5 }, ["text", "accent"], ["nope", "base"]] });
  assert.equal(r.pairs.find((p) => p.pair === "accent on base").need, 4.5);
  assert.ok(r.pairs.find((p) => p.pair === "text on accent"));
  assert.ok(r.errors.includes("pair nope on base: unknown role"));
});

test("alpha is composited: translucent text over its background, translucent base over the canvas", () => {
  const r = checkPalette(sketch({ text: both("#00000080", "#ffffff80"), base: both("#ffffff", "#00000000") }));
  const row = r.pairs.find((p) => p.pair === "text on base");
  assert.equal(row.light.fg, "#7f7f7f"); // black at 128/255 over white
  assert.equal(row.dark.bg, "#000000"); // transparent dark base composited over the black canvas
  assert.equal(row.dark.fg, "#808080");
});

test("colour-vision: red error vs green success collapses under deuteranopia, Machado named", () => {
  const r = checkPalette(sketch({ error: both("#d43f3a", "#d43f3a"), success: both("#5a9e2f", "#5a9e2f") }));
  const c = r.cvd.find((x) => x.b === "success" && x.appearance === "light");
  assert.ok(c.deltaEOK.normal > 0.15, c);
  assert.ok(c.collapses.includes("deuteranopia"), c);
  assert.match(c.source, /Machado/);
  assert.ok(r.cvd.some((x) => x.b === "accent"));
  // A blue-vs-orange pair stays apart.
  const ok = checkPalette(sketch({ error: both("#c2410c", "#c2410c"), success: both("#1d4ed8", "#1d4ed8") }));
  assert.deepEqual(ok.cvd.find((x) => x.b === "success").collapses, []);
});

test("calibration: catalogued defaults match", () => {
  assert.equal(pal("#F4EFE3", "#9A5B12").verdict, "match"); // cream + ochre
  assert.equal(pal("#f4efe3", "#d9480f").verdict, "match"); // cream + terracotta/vermilion
  assert.match(pal("#0d0d0d", "#e34234").palette, /near-black with one vermilion/);
  assert.equal(pal("#0d0d0d", "#e34234").verdict, "match");
  assert.match(pal("#0f172a", "#6366f1").palette, /indigo/);
  assert.equal(pal("#0f172a", "#6366f1").verdict, "match");
  assert.equal(pal("#ffffff", "#2563eb", "#0f172a", "#3b82f6").verdict, "match"); // Tailwind blue on white/slate
  assert.equal(pal("#ffffff", "#18181b", "#09090b", "#fafafa").verdict, "match"); // shadcn neutral
  assert.equal(pal("#e9e1d3", "#7a2a2a").verdict, "match"); // beige + oxblood
  assert.equal(pal("#0a0a0a", "#a3e635").verdict, "match"); // near-black + acid green
  assert.equal(pal("#ffffff", "#3f51b5").verdict, "match"); // Material indigo-pink
  assert.equal(pal("#0b0f14", "#22d3ee").verdict, "match"); // cyan on dark
});

test("calibration: invented non-default brand palettes do not match", () => {
  const brands = {
    "GOV.UK": ["#ffffff", "#1d70b8", "#0b0c0c", "#5694ca"],
    "National Geographic": ["#ffffff", "#ffce00", "#000000", "#ffce00"],
    Monzo: ["#ffffff", "#ff4f40", "#14233c", "#ff4f40"],
    IKEA: ["#ffffff", "#0058a3", "#111111", "#ffdb00"],
    NHS: ["#f0f4f5", "#005eb8", "#0b0c0c", "#41b6e6"],
    Mailchimp: ["#ffe01b", "#241c15", "#241c15", "#ffe01b"],
    "Deutsche Bahn": ["#ffffff", "#ec0016", "#131821", "#ff6e6e"],
    "T-Mobile": ["#ffffff", "#e20074", "#000000", "#e20074"],
    "ledger paper": ["#fbfaf5", "#1f5c4a", "#14181a", "#7fc4a8"],
    Klarna: ["#ffffff", "#ffa8cd", "#17120f", "#ffa8cd"],
    Spotify: ["#ffffff", "#1db954", "#121212", "#1db954"],
    Bloomberg: ["#ffffff", "#0068ff", "#000000", "#fb8b1e"],
  };
  const matched = Object.entries(brands).filter(([, v]) => pal(...v).verdict === "match").map(([k]) => k);
  assert.deepEqual(matched, []);
});

test("nearestDefault: a cool off-white is not cream; a real cream with terracotta still matches", () => {
  // Reviewers' navy-and-orange draft: base #f4f6f8 / #061b2b, accent #c2410c / #fb923c.
  const navy = pal("#f4f6f8", "#c2410c", "#061b2b", "#fb923c");
  assert.doesNotMatch(navy.palette, /^warm cream/, JSON.stringify(navy));
  assert.doesNotMatch(nearestDefault({ light: parseColor("#e9f0f5") }, { light: parseColor("#e8743b") }).palette, /^warm cream/);
  const cream = nearestDefault({ light: parseColor("#f5efe2") }, { light: parseColor("#c2410c") });
  assert.equal(cream.verdict, "match"); assert.match(cream.palette, /^warm cream/);
});

test("cli: loupe palette with no file or --help prints the roles shape", async () => {
  const { main } = await import("../lib/cli-review.mjs");
  const write = process.stdout.write, err = process.stderr.write; let out = "";
  process.stdout.write = process.stderr.write = (s, cb) => { out += s; if (typeof cb === "function") cb(); return true; };
  try { assert.equal(await main(["palette"]), 2); assert.equal(await main(["palette", "--help"]), 0); }
  finally { process.stdout.write = write; process.stderr.write = err; }
  assert.equal(out.match(/"roles": \{/g).length, 2);
  assert.match(out, /"base": \{"light": "#f4f6f8", "dark": "#0b1620"\}/);
});
