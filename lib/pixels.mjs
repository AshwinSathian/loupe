// Contrast from what the browser painted, for the cases the DOM model in scripts/measure.js cannot
// vouch for: gradients and images behind text, positioned or pseudo-element layers, text-shadow,
// text moved outside its background. Each text box is screenshotted twice, as it is and with its
// text made transparent; the pixels that differ are the glyphs, and the second picture holds the
// real background under them. Screenshots are PNGs decoded here with node:zlib (no dependency).
import { inflateSync } from "node:zlib";

// 8-bit RGB or RGBA, non-interlaced: what Chromium, Firefox and WebKit return for page.screenshot.
export function decodePng(buf) {
  let width, height, depth, type, interlace;
  const idat = [];
  for (let i = 8; i < buf.length; ) {
    const len = buf.readUInt32BE(i), kind = buf.toString("latin1", i + 4, i + 8);
    if (kind === "IHDR") { width = buf.readUInt32BE(i + 8); height = buf.readUInt32BE(i + 12); depth = buf[i + 16]; type = buf[i + 17]; interlace = buf[i + 20]; }
    else if (kind === "IDAT") idat.push(buf.subarray(i + 8, i + 8 + len));
    else if (kind === "IEND") break;
    i += 12 + len;
  }
  if (depth !== 8 || (type !== 2 && type !== 6) || interlace) throw new Error(`unsupported PNG (depth ${depth}, colour type ${type}, interlace ${interlace})`);
  const bpp = type === 6 ? 4 : 3, stride = width * bpp;
  const raw = inflateSync(Buffer.concat(idat));
  const px = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const f = raw[y * (stride + 1)], src = y * (stride + 1) + 1, row = y * stride, prev = row - stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= bpp ? px[row + x - bpp] : 0, b = y ? px[prev + x] : 0, c = x >= bpp && y ? px[prev + x - bpp] : 0;
      let v = raw[src + x];
      if (f === 1) v += a;
      else if (f === 2) v += b;
      else if (f === 3) v += (a + b) >> 1;
      else if (f === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
      px[row + x] = v & 255;
    }
  }
  if (bpp === 4) return { width, height, data: px };
  const data = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < px.length; i += 3, j += 4) { data[j] = px[i]; data[j + 1] = px[i + 1]; data[j + 2] = px[i + 2]; data[j + 3] = 255; }
  return { width, height, data };
}

const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const ratio = (l1, l2) => (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
const hex = (r, g, b) => "#" + [r, g, b].map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
// A channel difference of 3 or more: PNG is lossless, so anything above rounding is a painted change.
const differs = (a, b, i) => Math.abs(a[i] - b[i]) >= 3 || Math.abs(a[i + 1] - b[i + 1]) >= 3 || Math.abs(a[i + 2] - b[i + 2]) >= 3;

// Text contrast from two screenshots of the same box. fg is the computed text colour {r,g,b} and
// alpha its alpha times the opacity of the element and its ancestors: the glyph colour is fg at that
// alpha over each background pixel. Every glyph pixel gets its own ratio, and the result is the 10th
// percentile: one stray pixel (a neighbouring icon, sub-pixel noise) cannot fail the text and the
// single best pixel cannot pass it, but a gradient or image that leaves a tenth of the text under the
// threshold does fail. Returns null when no glyph pixel differs (the text is covered or invisible).
export function textContrast(asIs, noText, fg, alpha) {
  const a = asIs.data, b = noText.data, found = [];
  for (let i = 0; i < a.length; i += 4) {
    if (!differs(a, b, i)) continue;
    const r = fg.r * alpha + b[i] * (1 - alpha), g = fg.g * alpha + b[i + 1] * (1 - alpha), bl = fg.b * alpha + b[i + 2] * (1 - alpha);
    found.push([ratio(lum(r, g, bl), lum(b[i], b[i + 1], b[i + 2])), i]);
  }
  if (!found.length) return null;
  found.sort((x, y) => x[0] - y[0]);
  const [value, i] = found[Math.floor(found.length * 0.1)];
  return { ratio: value, bg: hex(b[i], b[i + 1], b[i + 2]), glyphPixels: found.length };
}

// Focus indicator: the change between the focused and the blurred picture of the same box. The value
// is the median ratio over the strongest pixels, as many as a 1 px outline around the control would
// cover: anti-aliased ring edges do not pull it down, one stray pixel cannot push it up. 0 changed
// pixels gives 1 (nothing changed). WCAG 1.4.11 and 2.4.13 both ask for 3:1 between the states.
export function ringContrast(focused, blurred, perimeter) {
  const a = focused.data, b = blurred.data, ratios = [];
  for (let i = 0; i < a.length; i += 4)
    if (differs(a, b, i)) ratios.push(ratio(lum(a[i], a[i + 1], a[i + 2]), lum(b[i], b[i + 1], b[i + 2])));
  if (!ratios.length) return { ratio: 1, changed: 0 };
  ratios.sort((x, y) => y - x);
  const top = Math.max(1, Math.min(ratios.length, Math.round(perimeter)));
  return { ratio: Math.round(ratios[Math.floor(top / 2)] * 100) / 100, changed: ratios.length };
}

// Reasons in measure.js rows that pixels can settle. Filters, blend modes, transparent or gradient
// text and unparsed colours stay unmeasurable: the glyph colour itself is unknown there.
const SETTLE = new Set(["background image", "overlapping layer", "text-shadow", "pseudo-element layer", "inset shadow", "outside its background"]);

// In-page step: find the row's text box, bring it into view, and return its clip in viewport pixels;
// or hide or show its text with an adopted sheet (no DOM mutation for the page's observers to see).
function inPage({ selector, node, hide }) {
  const parts = selector.split(" >>> ");
  let root = document, el = null;
  for (const p of parts) { el = root ? root.querySelector(p) : null; root = el && el.shadowRoot; }
  if (!el) return null;
  const host = el.getRootNode();
  if (hide !== undefined) {
    const last = parts[parts.length - 1];
    if (hide) {
      const sh = new CSSStyleSheet();
      sh.replaceSync(`${last}{color:transparent!important;-webkit-text-fill-color:transparent!important;fill:transparent!important;transition:none!important}`);
      sh.loupe = true;
      host.adoptedStyleSheets = [...host.adoptedStyleSheets, sh];
    } else host.adoptedStyleSheets = host.adoptedStyleSheets.filter((s) => !s.loupe);
    return true;
  }
  const box = () => {
    const t = el.childNodes[node];
    if (!t || t.nodeType !== 3) return el.getBoundingClientRect();
    const r = document.createRange();
    r.selectNodeContents(t);
    return r.getBoundingClientRect();
  };
  let r = box();
  // "instant": with scroll-behavior:smooth the page would still be moving during the screenshots.
  if (r.top < 0 || r.left < 0 || r.bottom > innerHeight || r.right > innerWidth) { el.scrollIntoView({ block: "center", inline: "center", behavior: "instant" }); r = box(); }
  const x = Math.max(0, Math.floor(r.left)), y = Math.max(0, Math.floor(r.top));
  const w = Math.min(innerWidth, Math.ceil(r.right)) - x, h = Math.min(innerHeight, Math.ceil(r.bottom)) - y;
  return w >= 1 && h >= 1 ? { x, y, width: w, height: h } : null;
}

// Settles the rows of one measure.js result in place, in the state the runner left the page in (its
// viewport, colour scheme and held animations). budget = { left } is shared by every call for a page;
// rows past it are counted in result.pixelsSkipped. Each row checked costs two small screenshots.
export async function settleContrast(page, ev, result, budget, rows = result.contrast) {
  const todo = rows.filter((r) => r.node >= 0 && r.fgHex && (SETTLE.has(r.reason) || (r.status === "fail" && !r.solid)));
  if (!todo.length) return;
  const scroll = await ev(() => [scrollX, scrollY]);
  try {
    for (const row of todo) {
      if (budget.left <= 0) { result.pixelsSkipped = (result.pixelsSkipped || 0) + 1; continue; }
      budget.left--;
      const clip = await ev(inPage, { selector: row.selector, node: row.node });
      if (!clip) continue;
      const shot = () => page.screenshot({ clip }).then(decodePng);
      const asIs = await shot();
      await ev(inPage, { selector: row.selector, node: row.node, hide: true });
      let noText;
      try { noText = await shot(); } finally { await ev(inPage, { selector: row.selector, node: row.node, hide: false }); }
      const fg = { r: parseInt(row.fgHex.slice(1, 3), 16), g: parseInt(row.fgHex.slice(3, 5), 16), b: parseInt(row.fgHex.slice(5, 7), 16) };
      const got = textContrast(asIs, noText, fg, row.alpha);
      if (!got) continue;
      const need = row.large ? 3 : 4.5;
      Object.assign(row, { bg: got.bg, ratio: Math.floor(got.ratio * 100) / 100, pass: got.ratio >= need, status: got.ratio >= need ? "ok" : "fail", measured: "pixels" });
    }
  } finally {
    await ev(([x, y]) => scrollTo({ left: x, top: y, behavior: "instant" }), scroll);
  }
}
