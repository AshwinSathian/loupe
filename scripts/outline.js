// Text outline of the rendered page, for a model that cannot see it. The file is a single function
// expression with the same rules as scripts/measure.js: evaluate `(<text>)(opts)` with page.evaluate;
// it defines no globals, changes nothing, and clips every page string.
//
// (opts = { maxTokens: 4000 }) -> { meta, sections, items, groups, hidden, fold, text }
//   items[]: { ref, kind: heading|text|control|image, tag, role, level?, text, selector, box [x, y, w, h]
//     (page px), font "size/weight", family? (only when it differs from body), color, bg (hex when plain,
//     else a description), plainBg, align?, flags[], section (a sections[] id), name?, label?, type?,
//     placeholder?, alt?, src?, href? }
//   refs: H heading, T text block, B control (links included), I image or emoji icon, X hidden string.
//   They come from document order, so the same element keeps its ref at another viewport width.
//   sections[]: { id, name, tag, selector, box, bg?, flags[] } for landmarks and top-level page bands.
//   groups[]: repeated siblings (cards, rows) of 3 or more: the first two are listed, the rest are
//     counted with their first words in `more`.
//   hidden[]: strings the page holds but does not show now (closed dialogs, display:none, templates,
//     visually hidden text, empty live regions, zero-size, off-page or clipped boxes), for copy review.
//   Laid-out but transparent content (reveal on scroll) stays in items with the flag "opacity 0 now";
//   text lying on a picture that is not its ancestor gets "overlapping I<n>" in bg and plainBg false.
//   fold: { viewport, above: refs whose top is above the first viewport's bottom }.
//   text: the same as lines such as `H2 h2 "Live conditions" 24/700 #111 on #fff @24,310 400x32`,
//     about chars / 3.5 tokens, cut at opts.maxTokens with an explicit "N more not shown" line.
// Order is the DOM's, which is reading order on most pages, except that fixed and sticky sections move
// to where they show (a cookie bar last in the DOM is listed at the top). CSS order and grid placement
// are not followed.
(opts = {}) => {
  const MAX_TOKENS = opts.maxTokens || 4000;
  const ITEM_CAP = 600, HIDDEN_CAP = 14, GROUP_SHOWN = 2;
  const cs = (el) => getComputedStyle(el);
  const clip = (s, n = 80) => { s = String(s).replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };
  const q = (s) => JSON.stringify(s); // quoted, so a page string cannot fake a line break or a field

  // ---- shared helpers (as in measure.js) ----
  const up = (n) => n.assignedSlot || n.parentElement || (n.parentNode && n.parentNode.host) || null;
  const closestUp = (el, f) => { for (let n = el; n; n = up(n)) if (n.nodeType === 1 && f(n)) return n; return null; };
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
      ctx.fillStyle = "#010203";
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
  // Short hex (#fff for #ffffff) keeps lines small; alpha is written as a percentage.
  const hex = (c) => {
    const h = [c.r, c.g, c.b].map((v) => Math.round(v).toString(16).padStart(2, "0"));
    const s = h.every((x) => x[0] === x[1]) ? "#" + h.map((x) => x[0]).join("") : "#" + h.join("");
    return c.a < 1 ? `${s} ${Math.round(c.a * 100)}%` : s;
  };
  const mix = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const COLOR_RE = /(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^)]*\)|#[0-9a-f]{3,8}\b/gi;
  const describeImage = (bi) => {
    const g = /(repeating-)?(linear|radial|conic)-gradient\(([^,]*?(deg|turn|rad|to [a-z ]+)\b)?/.exec(bi);
    if (!g) return "image";
    const cols = (bi.match(COLOR_RE) || []).map(parseColor).filter(Boolean).map(hex);
    return `${g[2]}-gradient(${g[3] ? g[3].trim() + " " : ""}${cols.slice(0, 3).join("→")}${cols.length > 3 ? "…" : ""})${/url\(/.test(bi) ? "+image" : ""}`;
  };
  // Effective background behind an element: translucent layers are blended down to the first opaque
  // colour (plain), or described over the gradient or image they sit on (not plain). backdrop-filter
  // is named because a blind model has to see glass.
  const bgCache = new Map();
  const bgOf = (el) => {
    if (bgCache.has(el)) return bgCache.get(el);
    const layers = [];
    let glass = null, base = null, plain = true;
    for (let n = el; n; n = up(n)) {
      if (n.nodeType !== 1) continue;
      const s = cs(n);
      if (s.display === "contents") continue;
      const bf = s.backdropFilter && s.backdropFilter !== "none" ? s.backdropFilter : s.webkitBackdropFilter && s.webkitBackdropFilter !== "none" ? s.webkitBackdropFilter : null;
      if (bf && !glass) glass = bf;
      const c = parseColor(s.backgroundColor);
      if (s.backgroundImage !== "none") { base = describeImage(s.backgroundImage); plain = false; break; }
      if (c && c.a >= 1) { base = c; break; }
      if (c && c.a > 0) layers.push(c);
    }
    if (!base) base = { r: 255, g: 255, b: 255, a: 1 }; // the canvas
    let out;
    if (plain) {
      let p = base;
      for (let i = layers.length - 1; i >= 0; i--) p = mix(layers[i], p);
      out = { bg: hex(p), plain: !glass };
      if (glass) out.bg = `glass ${glass} over ${out.bg}`;
    } else {
      const top = layers.length ? `${hex(layers[0])} over ` : "";
      out = { bg: `${glass ? `glass ${glass} ` : ""}${top}${base}`, plain: false };
    }
    bgCache.set(el, out);
    return out;
  };

  // ---- what is shown ----
  const VIS = { opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true };
  const shownBox = (el) => {
    const s = cs(el);
    if (s.display === "contents") return true;
    if (el.checkVisibility && !el.checkVisibility(VIS)) return false;
    return true;
  };
  const tinyClip = (el, r) => {
    const s = cs(el);
    return (r.width <= 1 && r.height <= 1 && (s.overflow !== "visible" || s.position === "absolute")) ||
      /rect\(0(px)?,? 0(px)?,? 0(px)?,? 0(px)?\)/.test(s.clip) || /inset\(50%\)/.test(s.clipPath);
  };
  const box = (r) => [Math.round(r.left + scrollX), Math.round(r.top + scrollY), Math.round(r.width), Math.round(r.height)];
  const font = (s) => `${Math.round(parseFloat(s.fontSize) * 10) / 10}/${parseInt(s.fontWeight, 10) || 400}`;
  const first = (f) => f.split(",")[0].trim().replace(/^["']|["']$/g, "");
  const bodyFamily = first(cs(document.body).fontFamily);
  // Emoji drawn as emoji (default emoji presentation, or a pictograph with VS16), so ©, ™ and arrows
  // used as text are not counted.
  const EMOJI = /\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f/u;
  const emojiOnly = (t) => EMOJI.test(t) && !t.replace(/[\p{Extended_Pictographic}\p{Emoji_Presentation}\p{Emoji_Modifier}\u200d\ufe0f\s]/gu, "");
  const cased = (t, s) => s.textTransform === "uppercase" ? t.toUpperCase() : s.textTransform === "lowercase" ? t.toLowerCase() :
    s.textTransform === "capitalize" ? t.replace(/(^|\s)(\p{L})/gu, (m, a, b) => a + b.toUpperCase()) : t;
  const isInline = (s) => /^(inline|contents|ruby)/.test(s.display) && s.position !== "absolute" && s.position !== "fixed" && s.float === "none";

  const HEADING = "h1,h2,h3,h4,h5,h6,[role=heading]";
  const CONTROL = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[role=tab],[role=checkbox],[role=radio],[role=switch],[role=menuitem],[role=menuitemcheckbox],[role=option],[role=combobox],[role=textbox],[role=searchbox],[role=slider],[role=spinbutton],[contenteditable=""],[contenteditable=true]';
  const LANDMARK = "header,nav,main,aside,footer,section,form,dialog,search,[role=banner],[role=navigation],[role=main],[role=complementary],[role=contentinfo],[role=region],[role=search],[role=form],[role=dialog],[role=alertdialog]";
  const isImage = (el) => {
    if (el.matches("img,video,canvas,[role=img],input[type=image]")) return true;
    if (el.tagName.toLowerCase() === "svg") {
      const r = el.getBoundingClientRect();
      return !closestUp(el, (n) => n !== el && n.matches(CONTROL)) && (r.width >= 32 || r.height >= 32);
    }
    const bi = cs(el).backgroundImage;
    if (bi !== "none" && /url\(/.test(bi)) { const r = el.getBoundingClientRect(); return r.width * r.height >= 0.02 * innerWidth * innerHeight; }
    return false;
  };

  // ---- accessible name (approximate: aria-labelledby, aria-label, label, contents, title, placeholder) ----
  const textOf = (el) => clip((el.innerText !== undefined ? el.innerText : el.textContent) || "", 200);
  const labelText = (el) => {
    const ids = (el.getAttribute("aria-labelledby") || "").split(/\s+/).filter(Boolean);
    if (ids.length) { const t = ids.map((id) => { const n = el.getRootNode().getElementById ? el.getRootNode().getElementById(id) : document.getElementById(id); return n ? n.textContent : ""; }).join(" "); if (t.trim()) return [clip(t, 60), "aria-labelledby"]; }
    if ((el.getAttribute("aria-label") || "").trim()) return [clip(el.getAttribute("aria-label"), 60), "aria-label"];
    const labels = [...(el.labels || [])].map((l) => { const c = l.cloneNode(true); c.querySelectorAll("input,select,textarea").forEach((x) => x.remove()); return c.textContent; }).join(" ");
    if (labels.trim()) return [clip(labels, 60), "label"];
    if (!el.matches("input,select,textarea")) {
      const alt = [...el.querySelectorAll("img[alt],svg title")].map((x) => x.getAttribute("alt") || x.textContent).join(" ");
      const t = (textOf(el) + " " + alt).trim();
      if (t) return [clip(t, 60), "contents"];
    }
    if ((el.getAttribute("title") || "").trim()) return [clip(el.getAttribute("title"), 60), "title"];
    if ((el.getAttribute("placeholder") || "").trim()) return [clip(el.getAttribute("placeholder"), 60), "placeholder"];
    return ["", "none"];
  };

  // ---- sections: landmarks, plus the top-level bands of the page ----
  let band = document.body;
  // App shells wrap everything in one div (#root, #__next, #app): their children are the bands.
  const rendered = (el) => [...el.children].filter((c) => !/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|LINK|META)$/.test(c.tagName) && cs(c).display !== "none");
  for (let k = rendered(band); k.length === 1 && k[0].tagName === "DIV"; k = rendered(band)) band = k[0];
  const sections = [], sectionOf = new Map();
  const nameOf = (el) => {
    const [lab, src] = labelText(el);
    if (src === "aria-label" || src === "aria-labelledby") return lab;
    if (el.matches("main,[role=main]")) return ""; // its first heading is often a card's, not its title
    const h = el.querySelector(HEADING);
    if (h && h.textContent.trim()) return clip(h.textContent, 40);
    return "";
  };
  const describeEl = (el) => {
    const tag = el.tagName.toLowerCase();
    const cls = [...el.classList].filter((c) => c.length < 24 && /^[a-z][\w-]*$/i.test(c) && !/\d{3,}|^(css|sc|jsx|svelte|ng)-|__/.test(c)).slice(0, 1);
    return `${tag}${el.id && el.id.length < 24 && !/\d{3,}|^_/.test(el.id) ? "#" + el.id : ""}${cls.length ? "." + cls[0] : ""}`;
  };
  const openSection = (el) => {
    if (sectionOf.has(el)) return sectionOf.get(el);
    const s = cs(el), r = el.getBoundingClientRect();
    const own = parseColor(s.backgroundColor);
    const flags = [];
    if (/^(fixed|sticky)$/.test(s.position)) flags.push(s.position);
    if (s.textAlign === "center") flags.push("center");
    const sec = {
      id: `S${sections.length + 1}`, el, name: nameOf(el), tag: describeEl(el), role: el.getAttribute("role") || "",
      selector: selectorOf(el), box: box(r), flags,
      bg: s.backgroundImage !== "none" || (own && own.a > 0) || (s.backdropFilter && s.backdropFilter !== "none") ? bgOf(el).bg : null,
    };
    sections.push(sec);
    sectionOf.set(el, sec);
    return sec;
  };

  // ---- the walk (flattened tree: shadow roots and slots in rendering order) ----
  const entries = []; // items and group markers in DOM order
  const items = [], hidden = [], groups = [];
  const itemOf = new Map(), elOf = new Map();
  const counters = { H: 0, T: 0, B: 0, I: 0, X: 0 };
  const coverage = { shadowRoots: 0, iframes: 0, itemsCapped: false };
  let section = null, faded = false;

  // Text nodes joined by spaces: a hidden subtree has no layout, so innerText cannot separate its blocks.
  const flatText = (root) => {
    const parts = [], w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()) && parts.length < 200; ) if (!/^(SCRIPT|STYLE)$/.test(n.parentElement && n.parentElement.tagName)) parts.push(n.nodeValue);
    return clip(parts.join(" "), 120);
  };
  const addHidden = (el, why) => {
    const t = flatText(el.tagName === "TEMPLATE" ? el.content : el);
    const live = el.matches("[aria-live],[role=alert],[role=status],[role=log]");
    if (!t && !live) return;
    if (!t) why = `empty live region (${el.getAttribute("role") || "aria-live=" + el.getAttribute("aria-live")})`;
    const same = hidden.find((h) => h.why === why && h.text === t);
    if (same) { same.count = (same.count || 1) + 1; return; }
    if (hidden.length >= HIDDEN_CAP) { hidden.overflow = (hidden.overflow || 0) + 1; return; }
    hidden.push({ ref: `X${++counters.X}`, why, text: t, selector: selectorOf(el) });
  };
  const hiddenWhy = (el) => {
    if (el.tagName === "DIALOG" && !el.open) return "closed dialog";
    if (el.hasAttribute("hidden")) return "hidden attribute";
    const s = cs(el);
    if (s.display === "none") return "display:none";
    if (!shownBox(el)) return parseFloat(s.opacity) === 0 ? "opacity 0" : s.visibility !== "visible" ? "visibility hidden" : "not rendered";
    return null;
  };

  // Colour and font come from the element holding the first visible text, so <h2><span style=...> or
  // a button's inner label reports what is painted.
  const styleEl = (el) => {
    if ([...el.childNodes].some((n) => n.nodeType === 3 && n.nodeValue.trim())) return el; // its own text first
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) {
      const p = n.parentElement;
      if (n.nodeValue.trim() && p && !p.closest("svg") && !hiddenWhy(p) && !tinyClip(p, p.getBoundingClientRect())) return p;
    }
    return el;
  };
  // Entirely outside an overflow:hidden or clip ancestor (a carousel slide, a collapsed accordion panel).
  const clippedAway = (el, r) => {
    for (let n = up(el); n && n !== document.documentElement; n = up(n)) {
      if (n.nodeType !== 1) continue;
      const s = cs(n);
      if (!/hidden|clip/.test(s.overflowX + s.overflowY)) continue;
      const c = n.getBoundingClientRect();
      if (r.right <= c.left || r.left >= c.right || r.bottom <= c.top || r.top >= c.bottom) return true;
    }
    return false;
  };
  const push = (kind, el, data) => {
    if (items.length >= ITEM_CAP) { coverage.itemsCapped = true; return null; }
    const r = el.getBoundingClientRect();
    if (clippedAway(el, r)) { addHidden(el, "clipped by an overflow box (collapsed panel or slide)"); return null; }
    // Nothing to see: zero size, or entirely off the page (skip links parked at top: -999px).
    if (cs(el).display !== "contents" && (r.width < 1 || r.height < 1 || r.right + scrollX <= 0 || r.bottom + scrollY <= 0 || r.left + scrollX >= document.documentElement.scrollWidth)) {
      addHidden(el, r.width < 1 || r.height < 1 ? "zero size" : "off the page");
      return null;
    }
    const s = cs(kind === "image" ? el : styleEl(el));
    const letter = { heading: "H", text: "T", control: "B", image: "I" }[kind];
    const bg = bgOf(el);
    const it = {
      ref: `${letter}${++counters[letter]}`, kind, tag: el.tagName.toLowerCase(), role: el.getAttribute("role") || "", selector: selectorOf(el),
      box: box(r), font: font(s), color: hex(parseColor(s.webkitTextFillColor && s.webkitTextFillColor !== s.color ? s.webkitTextFillColor : s.color) || { r: 0, g: 0, b: 0, a: 1 }), bg: bg.bg, plainBg: bg.plain,
      section: section ? section.id : null, flags: [], ...data,
    };
    const fam = first(s.fontFamily);
    if (fam !== bodyFamily && kind !== "image") it.family = clip(fam, 30);
    if (s.textAlign === "center" && kind !== "image") it.align = "center";
    else if ((s.textAlign === "right" || s.textAlign === "end") && kind !== "image") it.align = "right";
    const ls = parseFloat(s.letterSpacing);
    if (ls && ls / parseFloat(s.fontSize) >= 0.05) it.flags.push(`tracking ${(ls / parseFloat(s.fontSize)).toFixed(2)}em`);
    if (s.textTransform !== "none" && kind !== "image") it.flags.push(s.textTransform);
    if (closestUp(el, (n) => n.getAttribute("aria-hidden") === "true")) it.flags.push("aria-hidden");
    if (el.matches("[aria-live],[role=alert],[role=status],[role=log]")) it.flags.push(`live ${el.getAttribute("role") || el.getAttribute("aria-live")}`);
    if (/^(fixed|sticky)$/.test(s.position)) it.flags.push(s.position);
    if (it.text && EMOJI.test(it.text)) it.flags.push("emoji");
    if ((s.backgroundClip === "text" || s.webkitBackgroundClip === "text") && /gradient\(/.test(s.backgroundImage)) it.flags.push(`gradient text ${describeImage(s.backgroundImage)}`);
    if (faded) it.flags.push("opacity 0 now");
    items.push(it);
    itemOf.set(el, it);
    elOf.set(it, el);
    entries.push({ type: "item", it, section });
    return it;
  };

  // Text owned by a block: inline descendants, inline links in [brackets], <br> as " / ".
  const inlineText = (el) => {
    let out = "", links = 0;
    const walk = (n) => {
      for (const c of (n.shadowRoot ? n.shadowRoot.childNodes : n.childNodes)) {
        if (c.nodeType === 3) { out += c.nodeValue; continue; }
        if (c.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE)$/.test(c.tagName)) continue;
        if (c.tagName === "BR") { out += " / "; continue; }
        const s = cs(c);
        if (!isInline(s) || s.display === "none" || s.visibility !== "visible" || c.hidden || itemOf.has(c)) continue;
        if (c.tagName === "LABEL" && c.control) continue; // said with its field (label=)
        if (c.matches(CONTROL) && c.tagName === "A") { out += `[${cased(clip(c.textContent, 40), s)}]`; links++; continue; }
        if (c.matches(CONTROL) || isImage(c)) continue;
        const atomic = s.display !== "inline";
        if (atomic && clippedAway(c, c.getBoundingClientRect())) continue; // an inline-block slide scrolled out of its track
        if (atomic) out += " ";
        const before = out.length;
        walk(c.tagName === "SLOT" ? { childNodes: c.assignedNodes({ flatten: true }).length ? c.assignedNodes({ flatten: true }) : c.childNodes } : c);
        if (s.textTransform !== "none") out = out.slice(0, before) + cased(out.slice(before), s);
      }
    };
    walk(el);
    return { text: out.replace(/\s+/g, " ").trim(), links };
  };
  // A text node belongs to the nearest item or block-level ancestor.
  const ownerOf = (textNode) => {
    for (let n = up(textNode); n; n = up(n)) {
      if (n.nodeType !== 1) continue;
      if (itemOf.has(n)) return n;
      if (!isInline(cs(n))) return n;
    }
    return null;
  };

  const signature = (el) => `${el.tagName}.${[...el.classList].filter((c) => !/active|selected|current|open|first|last|odd|even|\d/.test(c)).sort().join(".")}|${[...el.children].slice(0, 6).map((c) => c.tagName).join(",")}`;
  const summaryOf = (el) => {
    const h = el.querySelector(HEADING) || (el.tagName !== "TR" && el.querySelector("a[href],button")) || el;
    return clip((h.innerText || h.textContent).replace(/\s*\n\s*/g, " / "), 28);
  };

  const visit = (node, depth) => {
    if (depth > 250) return;
    if (node.nodeType === 3) {
      if (!node.nodeValue.trim()) return;
      const owner = ownerOf(node);
      if (!owner || itemOf.has(owner)) return;
      const range = document.createRange();
      range.selectNodeContents(node);
      const r = range.getBoundingClientRect();
      if (!r.width && !r.height) return;
      if (tinyClip(owner, owner.getBoundingClientRect())) return;
      const { text, links } = inlineText(owner);
      if (!text.replace(/[\s/|]/g, "")) return;
      if (emojiOnly(text)) { const it = push("image", owner, { text }); if (it) it.flags.push("emoji icon"); return; }
      const it = push("text", owner, { text: clip(cased(text, cs(owner)), 160) });
      if (it && links) it.flags.push(`${links} inline link${links > 1 ? "s" : ""}`);
      return;
    }
    if (node.nodeType !== 1 && node.nodeType !== 11) return;
    const el = node;
    if (node.nodeType === 1) {
      const tag = el.tagName;
      if (/^(SCRIPT|STYLE|NOSCRIPT|HEAD|META|LINK)$/.test(tag)) return;
      if (tag === "TEMPLATE") { addHidden(el, "template"); return; }
      if (tag === "IFRAME" || tag === "FRAME") { coverage.iframes++; return; }
      const why = hiddenWhy(el);
      const r = el.getBoundingClientRect();
      // Laid out but transparent (reveal-on-scroll, a fade not yet run): listed with a flag, so the
      // structure is still there to judge.
      const fade = (why === "opacity 0" || (faded && why === "not rendered")) && r.width > 0 && r.height > 0;
      if (why && !fade) { addHidden(el, faded && !(r.width && r.height) ? "zero size" : why); return; }
      if (cs(el).display !== "contents" && tinyClip(el, r) && el.textContent.trim()) { addHidden(el, "visually hidden (screen readers only)"); return; }
      if (el.matches("[aria-live],[role=alert],[role=status],[role=log]") && !el.textContent.trim()) { addHidden(el, "live"); return; }
      const prevFaded = faded;
      if (fade) faded = true;
      const prevSection = section;
      // A band is a top-level container; a heading or paragraph straight under <body> is content, not a band.
      const isBand = up(el) === band && el.childElementCount > 0 && !el.matches(`${HEADING},${CONTROL},p,img,svg,video,canvas,table,ul,ol,dl,pre,blockquote,figure`);
      if (el !== document.body && (el.matches(LANDMARK) || isBand) && (r.width > 0 || r.height > 0)) section = openSection(el);
      const done = () => { section = prevSection; faded = prevFaded; };

      if (tag === "TR" && !el.querySelector("table")) {
        // A data row is one line, cells joined by |; the cells' own text is then skipped and controls inside
        // are still listed. Layout tables (a row holding a table) are walked like any other box.
        const cells = [...el.cells];
        const per = Math.max(20, Math.floor(150 / Math.max(cells.length, 1)));
        const text = cells.map((c) => clip((c.innerText || "").replace(/\s*\n\s*/g, " "), per)).join(" | ");
        if (text.replace(/[|\s]/g, "")) {
          const it = push("text", el, { text: clip(text, 170) });
          if (it && cells.every((c) => c.tagName === "TH")) it.flags.push("header row");
          for (const c of cells) if (it) itemOf.set(c, it);
        }
      }
      if (el.matches(HEADING)) {
        const lvl = el.getAttribute("aria-level") || (/^H(\d)$/.exec(tag) || [])[1] || "";
        const { text } = inlineText(el);
        const img = [...el.querySelectorAll("img[alt]")].map((i) => i.alt).join(" ");
        push("heading", el, { level: Number(lvl) || null, text: clip(cased(text || img || el.textContent, cs(el)), 100) });
        return done();
      }
      if (el.matches(CONTROL)) {
        const s = cs(el);
        // An inline link inside running text is part of that text block, not its own line.
        if (tag === "A" && isInline(s) && el.parentElement && [...el.parentElement.childNodes].some((c) => c.nodeType === 3 && c.nodeValue.trim())) return done();
        const [name, src] = labelText(el);
        const isField = el.matches("input,select,textarea,[role=textbox],[role=combobox],[role=searchbox],[contenteditable]");
        const visible = isField ? ([...(el.labels || [])].find((l) => l.offsetWidth || l.offsetHeight) ? clip([...el.labels].map((l) => { const c = l.cloneNode(true); c.querySelectorAll("input,select,textarea").forEach((x) => x.remove()); return c.textContent; }).join(" "), 60) : "") : clip(cased(textOf(el), s), 60);
        const data = { text: visible, label: visible };
        if (name && name !== visible) data.name = `${name} (${src})`;
        if (!name) data.name = "none";
        if (tag === "INPUT") { data.type = el.type; if (el.value && !/^(submit|button|reset|checkbox|radio)$/.test(el.type)) data.value = clip(el.type === "password" ? "•••" : el.value, 40); }
        if (el.placeholder) data.placeholder = clip(el.placeholder, 40);
        if (tag === "SELECT") data.value = `${clip(el.selectedOptions[0] ? el.selectedOptions[0].textContent : "", 30)} (${el.options.length} options)`;
        if (tag === "A") data.href = clip((el.getAttribute("href") || "").replace(/^https?:\/\/[^/]+/, ""), 30);
        const it = push("control", el, data);
        if (!it) return done();
        if (el.required || el.getAttribute("aria-required") === "true") it.flags.push("required");
        if (el.disabled || el.getAttribute("aria-disabled") === "true") it.flags.push("disabled");
        if (el.checked || el.getAttribute("aria-checked") === "true" || el.getAttribute("aria-selected") === "true" || el.getAttribute("aria-pressed") === "true") it.flags.push("on");
        if (el.getAttribute("aria-expanded")) it.flags.push(`expanded=${el.getAttribute("aria-expanded")}`);
        const icon = el.querySelector("svg,img,i[class]");
        if (icon) { const ir = icon.getBoundingClientRect(); if (ir.width) it.flags.push(`icon ${Math.round(ir.width)}x${Math.round(ir.height)}`); }
        if (emojiOnly(visible)) it.flags.push("emoji icon");
        // A control that wraps a whole card (heading, paragraphs) is listed, and its content too.
        if (el.querySelector(`${HEADING},p,img`) && visible.length > 60) {
          it.text = it.label = clip(visible, 40);
          it.flags.push("wraps content");
        } else return done();
      } else if (isImage(el)) {
        const r2 = el.getBoundingClientRect();
        const data = { text: "" };
        if (tag === "IMG" || tag === "INPUT") {
          data.alt = el.hasAttribute("alt") ? clip(el.getAttribute("alt"), 80) : null;
          data.src = clip(((el.currentSrc || el.src || "").startsWith("data:") ? "data:" : (el.currentSrc || el.src || "").split(/[?#]/)[0].split("/").pop()), 40);
        } else if (tag.toLowerCase() === "svg" || el.getAttribute("role") === "img") {
          const [n] = labelText(el);
          data.alt = n || (el.querySelector("title") ? clip(el.querySelector("title").textContent, 60) : null);
        } else if (tag !== "VIDEO" && tag !== "CANVAS") data.alt = null, data.bgImage = true;
        const it = push("image", el, data);
        if (it && r2.width) {
          if (tag === "VIDEO") it.flags.push(`${el.autoplay ? "autoplay " : ""}${el.controls ? "controls" : "no controls"}`);
          if (data.bgImage) it.flags.push("css background image");
        }
        if (!data.bgImage) return done();
      }

      // Children, with repeated siblings collapsed.
      const kids = el.shadowRoot ? (coverage.shadowRoots++, [...el.shadowRoot.childNodes]) : tag === "SLOT" ? (el.assignedNodes({ flatten: true }).length ? el.assignedNodes({ flatten: true }) : [...el.childNodes]) : [...el.childNodes];
      const sigs = new Map();
      // Cells are never grouped (a row is the unit), nor form fields: every field's label and placeholder matters.
      for (const k of kids) if (k.nodeType === 1 && !/^(TD|TH|INPUT|SELECT|TEXTAREA)$/.test(k.tagName) && !k.hidden && cs(k).display !== "none") { const sg = signature(k); (sigs.get(sg) || sigs.set(sg, []).get(sg)).push(k); }
      const groupOf = new Map();
      for (const [, members] of sigs) if (members.length >= 3 && !/^(inline|contents)$/.test(cs(members[0]).display) && members.some((m) => m.textContent.trim() || m.matches(CONTROL) || m.querySelector("img,svg"))) {
        const g = { id: `G${groups.length + 1}`, count: members.length, tag: describeEl(members[0]), selector: selectorOf(members[0]), members, more: members.slice(GROUP_SHOWN).slice(0, 8).map(summaryOf).filter(Boolean) };
        const m0 = members[0], s0 = cs(m0), r0 = m0.getBoundingClientRect();
        const deco = [];
        if (parseFloat(s0.borderTopLeftRadius)) deco.push(`r${Math.round(parseFloat(s0.borderTopLeftRadius))}`);
        if (parseFloat(s0.borderTopWidth)) deco.push(`border ${Math.round(parseFloat(s0.borderTopWidth))}px ${hex(parseColor(s0.borderTopColor) || { r: 0, g: 0, b: 0, a: 1 })}`);
        if (s0.boxShadow !== "none") deco.push("shadow");
        const c = parseColor(s0.backgroundColor);
        if (c && c.a > 0 || s0.backgroundImage !== "none") deco.push(`bg ${bgOf(m0).bg}`);
        g.size = `${Math.round(r0.width)}x${Math.round(r0.height)}`;
        g.deco = deco;
        groups.push(g);
        members.forEach((m, i) => groupOf.set(m, [g, i]));
      }
      for (const k of kids) {
        const gi = groupOf.get(k);
        if (gi && gi[1] >= GROUP_SHOWN) continue;
        if (gi && gi[1] === 0) { gi[0].at = entries.length; entries.push({ type: "group", g: gi[0], section }); }
        visit(k, depth + 1);
        if (gi && gi[1] === GROUP_SHOWN - 1) {
          // Members that showed nothing (decorative spans, spacers) leave no group lines behind.
          if (entries.slice(gi[0].at + 1).some((e) => e.type === "item")) entries.push({ type: "more", g: gi[0], section });
          else { entries[gi[0].at].dead = true; groups.splice(groups.indexOf(gi[0]), 1); } // marked, not spliced: other groups hold indexes
        }
      }
      return done();
    }
    for (const k of node.childNodes) visit(k, depth + 1); // a document fragment
  };
  visit(document.body, 0);
  // A text box that lies at least 30% on a picture that is not its ancestor (a hero photo positioned
  // behind it) does not sit on the colour its ancestors paint, so the background is marked as uncertain.
  const pictures = items.filter((it) => it.kind === "image" && !it.flags.includes("emoji icon") && it.box[2] * it.box[3] > 4000);
  for (const it of items) {
    if (it.kind === "image" || !it.plainBg) continue;
    const [x, y, w, h] = it.box, el = elOf.get(it);
    const p = pictures.find((im) => {
      const [a, b, c, d] = im.box, pe = elOf.get(im);
      const ix = Math.max(0, Math.min(x + w, a + c) - Math.max(x, a)), iy = Math.max(0, Math.min(y + h, b + d) - Math.max(y, b));
      return ix * iy >= 0.3 * w * h && !pe.contains(el) && !el.contains(pe);
    });
    if (p) { it.bg += ` overlapping ${p.ref}`; it.plainBg = false; }
  }

  // ---- meta and fold ----
  const metaContent = (n) => { const m = document.querySelector(`meta[name="${n}" i]`); return m ? clip(m.getAttribute("content") || "", 160) : null; };
  const famChars = {};
  for (const it of items) if (it.kind === "text" || it.kind === "heading") { const f = it.family || bodyFamily; famChars[f] = (famChars[f] || 0) + it.text.length; }
  const totalChars = Object.values(famChars).reduce((a, b) => a + b, 0) || 1;
  const meta = {
    title: clip(document.title, 100), lang: document.documentElement.lang || null, description: metaContent("description"), viewport: metaContent("viewport"),
    themeColor: metaContent("theme-color"), colorScheme: cs(document.documentElement).colorScheme,
    url: clip(location.href.replace(/[?#].*$/, ""), 100), size: `${innerWidth}x${innerHeight}`,
    page: `${document.documentElement.scrollWidth}x${document.documentElement.scrollHeight}`,
    body: `${font(cs(document.body))} ${clip(bodyFamily, 30)} ${hex(parseColor(cs(document.body).color))} on ${bgOf(document.body).bg}`,
    families: Object.entries(famChars).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([f, n]) => `${clip(f, 30)} ${Math.round((100 * n) / totalChars)}%`),
    counts: { ...counters, groups: groups.length, collapsed: groups.reduce((n, g) => n + g.count - GROUP_SHOWN, 0) },
    coverage,
  };
  const fold = { viewport: meta.size, above: items.filter((it) => it.box[1] < innerHeight && it.box[1] + it.box[3] > 0).map((it) => it.ref) };

  // ---- text ----
  const at = (b) => `@${b[0]},${b[1]} ${b[2]}x${b[3]}`;
  const flagText = (f) => (f.length ? " " + f.join(", ") : "");
  const line = (it) => {
    // A role painted on a generic element shows both (button<div>): a blind model has to see the div.
    const generic = it.role && /^(div|span|li|td|p|a|img|i|section|article)$/.test(it.tag);
    const head = `${it.ref} ${it.kind === "heading" ? `h${it.level || "?"}${it.tag[0] === "h" ? "" : `<${it.tag}>`}` : it.role ? (generic ? `${it.role}<${it.tag}>` : it.role) : it.type ? `${it.tag}[${it.type}]` : it.tag}`;
    if (it.kind === "image") {
      const alt = it.flags.includes("emoji icon") ? q(it.text) : it.alt === null || it.alt === undefined ? "no alt" : it.alt === "" ? 'alt=""' : `alt=${q(it.alt)}`;
      return `${head} ${alt}${it.src ? ` src=${it.src}` : ""} ${it.flags.includes("emoji icon") ? it.font + " " : ""}${at(it.box)}${flagText(it.flags.filter((f) => f !== "emoji icon" && f !== "emoji"))}`;
    }
    const field = it.kind === "control" && /^(input|select|textarea)$/.test(it.tag);
    const parts = [head, field ? `label=${it.label ? q(it.label) : "none"}` : it.kind === "control" && !it.label ? "(no text)" : q(it.text)];
    if (it.kind === "control") {
      if (it.name) parts.push(`name=${q(it.name)}`);
      if (it.placeholder) parts.push(`placeholder=${q(it.placeholder)}`);
      if (it.value) parts.push(`value=${q(it.value)}`);
      if (it.href) parts.push(`→${it.href}`);
    }
    if (it.text || field) parts.push(`${it.font}${it.family ? " " + it.family : ""}`, `${it.color} on ${it.bg}`);
    parts.push(at(it.box));
    if (it.align && it.kind !== "control") parts.push(it.align); // buttons centre by default
    return parts.join(" ") + flagText(it.flags);
  };
  // Runs of entries in one section, ordered by where the run starts on the page.
  const runs = [];
  for (const e of entries) {
    const last = runs[runs.length - 1];
    if (last && last.section === e.section) last.entries.push(e); else runs.push({ section: e.section, entries: [e] });
  }
  // DOM order, except that fixed and sticky sections (often last in the DOM) move to where they show.
  const pinned = (r) => r.section && (r.section.flags.includes("fixed") || r.section.flags.includes("sticky"));
  const topOf = (r) => { const e = r.entries.find((x) => x.type === "item"); return e ? e.it.box[1] : Infinity; };
  const ordered = runs.filter((r) => !pinned(r));
  for (const r of runs.filter(pinned)) {
    const i = ordered.findIndex((o) => topOf(o) > topOf(r));
    ordered.splice(i < 0 ? ordered.length : i, 0, r);
  }
  const head = [
    `# ${q(meta.title)} lang=${meta.lang || "none"} viewport=${meta.viewport ? q(meta.viewport) : "none"}`,
    `description=${meta.description ? q(meta.description) : "none"}${meta.themeColor ? ` theme-color=${meta.themeColor}` : ""} color-scheme=${meta.colorScheme}`,
    `window ${meta.size}, page ${meta.page}; body ${meta.body}; families ${meta.families.join(", ") || "none"}`,
    `refs: H heading, T text, B control, I image, X hidden; colours are text on effective background; @x,y wxh in page px`,
  ];
  const body = [];
  const seenSec = new Set();
  let folded = false;
  for (const r of ordered) {
    const s = r.section;
    if (s) {
      const path = [];
      for (let n = up(s.el); n; n = up(n)) if (sectionOf.has(n)) path.unshift(sectionOf.get(n).tag.split(/[.#]/)[0]);
      body.push(`## ${seenSec.has(s) ? "(cont.) " : ""}${path.length ? path.join(" > ") + " > " : ""}${s.tag}${s.role ? `[${s.role}]` : ""}${s.name ? " " + q(s.name) : ""} ${at(s.box)}${s.bg ? ` bg ${s.bg}` : ""}${flagText(s.flags)}`);
      seenSec.add(s);
    }
    for (const e of r.entries) {
      if (e.dead) continue;
      if (e.type === "group") body.push(`[${e.g.count}x ${e.g.tag} ${e.g.size}${e.g.deco.length ? " " + e.g.deco.join(" ") : ""}; first ${GROUP_SHOWN}:]`);
      else if (e.type === "more") body.push(`[+${e.g.count - GROUP_SHOWN} like it${e.g.more.length ? ": " + e.g.more.map(q).join(", ") : ""}]`);
      else {
        if (!folded && e.it.box[1] >= innerHeight) { body.push(`-- fold: window bottom at ${innerHeight}px --`); folded = true; }
        body.push(line(e.it));
      }
    }
  }
  const tail = [];
  if (hidden.length) {
    tail.push(`## hidden now (shown later or to screen readers only)`);
    for (const h of hidden) tail.push(`${h.ref} ${h.why}${h.count ? ` x${h.count}` : ""}${h.text ? " " + q(h.text) : ""}`);
    if (hidden.overflow) tail.push(`[+${hidden.overflow} more hidden strings]`);
  }
  const ranges = (refs) => {
    const out = [];
    for (const r of refs) {
      const [, k, n] = /^([A-Z])(\d+)$/.exec(r), last = out[out.length - 1];
      if (last && last.k === k && +n === last.b + 1) last.b = +n; else out.push({ k, a: +n, b: +n });
    }
    return out.map((x) => (x.a === x.b ? `${x.k}${x.a}` : `${x.k}${x.a}-${x.k}${x.b}`)).join(" ");
  };
  tail.push(`above the fold (${meta.size}): ${ranges(fold.above) || "nothing"}`);
  if (coverage.iframes || coverage.itemsCapped) tail.push(`not read: ${coverage.iframes} iframes${coverage.itemsCapped ? `; items capped at ${ITEM_CAP}` : ""}`);
  // Token estimate: about 3.5 characters per token for this mix of words, numbers and hex.
  const tok = (ls) => Math.ceil(ls.join("\n").length / 3.5);
  let shownBody = body;
  if (tok([...head, ...body, ...tail]) > MAX_TOKENS) {
    const budget = MAX_TOKENS - tok([...head, ...tail]) - 20;
    shownBody = [];
    for (const l of body) { if (tok([...shownBody, l]) > budget) break; shownBody.push(l); }
    const rest = body.slice(shownBody.length).filter((l) => /^[HTBI]\d/.test(l));
    const by = {};
    for (const l of rest) by[l[0]] = (by[l[0]] || 0) + 1;
    shownBody.push(`[${rest.length} more not shown: ${Object.entries(by).map(([k, v]) => `${v} ${k}`).join(", ")}; ask for a section by selector]`);
  }
  const text = [...head, ...shownBody, ...tail].join("\n");
  for (const s of sections) delete s.el;
  for (const g of groups) delete g.members;
  return { meta, sections, items, groups, hidden: [...hidden], fold, text };
}
