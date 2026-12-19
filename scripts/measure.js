// Page measurement for one viewport/media combination. The file is a single function expression:
// pass its text unchanged as browser_evaluate's `function`, or evaluate `(<text>)()` from
// page.evaluate. It defines no globals. scripts/measure-runner.js runs it for every combination.
// Colours are converted to sRGB through a canvas, so Display-P3 and other wide-gamut colours outside
// sRGB are clamped to the sRGB gamut before the ratio is computed.
// Options (all optional): { within: [selectors] } measures contrast only for text inside those
// elements and returns { contrast } (the runner's hover pass); { frame: true } runs inside a child
// frame and returns { crossOrigin: true } when the frame's parent cannot be reached.
(o = {}) => {
  const CAP = 2000;
  let sampled = false;
  const cs = (el, pseudo) => getComputedStyle(el, pseudo);
  const clip = (s, n = 80) => (s.length > n ? s.slice(0, n - 1) + "…" : s); // page-controlled strings

  // ---- roots: the document and every open shadow root (closed roots cannot be reached) ----
  const roots = [document];
  const coverage = { shadowRoots: 0, iframesSameOrigin: 0, iframesCrossOrigin: 0 };
  for (let i = 0; i < roots.length; i++)
    for (const el of roots[i].querySelectorAll("*")) {
      if (el.shadowRoot) { roots.push(el.shadowRoot); coverage.shadowRoots++; }
      if (el.tagName === "IFRAME" || el.tagName === "FRAME") {
        let same = false;
        try { same = !!el.contentDocument; } catch (e) { /* cross-origin */ }
        coverage[same ? "iframesSameOrigin" : "iframesCrossOrigin"]++;
      }
    }
  const qsa = (sel) => roots.flatMap((r) => [...r.querySelectorAll(sel)]);
  const all = [document.body, ...document.body.querySelectorAll("*"), ...roots.slice(1).flatMap((r) => [...r.querySelectorAll("*")])];
  // Parent in the flattened tree: slot for slotted nodes, host for a shadow root's top level.
  const up = (n) => n.assignedSlot || n.parentElement || (n.parentNode && n.parentNode.host) || null;
  const closestUp = (el, f) => { for (let n = el; n; n = up(n)) if (n.nodeType === 1 && f(n)) return n; return null; };

  // ---- helpers ----
  // Shortest child-combinator path that matches exactly one element in its root; a unique id anchors it.
  // Shadow content is written `<host selector> >>> <selector inside the root>`.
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
    selCache.set(el, sel);
    return sel;
  };
  // In a child frame, selectors start with the frame element's selector in its parent document.
  let framePrefix = "";
  if (o.frame) {
    try { for (let w = window; w.frameElement; w = w.parent) framePrefix = `${selectorOf(w.frameElement)} >>> ${framePrefix}`; } catch (e) { framePrefix = ""; }
    if (!framePrefix) return { crossOrigin: true };
  }
  const where = (el) => framePrefix + selectorOf(el);
  // A name for an element that survives inserting a sibling before it (the CLI keys finding ids on it, not on the selector).
  const stable = (el) => `${el.tagName.toLowerCase()}|${clip((el.id || el.getAttribute("name") || el.getAttribute("aria-label") || (el.getAttribute("src") || el.getAttribute("href") || "").split(/[?#]/)[0].split("/").pop() || (el.children.length ? "" : el.textContent.trim().replace(/\s+/g, " "))), 40)}`;
  // Any CSS colour (rgb, oklch, lab, color(), color-mix...) -> sRGB via a 1x1 canvas.
  // rgb()/rgba() strings are parsed directly so they stay exact.
  const ctx = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  ctx.canvas.width = ctx.canvas.height = 1;
  const colorCache = new Map();
  const parseColor = (str) => {
    str = str.trim();
    if (colorCache.has(str)) return colorCache.get(str);
    let out = null;
    const m = /^rgba?\(([^)]+)\)$/.exec(str);
    if (m) {
      const p = m[1].split(/[\s,/]+/).filter(Boolean).map((v) => (v.endsWith("%") ? parseFloat(v) / 100 : Number(v)));
      out = { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 };
    } else {
      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = "#010203"; // sentinel: an unparseable value leaves this in place
      ctx.fillStyle = str;
      if (ctx.fillStyle !== "#010203") {
        ctx.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
        out = { r, g, b, a: a / 255 };
      }
    }
    colorCache.set(str, out);
    return out;
  };
  const lum = (c) => {
    const f = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
    return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b);
  };
  const hex = (c) => "#" + [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = cs(el);
    return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none";
  };
  // WCAG 1.4.3 and 2.5.8 exempt inactive user interface components: native controls that are
  // :disabled, widgets with aria-disabled (not any element: aria-disabled on a <main> disables
  // nothing), and the labels of disabled controls, by <label> or aria-labelledby.
  const WIDGET = "button,a[href],input,select,textarea,summary,[role=button],[role=link],[role=checkbox],[role=radio],[role=switch],[role=tab],[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio],[role=option],[role=slider],[role=spinbutton],[role=textbox],[role=searchbox],[role=combobox],[role=listbox],[role=radiogroup],[role=tablist],[role=menu],[role=menubar],[role=tree],[role=treeitem],[role=grid],[role=gridcell],[role=treegrid],[role=toolbar],[role=scrollbar],[role=group],[role=application],[role=row],[role=columnheader],[role=rowheader],[role=separator]";
  const off = (n) => n.matches(":disabled") || (n.getAttribute("aria-disabled") === "true" && n.matches(WIDGET));
  const offLabels = new Set();
  for (const n of qsa("[aria-labelledby]")) if (off(n)) for (const id of n.getAttribute("aria-labelledby").split(/\s+/)) { const l = n.getRootNode().getElementById?.(id) || document.getElementById(id); if (l) offLabels.add(l); }
  const isDisabled = (el) => !!closestUp(el, (n) => off(n) || offLabels.has(n) || (n.tagName === "LABEL" && !!n.control && n.control.disabled));

  // Content a user cannot see or reach: "hidden" (inert, opacity 0, visibility, a zero clip or
  // clip-path: inset(50%) as sr-only classes use) or "offscreen" (outside the document horizontally or
  // above it, or clipped to under 2 px by its own or an ancestor's overflow:hidden/clip box, e.g.
  // inactive carousel slides). Both are skipped and counted. Not skipped: aria-hidden text that is on
  // screen (WCAG 1.4.3 is about what is seen), and content-visibility:auto sections below the fold,
  // which are only unpainted until the user scrolls to them. "symbols" counts text with no letter or
  // digit (separators, arrows, decorative runs), which is not language text for 1.4.3.
  const skipped = { hidden: 0, offscreen: 0, symbols: 0 };
  const VIS = { opacityProperty: true, visibilityProperty: true };
  const hiddenReason = (el, r) => {
    if (closestUp(el, (n) => n.hasAttribute("inert"))) return "hidden";
    const boxed = closestUp(el, (n) => cs(n).display !== "contents");
    if (boxed && boxed.checkVisibility && !boxed.checkVisibility(VIS)) return "hidden";
    const x0 = r.left + scrollX, x1 = r.right + scrollX;
    if (x1 <= 0 || x0 >= document.documentElement.scrollWidth || r.bottom + scrollY <= 0) return "offscreen";
    let [l, t, rr, b] = [r.left, r.top, r.right, r.bottom];
    for (let n = el; n && n !== document.documentElement; n = up(n)) {
      if (n.nodeType !== 1) continue;
      const s = cs(n);
      if (/^inset\(50%/.test(s.clipPath)) return "hidden";
      const k = /^rect\(([^)]*)\)/.exec(s.clip);
      if (k) { const [ct, cr, cb, cl] = k[1].split(/[\s,]+/).map(parseFloat); if (cr - cl <= 1 || cb - ct <= 1) return "hidden"; }
      if (!/hidden|clip/.test(s.overflowX + s.overflowY)) continue;
      const c = n.getBoundingClientRect();
      [l, t, rr, b] = [Math.max(l, c.left), Math.max(t, c.top), Math.min(rr, c.right), Math.min(b, c.bottom)];
      if (rr - l < 2 || b - t < 2) return "offscreen";
    }
    return null;
  };

  // ---- text nodes (shared by contrast and type) ----
  // within: the hover pass measures only the text inside the hovered elements.
  const within = o.within ? o.within.map((s) => { let r = document, e = null; for (const p of s.split(" >>> ")) { e = r && r.querySelector(p); r = e && e.shadowRoot; } return e; }).filter(Boolean) : null;
  const inside = (el) => !within || within.some((w) => !!closestUp(el, (n) => n === w));
  const textParents = [];
  const range = document.createRange();
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode()); ) {
      // Text placed straight into a shadow root takes its style from the host.
      const el = n.parentElement || (n.parentNode && n.parentNode.host);
      if (!n.nodeValue.trim() || !el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|TEXTAREA|OPTION)$/.test(el.tagName) || !inside(el)) continue;
      if (cs(el).visibility !== "visible") continue;
      // The text's own boxes, so display:contents parents still count.
      range.selectNodeContents(n);
      const r = range.getBoundingClientRect();
      if (!r.width || !r.height) continue;
      const why = hiddenReason(el, r);
      if (why) { skipped[why]++; continue; }
      if (!/[\p{L}\p{N}]/u.test(n.nodeValue)) { skipped.symbols++; continue; }
      textParents.push({ el, node: [...el.childNodes].indexOf(n), rect: [...range.getClientRects()].find((x) => x.width && x.height) || r, text: clip(n.nodeValue.trim(), 60) });
    }
  }
  // Form text has no text node: field values, placeholders, button values, the chosen option.
  const formText = [];
  for (const el of qsa("input, textarea, select")) {
    const t = (el.getAttribute("type") || "").toLowerCase();
    if (/^(hidden|checkbox|radio|range|color|file|image)$/.test(t) || !inside(el) || !visible(el)) continue;
    const value = el.tagName === "SELECT" ? (el.selectedOptions[0] || {}).text || "" : el.value;
    const ph = !value && el.placeholder;
    const text = (value || ph || "").trim();
    if (!text || !/[\p{L}\p{N}]/u.test(text)) continue;
    const r = el.getBoundingClientRect();
    const why = hiddenReason(el, r);
    if (why) { skipped[why]++; continue; }
    formText.push({ el, node: -1, rect: r, text: clip(text, 60), fgOf: ph ? cs(el, "::placeholder").color : null });
  }

  // ---- contrast ----
  // Each element in the flattened ancestor chain is a layer: background colour, background image,
  // opacity, and effects (filter, mix-blend-mode) the model cannot follow. Elements with opacity < 1
  // form a group: their content is composited first, then blended over what lies beneath.
  // The chain model only sees ancestors. Anything else that paints near the text makes the row
  // unmeasurable with a reason, and the CLI then measures it from screenshots (lib/pixels.mjs):
  // a painted ::before/::after, an inset box-shadow, a positioned or transformed element that is not
  // an ancestor overlapping the text, or text that sits outside the box its background comes from.
  const COLOR_RE = /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi;
  const layerCache = new Map();
  const layerOf = (n) => {
    if (layerCache.has(n)) return layerCache.get(n);
    const s = cs(n);
    let L;
    if (s.display === "contents") L = { bg: null, img: false, o: 1, fx: false };
    else {
      const painted = (p) => { const ps = cs(n, p); return ps.content !== "none" && ps.content !== "normal" && ((parseColor(ps.backgroundColor) || {}).a > 0 || ps.backgroundImage !== "none") && parseFloat(ps.width) >= 8 && parseFloat(ps.height) >= 8; };
      L = {
        bg: parseColor(s.backgroundColor), img: s.backgroundImage !== "none", o: parseFloat(s.opacity),
        fx: s.filter !== "none" || s.mixBlendMode !== "normal",
        pseudo: painted("::before") || painted("::after"),
        inset: s.boxShadow.split(/,(?![^(]*\))/).some((l) => /\binset\b/.test(l) && ((parseColor((l.match(COLOR_RE) || ["#000"])[0]) || {}).a > 0)),
      };
    }
    layerCache.set(n, L);
    return L;
  };
  // The canvas under everything: the root's used color-scheme decides it (dark schemes paint it dark).
  const canvasColor = (() => {
    const d = document.createElement("div");
    d.style.cssText = "background:Canvas;display:none";
    document.documentElement.append(d);
    const c = parseColor(cs(d).backgroundColor);
    d.remove();
    return c && c.a === 1 ? c : { r: 255, g: 255, b: 255, a: 1 };
  })();
  // Premultiplied pixel with a `dirty` flag (depends on an unknown background image).
  const EMPTY = { r: 0, g: 0, b: 0, a: 0, dirty: false };
  const paint = (p, c) => ({ r: c.r * c.a + p.r * (1 - c.a), g: c.g * c.a + p.g * (1 - c.a), b: c.b * c.a + p.b * (1 - c.a), a: c.a + p.a * (1 - c.a), dirty: c.a < 1 && p.dirty });
  const blend = (p, grp, o) => {
    const k = grp.a * o;
    return { r: grp.r * o + p.r * (1 - k), g: grp.g * o + p.g * (1 - k), b: grp.b * o + p.b * (1 - k), a: k + p.a * (1 - k), dirty: grp.dirty || (k < 1 && p.dirty) };
  };
  // chain[0] is the text's element, chain[last] the root element; fg is null for the background pixel.
  const pixel = (chain, fg) => {
    const group = (i) => {
      const L = chain[i];
      let p = L.bg && L.bg.a > 0 ? paint(EMPTY, L.bg) : EMPTY;
      if (L.img) p = { ...p, dirty: true };
      return i === 0 ? (fg ? paint(p, fg) : p) : blend(p, group(i - 1), chain[i - 1].o);
    };
    const top = chain.length - 1;
    return blend({ ...canvasColor, dirty: false }, group(top), chain[top].o);
  };
  const isAncestor = (x, el) => { for (let n = up(el); n; n = up(n)) if (n === x) return true; return false; };
  const REPLACED = /^(IMG|VIDEO|CANVAS|SVG|IFRAME|PICTURE|OBJECT|EMBED)$/i;
  // Painted elements out of normal flow (positioned other than relative, or transformed): the only
  // non-ancestors that can sit under or over text. Collected once; compared by geometry, so text
  // below the fold and covers with pointer-events:none are seen too.
  let layers = null;
  const overlapping = (el, rect) => {
    layers ||= all.filter((n) => {
      const s = cs(n);
      if (!/absolute|fixed|sticky/.test(s.position) && s.transform === "none" && s.translate === "none" && s.scale === "none") return false;
      const L = layerOf(n);
      return ((L.bg && L.bg.a > 0) || L.img || REPLACED.test(n.tagName)) && visible(n);
    }).map((n) => [n, n.getBoundingClientRect()]);
    return layers.some(([n, r]) => n !== el && !closestUp(n, (a) => a === el) && !isAncestor(n, el) &&
      Math.min(r.right, rect.right) - Math.max(r.left, rect.left) > 1 && Math.min(r.bottom, rect.bottom) - Math.max(r.top, rect.top) > 1);
  };
  // Text drawn on other text: two copies of the same words stacked in one grid cell or by position
  // (a colour-wipe hero shows one copy through the other). Which glyphs are seen is decided by
  // paint, which neither the DOM nor a text-hiding screenshot can untangle: unmeasurable. Only pairs
  // where a positioned box (not containing the other) separates them, so wrapped inline runs and
  // text inside text are not layers. Half the smaller box must be covered.
  const positionedApart = (a, b) => { for (let n = a; n; n = up(n)) { if (n.nodeType !== 1 || isAncestor(n, b)) return false; if (cs(n).position !== "static") return true; } return false; };
  const stacked = (el, rect) => measured.some((t) => {
    if (t.el === el || isAncestor(t.el, el) || isAncestor(el, t.el)) return false;
    const r = t.rect, w = Math.min(r.right, rect.right) - Math.max(r.left, rect.left), h = Math.min(r.bottom, rect.bottom) - Math.max(r.top, rect.top);
    return w > 0 && h > 0 && w * h * 2 >= Math.min(r.width * r.height, rect.width * rect.height) && (positionedApart(el, t.el) || positionedApart(t.el, el));
  });
  const contrast = [];
  const texts = [...textParents, ...formText];
  if (texts.length > CAP) sampled = true;
  const measured = texts.slice(0, CAP);
  for (const { el, text, rect, node, fgOf } of measured) {
    const s = cs(el);
    // Rendered size decides large text: transform: scale() and zoom shrink glyphs without changing
    // the computed font-size. The ratio of the drawn box to its layout box is the scale.
    const scale = el.offsetHeight ? Math.min(1, el.getBoundingClientRect().height / el.offsetHeight) : 1;
    const size = Math.round(parseFloat(s.fontSize) * scale * 100) / 100;
    const weight = parseInt(s.fontWeight, 10) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    // -webkit-text-fill-color paints the glyphs when it differs from color; SVG text paints with fill.
    const svg = el instanceof SVGElement;
    const fill = s.webkitTextFillColor;
    const fgStr = fgOf || (svg ? s.fill : fill && fill !== s.color ? fill : s.color);
    // disabled: WCAG 1.4.3 and 2.5.8 exempt inactive components.
    const row = { selector: where(el), text, node, fg: fgStr, bg: null, ratio: null, size, weight, large, pass: null, status: "unmeasurable", disabled: isDisabled(el), ...(fgOf ? { what: "placeholder" } : {}) };
    // Seen but hidden from assistive technology: decoration (exempt) or a mistake. Measured; the
    // findings keep it apart from plain contrast fails.
    if (closestUp(el, (n) => n.getAttribute?.("aria-hidden") === "true")) row.ariaHidden = true;
    const nodes = [];
    for (let n = el; n; n = up(n)) if (n.nodeType === 1) nodes.push(n);
    const chain = nodes.map(layerOf);
    // The layers up to the nearest painted background: where the colour under the text comes from.
    let bgAt = chain.findIndex((L) => (L.bg && L.bg.a > 0) || L.img);
    if (bgAt < 0) bgAt = chain.length - 1;
    const near = chain.slice(0, bgAt + 1), bgEl = nodes[bgAt], bgL = chain[bgAt];
    let fgRaw = svg && /^url\(/.test(fgStr) ? null : parseColor(fgStr);
    if (fgRaw && svg) fgRaw = { ...fgRaw, a: fgRaw.a * parseFloat(s.fillOpacity) };
    // A text-shadow under 0.1 alpha (the old font-smoothing hack) does not change what is seen.
    const shadow = s.textShadow !== "none" && s.textShadow.split(/,(?![^(]*\))/).some((l) => { const c = parseColor((l.match(COLOR_RE) || [s.color])[0]); return !c || c.a >= 0.1; });
    let reason = null;
    if (svg && /^url\(/.test(fgStr)) reason = "svg paint server";
    else if (chain.some((L) => L.fx)) reason = "filter or blend mode";
    else if (!fgRaw) reason = "unparsed colour";
    else if (fgRaw.a === 0) reason = "transparent text";
    else if (shadow) reason = "text-shadow";
    if (fgRaw) {
      row.fgHex = hex(fgRaw);
      row.alpha = Math.round(fgRaw.a * chain.reduce((k, L) => k * L.o, 1) * 1000) / 1000;
    }
    if (!reason && stacked(el, rect)) reason = "overlapping text";
    if (!reason) {
      const fp = pixel(chain, fgRaw), bp = pixel(chain, null);
      const r = bgEl.getBoundingClientRect();
      if (fp.dirty || bp.dirty) reason = "background image";
      else if (near.some((L) => L.pseudo)) reason = "pseudo-element layer";
      else if (near.some((L) => L.inset)) reason = "inset shadow";
      else if (bgEl !== document.body && bgEl !== document.documentElement && node >= 0 && (rect.left < r.left - 1 || rect.top < r.top - 1 || rect.right > r.right + 1 || rect.bottom > r.bottom + 1)) reason = "outside its background";
      else if (overlapping(el, rect)) reason = "overlapping layer";
      else {
        const [hi, lo] = [lum(fp), lum(bp)].sort((a, b) => b - a);
        const ratio = (hi + 0.05) / (lo + 0.05);
        row.bg = hex(bp);
        row.pass = ratio >= (large ? 3 : 4.5); // WCAG 1.4.3, on the unrounded ratio
        // Shown to 2 places, rounded down when rounding would reach a threshold the text misses.
        row.ratio = Math.round(ratio * 100) / 100;
        if ([3, 4.5, 7].some((t) => row.ratio >= t && ratio < t)) row.ratio = Math.floor(ratio * 100) / 100;
        row.status = row.pass ? "ok" : "fail";
        // solid: the background is one opaque colour (an ancestor's, or the canvas) with nothing
        // translucent in between, so the ratio is exact. Other fails are confirmed from pixels.
        row.solid = near.every((L) => L.o === 1) && (!(bgL.bg && bgL.bg.a > 0) || bgL.bg.a === 1);
      }
    }
    if (reason) row.reason = reason;
    contrast.push(row);
  }
  if (within) return { contrast };

  // ---- targets ----
  const TARGET = 'a[href], button, input:not([type=hidden]), select, textarea, summary, [role=button], [role=link], [role=tab], [role=menuitem], [role=checkbox], [role=switch], [tabindex]:not([tabindex="-1"])';
  // sr-only / peer inputs: tiny or fully transparent; their visible label is the real target.
  const visuallyHidden = (el) => {
    const r = el.getBoundingClientRect();
    return (r.width <= 1 && r.height <= 1) || parseFloat(cs(el).opacity) === 0;
  };
  const hasOwnText = (el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim());
  const targets = [], entries = [];
  for (const el of qsa(TARGET)) {
    if (!visible(el)) continue;
    // WCAG 2.5.8 inline exception: links within running text are exempt, but still count as
    // neighbours in the spacing test, so they are kept in entries and left out of the rows.
    const inline = el.tagName === "A" && cs(el).display === "inline" && !!el.parentElement && hasOwnText(el.parentElement);
    let box = el;
    if (!inline && visuallyHidden(el)) {
      box = [...(el.labels || [])].find(visible);
      if (!box) continue;
    }
    const r = box.getBoundingClientRect();
    const why = hiddenReason(box, r);
    if (why) { skipped[why]++; continue; }
    if (inline) { entries.push({ rects: [...el.getClientRects()] }); continue; }
    if (targets.length >= CAP) { sampled = true; continue; }
    const t = {
      selector: where(box), key: stable(el),
      role: el.getAttribute("role") || (el.tagName === "INPUT" ? `input:${el.type}` : el.tagName.toLowerCase()),
      // Visible or labelled text, for telling targets apart (not a computed accessible name).
      label: clip((el.getAttribute("aria-label") || el.textContent || el.getAttribute("title") || (el.querySelector("img[alt]") || {}).alt || "").trim().replace(/\s+/g, " "), 40),
      width: Math.round(r.width * 10) / 10,
      height: Math.round(r.height * 10) / 10,
      under24: r.width < 24 || r.height < 24,
      under44: r.width < 44 || r.height < 44,
      disabled: isDisabled(el),
    };
    targets.push(t);
    entries.push({ rects: [r], t });
  }

  // WCAG 2.5.8 spacing exception: a 24px circle centred on an undersized target must not
  // intersect another target or another undersized target's circle (touching counts).
  const centre = (r) => [r.x + r.width / 2, r.y + r.height / 2];
  for (const e of entries) {
    if (!e.t || !e.t.under24) continue;
    const [cx, cy] = centre(e.rects[0]);
    e.t.spacingOk = entries.every((o) => {
      if (o === e) return true;
      for (const r of o.rects) {
        const dx = Math.max(r.left - cx, 0, cx - r.right), dy = Math.max(r.top - cy, 0, cy - r.bottom);
        if (Math.hypot(dx, dy) <= 12) return false;
      }
      if (!o.t || !o.t.under24) return true;
      const [ox, oy] = centre(o.rects[0]);
      return Math.hypot(ox - cx, oy - cy) > 24;
    });
  }

  // ---- type ----
  const families = new Set();
  const sizes = {};
  const letterSpacingBySize = {};
  for (const { el } of textParents) {
    const s = cs(el);
    families.add(clip(s.fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "")));
    const px = String(parseFloat(s.fontSize));
    sizes[px] = (sizes[px] || 0) + 1;
    const ls = (letterSpacingBySize[px] ||= []);
    if (!ls.includes(s.letterSpacing)) ls.push(s.letterSpacing);
  }
  const sizeKeys = Object.keys(sizes).map(Number);
  const type = {
    families: [...families], sizes,
    minSize: sizeKeys.length ? Math.min(...sizeKeys) : null,
    distinctSizes: sizeKeys.length, letterSpacingBySize,
  };

  // ---- motion ----
  const MOTION_CAP = 20;
  const transitionAllEls = [], animatedEls = [];
  for (const el of all) {
    const s = cs(el);
    const live = (d) => d.split(",").some((v) => parseFloat(v) > 0);
    // Default transition-property is "all" with 0s duration; only a nonzero duration counts.
    if (s.transitionProperty.split(",").map((v) => v.trim()).includes("all") && live(s.transitionDuration)) transitionAllEls.push(el);
    if (s.animationName !== "none" && live(s.animationDuration)) animatedEls.push(el);
  }
  // One walk over every rule feeds reducedMotionRule and logicalProps (for the RTL check).
  // logicalProps counts authored inline-axis margin/padding/inset on rules that match an element
  // in the page, plus inline styles; a side counts only when its opposite side differs, so
  // symmetric values (margin: 0 auto) are ignored. ponytail: @media conditions are not evaluated.
  // reducedMotionRule false with unreadableSheets > 0 is unverified: a cross-origin sheet may hold it.
  const RM = "prefers-reduced-motion";
  // Properties that change layout every frame when animated (Modern Web Guidance, motion: animate
  // transform and opacity instead).
  const LAYOUT_PROP = /^(width|height|min-width|min-height|max-width|max-height|top|right|bottom|left|inset(-.+)?|margin(-.+)?|padding(-.+)?)$/;
  const layoutKeyframes = new Set();
  let reducedMotionRule = false, unreadableSheets = 0;
  let darkRule = false; // a prefers-color-scheme rule exists (modern: color-scheme-undeclared)
  const vhRules = new Set(); // selectors of matched rules sizing height in vh (modern: vh-height)
  const cssSized = new WeakSet(); // images whose width and height both come from CSS lengths (modern: img-no-size)
  const logicalProps = { physical: 0, logical: 0 };
  const SIDES = [["margin-left", "margin-right", "physical"], ["padding-left", "padding-right", "physical"], ["left", "right", "physical"],
    ["margin-inline-start", "margin-inline-end", "logical"], ["padding-inline-start", "padding-inline-end", "logical"], ["inset-inline-start", "inset-inline-end", "logical"]];
  const countSides = (st) => {
    for (const [a, b, kind] of SIDES) {
      const va = st.getPropertyValue(a), vb = st.getPropertyValue(b);
      if (va !== vb) logicalProps[kind] += !!va + !!vb;
    }
  };
  const scanSheet = (sheet, root) => {
    if (sheet.media && sheet.media.mediaText.includes(RM)) reducedMotionRule = true; // <link media>, @import media
    let rules;
    try { rules = sheet.cssRules; } catch (e) { unreadableSheets++; return; } // cross-origin or not loaded
    const matches = (sel) => { try { return !!root.querySelector(sel); } catch (e) { return false; } };
    const scan = (list) => {
      for (const r of list) {
        if ((r instanceof CSSMediaRule && r.conditionText.includes(RM)) || (r instanceof CSSImportRule && r.media.mediaText.includes(RM))) reducedMotionRule = true;
        if (r instanceof CSSMediaRule && r.conditionText.includes("prefers-color-scheme")) darkRule = true;
        if (r instanceof CSSKeyframesRule && [...r.cssRules].some((k) => [...k.style].some((p) => LAYOUT_PROP.test(p)))) layoutKeyframes.add(r.name);
        if (r instanceof CSSStyleRule && matches(r.selectorText)) {
          countSides(r.style);
          const dim = (v) => v && v !== "auto";
          if (dim(r.style.getPropertyValue("width")) && dim(r.style.getPropertyValue("height"))) { try { for (const i of root.querySelectorAll(r.selectorText)) if (i.tagName === "IMG") cssSized.add(i); } catch (e) { /* selector not valid in this root */ } }
          for (const prop of ["height", "min-height"]) if (/(^|[^a-z])(100|9\d)vh\b/.test(r.style.getPropertyValue(prop))) vhRules.add(r.selectorText);
        }
        if (r.cssRules) scan(r.cssRules);
        if (r.styleSheet) scanSheet(r.styleSheet, root);
      }
    };
    scan(rules);
  };
  for (const root of roots)
    for (const sheet of [...root.styleSheets, ...(root.adoptedStyleSheets || [])]) scanSheet(sheet, root);
  for (const el of all) if (el.style && el.style.length) countSides(el.style);
  const motion = {
    transitionAll: transitionAllEls.slice(0, MOTION_CAP).map(selectorOf), transitionAllCount: transitionAllEls.length,
    animatedOnLoad: animatedEls.slice(0, MOTION_CAP).map(selectorOf), animatedOnLoadCount: animatedEls.length,
    // Animations that never end (animation-iteration-count: infinite): idle motion unless the element reports something live.
    infinite: animatedEls.filter((el) => cs(el).animationIterationCount.split(",").some((v) => v.trim() === "infinite")).slice(0, MOTION_CAP).map(selectorOf),
    // Motion on layout properties: named in a live transition, or set by a running animation's keyframes.
    layout: all.map((el) => {
      const s = cs(el), dur = s.transitionDuration.split(",");
      const props = s.transitionProperty.split(",").map((p, i) => [p.trim(), parseFloat(dur[i % dur.length])]).filter(([p, d]) => d > 0 && LAYOUT_PROP.test(p)).map(([p]) => p);
      if (s.animationName !== "none" && s.animationName.split(",").some((n) => layoutKeyframes.has(n.trim()))) props.push(`@keyframes ${s.animationName}`);
      return props.length ? { selector: selectorOf(el), props } : null;
    }).filter(Boolean).slice(0, MOTION_CAP),
    reducedMotionRule, unreadableSheets,
  };

  // ---- library / trend default tells ----
  const defaults = [];
  // next/font renames families to "__Inter_a1b2c3"; strip that before matching.
  const cleanFamily = (f) => clip(f.split(",")[0].trim().replace(/^["']|["']$/g, "").replace(/^__/, "").replace(/_[0-9a-f]{5,}$/i, "").replace(/_/g, " "));
  const topEls = [document.documentElement, document.body, ...document.body.children];
  const fontHits = topEls.filter((el) => /^(Inter|Geist)\b/i.test(cleanFamily(cs(el).fontFamily)));
  if (fontHits.length) {
    defaults.push({ tell: `Font stack starts with ${cleanFamily(cs(fontHits[0]).fontFamily)}`, evidence: fontHits.slice(0, 5).map((el) => `${selectorOf(el)}: ${clip(cs(el).fontFamily)}`).join("; ") });
  }

  // Tailwind default ramps, steps 500-900. v3 values are hex, v4 (tailwindcss 4.3.3 theme.css) oklch;
  // both are normalised to sRGB at runtime and matched with a small tolerance.
  const RAMPS = {
    "slate (v3)": ["#64748b", "#475569", "#334155", "#1e293b", "#0f172a"],
    "gray (v3)": ["#6b7280", "#4b5563", "#374151", "#1f2937", "#111827"],
    "zinc (v3)": ["#71717a", "#52525b", "#3f3f46", "#27272a", "#18181b"],
    "slate (v4)": ["oklch(55.4% 0.046 257.417)", "oklch(44.6% 0.043 257.281)", "oklch(37.2% 0.044 257.287)", "oklch(27.9% 0.041 260.031)", "oklch(20.8% 0.042 265.755)"],
    "gray (v4)": ["oklch(55.1% 0.027 264.364)", "oklch(44.6% 0.03 256.802)", "oklch(37.3% 0.034 259.733)", "oklch(27.8% 0.033 256.848)", "oklch(21% 0.034 264.665)"],
    "zinc (v4)": ["oklch(55.2% 0.016 285.938)", "oklch(44.2% 0.017 285.786)", "oklch(37% 0.013 285.805)", "oklch(27.4% 0.006 286.033)", "oklch(21% 0.006 285.885)"],
  };
  const seenStr = new Set();
  for (const el of all) {
    const s = cs(el);
    for (const v of [s.color, s.backgroundColor, s.borderTopColor]) seenStr.add(v);
  }
  const seen = [...seenStr].map(parseColor).filter((c) => c && c.a === 1);
  const near = (a, b) => Math.abs(a.r - b.r) <= 2 && Math.abs(a.g - b.g) <= 2 && Math.abs(a.b - b.b) <= 2;
  // v3 and v4 ramps of one family are near each other: a page matching both is one tell.
  const rampHits = {};
  for (const [name, ramp] of Object.entries(RAMPS)) {
    const hit = ramp.map((v, i) => [(i + 5) * 100, parseColor(v)]).filter(([, c]) => seen.some((x) => near(x, c)));
    const [family, ver] = name.split(" ");
    if (hit.length >= 3) (rampHits[family] ||= []).push(`${ver.replace(/[()]/g, "")} ${hit.map(([k]) => k).join(", ")}`);
  }
  for (const [family, hits] of Object.entries(rampHits)) defaults.push({ tell: `Tailwind default ${family} ramp`, evidence: hits.join("; ") });

  const timing = all.flatMap((el) => [cs(el).transitionTimingFunction, cs(el).animationTimingFunction]);
  if (timing.some((t) => t.includes("cubic-bezier(0.32, 0.72, 0, 1)"))) {
    defaults.push({ tell: "cubic-bezier(0.32, 0.72, 0, 1) easing", evidence: "found in a transition or animation" });
  }

  // Tailwind composes box-shadow as a list (transparent ring layers + the real shadow), so parse layers.
  // Verified against tailwindcss 4.3.3 theme.css and shadcn's new-york-v4 card.tsx (rounded-xl shadow-sm):
  //   v3 shadow-sm = v4 shadow-xs: 0 1px 2px 0 /.05
  //   v4 shadow-sm: 0 1px 3px 0 /.1, 0 1px 2px -1px /.1;  radius-lg 8px, radius-xl 12px
  const shadowLayers = (bs) => bs.split(/,(?![^(]*\))/).map((layer) => {
    const color = layer.match(COLOR_RE)?.[0];
    const c = color && parseColor(color);
    return { c, len: layer.replace(COLOR_RE, "").trim().split(/\s+/).map(parseFloat).join() };
  }).filter((l) => l.c && l.c.a > 0); // drop transparent ring layers
  const isBlack = (l, a) => l.c.r + l.c.g + l.c.b === 0 && Math.abs(l.c.a - a) < 0.01;
  const isShadcnShadow = (layers) =>
    layers.some((l) => l.len === "0,1,2,0" && isBlack(l, 0.05)) ||
    (layers.some((l) => l.len === "0,1,3,0" && isBlack(l, 0.1)) && layers.some((l) => l.len === "0,1,2,-1" && isBlack(l, 0.1)));
  const cards = all.map((el) => ({ el, layers: shadowLayers(cs(el).boxShadow) }))
    .filter(({ el, layers }) => parseFloat(cs(el).borderTopLeftRadius) > 0 && layers.length);
  const shadcn = cards.filter(({ el, layers }) => ["8px", "12px"].includes(cs(el).borderTopLeftRadius) && isShadcnShadow(layers));
  if (shadcn.length >= 3 && shadcn.length / cards.length >= 0.6) {
    defaults.push({ tell: "shadcn default card (8px/12px radius + default shadow)", evidence: `${shadcn.length} of ${cards.length} cards` });
  }

  const glass = qsa("main *, [role=main] *").filter((el) => {
    const s = cs(el);
    return (s.backdropFilter || s.webkitBackdropFilter || "none") !== "none";
  });
  if (glass.length) defaults.push({ tell: "backdrop-filter in the content layer (main)", evidence: glass.slice(0, 5).map(selectorOf).join(", ") });

  const hue = (c) => {
    const r = c.r / 255, g = c.g / 255, b = c.b / 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
    if (d < 0.15) return null; // too grey to have a meaningful hue
    const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return (h * 60 + 360) % 360;
  };
  const grads = all.filter((el) => {
    const bi = cs(el).backgroundImage;
    if (!bi.includes("linear-gradient")) return false;
    return (bi.match(COLOR_RE) || []).some((v) => { const c = parseColor(v); const h = c && hue(c); return h !== null && h !== undefined && h >= 230 && h <= 290; });
  });
  if (grads.length) defaults.push({ tell: "indigo/violet gradient background", evidence: grads.slice(0, 5).map(selectorOf).join(", ") });
  // Gradient text: background-clip: text over a gradient (it also vanishes in forced colours).
  const gradText = all.filter((el) => { const s = cs(el); return (s.backgroundClip === "text" || s.webkitBackgroundClip === "text") && /gradient\(/.test(s.backgroundImage) && visible(el); });
  if (gradText.length) defaults.push({ tell: "gradient text (background-clip: text)", evidence: gradText.slice(0, 5).map((el) => `${selectorOf(el)}: "${clip(el.textContent.trim(), 30)}"`).join("; ") });
  // Glow: on a dark page, more than 2 elements with an unoffset, blurred (12 px or more), saturated shadow.
  // The page colour is body's, else html's; when both are transparent under a gradient (a common
  // generated-page body), the mean of that gradient's opaque stops stands in for it.
  const opaqueBg = (el) => { const c = parseColor(cs(el).backgroundColor); return c && c.a > 0.5 ? c : null; };
  const stopsBg = (el) => {
    const stops = (cs(el).backgroundImage.match(COLOR_RE) || []).map(parseColor).filter((c) => c && c.a > 0.5);
    return stops.length ? { r: stops.reduce((n, c) => n + c.r, 0) / stops.length, g: stops.reduce((n, c) => n + c.g, 0) / stops.length, b: stops.reduce((n, c) => n + c.b, 0) / stops.length, a: 1 } : null;
  };
  const bodyBg = opaqueBg(document.body) || stopsBg(document.body) || opaqueBg(document.documentElement) || stopsBg(document.documentElement);
  // Dark: luminance under that of grey #404040, so a saturated violet counts by how light it looks, not by its channel mean.
  const darkPage = bodyBg && lum(bodyBg) < lum({ r: 64, g: 64, b: 64 });
  if (darkPage) {
    const SH = /(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px/g;
    const glows = all.filter((el) => {
      const bs = cs(el).boxShadow;
      if (!bs || bs === "none") return false;
      for (const m of bs.matchAll(SH)) {
        const c = parseColor(m[1]);
        if (c && Math.abs(+m[2]) <= 2 && Math.abs(+m[3]) <= 2 && +m[4] >= 12 && hue(c) !== null) return visible(el);
      }
      return false;
    });
    if (glows.length > 2) defaults.push({ tell: `glow shadows on a dark page (${glows.length} elements)`, evidence: glows.slice(0, 5).map(selectorOf).join(", ") });
  }

  // Eyebrows: a short label straight before a page or section heading (h1, h2), set apart by caps,
  // tracking or a size below body text, on 3 or more headings and at least half of them (slop
  // catalog, "Section-number and eyebrow habits"). Dates and reading times above posts are not eyebrows.
  const bodySize = parseFloat(cs(document.body).fontSize);
  const DATE_RE = /\b(19|20)\d{2}\b|^\d{1,2}[/.-]\d{1,2}|\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\.?\s+\d|\d+\s*min(ute)?s?\b/i;
  const heads = qsa("h1, h2").filter(visible);
  const eyebrows = heads.filter((h) => {
    const el = h.previousElementSibling;
    if (!el || !visible(el) || /^H[1-6]$/.test(el.tagName)) return false;
    const text = el.textContent.trim();
    if (!text || text.length > 40 || DATE_RE.test(text)) return false;
    const s = cs(el), size = parseFloat(s.fontSize);
    const caps = s.textTransform === "uppercase" || (/[A-Z]/.test(text) && text === text.toUpperCase());
    const tracked = parseFloat(s.letterSpacing) / size >= 0.05;
    return size <= parseFloat(cs(h).fontSize) * 0.6 && (caps || tracked || size < bodySize);
  }).map((h) => h.previousElementSibling);
  if (eyebrows.length >= 3 && eyebrows.length / heads.length >= 0.5) {
    defaults.push({ tell: `Eyebrow label above ${eyebrows.length} of ${heads.length} headings`, evidence: eyebrows.slice(0, 5).map((el) => `${selectorOf(el)}: "${clip(el.textContent.trim(), 30)}"`).join("; ") });
  }

  // Monospace on text that is not code: more than 2 elements (pixelslop's threshold, slop catalog
  // "Fake product theater"). Mono is detected by glyph width, not by name, so Fira Code or Iosevka
  // count and Monotype Corsiva doesn't. Code, commands, form fields and icon fonts are excluded, and
  // a page whose body text is mono (a deliberate terminal look) is not counted.
  const monoCache = new Map();
  const isMono = (s) => {
    const key = `${s.fontStyle} ${s.fontWeight} 40px ${s.fontFamily}`;
    if (!monoCache.has(key)) {
      ctx.font = key;
      monoCache.set(key, Math.abs(ctx.measureText("iiiiii").width - ctx.measureText("MMMMMM").width) < 0.5);
    }
    return monoCache.get(key);
  };
  if (!isMono(cs(document.body))) {
    const monoLabels = all.filter((el) => {
      if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
      const s = cs(el);
      return isMono(s) && !/icon|symbol|awesome|glyph/i.test(s.fontFamily) &&
        !closestUp(el, (n) => n.matches("pre, code, kbd, samp, tt, var, input, textarea, select, [aria-hidden=true]")) &&
        visible(el);
    });
    if (monoLabels.length > 2) {
      defaults.push({ tell: `Monospace on ${monoLabels.length} non-code text elements`, evidence: monoLabels.slice(0, 5).map((el) => `${selectorOf(el)}: "${clip(el.textContent.trim(), 30)}"`).join("; ") });
    }
  }


  // ---- script, language and direction ----
  // Letters in visible text are counted by Unicode script, digits by numbering system. Text inside an
  // element with its own lang belongs to that language, not to the page's, so only the rest is
  // compared with <html lang> (ACT rule ucwvc8, "HTML page language subtag matches default language",
  // proposed; WCAG 3.1.1). A table maps about 70 primary subtags to the scripts they are written in;
  // a script subtag (sr-Latn, zh-Hant, az-Arab) overrides it.
  const SCRIPT_RE = ["Latin", "Cyrillic", "Greek", "Arabic", "Hebrew", "Han", "Hiragana", "Katakana", "Hangul", "Thai", "Devanagari", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Gujarati", "Gurmukhi", "Georgian", "Armenian", "Khmer", "Lao", "Myanmar", "Sinhala", "Ethiopic", "Syriac", "Thaana", "Tibetan"].map((s) => [s, new RegExp(`\\p{Script=${s}}`, "u")]);
  const scriptOf = (ch) => { for (const [s, re] of SCRIPT_RE) if (re.test(ch)) return s; return "Other"; };
  const LANG_SCRIPTS = {};
  const langs = (list, scripts) => { for (const l of list.split(" ")) LANG_SCRIPTS[l] = scripts; };
  langs("en fr de es it pt nl sv da nb nn no fi pl cs sk hu ro tr id ms vi ca hr sl et lv lt sq sw tl fil af ga cy eu gl is az uz mt lb fo", ["Latin"]);
  langs("ru uk bg mk be kk sr mn ky tg", ["Cyrillic"]);
  langs("ar fa ur ps ckb ug sd", ["Arabic"]);
  langs("he iw yi", ["Hebrew"]);
  langs("el", ["Greek"]); langs("zh", ["Han"]); langs("ja", ["Han", "Hiragana", "Katakana"]); langs("ko", ["Hangul", "Han"]);
  langs("th", ["Thai"]); langs("hi mr ne sa", ["Devanagari"]); langs("bn as", ["Bengali"]); langs("ta", ["Tamil"]); langs("te", ["Telugu"]);
  langs("kn", ["Kannada"]); langs("ml", ["Malayalam"]); langs("gu", ["Gujarati"]); langs("pa", ["Gurmukhi"]); langs("ka", ["Georgian"]);
  langs("hy", ["Armenian"]); langs("km", ["Khmer"]); langs("lo", ["Lao"]); langs("my", ["Myanmar"]); langs("si", ["Sinhala"]); langs("am ti", ["Ethiopic"]);
  langs("dv", ["Thaana"]); langs("bo dz", ["Tibetan"]);
  const SUBTAG = { latn: ["Latin"], cyrl: ["Cyrillic"], arab: ["Arabic"], hebr: ["Hebrew"], hans: ["Han"], hant: ["Han"], hani: ["Han"], grek: ["Greek"], deva: ["Devanagari"] };
  const RTL_SCRIPTS = new Set(["Arabic", "Hebrew", "Syriac", "Thaana"]);
  const JOINING = new Set(["Arabic", "Syriac"]); // cursive: letters join, so tracking pulls them apart
  const DIGITS = { latn: /[0-9]/g, arab: /[\u0660-\u0669]/g, arabext: /[\u06F0-\u06F9]/g, deva: /[\u0966-\u096F]/g, beng: /[\u09E6-\u09EF]/g, thai: /[\u0E50-\u0E59]/g, fullwide: /[\uFF10-\uFF19]/g };
  // XHTML may carry only xml:lang.
  const rootLang = (document.documentElement.getAttribute("lang") || document.documentElement.getAttributeNS("http://www.w3.org/XML/1998/namespace", "lang") || "").trim();
  const ownLang = (el) => { const l = el.closest("[lang]"); return l && l !== document.documentElement ? l : null; };
  // Text inside an element with its own dir is already marked; only the rest says what the page's base
  // direction should be.
  const ownDir = (el) => { const d = el.closest("[dir]"); return d && d !== document.documentElement ? d : null; };
  const freeScripts = {};
  const pageScripts = {}, docScripts = {}, digits = {}, digitExamples = {}, spaced = [], arrows = [];
  const countIn = (bag, text) => { for (const ch of text.match(/\p{L}/gu) || []) { const s = scriptOf(ch); bag[s] = (bag[s] || 0) + 1; } };
  const spacedSeen = new Set();
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode()); ) {
      const el = n.parentElement || (n.parentNode && n.parentNode.host), text = n.nodeValue;
      if (!text.trim() || !el || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName) || !visible(el) || cs(el).visibility !== "visible") continue;
      countIn(pageScripts, text);
      if (!ownLang(el)) { countIn(docScripts, text); if (!ownDir(el)) countIn(freeScripts, text); }
      for (const [sys, re] of Object.entries(DIGITS)) {
        const found = text.match(re);
        if (!found) continue;
        digits[sys] = (digits[sys] || 0) + found.length;
        if (!el.closest("input, textarea, [dir=ltr]") && (digitExamples[sys] ||= []).length < 3) digitExamples[sys].push(`${selectorOf(el)}: "${clip(text.trim(), 30)}"`);
      }
      // Direction arrows in a control or link: they must point the way the page reads (mirrored in
      // right-to-left layout). Media symbols (▶) are not direction arrows and are not matched.
      const ar = /[←→⟵⟶➔➜➝➞›‹»«❯❮⇐⇒]/.exec(text);
      if (ar && arrows.length < 5 && el.closest("a, button, [role=button], [role=link], summary")) arrows.push({ selector: selectorOf(el), text: clip(text.trim(), 30), arrow: ar[0] });
      // Letter spacing on a cursive script: the element's own text is mostly a joining script.
      const own = {}; countIn(own, text);
      const total = Object.values(own).reduce((a, b) => a + b, 0), joined = [...JOINING].reduce((a, s) => a + (own[s] || 0), 0);
      const ls = parseFloat(cs(el).letterSpacing);
      if (total >= 2 && joined / total >= 0.5 && ls && Math.abs(ls) >= 0.1 && !spacedSeen.has(el)) {
        spacedSeen.add(el);
        spaced.push({ selector: selectorOf(el), key: stable(el), text: clip(text.trim(), 40), letterSpacing: cs(el).letterSpacing, fontSize: cs(el).fontSize });
      }
    }
  }
  const sumOf = (bag, pick) => Object.entries(bag).filter(([s]) => pick(s)).reduce((a, [, n]) => a + n, 0);
  const docLetters = sumOf(docScripts, () => true), pageLetters = sumOf(pageScripts, () => true);
  const tag = rootLang.toLowerCase().split(/[-_]/), primary = tag[0], subtag = tag.slice(1).find((t) => t.length === 4);
  const expected = (subtag && SUBTAG[subtag]) || LANG_SCRIPTS[primary] || null;
  const dominant = (bag) => Object.entries(bag).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
  let langMismatch = null;
  if (rootLang && expected && docLetters >= 20) {
    const other = sumOf(docScripts, (s) => !expected.includes(s) && s !== "Other");
    if (other / docLetters >= 0.7) langMismatch = { declared: rootLang, expects: expected, dominant: dominant(docScripts), share: Math.round((100 * other) / docLetters), letters: docLetters };
  }
  const freeLetters = sumOf(freeScripts, () => true), rtlShare = freeLetters ? sumOf(freeScripts, (s) => RTL_SCRIPTS.has(s)) / freeLetters : 0;
  // Only HTML documents have a language and direction to check (an SVG, XML or plain-text document is not a page).
  const script = !/html/.test(document.contentType || "text/html") ? null : {
    lang: rootLang || null, langKnown: !rootLang || !!expected, letters: pageLetters, scripts: pageScripts, dominant: dominant(pageScripts), langMismatch,
    dir: document.documentElement.getAttribute("dir"), direction: cs(document.documentElement).direction, bodyDirection: cs(document.body).direction,
    rtlText: freeLetters >= 20 && rtlShare >= 0.7, digits, digitExamples, cursiveSpacing: spaced.slice(0, 20), cursiveSpacingCount: spaced.length, arrows,
  };

  // Emoji as interface icons: a character drawn as emoji by default (Emoji_Presentation) or forced to
  // emoji by U+FE0F, in a control, navigation item, heading or label, or in any short string (40
  // characters or fewer: a card label, a badge, a stat caption). Emoji in running prose are not
  // counted, and neither are text-style symbols such as ✓, © or ▶. Each element is counted once.
  const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F/u;
  const UI = "a, button, [role=button], [role=tab], [role=menuitem], nav li, h1, h2, h3, h4, h5, h6, label, summary, th, legend, option, dt";
  const emojiEls = new Set();
  for (const root of roots) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode()); ) {
      const el = n.parentElement;
      if (!el || !EMOJI.test(n.nodeValue) || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(el.tagName) || !visible(el)) continue;
      const ui = el.closest(UI);
      if (ui) { emojiEls.add(ui); continue; }
      const box = el.closest("p, li, td, div, span") || el;
      if (box.textContent.trim().length <= 40) emojiEls.add(box);
    }
  }
  if (emojiEls.size >= 3) defaults.push({ tell: `Emoji in ${emojiEls.size} controls, navigation items, headings or labels`, evidence: [...emojiEls].slice(0, 5).map((el) => `${selectorOf(el)}: "${clip(el.textContent.trim(), 30)}"`).join("; ") });

  // unslop's starter ramps (heydamir/unslop@7b01aa9, references/tokens.md), steps chosen because no
  // Tailwind palette shares them (one, ink light #4b5565, is within tolerance of gray-600, so three matches
  // are needed): an untouched copy of them is a template, as a stock Tailwind ramp is. Its light
  // graphite ramp is Tailwind's neutral and zinc values, so it is left to the Tailwind check.
  const STARTER = {
    "graphite, dark": ["#0f0f10", "#141415", "#19191b", "#232325", "#a1a1a6", "#85858b"],
    "warm, dark": ["#12110f", "#161513", "#1c1a18", "#262421", "#efe9de", "#aaa398", "#8a847a"],
    "ink, dark": ["#07080d", "#0b0d14", "#11141c", "#1a1e28", "#eef0f5", "#a3a9b8", "#7a8296"],
    "warm, light": ["#f7f4ee", "#fdfbf7", "#efe9df", "#1f1b16", "#5e554a", "#7b7266"],
    "ink, light": ["#f5f7fa", "#eceff4", "#4b5565", "#6b7487"],
  };
  for (const [name, ramp] of Object.entries(STARTER)) {
    const hit = ramp.filter((v) => seen.some((x) => near(x, parseColor(v))));
    if (hit.length >= 3) defaults.push({ tell: `unslop starter ramp (${name})`, evidence: hit.join(", ") });
  }

  // ---- modern platform tells (Modern Web Guidance; references/augment/modern-web-*.md) ----
  // Leads, not verdicts: each names the guide that replaces the pattern and the DROP cases it skips.
  const MODERN_CAP = 5;
  const modern = [];
  const found = (rule, guide, sc, items) => {
    if (items.length) modern.push({ rule, guide, sc, count: items.length, examples: items.slice(0, MODERN_CAP).map(([el, detail]) => ({ selector: clip(typeof el === "string" ? el : selectorOf(el), 160), key: typeof el === "string" ? clip(el, 60) : stable(el), detail: clip(detail, 160) })) });
  };
  const shown = (el) => visible(el) && !hiddenReason(el, el.getBoundingClientRect());
  const label = (el) => `${el.getAttribute("name") || ""} ${el.id} ${el.getAttribute("placeholder") || ""} ${el.getAttribute("aria-label") || ""}`.toLowerCase();

  // viewport-zoom-disabled (WCAG 1.4.4): the page cannot be pinch-zoomed.
  for (const m of qsa('meta[name="viewport" i]')) {
    const c = (m.getAttribute("content") || "").toLowerCase();
    const max = /maximum-scale\s*=\s*([\d.]+)/.exec(c);
    if (/user-scalable\s*=\s*(no|0)/.test(c) || (max && parseFloat(max[1]) < 2)) found("viewport-zoom-disabled", "html", "1.4.4", [["meta[name=viewport]", clip(c, 120)]]);
  }

  // native-role-on-div: an ARIA role painted onto an element that has a native equivalent. Custom
  // elements (a tag with a dash) are skipped: the host may be the component's own contract.
  const NATIVE = { button: "button,summary,input[type=button],input[type=submit],input[type=reset],input[type=image]", dialog: "dialog", progressbar: "progress", switch: "input[type=checkbox]", checkbox: "input[type=checkbox]" };
  const GUIDE = { button: "html", dialog: "dialog", progressbar: "progress", switch: "switch", checkbox: "checkbox", menu: "menu", menubar: "menu" };
  const byRole = {};
  for (const el of qsa("[role]")) {
    const role = (el.getAttribute("role") || "").trim().split(/\s+/)[0].toLowerCase();
    if (el.tagName.includes("-") || !GUIDE[role] || !shown(el)) continue;
    if (role === "progressbar" && (el instanceof SVGElement || !el.hasAttribute("aria-valuenow"))) continue; // svg rings and spinners are not <progress> candidates
    const native = NATIVE[role] && el.matches(NATIVE[role]);
    const siteNav = (role === "menu" || role === "menubar") && closestUp(el, (n) => n.matches("nav, header"));
    if (!native && (NATIVE[role] || siteNav)) (byRole[role] ||= []).push([el, `role=${role} on <${el.tagName.toLowerCase()}>`]);
  }
  for (const [role, items] of Object.entries(byRole)) found(`native-role-${role}`, GUIDE[role], role === "button" ? "4.1.2" : null, items);

  // img-no-size: visible raster images with neither width/height attributes nor an aspect-ratio, so
  // they push content when they load (layout shift). Skipped: SVG, images under 2px, images taken out
  // of flow to fill a box that has its own aspect-ratio.
  found("img-no-size", "html", null, qsa("img").filter((i) => {
    if (!shown(i) || /\.svg(\?|#|$)/i.test(i.currentSrc || i.src) || i.getBoundingClientRect().width < 2) return false;
    if (i.hasAttribute("width") && i.hasAttribute("height")) return false;
    if (cs(i).aspectRatio !== "auto" || cssSized.has(i) || (i.style.width && i.style.height && i.style.width !== "auto" && i.style.height !== "auto")) return false;
    const box = up(i);
    return !(cs(i).position === "absolute" && box && cs(box).aspectRatio !== "auto");
  }).map((i) => [i, `${i.getAttribute("width") ? "width" : "no width"}, ${i.getAttribute("height") ? "height" : "no height"} attribute`]));

  // lazy-lcp: a large image in the first viewport that is lazy-loaded delays the largest paint.
  found("lazy-lcp", "optimize-image-priority", null, qsa('img[loading="lazy" i]').filter((i) => {
    const r = i.getBoundingClientRect();
    return shown(i) && r.top < innerHeight && r.bottom > 0 && r.width * Math.min(r.bottom, innerHeight) - r.width * Math.max(r.top, 0) > 0.05 * innerWidth * innerHeight * 0.5;
  }).map((i) => [i, "loading=lazy on an image in the first viewport"]));

  // autocomplete-missing: personal-data fields with no autocomplete token, or autocomplete=off.
  // Skipped: search fields, hidden or disabled fields, read-only fields, fields inside role=search.
  const PERSONAL = /(^|[^a-z])(e-?mail|phone|tel|mobile|first.?name|last.?name|full.?name|given.?name|family.?name|street|address|zip|postal|city|country|username)($|[^a-z])/;
  found("autocomplete-missing", "autofill-address-form", "1.3.5", qsa("input, textarea, select").filter((f) => {
    const t = (f.getAttribute("type") || "text").toLowerCase();
    if (["hidden", "search", "checkbox", "radio", "submit", "button", "file", "range", "image", "reset"].includes(t) || f.disabled || f.readOnly || !shown(f)) return false;
    if (closestUp(f, (n) => n.matches('[role="search"], search'))) return false;
    const ac = (f.getAttribute("autocomplete") || "").trim().toLowerCase();
    if (ac && ac !== "off") return false;
    return t === "email" || t === "tel" || PERSONAL.test(label(f));
  }).map((f) => [f, `autocomplete=${f.getAttribute("autocomplete") ?? "(none)"} on ${clip(label(f).trim(), 40) || f.type}`]));

  // card-or-otp-input: card numbers, CVC and one-time codes typed into number or password inputs, or
  // a code split across single-character boxes.
  const CARDISH = /card|cc-?num|cvv|cvc|csc|otp|one-?time|2fa|verification.?code|security.?code/;
  const codeFields = qsa("input").filter((f) => ["number", "password"].includes((f.getAttribute("type") || "").toLowerCase()) && shown(f) && CARDISH.test(`${label(f)} ${f.getAttribute("autocomplete") || ""}`));
  const splits = new Set();
  for (const f of qsa('input[maxlength="1"]')) if (shown(f) && f.parentElement && f.parentElement.querySelectorAll('input[maxlength="1"]').length >= 4) splits.add(f.parentElement);
  found("card-or-otp-input", "autofill-payment-form", null, [...codeFields.map((f) => [f, `type=${f.type} for ${clip(label(f).trim(), 40)}`]), ...[...splits].map((p) => [p, `${p.querySelectorAll('input[maxlength="1"]').length} single-character inputs`])]);

  // overflow-x-clip: overflow-x hidden or clip on the root or body with content wider than that box
  // hides the overflow instead of fixing it (reflow, WCAG 1.4.10).
  const clipEl = [document.documentElement, document.body].filter((e) => /hidden|clip/.test(cs(e).overflowX) && e.scrollWidth > e.clientWidth + 1);
  if (clipEl.length)
    found("overflow-x-clip", "form-factor-adaptation", "1.4.10", clipEl.map((e) => [e === document.body ? "body" : "html", `overflow-x: ${cs(e).overflowX} hides content ${e.scrollWidth}px wide in a ${e.clientWidth}px box`]));

  // color-scheme-undeclared: the page restyles for prefers-color-scheme but the root declares no
  // color-scheme, so form controls, scrollbars and the canvas stay light. A meta tag counts as declared.
  if (darkRule && cs(document.documentElement).colorScheme === "normal" && !qsa('meta[name="color-scheme" i]').length)
    found("color-scheme-undeclared", "dark-mode", null, [["html", "prefers-color-scheme rules exist; color-scheme is normal"]]);

  // vh-height: height or min-height of 90vh to 100vh on an element in the page; mobile browser bars
  // make vh taller than the visible area (dvh and svh are not matched).
  found("vh-height", "css-layout", null, [...vhRules].map((sel) => [sel, "height in vh"]).concat(all.filter((el) => el.style && /(^|[^a-z])(100|9\d)vh\b/.test(el.style.height + " " + el.style.minHeight)).map((el) => [el, "inline height in vh"])));

  // sri-missing: cross-origin script or stylesheet with no integrity attribute (a floating version
  // such as @latest is named in the detail).
  found("sri-missing", "secure-external-subresources", null, qsa("script[src], link[rel~=stylesheet][href]").filter((el) => {
    // Mutable vendor files (Google Fonts CSS, tag managers) cannot carry a stable hash: the guide says to use a CSP for them.
    const MUTABLE = /^(fonts\.googleapis\.com|fonts\.gstatic\.com|use\.typekit\.net|www\.googletagmanager\.com|www\.google-analytics\.com|js\.stripe\.com|challenges\.cloudflare\.com)$/;
    try { const u = new URL(el.getAttribute("src") || el.getAttribute("href"), location.href); return /^https?:$/.test(u.protocol) && u.origin !== location.origin && !MUTABLE.test(u.hostname) && !el.hasAttribute("integrity"); } catch (e) { return false; }
  }).map((el) => [el, /@latest|\/latest\//.test(el.getAttribute("src") || el.getAttribute("href")) ? "no integrity, floating version" : "no integrity"]));

  // stacked-bars: fixed or sticky bars that together cover more than 12% of the viewport height.
  const bars = all.filter((el) => /^(fixed|sticky)$/.test(cs(el).position) && !el.matches("dialog, [popover], :modal") && shown(el) && !closestUp(up(el), (n) => /^(fixed|sticky)$/.test(cs(n).position))).filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width >= innerWidth * 0.5 && r.height > 0 && (r.top <= 8 || r.bottom >= innerHeight - 8) && r.height < innerHeight * 0.9;
  });
  const barH = bars.reduce((n, el) => n + el.getBoundingClientRect().height, 0);
  if (barH > 0.12 * innerHeight) found("stacked-bars", "content-first-noise-reduction", null, bars.map((el) => [el, `${Math.round(el.getBoundingClientRect().height)}px of ${innerHeight}px (${Math.round(100 * barH / innerHeight)}% in total)`]));

  // autoplay-no-control: media that starts by itself, can run past 5 seconds and has no controls.
  found("autoplay-no-control", "motion", "2.2.2", qsa("video[autoplay], audio[autoplay]").filter((m) => !m.controls && shown(m) && (m.loop || !(m.duration <= 5))).map((m) => [m, `${m.tagName.toLowerCase()} autoplay${m.loop ? " loop" : ""}, no controls`]));

  // ---- craft: links told apart by colour alone, value drift, flat heading steps ----
  // linkColorOnly (WCAG 1.4.1; failure F73, sufficient technique G183): a link inside a block with
  // other text that differs from that text only by colour, at under 3:1 against it. A cue is an
  // underline (its own, or drawn by an element between it and the block), a border, an outline, a box
  // shadow, a background, or a change of weight, style or family. Hover and focus cues are not
  // checked: G183 needs them as well, so a link at 3:1 or more with no cue is not reported here.
  const ratioOf = (a, b) => { const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x); return (hi + 0.05) / (lo + 0.05); };
  const linkColorOnly = [];
  // The text that shares the block's own lines (not text in a child block), cached per block.
  const blockText = new Map();
  const lineText = (block) => {
    if (blockText.has(block)) return blockText.get(block);
    let letters = 0, el = null;
    const w = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    for (let n; letters < 10 && (n = w.nextNode()); ) {
      const p = n.parentElement;
      if (!p || p.closest("a[href]") || closestUp(p, (x) => !/^(inline|contents)/.test(cs(x).display)) !== block) continue;
      const k = (n.nodeValue.match(/\p{L}/gu) || []).length;
      if (k && shown(p)) { letters += k; el ||= p; }
    }
    const out = letters >= 10 ? el : null;
    blockText.set(block, out);
    return out;
  };
  for (const a of qsa("a[href]")) {
    if (!/^inline/.test(cs(a).display) || !/[\p{L}\p{N}]/u.test(a.textContent)) continue;
    // Cheap tests first: a cue, then the sentence around it, then visibility.
    const block = closestUp(up(a), (n) => !/^(inline|contents)/.test(cs(n).display));
    if (!block || block.matches("nav, nav *, [role=navigation], [role=navigation] *, [role=menu] *, [role=tablist] *")) continue;
    const la = cs(a);
    const between = []; for (let n = a; n && n !== block; n = up(n)) if (n.nodeType === 1) between.push(n);
    const inner = [a, ...a.querySelectorAll("*")];
    const styled = inner.concat(between).some((n) => cs(n).textDecorationLine.includes("underline")) ||
      inner.some((n) => { const s = cs(n); return (s.borderBottomStyle !== "none" && parseFloat(s.borderBottomWidth) > 0) || (s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0) || s.boxShadow !== "none" || (parseColor(s.backgroundColor)?.a || 0) > 0 || s.backgroundImage !== "none"; });
    if (styled) continue;
    const aroundEl = lineText(block);
    if (!aroundEl) continue;
    const ta = cs(aroundEl);
    if (la.fontWeight !== ta.fontWeight || la.fontStyle !== ta.fontStyle || la.fontFamily !== ta.fontFamily) continue;
    if (!shown(a) || isDisabled(a)) continue;
    const lc = parseColor(la.color), tc = parseColor(ta.color);
    if (!lc || !tc || lc.a < 1 || tc.a < 1) continue;
    const ratio = Math.floor(ratioOf(lc, tc) * 100) / 100;
    if (ratio < 3) linkColorOnly.push({ selector: where(a), key: stable(a), text: clip(a.textContent.trim().replace(/\s+/g, " "), 60), link: hex(lc), around: hex(tc), ratio });
  }
  // drift: how many distinct values each property takes across the visible page, for the reviewer to
  // compare with the design system. Counts, not verdicts: which value is wrong needs the system.
  const drift = { weights: {}, radii: {}, shadows: {}, easings: {}, durations: {}, iconSizes: {}, iconStrokes: {}, spacing: { onGrid: 0, offGrid: 0, off: {} } };
  const bump = (m, k) => { m[k] = (m[k] || 0) + 1; };
  for (const { el } of textParents) bump(drift.weights, cs(el).fontWeight);
  for (const el of all) {
    if (!visible(el)) continue;
    const s = cs(el);
    if (parseFloat(s.borderTopLeftRadius) > 0 && ((parseColor(s.backgroundColor)?.a || 0) > 0 || parseFloat(s.borderTopWidth) > 0)) bump(drift.radii, s.borderRadius);
    if (s.boxShadow !== "none") bump(drift.shadows, s.boxShadow.replace(/rgba?\([^)]*\)\s*/g, "").trim());
    const durs = s.transitionDuration.split(",").map(parseFloat);
    if (durs.some((d) => d > 0)) {
      s.transitionTimingFunction.split(/,(?![^(]*\))/).forEach((e, i) => { if (durs[i % durs.length] > 0) bump(drift.easings, e.trim()); });
      durs.filter((d) => d > 0).forEach((d) => bump(drift.durations, `${Math.round(d * 1000)}ms`));
    }
    for (const p of ["marginTop", "marginBottom", "marginLeft", "marginRight", "paddingTop", "paddingBottom", "paddingLeft", "paddingRight", "rowGap", "columnGap"]) {
      const v = parseFloat(s[p]);
      if (!(v > 0)) continue;
      if (Math.abs(v / 4 - Math.round(v / 4)) < 0.01) drift.spacing.onGrid++; else { drift.spacing.offGrid++; bump(drift.spacing.off, `${Math.round(v * 10) / 10}px`); }
    }
  }
  for (const svg of qsa("svg")) {
    const r = svg.getBoundingClientRect();
    if (!shown(svg) || r.width > 48 || r.height > 48 || r.width < 8) continue;
    bump(drift.iconSizes, `${Math.round(r.width)}x${Math.round(r.height)}`);
    const stroked = [svg, ...svg.querySelectorAll("path, line, circle, rect, polyline, polygon, ellipse")].find((n) => cs(n).stroke !== "none");
    if (stroked) bump(drift.iconStrokes, String(parseFloat(cs(stroked).strokeWidth)));
  }
  // flatHeadings: two heading levels on the page drawn with the same size, weight, family, case and
  // tracking, so the outline's levels do not show.
  const headStyle = {};
  for (const h of qsa("h1, h2, h3, h4, h5, h6")) if (shown(h)) { const s = cs(h); (headStyle[h.tagName[1]] ||= new Set()).add([s.fontSize, s.fontWeight, s.fontFamily, s.textTransform, s.letterSpacing, s.fontStyle].join("|")); }
  const flatHeadings = [];
  const lv = Object.keys(headStyle).sort();
  for (let i = 0; i < lv.length; i++) for (let j = i + 1; j < lv.length; j++) {
    const same = [...headStyle[lv[i]]].find((x) => headStyle[lv[j]].has(x));
    if (same) { const [size, weight] = same.split("|"); flatHeadings.push({ levels: [`h${lv[i]}`, `h${lv[j]}`], size, weight }); }
  }
  // Value-keyed maps keep their 10 most used values, so a large page cannot grow the result without bound.
  const top = (m) => Object.fromEntries(Object.entries(m).sort((x, y) => y[1] - x[1]).slice(0, 10));
  for (const k of ["weights", "radii", "shadows", "easings", "durations", "iconSizes", "iconStrokes"]) drift[k + "Distinct"] = Object.keys(drift[k]).length, drift[k] = top(drift[k]);
  drift.spacing.off = top(drift.spacing.off);
  const craft = { linkColorOnly: linkColorOnly.slice(0, 20), linkColorOnlyCount: linkColorOnly.length, drift, flatHeadings };

  return {
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    sampled, textNodes: textParents.length + formText.length, skipped, coverage, contrast, targets, type, motion, defaults, logicalProps, script, modern, craft,
  };
}
