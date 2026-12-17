// The measurements a designer takes with a ruler, as values with evidence, never verdicts. One
// function expression with the same rules as scripts/measure.js: evaluate `(<text>)()` with
// page.evaluate; no globals, nothing changed, page strings clipped. Only rendered, visible elements
// count. Every list is capped (values by count, at most 3 examples each).
//
// () -> { viewport, type, text, color, radius, spacing, align, buttons, headings, truncated, icons, motion }
//   type: sizes [[px, elements]], nearDuplicates [{ a, b, counts }] (sizes under 1.5 px apart)
//   text: bodyLineHeight, bodyMeasure (median ch), outside { count, examples } (paragraphs outside about
//     45 to 90 ch, or line height under 1.35)
//   color: text, background, border [[hex, elements]] (top 10 each), distinct counts, nearDuplicates
//   radius: values [[px, elements]], nested { count, examples } (inner radius not outer minus inset)
//   spacing: values [[px, uses]], base (inferred step), offBase { share, values }
//   align: nearMiss [{ a, b, counts, examples }] (left edges 1 to 3 px apart, 2 or more elements each)
//   buttons: variants [{ fill, text, height, radius, padX, weight, size, count, primary, example }],
//     primary { count, perViewport, maxInOneViewport }
//   headings: { order, h1, skips, main }
//   truncated: { count, examples } (ellipsis or line clamp hiding text at rest)
//   icons: sizes [[WxH, count]] of icons inside controls
//   motion: durations [[value, elements]], easings [[value, elements]]
() => {
  const EX = 3, ELEMENT_CAP = 6000;
  const cs = (el) => getComputedStyle(el);
  const clip = (s, n = 60) => { s = String(s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const up = (n) => n.assignedSlot || n.parentElement || (n.parentNode && n.parentNode.host) || null;

  // ---- elements: document and open shadow roots, rendered and visible ----
  const roots = [document];
  for (let i = 0; i < roots.length; i++) for (const el of roots[i].querySelectorAll("*")) if (el.shadowRoot) roots.push(el.shadowRoot);
  const VIS = { opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true };
  const SKIP = /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|HEAD|META|LINK|TITLE|BR|WBR|path|g|defs|use|circle|rect|line|polyline|polygon|ellipse|symbol|clipPath|mask|stop|linearGradient|radialGradient)$/;
  const els = [];
  let capped = false;
  for (const r of roots) for (const el of r.querySelectorAll("*")) {
    if (SKIP.test(el.tagName) || el.closest("svg") && el.tagName !== "svg") continue;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height || (el.checkVisibility && !el.checkVisibility(VIS))) continue;
    if (els.length >= ELEMENT_CAP) { capped = true; break; }
    els.push({ el, s: cs(el), r: rect });
  }

  // ---- selectors (as in measure.js) ----
  const selCache = new Map();
  const selectorOf = (el) => {
    if (selCache.has(el)) return selCache.get(el);
    const root = el.getRootNode();
    const unique = (s) => { try { return root.querySelectorAll(s).length === 1; } catch (e) { return false; } };
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 16; n = n.parentElement) {
      const id = n.id && `#${CSS.escape(n.id)}`;
      if (id && unique(id)) { parts.unshift(id); break; }
      const tag = n.tagName.toLowerCase();
      const same = n.parentElement ? [...n.parentElement.children].filter((c) => c.tagName === n.tagName) : [n];
      parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(n) + 1})` : tag);
      if (unique(parts.join(" > "))) break;
    }
    let sel = parts.join(" > ");
    if (root.host) sel = `${selectorOf(root.host)} >>> ${sel}`;
    sel = clip(sel, 120);
    selCache.set(el, sel);
    return sel;
  };

  // ---- colour ----
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  ctx.canvas.width = ctx.canvas.height = 1;
  const colorCache = new Map();
  const parseColor = (str) => {
    if (colorCache.has(str)) return colorCache.get(str);
    let out = null;
    const m = /^rgba?\(([^)]+)\)$/.exec(str.trim());
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : Number(v)));
      out = { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    } else {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#010203";
      ctx.fillStyle = str;
      if (ctx.fillStyle !== "#010203") { ctx.fillRect(0, 0, 1, 1); const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data; out = { r, g, b, a: a / 255 }; }
    }
    colorCache.set(str, out);
    return out;
  };
  const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("") + (c.a < 1 ? Math.round(c.a * 255).toString(16).padStart(2, "0") : "");
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
  const oklab = (c) => {
    const [R, G, B] = [c.r, c.g, c.b].map(lin);
    const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B), m = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B), s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
    return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s];
  };
  const dE = (a, b) => { const x = oklab(a), y = oklab(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
  const mix = (t, u) => ({ r: t.r * t.a + u.r * (1 - t.a), g: t.g * t.a + u.g * (1 - t.a), b: t.b * t.a + u.b * (1 - t.a), a: 1 });
  const bgCache = new Map();
  const bgOf = (el) => { // plain colour behind el, or null over an image or gradient
    if (bgCache.has(el)) return bgCache.get(el);
    let out = { r: 255, g: 255, b: 255, a: 1 };
    const layers = [];
    for (let n = el; n; n = up(n)) {
      if (n.nodeType !== 1) continue;
      const s = cs(n);
      if (s.backgroundImage !== "none") { out = null; break; }
      const c = parseColor(s.backgroundColor);
      if (c && c.a >= 1) { out = c; break; }
      if (c && c.a > 0) layers.push(c);
    }
    if (out) for (let i = layers.length - 1; i >= 0; i--) out = mix(layers[i], out);
    bgCache.set(el, out);
    return out;
  };

  const tally = (m, k, n = 1) => m.set(k, (m.get(k) || 0) + n);
  const top = (m, n = 10) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
  const ownText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
  const textEls = els.filter((x) => ownText(x.el));

  // ---- type ----
  const sizes = new Map();
  for (const { s } of textEls) tally(sizes, Math.round(parseFloat(s.fontSize) * 100) / 100);
  const sizeList = [...sizes].sort((a, b) => a[0] - b[0]);
  const nearSizes = [];
  for (let i = 1; i < sizeList.length; i++) {
    const [a, ca] = sizeList[i - 1], [b, cb] = sizeList[i];
    if (b - a < 1.5) nearSizes.push({ a, b, counts: [ca, cb] });
  }

  // ---- line height and measure ----
  // Paragraph-like blocks with at least 20 characters give the body size and line height; those with 80 or
  // more also give a measure, and only they are checked against the ranges. Measure in ch is characters per line: text length
  // over line count when the block wraps 3 or more lines, else the box width over the average width of a
  // character in that font (a letter-frequency sample), which is what the line would hold.
  const SAMPLE = "the quick brown fox jumps over a lazy dog, then reads the paper and writes a note to a friend.";
  const charW = new Map();
  const avgChar = (s) => {
    const k = `${s.fontStyle} ${s.fontWeight} ${s.fontSize} ${s.fontFamily}`;
    if (!charW.has(k)) { ctx.font = k; charW.set(k, ctx.measureText(SAMPLE).width / SAMPLE.length); }
    return charW.get(k);
  };
  const paras = [];
  for (const { el, s, r } of textEls) {
    if (!/^(P|LI|DD|BLOCKQUOTE|TD|DIV|SPAN|FIGCAPTION|ARTICLE|SECTION)$/.test(el.tagName) || /^inline/.test(s.display)) continue;
    const t = (el.innerText || "").trim();
    if (t.length < 20) continue;
    const fs = parseFloat(s.fontSize);
    const lh = s.lineHeight === "normal" ? null : parseFloat(s.lineHeight);
    const lines = lh ? Math.max(1, Math.round((r.height - parseFloat(s.paddingTop) - parseFloat(s.paddingBottom)) / lh)) : 1;
    const contentW = r.width - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    const ch = lines >= 3 ? Math.round(t.length / lines) : Math.round(contentW / avgChar(s));
    paras.push({ el, fs, lh: lh ? Math.round((lh / fs) * 100) / 100 : "normal", ch: t.length >= 80 ? ch : null, chars: t.length });
  }
  const median = (a) => { const v = [...a].sort((x, y) => x - y); return v.length ? v[Math.floor(v.length / 2)] : null; };
  const bodyFs = median(paras.map((p) => p.fs));
  const body = paras.filter((p) => p.fs === bodyFs);
  const outside = paras.filter((p) => p.ch !== null && (p.ch < 45 || p.ch > 90 || (p.lh !== "normal" && p.lh < 1.35)));
  const textOut = {
    bodySize: bodyFs, bodyLineHeight: median(body.filter((p) => p.lh !== "normal").map((p) => p.lh)) || (body.length ? "normal" : null),
    bodyMeasure: median(body.filter((p) => p.ch !== null).map((p) => p.ch)), paragraphs: paras.filter((p) => p.ch !== null).length,
    outside: { count: outside.length, examples: outside.slice(0, EX).map((p) => ({ selector: selectorOf(p.el), ch: p.ch, lineHeight: p.lh, size: p.fs })) },
  };

  // ---- colours ----
  const textC = new Map(), bgC = new Map(), borderC = new Map(), parsed = new Map();
  const note = (m, str) => { const c = parseColor(str); if (!c || c.a === 0) return; const h = hex(c); parsed.set(h, c); tally(m, h); };
  for (const { el, s } of els) {
    if (ownText(el)) note(textC, s.color);
    note(bgC, s.backgroundColor);
    for (const side of ["Top", "Right", "Bottom", "Left"]) if (parseFloat(s[`border${side}Width`]) > 0 && s[`border${side}Style`] !== "none") { note(borderC, s[`border${side}Color`]); break; }
  }
  // Near-duplicates: distinct values in the same role (text, background or border) under 0.02 apart in
  // OKLab, the just-noticeable difference CSS Color 4 uses. Values a viewer cannot tell apart are one
  // token drifting (gray-500 vs slate-500), not two choices. A deliberate surface tint is usually further
  // off white than that (GOV.UK's #f4f8fb is 0.024), so it is not counted.
  const NEAR_COLOR = 0.02;
  const nearColors = [];
  for (const [role, m] of [["text", textC], ["background", bgC], ["border", borderC]]) {
    const keys = [...m.keys()].filter((h) => h.length === 7); // opaque only: translucent values blend per surface
    for (let i = 0; i < keys.length; i++) for (let j = i + 1; j < keys.length; j++) {
      const d = dE(parsed.get(keys[i]), parsed.get(keys[j]));
      if (d > 0 && d < NEAR_COLOR) nearColors.push({ role, a: keys[i], b: keys[j], counts: [m.get(keys[i]), m.get(keys[j])], deltaEOK: Math.round(d * 1000) / 1000 });
    }
  }
  nearColors.sort((x, y) => Math.min(...y.counts) - Math.min(...x.counts));

  // ---- radii ----
  const radii = new Map(), nested = [];
  const rad = (s) => parseFloat(s.borderTopLeftRadius) || 0;
  for (const { el, s, r } of els) {
    const ro = rad(s);
    if (ro) tally(radii, Math.round(ro));
    if (!ro || ro >= Math.min(r.width, r.height) / 2) continue; // pills and circles have no concentric rule
    const bw = parseFloat(s.borderLeftWidth) || 0;
    for (const c of el.children) {
      const cs2 = cs(c), ri = rad(cs2);
      if (!ri || ri >= 999) continue;
      const cr = c.getBoundingClientRect();
      const dx = cr.left - r.left - bw, dy = cr.top - r.top - bw;
      // Only a child sitting in the corner, concentric with it (same inset on both sides), and close enough
      // that the curves read together.
      if (dx < 0 || dy < 0 || Math.abs(dx - dy) > 2 || dx > Math.max(ro, 24)) continue;
      const want = Math.max(ro - bw - dx, 0);
      if (Math.abs(ri - want) > 2) nested.push({ selector: selectorOf(c), outer: Math.round(ro), inner: Math.round(ri), inset: Math.round(dx), concentric: Math.round(want) });
    }
  }

  // ---- spacing ----
  const space = new Map();
  for (const { s } of els) {
    for (const p of ["marginTop", "marginRight", "marginBottom", "marginLeft", "paddingTop", "paddingRight", "paddingBottom", "paddingLeft", "rowGap", "columnGap"]) {
      const v = parseFloat(s[p]);
      if (v > 2) tally(space, Math.round(v * 10) / 10); // 1 and 2 px are hairline nudges, not rhythm
    }
  }
  const uses = [...space.values()].reduce((a, b) => a + b, 0);
  // Base step: the largest of these steps that 80% of spacing uses are multiples of (within 0.5 px). A
  // page on 4 has many values that are not on 8, so 8 loses; a page on 5 fails both 4 and 8.
  let base = null, onShare = 0;
  const fit = [];
  for (const b of [3, 4, 5, 6, 8, 10, 12, 16]) {
    let on = 0;
    for (const [v, n] of space) { const m = v % b; if (m < 0.5 || b - m < 0.5) on += n; }
    if (uses) fit.push([b, Math.round((on / uses) * 100) / 100]);
    if (uses && on / uses >= 0.8) { base = b; onShare = on / uses; }
  }
  const off = base ? [...space].filter(([v]) => { const m = v % base; return !(m < 0.5 || base - m < 0.5); }) : [];
  const spacing = {
    values: top(space, 14), distinct: space.size, base,
    fit: base ? undefined : fit.sort((a, b) => b[1] - a[1]).slice(0, 3), // share of uses on each step, when none reaches 80%
    offBase: base ? { share: Math.round((1 - onShare) * 100) / 100, values: top(new Map(off), 6) } : null,
  };

  // ---- near-miss alignment (left edges of left-aligned content) ----
  const lefts = new Map();
  for (const { el, s, r } of els) {
    if (!(ownText(el) || el.matches("img,input,select,textarea,button,video,canvas,svg")) || /center|right|end/.test(s.textAlign) && ownText(el)) continue;
    if (el.matches("img,svg") && el.closest("button,a,label,[role=button]")) continue; // an icon sits inside its control's box
    if (/^inline$|^contents$/.test(s.display)) continue; // inline boxes start wherever the line puts them
    // Half-pixel bins, so sub-pixel layout (335.4 vs 335.6) is not a 1 px miss.
    const x = Math.round((r.left + parseFloat(s.paddingLeft) + parseFloat(s.borderLeftWidth)) * 2) / 2;
    (lefts.get(x) || lefts.set(x, []).get(x)).push(el);
  }
  const nearMiss = [];
  const xs = [...lefts.keys()].sort((a, b) => a - b);
  for (let i = 0; i < xs.length; i++) for (let j = i + 1; j < xs.length && xs[j] - xs[i] <= 3; j++) {
    if (xs[j] - xs[i] < 1) continue;
    const A = lefts.get(xs[i]), B = lefts.get(xs[j]);
    // A box and its own child (a button and its label) are not two columns.
    const nestedOnly = A.every((a) => B.some((b) => a.contains(b) || b.contains(a)));
    if (A.length >= 2 && B.length >= 2 && !nestedOnly) nearMiss.push({ a: xs[i], b: xs[j], counts: [A.length, B.length], examples: [selectorOf(A[0]), selectorOf(B[0])] });
  }
  nearMiss.sort((p, q) => Math.min(...q.counts) - Math.min(...p.counts));

  // ---- buttons ----
  // Button-like: buttons and role=button, plus links and labels that paint a box (fill or border) with padding.
  const buttons = els.filter(({ el, s, r }) => {
    if (r.height > 96) return false; // a card or panel that is clickable, not a button
    if (el.matches("button,[role=button],input[type=submit],input[type=button],input[type=reset]")) return true;
    if (!el.matches("a[href],label,summary")) return false;
    const fill = parseColor(s.backgroundColor);
    return ((fill && fill.a > 0.5) || parseFloat(s.borderTopWidth) > 0) && parseFloat(s.paddingLeft) >= 6 && !/^inline$/.test(s.display);
  });
  const variants = new Map();
  let primaryCount = 0;
  const primaryBands = new Map();
  for (const { el, s, r } of buttons) {
    const fill = parseColor(s.backgroundColor);
    const filled = fill && fill.a > 0.9 && s.backgroundImage === "none" ? fill : null;
    const under = bgOf(up(el) || el);
    const [, a, b] = filled ? oklab(filled) : [0, 0, 0];
    // Primary-looking: an opaque fill that stands off its surface and is saturated or near-black.
    const stands = filled && under && dE(filled, under) > 0.15;
    const primary = !!(stands && (Math.hypot(a, b) >= 0.06 || oklab(filled)[0] < 0.35)) || (s.backgroundImage !== "none" && /gradient/.test(s.backgroundImage));
    const key = [filled ? hex(filled) : s.backgroundImage !== "none" ? "gradient" : "none", hex(parseColor(s.color)), Math.round(r.height), Math.round(rad(s)), Math.round(parseFloat(s.paddingLeft)), parseInt(s.fontWeight, 10), Math.round(parseFloat(s.fontSize))].join("|");
    if (!variants.has(key)) variants.set(key, { count: 0, primary, example: selectorOf(el), label: clip(el.innerText || el.value || el.getAttribute("aria-label") || "", 30) });
    variants.get(key).count++;
    if (primary) { primaryCount++; tally(primaryBands, Math.floor((r.top + scrollY) / innerHeight)); }
  }
  const variantList = [...variants].map(([k, v]) => {
    const [fill, text, height, radius, padX, weight, size] = k.split("|");
    return { fill, text, height: +height, radius: +radius, padX: +padX, weight: +weight, size: +size, ...v };
  }).sort((x, y) => y.count - x.count);
  const pageVh = document.documentElement.scrollHeight / innerHeight;
  const primaryFills = variantList.filter((v) => v.primary);
  const buttonsOut = {
    total: buttons.length, distinctVariants: variantList.length, primaryVariants: primaryFills.length,
    variants: variantList.slice(0, 8),
    primary: { count: primaryCount, perViewport: Math.round((primaryCount / Math.max(pageVh, 1)) * 10) / 10, maxInOneViewport: Math.max(0, ...primaryBands.values()) },
  };

  // ---- headings and landmarks ----
  const hs = [];
  for (const r of roots) for (const h of r.querySelectorAll("h1,h2,h3,h4,h5,h6,[role=heading]")) {
    if (!h.getBoundingClientRect().width || (h.checkVisibility && !h.checkVisibility(VIS))) continue;
    hs.push({ el: h, level: Number(h.getAttribute("aria-level") || (/^H(\d)$/.exec(h.tagName) || [])[1] || 2) });
  }
  const skips = [];
  for (let i = 1; i < hs.length; i++) if (hs[i].level > hs[i - 1].level + 1) skips.push({ from: hs[i - 1].level, to: hs[i].level, selector: selectorOf(hs[i].el), text: clip(hs[i].el.textContent, 40) });
  const headings = {
    order: hs.map((h) => h.level).join("").slice(0, 120), h1: hs.filter((h) => h.level === 1).length,
    h1Text: hs.filter((h) => h.level === 1).slice(0, EX).map((h) => clip(h.el.textContent, 60)),
    skips: { count: skips.length, examples: skips.slice(0, EX) },
    main: roots.reduce((n, r) => n + r.querySelectorAll("main,[role=main]").length, 0),
  };

  // ---- truncated at rest ----
  const trunc = els.filter(({ el, s }) => (s.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1) || (s.webkitLineClamp && s.webkitLineClamp !== "none" && el.scrollHeight > el.clientHeight + 1));
  const truncated = { count: trunc.length, examples: trunc.slice(0, EX).map(({ el, s }) => ({ selector: selectorOf(el), text: clip(el.textContent, 50), how: s.textOverflow === "ellipsis" ? "ellipsis" : `line-clamp ${s.webkitLineClamp}` })) };

  // ---- icons in controls ----
  const icons = new Map();
  for (const c of els) {
    if (!c.el.matches("svg,img,i[class],span[class*=icon]") || !c.el.closest("button,a[href],[role=button],summary,label")) continue;
    if (c.r.width > 64 || c.r.height > 64) continue; // a picture in a link card, not an icon
    tally(icons, `${Math.round(c.r.width)}x${Math.round(c.r.height)}`);
  }

  // ---- motion in use ----
  const durations = new Map(), easings = new Map();
  for (const { s } of els) {
    const durs = s.transitionDuration.split(",").map((v) => v.trim());
    if (durs.some((d) => parseFloat(d) > 0)) {
      tally(durations, `transition ${durs.filter((d) => parseFloat(d) > 0).join(",")}`);
      tally(easings, s.transitionTimingFunction.split(/,(?![^(]*\))/)[0].trim());
    }
    if (s.animationName !== "none" && parseFloat(s.animationDuration) > 0) {
      tally(durations, `animation ${s.animationDuration}`);
      tally(easings, s.animationTimingFunction.split(/,(?![^(]*\))/)[0].trim());
    }
  }

  return {
    viewport: { width: innerWidth, height: innerHeight, page: document.documentElement.scrollHeight, elements: els.length, capped },
    type: { sizes: sizeList.map(([px, n]) => [px, n]), distinct: sizeList.length, nearDuplicates: nearSizes.slice(0, EX * 2) },
    text: textOut,
    color: {
      text: top(textC), background: top(bgC), border: top(borderC),
      distinct: { text: textC.size, background: bgC.size, border: borderC.size },
      nearDuplicates: { count: nearColors.length, pairs: nearColors.slice(0, EX * 2) },
    },
    radius: { values: top(radii, 10), nested: { count: nested.length, examples: nested.slice(0, EX) } },
    spacing,
    align: { nearMiss: nearMiss.slice(0, EX), count: nearMiss.length },
    buttons: buttonsOut,
    headings,
    truncated,
    icons: { sizes: top(icons, 8) },
    motion: { durations: top(durations, 8), easings: top(easings, 6) },
  };
}
