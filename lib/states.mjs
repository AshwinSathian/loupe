// State driving (docs/plans/loupe-3.1/PLAN.md WP2, D2, D3): after measuring, activate the page's controls
// in a fresh browser context and record what each one shows (toast, dialog, error, loading state), where
// focus goes and what it tries to send. Nothing here changes what measuring recorded.
// Safety: every request that is not GET or HEAD is aborted and recorded, and so is any top-level navigation
// to another origin; while a control with a destructive name is tried, every fetch, XHR and document request
// is held back too, and sign out, log out and payment names are never clicked; WebSockets are closed before they connect and service workers are blocked, so no request
// goes around the route; links with a real href are never clicked; new windows are closed; downloads refused.
// Not covered: a control whose handler sends a GET that changes server data still does so. Cross-origin GET
// subresources (fonts, scripts from a CDN) load as usual. With a signed-in storage state, driving is off unless
// asked for (D3), because such GETs would then act on a real account.
// Page strings come back raw: review.mjs clips them and prints them inside <page-data> only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { watchNetwork, quiet, SKILL_DIR } from "./runner.mjs";
import { clean, pageStr } from "./findings.mjs";

const MAX_CONTROLS = 12, MAX_FORMS = 3, CAP_MS = 20000, BUDGET_MS = 60000, SETTLE_MS = 1500, WATCH_MS = 5000;
// Clicked controls: buttons, links with no real destination, summaries. Submit buttons are driven as forms.
const CANDIDATES = "button, [role=button], summary, a:not([href]), a[href='#'], a[href=''], a[href^='javascript:'], input[type=button]";
const DESTRUCTIVE = /\b(delete|remove|destroy|erase|discard|reset|clear all|log ?out|sign ?out|unsubscribe|deactivate|close account|pay|purchase|buy|checkout|place order)\b/i;
// Never clicked, even on a dev page: ending the session or moving money. Other destructive names are
// clicked with every fetch, XHR and page navigation held back (C), so what a delete does on screen
// (confirmation, undo, what disappears, where focus goes) can be seen.
const NEVER = /\b(log ?out|sign ?out|pay|purchase|buy|send money|checkout|place order)\b/i;
const MAX_DESTRUCTIVE = 4;
// The engine's own contrast routine (scripts/measure.js, its `within` form), for text an action reveals and
// for controls at rest. Read once.
let MEASURE;
const measureSource = () => (MEASURE ||= readFileSync(join(SKILL_DIR, "scripts", "measure.js"), "utf8"));

export const isLoopback = (url) => {
  try { const h = new URL(url).hostname; return h === "localhost" || h.endsWith(".localhost") || /^127\./.test(h) || h === "[::1]"; } catch { return false; }
};

// Runs in the page from document start (main world: page scripts could lie to it, but what it returns is
// page data either way). One global, __loupeStates.
const RECORDER = () => {
  if (window.__loupeStates) return;
  const selOf = (el) => {
    const parts = [];
    for (let n = el; n && n.nodeType === 1 && parts.length < 16; n = n.parentElement) {
      if (n.id && document.querySelectorAll(`#${CSS.escape(n.id)}`).length === 1) { parts.unshift(`#${CSS.escape(n.id)}`); break; }
      const tag = n.tagName.toLowerCase(), same = n.parentElement ? [...n.parentElement.children].filter((c) => c.tagName === n.tagName) : [n];
      parts.unshift(same.length > 1 ? `${tag}:nth-of-type(${same.indexOf(n) + 1})` : tag);
      try { if (document.querySelectorAll(parts.join(" > ")).length === 1) break; } catch { break; }
    }
    return parts.join(" > ");
  };
  const flat = (s, n = 120) => String(s || "").replace(/\s+/g, " ").trim().slice(0, n);
  const nameOf = (el) => flat(el.getAttribute("aria-label") || el.innerText || el.textContent || el.getAttribute("title") || el.value || "");
  const ownText = (el) => flat([...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.data).join(" "), 80);
  const LIVE = "[aria-live]:not([aria-live=off]), [role=status], [role=alert], [role=log], output";
  const describe = (el, box) => {
    const r = box || el.getBoundingClientRect(), live = el.closest(LIVE), s = el.isConnected ? getComputedStyle(el) : null;
    return { sel: selOf(el), role: el.getAttribute("role") || el.tagName.toLowerCase(), text: nameOf(el), box: [r.x, r.y, r.width, r.height].map(Math.round),
      live: live ? live.getAttribute("aria-live") || live.getAttribute("role") || "output" : null, hidden: !!el.closest("[aria-hidden=true]"), busy: !!el.closest("[aria-busy=true]"),
      fixed: !!s && /fixed|sticky/.test(s.position), dialog: el.matches("dialog, [role=dialog], [role=alertdialog], [aria-modal=true]") || !!el.querySelector("dialog[open], [role=dialog], [role=alertdialog]"),
      progress: el.matches("progress, [role=progressbar]") || !!el.querySelector("progress, [role=progressbar]"),
      controls: el.querySelectorAll("button, a[href], input, select, textarea, [role=button]").length };
  };
  // Every rendered element with its own text and box, top down; a faded or hidden ancestor hides its subtree.
  const visible = () => {
    const out = new Map(); let n = 0;
    const visit = (el, faded) => {
      if (++n > 6000) return;
      const s = getComputedStyle(el);
      if (s.display === "none") return;
      const f = faded || +s.opacity < 0.05;
      if (!f && s.visibility !== "hidden") { const r = el.getBoundingClientRect(); if (r.width >= 2 && r.height >= 2) out.set(el, { text: ownText(el), box: r }); }
      for (const c of el.children) visit(c, f);
    };
    if (document.body) visit(document.body, false);
    return out;
  };
  const shownNow = (el) => {
    if (!el.isConnected) return false;
    for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === "none" || s.visibility === "hidden" || +s.opacity < 0.05) return false; }
    const r = el.getBoundingClientRect(); return r.width >= 2 && r.height >= 2;
  };
  // Only the outermost of a set: a toast and its text node are one thing that appeared.
  const outermost = (els) => { const set = new Set(els); return els.filter((e) => { for (let p = e.parentElement; p; p = p.parentElement) if (set.has(p)) return false; return true; }); };
  const meaningful = (d) => d.text || d.box[2] * d.box[3] >= 400 || d.dialog || d.progress;
  // Load: what was on screen at DOMContentLoaded or load and gone once the page settled (skeletons, spinners).
  const seen = new Map(), removed = new Map(), t0 = performance.now();
  const snapLoad = () => { for (const [el, v] of visible()) if (!seen.has(el)) seen.set(el, { ...v, t: performance.now() - t0 }); };
  new MutationObserver((recs) => {
    for (const r of recs) for (const n of r.removedNodes) if (n.nodeType === 1 && seen.has(n) && !removed.has(n))
      removed.set(n, { t: performance.now() - t0, parent: r.target.nodeType === 1 ? r.target : null });
  }).observe(document, { childList: true, subtree: true });
  document.addEventListener("DOMContentLoaded", snapLoad);
  addEventListener("load", snapLoad);
  let filledEls = [], invalids = [];
  // The browser's validation messages of the submit since the last mark, as the browser raised them: read later,
  // a field a handler emptied after a good submit would look invalid.
  document.addEventListener("invalid", (e) => invalids.push({ el: e.target, message: e.target.validationMessage }), true);
  let before = null, shown = [], overlayEl = null, ctrl = null, ctrlSnap = null;
  const snapOf = (el) => {
    if (!el.isConnected) return null;
    const kin = el.parentElement ? [...el.parentElement.children].filter((c) => c.tagName === el.tagName).slice(0, 12) : [el];
    return new Map(kin.map((n) => { const s = getComputedStyle(n);
      return [n, { cls: n.className && typeof n.className === "string" ? n.className : "", style: n.getAttribute("style") || "", color: s.color, bg: s.backgroundColor, border: s.borderColor,
        state: ["aria-pressed", "aria-selected", "aria-checked", "aria-current", "aria-expanded"].map((k) => n.getAttribute(k)).join("|") + "|" + nameOf(n) }]; }));
  };
  window.__loupeStates = {
    candidates: (sel, destructive) => [...document.querySelectorAll(sel)].map((el, i) => ({ el, i }))
      .filter(({ el }) => !el.disabled && el.getAttribute("aria-disabled") !== "true" && shownNow(el) && !(el.tagName === "BUTTON" && el.form && el.type === "submit"))
      .map(({ el, i }) => ({ i, sel: selOf(el), name: nameOf(el), role: el.getAttribute("role") || el.tagName.toLowerCase(), destructive: new RegExp(destructive, "i").test(nameOf(el)),
        id: el.id, cls: typeof el.className === "string" ? el.className : "", onclick: el.getAttribute("onclick") || "",
        // Same position in sibling list rows (each row's Edit) is one kind, whatever the row's text.
        row: (() => { const row = el.closest("li, tr, [role=row], [role=listitem]"); return row && row.parentElement ? `${selOf(row.parentElement)}|${[...row.querySelectorAll(sel)].indexOf(el)}` : ""; })() })),
    loadGone: () => {
      const now = visible(), gone = outermost([...seen.keys()].filter((el) => !now.has(el)));
      return gone.map((el) => {
        const v = seen.get(el), rm = removed.get(el);
        const d = describe(el, v.box);
        if (!el.isConnected && rm?.parent) { d.sel = el.id ? `#${CSS.escape(el.id)}` : `${selOf(rm.parent)} > ${el.tagName.toLowerCase()}`; const live = rm.parent.closest(LIVE); if (live) d.live = live.getAttribute("aria-live") || live.getAttribute("role"); d.hidden ||= !!rm.parent.closest("[aria-hidden=true]"); }
        return { ...d, from: Math.round(v.t), stayed: rm ? Math.round(rm.t - v.t) : null, removed: !!rm };
      }).filter(meaningful).slice(0, 3);
    },
    mark: () => { before = visible(); shown = []; invalids = []; },
    diff: () => {
      if (!before) return null;
      const after = visible(), newEls = [...after.keys()].filter((el) => !before.has(el)), oldEls = [...before.keys()].filter((el) => !after.has(el));
      // By content, not node identity: a new node equal in role and text to one that went (a list re-rendered) is
      // the same thing, and neither counts as shown or removed. A container that only holds such nodes counts neither.
      const sig = (el) => `${el.getAttribute("role") || el.tagName}|${flat(el.textContent, 300)}`, pool = new Map(), paired = new Set(), holds = new Set();
      for (const el of oldEls) { const k = sig(el); pool.set(k, [...(pool.get(k) || []), el]); }
      for (const el of newEls) { const m = pool.get(sig(el)); if (m?.length) { paired.add(el); paired.add(m.pop()); } }
      for (const el of paired) for (let p = el.parentElement; p && !holds.has(p); p = p.parentElement) holds.add(p);
      const keep = (el) => !paired.has(el) && (!holds.has(el) || !!ownText(el));
      const add = outermost(newEls.filter(keep));
      shown = add.map((el) => [el, describe(el, after.get(el).box)]).filter(([, d]) => meaningful(d)).slice(0, 4);
      const inShown = (el) => shown.some(([s]) => s.contains(el));
      const changed = [...after].filter(([el, v]) => before.has(el) && before.get(el).text !== v.text && !inShown(el)).slice(0, 3).map(([el, v]) => ({ sel: selOf(el), from: before.get(el).text, to: v.text }));
      const a = document.activeElement, goneEls = outermost(oldEls.filter(keep));
      const undo = newEls.some((el) => !paired.has(el) && el.matches("button, a, [role=button]") && /\b(undo|restore)\b/i.test(nameOf(el)));
      return { shown: shown.map(([, d]) => d), gone: goneEls.length, removed: goneEls.map((el) => nameOf(el)).filter(Boolean).slice(0, 3), undo, changed, rebuilt: paired.size > 0,
        focus: !a || a === document.body || a === document.documentElement ? "body" : { sel: selOf(a), name: nameOf(a), role: a.getAttribute("role") || a.tagName.toLowerCase() } };
    },
    alive: () => shown.map(([el]) => shownNow(el)),
    // D1: a dialog, popover or menu among what appeared: is focus inside it? Then, after Escape, is it gone?
    overlay: () => {
      const OV = "dialog, [role=dialog], [role=alertdialog], [aria-modal=true], [role=menu], [role=listbox], [popover]";
      for (const [el] of shown) {
        const o = el.matches(OV) ? el : el.querySelector(OV);
        if (!o || !shownNow(o)) continue;
        overlayEl = o;
        return { sel: selOf(o), kind: o.matches("[role=menu], [role=listbox]") ? "menu" : o.matches("[popover]") ? "popover" : "dialog", inside: o.contains(document.activeElement) };
      }
      return null;
    },
    escaped: () => { const a = document.activeElement; return { closed: !overlayEl || !shownNow(overlayEl), focus: !a || a === document.body ? "body" : { sel: selOf(a), name: nameOf(a), role: a.getAttribute("role") || a.tagName.toLowerCase() } }; },
    // D3: the activated control and its siblings of the same kind, before the action: class, inline style,
    // colours, the aria state attributes and text.
    markControl: (el) => { ctrl = el; ctrlSnap = snapOf(el); },
    styleOnly: () => {
      if (!ctrl || !ctrlSnap) return null;
      const now = snapOf(ctrl);
      if (!now || now.size !== ctrlSnap.size) return null;
      let hit = null;
      // The control itself first, then its siblings.
      for (const [el, a] of [[ctrl, ctrlSnap.get(ctrl)], ...[...ctrlSnap].filter(([e]) => e !== ctrl)]) {
        const b = now.get(el);
        if (!a || !b || a.state !== b.state) return null;
        // Before and after name every value that changed (a border-only change names the border), so they never read the same.
        const say = (x, y) => `${x.color} on ${x.bg}${x.border !== y.border ? `, border ${x.border}` : ""}`;
        if (!hit && (a.cls !== b.cls || a.style !== b.style) && say(a, b) !== say(b, a)) hit = { sel: selOf(el), self: el === ctrl, from: say(a, b), to: say(b, a) };
      }
      return hit;
    },
    // D5: some seconds after a request was blocked: is the control still disabled or busy, and is there a retry?
    stuck: () => ({ stuck: !!ctrl && ctrl.isConnected && (ctrl.disabled || ctrl.getAttribute("aria-disabled") === "true" || !!ctrl.closest("[aria-busy=true]")),
      retry: [...document.querySelectorAll("button, a, [role=button]")].some((el) => shownNow(el) && /\b(retry|try again)\b/i.test(nameOf(el))) }),
    // D4: what makes a control look unavailable at rest: low opacity (its own and its ancestors') or a not-allowed cursor.
    rest: (sel) => {
      const el = document.querySelector(sel); if (!el) return null;
      let op = 1; for (let n = el, k = 0; n && n.nodeType === 1 && k < 6; n = n.parentElement, k++) op *= +getComputedStyle(n).opacity;
      return { opacity: Math.round(op * 100) / 100, cursor: getComputedStyle(el).cursor };
    },
    // Empty submit: fields cleared, then what the browser's own validation says about each.
    // Valid values, as a person would type them; a form with a password field is not filled. Values go through the
    // native setter and input and change events, so framework-controlled fields see them.
    fill: (f) => {
      const form = document.forms[f]; if (!form) return { filled: 0 };
      const els = [...form.elements];
      if (els.some((e) => e.type === "password")) return { password: true };
      const set = (el, v) => { const d = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value"); d?.set ? d.set.call(el, v) : (el.value = v); el.dispatchEvent(new Event("input", { bubbles: true })); el.dispatchEvent(new Event("change", { bubbles: true })); };
      const today = new Date().toISOString().slice(0, 10), radios = new Set();
      let filled = 0;
      for (const el of els) {
        if (el.disabled || el.readOnly) continue;
        const ty = el.tagName === "SELECT" ? "select" : el.tagName === "TEXTAREA" ? "textarea" : el.type || "text";
        if (ty === "select") { const o = [...el.options].find((x) => x.value); if (o) { set(el, o.value); filled++; } }
        else if (ty === "textarea") { set(el, "This is a short test note."); filled++; }
        else if (/^(text|search)$/.test(ty)) { set(el, "Test item"); filled++; }
        else if (ty === "email") { set(el, "test@example.com"); filled++; }
        else if (ty === "tel") { set(el, "5550100"); filled++; }
        else if (ty === "url") { set(el, "https://example.com"); filled++; }
        else if (ty === "date") { set(el, today); filled++; }
        else if (ty === "number" || ty === "range") {
          const min = el.min !== "" ? +el.min : null, max = el.max !== "" ? +el.max : null;
          let v = min ?? 1; if (max != null && v > max) v = max; set(el, String(v)); filled++;
        } else if (ty === "checkbox" && el.required && !el.checked) { el.click(); filled++; }
        else if (ty === "radio" && el.required && el.name && !radios.has(el.name)) { radios.add(el.name); if (!el.checked) el.click(); filled++; }
      }
      filledEls = els.filter((e) => /^(text|search|email|tel|url|date|number|textarea)$/.test(e.tagName === "TEXTAREA" ? "textarea" : e.type) && e.value);
      return { filled };
    },
    // After a valid submit: did the filled fields empty out?
    emptied: () => filledEls.length ? filledEls.every((e) => !e.isConnected || !e.value) : null,
    clear: (f) => { for (const el of document.forms[f]?.elements || []) if (/^(text|email|tel|url|search|password|number|date)?$/.test(el.type || "") && "value" in el && el.tagName !== "BUTTON") el.value = ""; },
    // Forms a person can see at rest: rendered with a box, not in a closed dialog or details, not hidden or inert.
    formsShown: () => [...document.forms].map((f, i) => [f, i]).filter(([f]) => !f.closest("dialog:not([open]), details:not([open]), [hidden], [inert]") && (shownNow(f) || [...f.elements].some(shownNow))).map(([, i]) => i),
    submitter: (f) => { const form = document.forms[f]; return form ? [...form.elements].findIndex((e) => e.type === "submit") : -1; },
    invalid: (f) => invalids.filter(({ el }) => el.form === document.forms[f]).slice(0, 6).map(({ el: e, message }) => ({ sel: selOf(e), name: flat(e.labels?.[0]?.innerText || e.getAttribute("aria-label") || e.placeholder || e.name, 60), message: flat(message, 120) })),
    form: (f) => {
      const form = document.forms[f]; if (!form) return null;
      const sub = [...form.elements].find((e) => e.type === "submit"), action = form.getAttribute("action") ? form.action : location.href;
      return { sel: selOf(form), name: flat(form.getAttribute("aria-label") || form.id || form.name, 60), submitter: sub ? nameOf(sub) : "", method: form.method, action: flat(new URL(action).pathname, 120), actionPath: new URL(action).pathname, pagePath: location.pathname };
    },
  };
};

// Drives one page. Returns { items, blocked, controls, of, forms, ms, stopped? }. Throws only for a page
// that cannot load; the caller records that as "states not driven".
export async function driveStates(browser, url, { storageState, timeout = 30000, capMs = CAP_MS } = {}) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, acceptDownloads: false, serviceWorkers: "block", ...(storageState ? { storageState } : {}) });
  let timer;
  try {
    // Hard stop a little after the soft cap, for a page call that never returns.
    return await Promise.race([drive(context, url, timeout, capMs), new Promise((_, no) => { timer = setTimeout(() => no(new Error(`driving took over ${Math.round((capMs + 5000) / 1000)} s`)), capMs + 5000); })]);
  } finally { clearTimeout(timer); await context.close().catch(() => {}); }
}

async function drive(context, url, timeout, capMs) {
  const t0 = Date.now(), left = () => capMs - (Date.now() - t0);
  // url and origin become the page's own after the first load: a typed http://host:port (no slash) or a
  // redirect from apex to www must not make every click look like a navigation, or block the page itself.
  let origin = new URL(url).origin, landed = false, guard = false;
  const path = (u) => { try { const x = new URL(u); return x.origin === origin ? x.pathname + x.search : x.origin + x.pathname; } catch { return String(u); } };
  let bucket = [], events = [];
  const blocked = [];
  await context.route("**/*", (route) => {
    const r = route.request();
    let other = false;
    try { other = landed && r.isNavigationRequest() && !r.frame().parentFrame() && new URL(r.url()).origin !== origin; } catch { /* a frame already gone */ }
    const held = guard && ["fetch", "xhr", "document"].includes(r.resourceType());
    if (!["GET", "HEAD"].includes(r.method()) || other || held) {
      const b = `${r.method()} ${path(r.url())}${other ? " (another site)" : held ? " (held back: destructive control)" : ""}`;
      blocked.push(b); bucket.push(b);
      return route.abort("blockedbyclient").catch(() => {});
    }
    return route.continue().catch(() => {});
  });
  await context.routeWebSocket(() => true, (ws) => { const u = new URL(ws.url()), b = `WebSocket ${u.host === new URL(origin).host ? u.pathname : u.host + u.pathname}`; blocked.push(b); bucket.push(b); ws.close(); });
  await context.addInitScript(RECORDER);
  const page = await context.newPage();
  context.on("page", (p) => { if (p !== page) { events.push("opened a new window (closed)"); p.close().catch(() => {}); } });
  // beforeunload is accepted, so the reload before the next control is not cancelled; the rest are dismissed.
  page.on("dialog", (d) => { events.push(`${d.type()} "${d.message()}"`); (d.type() === "beforeunload" ? d.accept() : d.dismiss()).catch(() => {}); });
  const network = watchNetwork(page), ev = (fn, arg) => page.evaluate(fn, arg);
  const settle = (maxMs = SETTLE_MS) => quiet(page, ev, { quietMs: 300, maxMs: Math.max(300, Math.min(maxMs, left())), network }).catch(() => {});
  const load = async () => { await page.goto(url, { waitUntil: "load", timeout: Math.max(1000, Math.min(timeout, left())) }); await settle(); };
  const same = (a, b) => a.split("#")[0] === b.split("#")[0];
  // Contrast rows the engine measures inside each selector: [{ ratio, fg, bg, size, status }] per selector.
  const contrastIn = (sels) => sels.length ? page.evaluate(`(() => { const sels = ${JSON.stringify(sels)}; const res = (${measureSource()})({ within: sels });
    const at = (s) => { try { return document.querySelector(s.split(" >>> ")[0]); } catch (e) { return null; } };
    return sels.map((s) => { const c = at(s); return (res.contrast || []).filter((row) => { const e = at(row.selector); return c && e && c.contains(e); }).map((row) => ({ ratio: row.ratio, fg: row.fgHex || row.fg, bg: row.bg, size: row.size, large: row.large, status: row.status, disabled: row.disabled })); }); })()`).catch(() => sels.map(() => [])) : [];
  // After an action: what appeared, how long the transient parts stayed, focus, requests and navigation.
  const after = async (t) => {
    await settle();
    const nav = same(page.url(), url) ? null : path(page.url());
    const d = nav ? null : await page.evaluate(() => window.__loupeStates.diff()).catch(() => null);
    // D2: revealed text measured by the engine's contrast routine; a failing row is kept with its numbers.
    // Measured before the watch below: a message read after it has faded out measures 1:1 against the page.
    const texts = (d?.shown || []).filter((x) => x.text && !x.hidden).slice(0, 3);
    (await contrastIn(texts.map((x) => x.sel))).forEach((rows, k) => { const f = rows.find((row) => row.status === "fail" && !row.disabled); if (f) texts[k].lowContrast = f; });
    if (d?.shown.some((s) => !s.dialog)) {
      while (Date.now() - t < WATCH_MS && left() > 1500) {
        const alive = await page.evaluate(() => window.__loupeStates.alive()).catch(() => []);
        alive.forEach((a, k) => { if (!a && d.shown[k].stayed == null) d.shown[k].stayed = Date.now() - t; });
        if (!alive.some(Boolean)) break;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    const res = { ...(d || { shown: [], gone: 0, changed: [], focus: null }), nav, requests: bucket.slice(0, 4), events: events.slice(0, 3) };
    if (nav) return res;
    // D3: the control's own or a sibling's style changed, and no aria state or text did.
    const so = await page.evaluate(() => window.__loupeStates.styleOnly()).catch(() => null);
    if (so && !res.shown.length && !res.changed.length) res.styleOnly = so;
    // D5: a request was blocked: 5 s after the action, is the control stuck, and was there a message or a retry?
    // Waited for only when something was shown or the control is disabled or busy now; else nothing can change.
    const stuckNow = bucket.length && left() > 2500 ? await page.evaluate(() => window.__loupeStates.stuck()).catch(() => null) : null;
    if (stuckNow && (res.shown.length || stuckNow.stuck)) {
      const wait = Math.min(WATCH_MS - (Date.now() - t), left() - 2000);
      if (wait > 0) await new Promise((r) => setTimeout(r, wait));
      const later = await page.evaluate(() => ({ ...window.__loupeStates.stuck(), message: window.__loupeStates.diff()?.shown.filter((x) => x.text).map((x) => x.text).slice(0, 2) || [] })).catch(() => null);
      if (later) res.after5 = later;
    }
    // D1: last, since Escape changes the page: focus inside the overlay that opened, and what Escape does.
    const ov = await page.evaluate(() => window.__loupeStates.overlay()).catch(() => null);
    if (ov) {
      await page.keyboard.press("Escape").catch(() => {});
      await settle(600);
      res.overlay = { ...ov, ...(await page.evaluate(() => window.__loupeStates.escaped()).catch(() => ({}))) };
    }
    return res;
  };
  const items = [];
  await load();
  url = page.url(); origin = new URL(url).origin; landed = true;
  const loadGone = await page.evaluate(() => window.__loupeStates.loadGone()).catch(() => []);
  if (loadGone.length) items.push({ kind: "on load", shown: loadGone });
  const all = arr(await page.evaluate(([s, d]) => window.__loupeStates.candidates(s, d), [CANDIDATES, DESTRUCTIVE.source])).filter((c) => c && typeof c === "object")
    .map((c) => ({ i: num(c.i) ?? -1, sel: str(c.sel, 300), name: str(c.name, 120), role: role(c.role), destructive: !!c.destructive, ...hooks(c),
      // Kind: the row position when it sits in a list row, else role, classes and the name with its numbers taken out.
      kind: str(c.row, 300) || `${role(c.role)}|${str(c.cls, 120).split(" ").sort().join(" ")}|${str(c.name, 120).replace(/\d+/g, "#")}` }));
  const skipped = all.filter((c) => NEVER.test(c.name));
  // Kinds before instances (one Edit of three rows first), deletes in the same pass with their guard; then the
  // other instances while time remains. Limits: MAX_CONTROLS others, MAX_DESTRUCTIVE deletes.
  const seenKinds = new Set(), firsts = [], rest = [];
  for (const c of all.filter((x) => !NEVER.test(x.name))) (seenKinds.has(c.kind) ? rest : (seenKinds.add(c.kind), firsts)).push(c);
  const room = { false: MAX_CONTROLS, true: MAX_DESTRUCTIVE };
  const todo = [...firsts, ...rest.map((c) => ({ ...c, extra: true }))].filter((c) => room[c.destructive]-- > 0);
  // D4: how each control looks at rest: opacity, cursor, and its text contrast against same-role controls.
  const restRatios = await contrastIn(todo.map((c) => c.sel));
  todo.forEach((c, k) => { const ratios = arr(restRatios[k]).map((row) => num(row?.ratio)).filter((x) => x != null); c.ratio = ratios.length ? Math.min(...ratios) : null; });
  for (const c of todo) {
    const got = await page.evaluate((sel) => window.__loupeStates.rest(sel), c.sel).catch(() => null);
    const rest = got && { opacity: num(got.opacity), cursor: got.cursor === "not-allowed" ? "not-allowed" : "" };
    const peers = todo.filter((o) => o !== c && o.role === c.role && o.ratio != null);
    const why = [rest?.opacity < 0.6 && `opacity ${rest.opacity}`, rest?.cursor === "not-allowed" && "cursor not-allowed",
      c.ratio != null && c.ratio < 3 && peers.some((o) => o.ratio >= 3) && `text contrast ${c.ratio}:1 where other ${c.role}s have ${Math.max(...peers.map((o) => o.ratio))}:1`].filter(Boolean);
    if (why.length) c.looksOff = why;
  }
  // ponytail: a form only a control reveals (an Add dialog) is not driven; driving it after its opener is out of scope for now.
  const formIdx = arr(await page.evaluate(() => window.__loupeStates.formsShown()).catch(() => [])).map(num).filter((x) => Number.isInteger(x) && x >= 0).slice(0, MAX_FORMS);
  let done = 0, forms = 0, first = true, stopped = null;
  const skippedForms = [];
  // A reload that fails ends driving with what was collected, never throws it away.
  const reload = async () => { try { await load(); return true; } catch (e) { stopped = `the page could not be loaded again: ${clean(String(e.message).split("\n")[0]).slice(0, 100)}`; return false; } };
  const driveControl = async (c) => {
    await page.evaluate(() => window.__loupeStates.mark());
    guard = c.destructive;
    const handle = (await page.$$(CANDIDATES))[c.i];
    if (handle) await page.evaluate((el) => window.__loupeStates.markControl(el), handle).catch(() => {});
    const t = Date.now();
    let error = null;
    try { if (!handle) throw new Error("not found after reload"); await handle.click({ timeout: 1500 }); }
    catch (e) { error = String(e.message).split("\n")[0].replace(/^[\w.]+: /, "").slice(0, 100); }
    const it = { kind: "after click", control: c, error, ...(error ? { shown: [], changed: [], requests: [], events: [] } : await after(t)) };
    // Looks unavailable: a finding only when it acts, and then that line alone (not style-only as well).
    if (c.looksOff && !error && (it.shown.length || it.changed.length || it.nav || it.requests.length || it.removed?.length || it.styleOnly)) { it.looksOff = c.looksOff; delete it.styleOnly; }
    if (c.destructive && !error) it.destructive = { confirm: it.events.some((e) => /^confirm /.test(e)) || it.shown.some((x) => x.dialog), undo: !!it.undo, removed: it.removed || [] };
    items.push(it);
    done++;
  };
  const driveForm = async (f, valid = false) => {
    const form = await page.evaluate((i) => window.__loupeStates.form(i), f);
    // The destructive-name rule covers forms too; and a GET form to another path would act through that
    // address (a logout link written as a form), since only writes are blocked.
    const why = DESTRUCTIVE.test(form?.submitter || "") ? "destructive-submitter" : DESTRUCTIVE.test(form?.action || "") ? "destructive-action"
      : form?.method === "get" && form.actionPath !== form.pagePath ? "get-elsewhere" : null;
    if (why) { if (!valid) skippedForms.push({ sel: form.sel, name: form.name, reason: why, submitter: form.submitter, action: form.action }); return false; }
    if (valid) {
      const fill = await page.evaluate((i) => window.__loupeStates.fill(i), f).catch(() => ({ filled: 0 }));
      if (fill?.password) { skippedForms.push({ sel: form.sel, name: form.name, reason: "has-password" }); return false; }
      await page.evaluate(() => window.__loupeStates.mark());
    } else await page.evaluate((i) => { window.__loupeStates.clear(i); window.__loupeStates.mark(); }, f);
    const k = await page.evaluate((i) => window.__loupeStates.submitter(i), f);
    const t = Date.now();
    // As a person submits: a real click on the submit control, else focus on it and Enter. Only a form with no
    // submit control is sent by requestSubmit, and then where focus went says nothing about the page.
    let how = null;
    if (k >= 0) {
      const h = await page.evaluateHandle(([i, j]) => document.forms[i].elements[j], [f, k]);
      await page.evaluate((el) => window.__loupeStates.markControl(el), h).catch(() => {});
      try { await h.click({ timeout: 1500 }); how = "click"; }
      catch { try { await h.focus(); await page.keyboard.press("Enter"); how = "Enter"; } catch { /* below */ } }
    }
    if (!how) { await page.evaluate((i) => document.forms[i].requestSubmit(), f).catch(() => {}); how = "script"; }
    const invalid = await page.evaluate((i) => window.__loupeStates.invalid(i), f).catch(() => []);
    const res = await after(t);
    const cleared = valid ? await page.evaluate(() => window.__loupeStates.emptied()).catch(() => null) : null;
    items.push({ kind: valid ? "form submitted with valid values" : "form submitted empty", form, invalid, submitted: how, ...res, ...(how === "script" ? { focus: null } : {}), ...(cleared != null ? { fieldsCleared: cleared } : {}) });
    forms++;
    return true;
  };
  // By value, not document order: every form's empty submit, then each filled with valid values, then one control
  // of each kind, then the rest.
  const queue = [...formIdx.map((f) => ({ form: f })), ...formIdx.map((f) => ({ form: f, valid: true })), ...todo.map((c) => ({ control: c }))];
  const unreached = [];
  for (const [n, a] of queue.entries()) {
    if (stopped || left() < 2500) {
      stopped ||= `the ${Math.round(capMs / 1000)} s cap for a page was reached`;
      unreached.push(...queue.slice(n));
      break;
    }
    guard = false;
    if (!first && !(await reload())) { unreached.push(...queue.slice(n)); break; }
    bucket = []; events = [];
    // A skipped form changes nothing, so the page loaded for it serves the next action.
    first = a.form != null ? !(await driveForm(a.form, a.valid)) && first : (await driveControl(a.control), false);
  }
  guard = false;
  // Not reached: forms and first-of-kind controls by name; further instances of a kind already driven by count.
  const more = {};
  for (const a of unreached) if (a.control?.extra) more[a.control.kind] = (more[a.control.kind] || 0) + 1;
  const missed = unreached.filter((a) => !a.control?.extra).map((a) => (a.form != null ? `form ${a.form + 1}${a.valid ? " with valid values" : ""}` : a.control.name || a.control.role)).slice(0, 8);
  items.forEach((it, i) => {
    it.ref = `S${i + 1}`;
    // The element a finding about this state points at: what appeared, else the control or the form.
    const main = it.shown?.find((s) => s.text) || it.shown?.[0];
    it.selector = main?.sel || it.control?.sel || it.form?.sel;
    it.text = main?.text || it.control?.name || "";
  });
  return { items: safeItems(items), blocked, controls: done, of: all.length, skipped: skipped.length, skippedNames: skipped.slice(0, 5).map((c) => c.name), pastLimit: all.length - skipped.length - todo.length, ...(skippedForms.length ? { skippedForms: safeForms(skippedForms) } : {}), forms, ms: Date.now() - t0,
    ...(stopped ? { stopped, missed, more: Object.entries(more).map(([kind, n]) => ({ kind, n })) } : {}) };
}

// ---------- the one gate for page records ----------
// Everything the recorder returns comes from the page's own world, where the page can replace any function:
// every item passes through here before it is saved or a line or lead is built from it (and again when
// read back from evidence.json, which anyone could edit). Strings are page strings (pageStr), numbers must
// be finite, flags are booleans, roles are a lowercase word, kinds come from a fixed list.
const arr = (v) => (Array.isArray(v) ? v : []);
const num = (v) => { const n = typeof v === "number" || typeof v === "string" ? Number(v) : NaN; return Number.isFinite(n) ? n : undefined; };
const str = (v, n = 200) => (v == null ? "" : pageStr(typeof v === "string" ? v : JSON.stringify(v), n));
const role = (v) => (typeof v === "string" && /^[a-z][a-z0-9-]{0,24}$/.test(v) ? v : "element");
const pick = (v, list, other) => (list.includes(v) ? v : other);
// What finds a control's handler in the saved source (G): its id, classes and inline onclick, when it has them.
const hooks = (c) => ({ ...(c.id ? { id: str(c.id, 80) } : {}), ...(c.cls ? { cls: str(c.cls, 120) } : {}), ...(c.onclick ? { onclick: str(c.onclick, 400) } : {}) });
const focusOf = (f) => (f === "body" ? "body" : f && typeof f === "object" ? { sel: str(f.sel, 300), name: str(f.name, 120), role: role(f.role) } : null);
const shownOf = (x) => {
  const lc = x.lowContrast && num(x.lowContrast.ratio) != null ? { ratio: num(x.lowContrast.ratio), fg: str(x.lowContrast.fg, 40), bg: str(x.lowContrast.bg, 40), size: num(x.lowContrast.size) ?? 0, large: !!x.lowContrast.large } : undefined;
  return { sel: str(x.sel, 300), role: role(x.role), text: str(x.text, 120), box: [0, 1, 2, 3].map((k) => Math.round(num(arr(x.box)[k]) ?? 0)), live: x.live ? str(x.live, 20) : null,
    hidden: !!x.hidden, busy: !!x.busy, fixed: !!x.fixed, dialog: !!x.dialog, progress: !!x.progress, stayed: num(x.stayed) ?? null, ...(num(x.from) != null ? { from: num(x.from) } : {}), removed: !!x.removed, ...(lc ? { lowContrast: lc } : {}) };
};
export function safeItem(it, i) {
  if (!it || typeof it !== "object") return null;
  const kind = pick(it.kind, ["on load", "after click", "form submitted empty", "form submitted with valid values"], null);
  if (!kind) return null;
  const c = it.control && typeof it.control === "object" ? { i: num(it.control.i) ?? 0, sel: str(it.control.sel, 300), name: str(it.control.name, 120), role: role(it.control.role), destructive: !!it.control.destructive, ...hooks(it.control), ...(it.control.kind ? { kind: str(it.control.kind, 300) } : {}) } : undefined;
  const o = it.overlay && typeof it.overlay === "object" ? { sel: str(it.overlay.sel, 300), kind: pick(it.overlay.kind, ["dialog", "popover", "menu"], "panel"), inside: !!it.overlay.inside, closed: !!it.overlay.closed, focus: focusOf(it.overlay.focus) } : undefined;
  const out = { kind, ref: typeof it.ref === "string" && /^S\d{1,3}$/.test(it.ref) ? it.ref : `S${i + 1}`, ...(c ? { control: c } : {}),
    ...(it.form ? { form: { sel: str(it.form.sel, 300), name: str(it.form.name, 60) } } : {}), error: it.error ? str(it.error, 100) : null,
    shown: arr(it.shown).filter((x) => x && typeof x === "object").slice(0, 4).map(shownOf), gone: num(it.gone) ?? 0, removed: arr(it.removed).slice(0, 3).map((x) => str(x, 60)), undo: !!it.undo, ...(it.rebuilt ? { rebuilt: true } : {}),
    changed: arr(it.changed).slice(0, 3).map((x) => ({ sel: str(x?.sel, 300), from: str(x?.from, 60), to: str(x?.to, 60) })), focus: focusOf(it.focus), nav: it.nav ? str(it.nav, 120) : null,
    requests: arr(it.requests).slice(0, 4).map((x) => str(x, 120)), events: arr(it.events).slice(0, 3).map((x) => str(x, 160)),
    ...(it.invalid ? { invalid: arr(it.invalid).slice(0, 6).map((x) => ({ sel: str(x?.sel, 300), name: str(x?.name, 60), message: str(x?.message, 120) })) } : {}),
    ...(it.submitted ? { submitted: pick(it.submitted, ["click", "Enter", "script"], "script") } : {}), ...(o ? { overlay: o } : {}),
    ...(it.styleOnly ? { styleOnly: { sel: str(it.styleOnly.sel, 300), self: !!it.styleOnly.self, from: str(it.styleOnly.from, 100), to: str(it.styleOnly.to, 100) } } : {}),
    ...(it.looksOff ? { looksOff: arr(it.looksOff).slice(0, 3).map((x) => str(x, 100)) } : {}),
    ...(it.after5 ? { after5: { stuck: !!it.after5.stuck, retry: !!it.after5.retry, message: arr(it.after5.message).slice(0, 2).map((x) => str(x, 80)) } } : {}),
    ...(it.destructive ? { destructive: { confirm: !!it.destructive.confirm, undo: !!it.destructive.undo, removed: arr(it.destructive.removed).slice(0, 3).map((x) => str(x, 60)) } } : {}),
    ...(typeof it.fieldsCleared === "boolean" ? { fieldsCleared: it.fieldsCleared } : {}),
    selector: str(it.selector, 300), text: str(it.text, 120) };
  return out;
}
const safeItems = (items) => arr(items).map(safeItem).filter(Boolean);
// Forms not submitted: a fixed reason code, the page's strings kept apart and quoted when printed.
const FORM_SKIP = { "destructive-submitter": (f) => `was not submitted: its submit control ${qq(f.submitter, 40)} has a destructive name`, "destructive-action": (f) => `was not submitted: its action ${qq(f.action, 60)} has a destructive name`,
  "get-elsewhere": (f) => `was not submitted: it sends a GET to another address, ${qq(f.action, 60)}`, "has-password": () => "was not filled with values: it holds a password field" };
const qq = (s, n) => `"${str(s, n).replace(/"/g, "'")}"`;
const safeForms = (v) => arr(v).filter((f) => f && typeof f === "object").slice(0, 6).map((f) => ({ sel: str(f.sel, 300), name: str(f.name, 60), reason: pick(f.reason, Object.keys(FORM_SKIP), "get-elsewhere"), submitter: str(f.submitter, 60), action: str(f.action, 120) }));
// Driving stopped by the cap or a failed reload: one line, the same in packets and in Unverified.
const moreOf = (states) => arr(states?.more).map((m) => ({ kind: str(m?.kind, 300), n: Math.max(0, Math.trunc(num(m?.n) ?? 0)) }));
export function stopLine(states) {
  if (!states?.stopped) return null;
  const names = arr(states.missed).slice(0, 8).map((x) => qq(x, 40)), extra = moreOf(states).reduce((a, m) => a + m.n, 0);
  return `Driving stopped early (${str(states.stopped, 160)}); not reached: ${[...names, ...(extra ? [`${extra} more control${extra > 1 ? "s" : ""} of kinds already driven`] : [])].join(", ") || "nothing else"}`;
}
const formSkipped = (f) => `form ${qq(f.name || f.sel, 40)} ${FORM_SKIP[f.reason](f)}`;

// ---------- evidence lines and leads, for review.mjs ----------
// at(selector) -> an outline ref or null; q(string, n) -> the string quoted and clipped as page data.
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
function lineOf(it, at, q) {
  const el = (x) => { const r = at(x.sel); return `${r ? `${r} ` : ""}${x.role}${x.text ? ` ${q(x.text, 60)}` : r ? "" : ` ${q(x.sel, 50)}`}`; };
  const paren = (xs) => { xs = xs.filter(Boolean); return xs.length ? ` (${xs.join(", ")})` : ""; };
  const flags = (s) => [s.live ? `live region ${s.live}` : s.text && !s.dialog && "not in a live region", !s.text && "no text", s.hidden && "aria-hidden", s.busy && "aria-busy", s.progress && "progress bar", s.dialog && "dialog", s.fixed && `fixed at ${s.box[0]},${s.box[1]}`,
    s.lowContrast && `text contrast ${s.lowContrast.ratio}:1, ${q(s.lowContrast.fg, 30)} on ${q(s.lowContrast.bg, 30)}, ${s.lowContrast.size}px`];
  const shown = (s) => `${el(s)}${paren(flags(s))}${s.stayed != null ? `, gone by itself after ${secs(s.stayed)}` : s.dialog ? "" : ", still shown after 5 s"}`;
  if (it.kind === "on load") return { ref: it.ref, who: "page load", body: `${it.shown.map((s) => `${el(s)}${paren(flags(s))} shown ${s.stayed != null ? `for ${secs(s.stayed)}, then removed` : "while loading, then hidden"}`).join("; ")}` };
  const parts = [];
  if (it.error) parts.push(`could not be clicked: ${q(it.error, 80)}`);
  if (it.invalid?.length) parts.push(`browser validation: ${it.invalid.map((v) => `${at(v.sel) || q(v.name || v.sel, 30)} ${q(v.message, 70)}`).join("; ")}`);
  if (it.nav) parts.push(`navigated to ${q(it.nav, 60)}`);
  if (it.shown?.length) parts.push(`showed ${it.shown.map(shown).join("; ")}`);
  if (it.changed?.length) parts.push(`text changed: ${it.changed.map((c) => `${at(c.sel) || q(c.sel, 40)} ${q(c.from, 30)} to ${q(c.to, 40)}`).join("; ")}`);
  if (it.events?.length) parts.push(it.events.map((e) => q(e, 80)).join("; "));
  if (it.requests?.length) parts.push(`blocked ${it.requests.map((r) => q(r, 60)).join(", ")}`);
  if (!it.error && !it.nav && !it.shown?.length && !it.changed?.length && !it.invalid?.length && !it.events?.length && !it.removed?.length && !it.styleOnly && !it.overlay) parts.push(`nothing visible changed within ${secs(SETTLE_MS)}`);
  const dx = it.destructive;
  if (dx) parts.push(...[dx.removed.length && `removed ${dx.removed.map((x) => q(x, 40)).join(", ")}`, dx.confirm ? "asked to confirm" : "no confirmation", dx.undo ? "an undo control appeared" : "no undo control appeared"].filter(Boolean));
  if (it.rebuilt) parts.push("the list was rebuilt");
  const f = it.focus, on = it.control;
  if (f === "body") parts.push("focus fell to the page body");
  else if (f && on && f.sel === on.sel) parts.push(it.kind === "after click" ? "focus stayed on it" : "");
  else if (f) parts.push(`focus moved to ${at(f.sel) || ""}${at(f.sel) ? "" : f.role} ${f.name ? q(f.name, 40) : ""}`.trim());
  const fo = (f) => (f === "body" ? "the page body" : f ? `${at(f.sel) || f.role}${f.name ? ` ${q(f.name, 40)}` : ""}` : "nowhere recorded");
  if (it.overlay) { const o = it.overlay; parts.push(`${o.kind} opened with focus ${o.inside ? "inside it" : "outside it"}; Escape ${o.closed ? `closed it, focus then on ${fo(o.focus)}` : "did not close it"}`); }
  if (it.styleOnly) parts.push(`selected state shown by style only: ${it.styleOnly.self ? "the control" : `${at(it.styleOnly.sel) || q(it.styleOnly.sel, 40)}`} went from ${q(it.styleOnly.from, 100)} to ${q(it.styleOnly.to, 100)}, no aria-pressed, -selected, -checked or -current and no text change`);
  if (it.looksOff) parts.push(`looks unavailable at rest (${it.looksOff.join(", ")}) but is not disabled and reacted`);
  if (it.after5) parts.push(`5 s after the blocked request: ${it.after5.stuck ? "the control was still disabled or busy" : "the control was usable"}, ${it.after5.message.length ? `message ${it.after5.message.map((m) => q(m, 50)).join(", ")}` : "no message"}, ${it.after5.retry ? "a retry offered" : "no retry"}`);
  if (it.submitted === "script") parts.push("sent by script (no submit control), so focus is not reported");
  if (it.fieldsCleared != null) parts.push(it.fieldsCleared ? "the fields were cleared" : "the fields kept their values");
  const who = it.kind === "after click" ? `after ${at(on.sel) || ""}${at(on.sel) ? " " : ""}${on.role} ${on.name ? q(on.name, 40) : "(no name)"} was clicked` : `form ${it.form?.name ? q(it.form.name, 40) : at(it.form?.sel) || ""} ${it.kind === "form submitted empty" ? "submitted empty" : "submitted with valid values"}`;
  return { ref: it.ref, who, body: parts.filter(Boolean).join("; ") };
}
// Controls with one outcome (three "Edit" buttons opening the same dialog) share a line: "S2-S4: 3 buttons
// named "Edit": each showed ...". Refs are listed as a range when they run in sequence.
function groupLines(items, at, q, more = []) {
  const tail = (g) => { const kinds = new Set(g.map((x) => x.it.control?.kind).filter(Boolean)), n = more.filter((m) => kinds.has(m.kind)).reduce((a, m) => a + m.n, 0); return n ? `; and ${n} more of the same kind, not activated` : ""; };
  const groups = new Map();
  for (const it of items) {
    // Timings differ by a few hundred ms between runs of the same outcome: not part of the key.
    const l = lineOf(it, at, q), k = it.kind === "after click" && it.control ? `${it.control.role}|${l.body.replace(/[\d.]+ s\b/g, "N s")}` : `${it.ref}|`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push({ it, l });
  }
  return [...groups.values()].map((g) => {
    if (g.length === 1) return { items: [g[0].it], text: `${g[0].l.ref} ${g[0].l.who}: ${g[0].l.body}${tail(g)}` };
    const n = g.map((x) => +x.it.ref.slice(1)), run = n.every((x, k) => !k || x === n[k - 1] + 1);
    const names = [...new Set(g.map((x) => x.it.control.name))], c = g[0].it.control, bs = g.map((x) => at(x.it.control.sel)).filter(Boolean);
    const refs = run ? `S${n[0]}-S${n[n.length - 1]}` : g.map((x) => x.it.ref).join(", ");
    const what = names.length === 1 ? `${names[0] ? `named ${q(names[0], 30)}` : "with no name"}${bs.length ? ` (${bs.join(", ")})` : ""}`
      : `of ${g.slice(0, 4).map((x) => `${at(x.it.control.sel) ? `${at(x.it.control.sel)} ` : ""}${x.it.control.name ? q(x.it.control.name, 30) : "(no name)"}`).join(", ")}${g.length > 4 ? ` and ${g.length - 4} more` : ""}`;
    return { items: g.map((x) => x.it), text: `${refs}: ${g.length} ${c.role}s ${what}: each ${g[0].l.body.replace(/focus stayed on it/, "focus stayed on the control")}${tail(g)}` };
  });
}
// Lines for one page. Compact packets: at most `max` characters, the lines with something shown first.
// leads: S refs a lead cites; their lines come first. Then one line naming what was not activated and why.
export function stateLines(states, at, q, { max = Infinity, textOnly = false, leads = new Set() } = {}) {
  if (!states?.items) return [];
  let items = safeItems(states.items);
  if (textOnly) items = items.filter((it) => it.shown?.some((s) => s.text) || it.invalid?.length || it.events?.length);
  // evidence.json may have been edited: these pass the same gate as the items.
  const past = Math.trunc(num(states.pastLimit) ?? 0);
  const not = [...arr(states.skippedNames).slice(0, 5).map((x) => `${q(str(x, 40), 40)} (sign out, log out and payment names are never clicked)`),
    ...(past > 0 ? [`${past} more control${past > 1 ? "s" : ""} past the limit of ${MAX_CONTROLS} (and ${MAX_DESTRUCTIVE} deletes) a page`] : []),
    ...safeForms(states.skippedForms).map(formSkipped)];
  const notLine = !textOnly && not.length ? `Not activated: ${not.join("; ")}` : null, stop = textOnly ? null : stopLine(states);
  const rank = (g) => (g.items.some((it) => leads.has(it.ref)) ? 0 : g.items.some((it) => it.shown?.length || it.invalid?.length) ? 1 : g.items.some((it) => it.focus === "body" || it.events?.length) ? 2 : 3);
  const out = [];
  let used = (notLine ? notLine.length + 1 : 0) + (stop ? stop.length + 1 : 0);
  for (const g of groupLines(items, at, q, moreOf(states)).map((g, k) => ({ ...g, k })).sort((a, b) => rank(a) - rank(b) || a.k - b.k)) {
    const l = g.text.slice(0, 300);
    if (used + l.length > max) continue;
    out.push(l); used += l.length + 1;
  }
  return [...out, ...(stop ? [stop] : []), ...(notLine ? [notLine] : [])];
}

// Leads (WP2 item 5): a state that matches a rule a check states. Never a measured failure.
export function stateLeads(states) {
  const out = new Map();
  // One lead per defect: the same toast after two buttons is one lead citing both states.
  const add = (l) => { const k = `${l.rule}|${l.selector}|${l.key}`, o = out.get(k); if (o) o.where += `, ${l.where}`; else out.set(k, l); };
  for (const it of safeItems(states?.items)) {
    if (it.kind === "on load") continue;
    const c = it.control, who = c ? (c.name ? `"${c.name}"` : `an unnamed ${c.role}`) : it.kind === "form submitted empty" ? "the empty form" : "the form filled with valid values";
    const ov = it.overlay;
    if (ov && !ov.inside) add({ rule: "state-dialog-focus", check: "interaction.focus-after-action", impact: "Major", where: it.ref, selector: ov.sel, key: "",
      problem: `${c ? `Activating ${who}` : `Submitting ${who}`} opens a ${ov.kind}, but keyboard focus stays outside it`, fix: `Move focus into the ${ov.kind} when it opens (its first field, or its heading with tabindex="-1"), and back to ${c ? "the control" : "the form"} when it closes` });
    if (ov && !ov.closed) add({ rule: "state-escape", check: "interaction.dialog-escape", impact: "Major", where: it.ref, selector: ov.sel, key: "",
      problem: `The ${ov.kind} opened by ${who} does not close when Escape is pressed`, fix: `Close it on Escape and return focus to ${c ? "the control that opened it" : "the form"}: a <dialog> opened with showModal() does this` });
    if (it.styleOnly) add({ rule: "state-style-only", check: "accessibility.role-state", impact: "Major", where: it.ref, selector: it.styleOnly.sel, key: "",
      problem: `Activating ${who} changes ${it.styleOnly.self ? "its" : "a neighbouring control's"} colours (${it.styleOnly.from} to ${it.styleOnly.to}) but no aria-pressed, aria-selected, aria-checked or aria-current, so the selected state is shown by style only`, fix: "Set the state on the element (aria-pressed on a toggle, aria-selected in a tablist, aria-current in navigation) in the same handler that changes the style" });
    if (it.looksOff) add({ rule: "state-looks-off", check: "accessibility.role-state", impact: "Minor", where: it.ref, selector: c?.sel, key: "off",
      problem: `${who} looks unavailable at rest (${it.looksOff.join(", ")}) but is not disabled and does something when activated`, fix: "Either disable it (disabled, or aria-disabled=\"true\" with a reason nearby) or give it the same styling as the other working controls" });
    if (it.after5?.stuck && !it.after5.message.length && !it.after5.retry) add({ rule: "state-stuck", check: "interaction.feedback", impact: "Major", where: it.ref, selector: c?.sel || it.form?.sel, key: "",
      problem: `When the request sent by ${who} fails, the control stays disabled or busy 5 s later, with no message and no way to retry`, fix: "On failure, re-enable the control, say what failed in a role=\"alert\" message next to it, and offer Retry" });
    const dx = it.destructive;
    if (dx && !dx.confirm && !dx.undo && dx.removed.length) add({ rule: "state-no-undo", check: "structure.confirm-proportion", impact: "Major", where: it.ref, selector: c?.sel, key: "",
      problem: `${who} removes ${dx.removed.map((x) => `"${x}"`).join(", ")} at once, with no confirmation and no undo`, fix: "Offer Undo in a message that stays until dismissed, or confirm first when the delete cannot be undone" });
    if (it.focus === "body") add({ rule: "state-focus-lost", check: "interaction.focus-after-action", impact: "Major", where: it.ref, selector: c?.sel || it.form?.sel, key: "",
      problem: `After ${c ? `activating ${who}` : `submitting ${who}`}, keyboard focus fell to the page body`, fix: "Move focus to what the action opened or changed (the new heading, the dialog, the first invalid field), or keep it on the control" });
    for (const s of it.shown || []) {
      const lc = s.lowContrast;
      if (lc) add({ rule: "state-contrast", check: "accessibility.text-contrast", sc: "1.4.3", impact: "Major", where: it.ref, selector: s.sel, key: s.text,
        problem: `The text "${s.text}" shown after ${who} measures ${lc.ratio}:1 (${lc.fg} on ${lc.bg}, ${lc.size}px), under the ${lc.large ? 3 : 4.5}:1 WCAG 1.4.3 needs`, fix: `Darken the text (or lighten its background) to reach ${lc.large ? 3 : 4.5}:1` });
      if (!s.text || s.dialog) continue;
      if (!s.live && (s.fixed || s.stayed != null)) add({ rule: "state-not-announced", check: "accessibility.status-message", impact: "Major", where: it.ref, selector: s.sel, key: s.text,
        problem: `The message "${s.text}" shown after ${who} is not in a live region, so a screen reader does not announce it`, fix: "Put the message in a container that is in the page from load with role=\"status\" (or role=\"alert\" for errors), and write the text into it" });
      if (s.stayed != null && s.stayed < 5000) add({ rule: "state-brief", check: "interaction.message-duration", impact: "Minor", where: it.ref, selector: s.sel, key: s.text,
        problem: `The message "${s.text}" shown after ${who} disappears by itself after ${secs(s.stayed)}, under 5 s, with no place to read it again`, fix: "Keep it at least 5 s, longer for longer text, and while the pointer or focus is on it; or show the result in place instead of a toast" });
    }
  }
  return [...out.values()];
}

// The hook start() calls once every page is measured. D3: on by default for loopback pages only.
// Returns the run record for review.json and lines for Unverified. One budget for all pages (60 s), so many
// pages do not add 25 s each to review start; pages it does not reach are listed.
// A page's share of what is left of the budget, never under 20 s (and never over what is left): one page gets it all.
export const pageCap = (left, pagesLeft) => Math.min(left, Math.max(CAP_MS, left / Math.max(1, pagesLeft)));
export async function drivePages(browser, pages, { states, storageState, timeout, budget = BUDGET_MS }, onProgress = () => {}) {
  const ran = { pages: 0, controls: 0, forms: 0, blocked: 0, off: null }, unverified = [], t0 = Date.now(), notReached = [];
  const go = [];
  for (const P of pages) {
    if (P.error) continue;
    if (states === false) { ran.off = "turned off (--no-states)"; continue; }
    if (!/^https?:/.test(P.url)) { ran.off = "only http and https pages are driven"; continue; }
    if (states === undefined && storageState) {
      ran.off = "signed in with a storage state";
      unverified.push(`States were not driven on ${P.url}: the page is signed in (storage state), and a control's GET request could change that account's data. Pass --states (MCP: states: true) to drive them anyway.`);
      continue;
    }
    if (!(states ?? isLoopback(P.url))) { ran.off = "not a loopback address (--states drives it)"; continue; }
    go.push(P);
  }
  for (const [n, P] of go.entries()) {
    const left = budget - (Date.now() - t0);
    if (left < 3000) { notReached.push(P.url); continue; }
    onProgress(`driving states on ${P.url}`);
    try {
      P.states = await driveStates(browser, P.url, { storageState, timeout, capMs: pageCap(left, go.length - n) });
      ran.pages++; ran.controls += P.states.controls; ran.forms += P.states.forms; ran.blocked += P.states.blocked.length;
      if (P.states.stopped) unverified.push(`${P.url}: ${stopLine(P.states)}.`);
      for (const f of safeForms(P.states.skippedForms)) unverified.push(`${P.url}: ${formSkipped(f)}.`);
      if (P.states.skipped) unverified.push(`${P.url}: ${P.states.skipped} control${P.states.skipped > 1 ? "s" : ""} named sign out, log out or a payment ${P.states.skipped > 1 ? "were" : "was"} not clicked.`);
    } catch (e) {
      unverified.push(`States were not driven on ${P.url}: ${clean(String(e.message).split("\n")[0]).slice(0, 160)}.`);
    }
  }
  if (notReached.length) unverified.push(`States were not driven on ${notReached.length} page${notReached.length > 1 ? "s" : ""}: the ${Math.round(budget / 1000)} s budget for driving was spent before ${notReached.length > 1 ? "them" : "it"}: ${notReached.join(", ")}.`);
  return { ran, unverified };
}
