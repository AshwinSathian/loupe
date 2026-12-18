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
import { watchNetwork, quiet } from "./runner.mjs";
import { clean } from "./findings.mjs";

const MAX_CONTROLS = 12, MAX_FORMS = 3, CAP_MS = 20000, BUDGET_MS = 60000, SETTLE_MS = 1500, WATCH_MS = 5000;
// Clicked controls: buttons, links with no real destination, summaries. Submit buttons are driven as forms.
const CANDIDATES = "button, [role=button], summary, a:not([href]), a[href='#'], a[href=''], a[href^='javascript:'], input[type=button]";
const DESTRUCTIVE = /\b(delete|remove|destroy|erase|discard|reset|clear all|log ?out|sign ?out|unsubscribe|deactivate|close account|pay|purchase|buy|checkout|place order)\b/i;
// Never clicked, even on a dev page: ending the session or moving money. Other destructive names are
// clicked with every fetch, XHR and page navigation held back (C), so what a delete does on screen
// (confirmation, undo, what disappears, where focus goes) can be seen.
const NEVER = /\b(log ?out|sign ?out|pay|purchase|buy|send money|checkout|place order)\b/i;
const MAX_DESTRUCTIVE = 4;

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
  let before = null, shown = [];
  window.__loupeStates = {
    candidates: (sel, destructive) => [...document.querySelectorAll(sel)].map((el, i) => ({ el, i }))
      .filter(({ el }) => !el.disabled && el.getAttribute("aria-disabled") !== "true" && shownNow(el) && !(el.tagName === "BUTTON" && el.form && el.type === "submit"))
      .map(({ el, i }) => ({ i, sel: selOf(el), name: nameOf(el), role: el.getAttribute("role") || el.tagName.toLowerCase(), destructive: new RegExp(destructive, "i").test(nameOf(el)) })),
    loadGone: () => {
      const now = visible(), gone = outermost([...seen.keys()].filter((el) => !now.has(el)));
      return gone.map((el) => {
        const v = seen.get(el), rm = removed.get(el);
        const d = describe(el, v.box);
        if (!el.isConnected && rm?.parent) { d.sel = el.id ? `#${CSS.escape(el.id)}` : `${selOf(rm.parent)} > ${el.tagName.toLowerCase()}`; const live = rm.parent.closest(LIVE); if (live) d.live = live.getAttribute("aria-live") || live.getAttribute("role"); d.hidden ||= !!rm.parent.closest("[aria-hidden=true]"); }
        return { ...d, from: Math.round(v.t), stayed: rm ? Math.round(rm.t - v.t) : null, removed: !!rm };
      }).filter(meaningful).slice(0, 3);
    },
    mark: () => { before = visible(); shown = []; },
    diff: () => {
      if (!before) return null;
      const after = visible(), add = outermost([...after.keys()].filter((el) => !before.has(el)));
      shown = add.map((el) => [el, describe(el, after.get(el).box)]).filter(([, d]) => meaningful(d)).slice(0, 4);
      const inShown = (el) => shown.some(([s]) => s.contains(el));
      const changed = [...after].filter(([el, v]) => before.has(el) && before.get(el).text !== v.text && !inShown(el)).slice(0, 3).map(([el, v]) => ({ sel: selOf(el), from: before.get(el).text, to: v.text }));
      const a = document.activeElement, goneEls = outermost([...before.keys()].filter((el) => !after.has(el)));
      const undo = [...after.keys()].some((el) => !before.has(el) && el.matches("button, a, [role=button]") && /\b(undo|restore)\b/i.test(nameOf(el)));
      return { shown: shown.map(([, d]) => d), gone: goneEls.length, removed: goneEls.map((el) => nameOf(el)).filter(Boolean).slice(0, 3), undo, changed,
        focus: !a || a === document.body || a === document.documentElement ? "body" : { sel: selOf(a), name: nameOf(a), role: a.getAttribute("role") || a.tagName.toLowerCase() } };
    },
    alive: () => shown.map(([el]) => shownNow(el)),
    // Empty submit: fields cleared, then what the browser's own validation says about each.
    clear: (f) => { for (const el of document.forms[f]?.elements || []) if (/^(text|email|tel|url|search|password|number|date)?$/.test(el.type || "") && "value" in el && el.tagName !== "BUTTON") el.value = ""; },
    submitter: (f) => { const form = document.forms[f]; return form ? [...form.elements].findIndex((e) => e.type === "submit") : -1; },
    invalid: (f) => [...(document.forms[f]?.elements || [])].filter((e) => e.willValidate && !e.validity.valid).slice(0, 6).map((e) => ({ sel: selOf(e), name: flat(e.labels?.[0]?.innerText || e.getAttribute("aria-label") || e.placeholder || e.name, 60), message: flat(e.validationMessage, 120) })),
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
  // After an action: what appeared, how long the transient parts stayed, focus, requests and navigation.
  const after = async (t) => {
    await settle();
    const nav = same(page.url(), url) ? null : path(page.url());
    const d = nav ? null : await page.evaluate(() => window.__loupeStates.diff()).catch(() => null);
    if (d?.shown.some((s) => !s.dialog)) {
      while (Date.now() - t < WATCH_MS && left() > 1500) {
        const alive = await page.evaluate(() => window.__loupeStates.alive()).catch(() => []);
        alive.forEach((a, k) => { if (!a && d.shown[k].stayed == null) d.shown[k].stayed = Date.now() - t; });
        if (!alive.some(Boolean)) break;
        await new Promise((r) => setTimeout(r, 200));
      }
    }
    return { ...(d || { shown: [], gone: 0, changed: [], focus: null }), nav, requests: bucket.slice(0, 4), events: events.slice(0, 3) };
  };
  const items = [];
  await load();
  url = page.url(); origin = new URL(url).origin; landed = true;
  const loadGone = await page.evaluate(() => window.__loupeStates.loadGone()).catch(() => []);
  if (loadGone.length) items.push({ kind: "on load", shown: loadGone });
  const all = await page.evaluate(([s, d]) => window.__loupeStates.candidates(s, d), [CANDIDATES, DESTRUCTIVE.source]);
  const skipped = all.filter((c) => NEVER.test(c.name));
  const todo = [...all.filter((c) => !c.destructive).slice(0, MAX_CONTROLS), ...all.filter((c) => c.destructive && !NEVER.test(c.name)).slice(0, MAX_DESTRUCTIVE)];
  const formCount = Math.min(MAX_FORMS, await page.evaluate(() => document.forms.length));
  let done = 0, first = true, stopped = null;
  // A reload that fails ends driving with what was collected, never throws it away.
  const reload = async (what) => { try { await load(); return true; } catch (e) { stopped = `the page could not be loaded again ${what}: ${clean(String(e.message).split("\n")[0]).slice(0, 100)}`; return false; } };
  for (const c of todo) {
    if (left() < 2500) { stopped = `the ${Math.round(capMs / 1000)} s cap stopped it after ${done} of ${todo.length} controls`; break; }
    guard = false;
    if (!first && !(await reload(`after ${done} of ${todo.length} controls`))) break;
    first = false;
    bucket = []; events = [];
    await page.evaluate(() => window.__loupeStates.mark());
    guard = c.destructive;
    const handle = (await page.$$(CANDIDATES))[c.i];
    const t = Date.now();
    let error = null;
    try { if (!handle) throw new Error("not found after reload"); await handle.click({ timeout: 1500 }); }
    catch (e) { error = String(e.message).split("\n")[0].replace(/^[\w.]+: /, "").slice(0, 100); }
    const it = { kind: "after click", control: c, error, ...(error ? { shown: [], changed: [], requests: [], events: [] } : await after(t)) };
    if (c.destructive && !error) it.destructive = { confirm: it.events.some((e) => /^confirm /.test(e)) || it.shown.some((x) => x.dialog), undo: !!it.undo, removed: it.removed || [] };
    items.push(it);
    done++;
  }
  guard = false;
  let forms = 0;
  const skippedForms = [];
  for (let f = 0; f < formCount && !stopped; f++) {
    if (left() < 2500) { stopped = `the ${Math.round(capMs / 1000)} s cap stopped it before every form was submitted`; break; }
    if (!first && !(await reload("before a form was submitted"))) break;
    first = false;
    bucket = []; events = [];
    const form = await page.evaluate((i) => window.__loupeStates.form(i), f);
    // The destructive-name rule covers forms too; and a GET form to another path would act through that
    // address (a logout link written as a form), since only writes are blocked.
    const why = DESTRUCTIVE.test(form?.submitter || "") ? `its submit control is named "${form.submitter}"` : DESTRUCTIVE.test(form?.action || "") ? `its action ${form.action} has a destructive name`
      : form?.method === "get" && form.actionPath !== form.pagePath ? `it sends a GET to another address (${form.action})` : null;
    if (why) { skippedForms.push({ sel: form.sel, name: form.name, reason: `not submitted: ${why}` }); continue; }
    await page.evaluate((i) => { window.__loupeStates.clear(i); window.__loupeStates.mark(); }, f);
    const k = await page.evaluate((i) => window.__loupeStates.submitter(i), f);
    const t = Date.now();
    // As a person submits: a real click on the submit control, else focus on it and Enter. Only a form with no
    // submit control is sent by requestSubmit, and then where focus went says nothing about the page.
    let how = null;
    if (k >= 0) {
      const h = await page.evaluateHandle(([i, j]) => document.forms[i].elements[j], [f, k]);
      try { await h.click({ timeout: 1500 }); how = "click"; }
      catch { try { await h.focus(); await page.keyboard.press("Enter"); how = "Enter"; } catch { /* below */ } }
    }
    if (!how) { await page.evaluate((i) => document.forms[i].requestSubmit(), f).catch(() => {}); how = "script"; }
    const invalid = await page.evaluate((i) => window.__loupeStates.invalid(i), f).catch(() => []);
    const res = await after(t);
    items.push({ kind: "form submitted empty", form, invalid, submitted: how, ...res, ...(how === "script" ? { focus: null } : {}) });
    forms++;
  }
  items.forEach((it, i) => {
    it.ref = `S${i + 1}`;
    // The element a finding about this state points at: what appeared, else the control or the form.
    const main = it.shown?.find((s) => s.text) || it.shown?.[0];
    it.selector = main?.sel || it.control?.sel || it.form?.sel;
    it.text = main?.text || it.control?.name || "";
  });
  return { items, blocked, controls: done, of: all.length, skipped: skipped.length, ...(skippedForms.length ? { skippedForms } : {}), forms, ms: Date.now() - t0, ...(stopped ? { stopped } : {}) };
}

// ---------- evidence lines and leads, for review.mjs ----------
// at(selector) -> an outline ref or null; q(string, n) -> the string quoted and clipped as page data.
const secs = (ms) => `${(ms / 1000).toFixed(1)} s`;
function lineOf(it, at, q) {
  const el = (x) => { const r = at(x.sel); return `${r ? `${r} ` : ""}${x.role}${x.text ? ` ${q(x.text, 60)}` : r ? "" : ` ${q(x.sel, 50)}`}`; };
  const paren = (xs) => { xs = xs.filter(Boolean); return xs.length ? ` (${xs.join(", ")})` : ""; };
  const flags = (s) => [s.live ? `live region ${s.live}` : s.text && !s.dialog && "not in a live region", !s.text && "no text", s.hidden && "aria-hidden", s.busy && "aria-busy", s.progress && "progress bar", s.dialog && "dialog", s.fixed && `fixed at ${s.box[0]},${s.box[1]}`];
  const shown = (s) => `${el(s)}${paren(flags(s))}${s.stayed != null ? `, gone by itself after ${secs(s.stayed)}` : s.dialog ? "" : ", still shown after 5 s"}`;
  if (it.kind === "on load") return `${it.ref} page load: ${it.shown.map((s) => `${el(s)}${paren(flags(s))} shown ${s.stayed != null ? `for ${secs(s.stayed)}, then removed` : "while loading, then hidden"}`).join("; ")}`;
  const parts = [];
  if (it.error) parts.push(`could not be clicked: ${q(it.error, 80)}`);
  if (it.invalid?.length) parts.push(`browser validation: ${it.invalid.map((v) => `${at(v.sel) || q(v.name || v.sel, 30)} ${q(v.message, 70)}`).join("; ")}`);
  if (it.nav) parts.push(`navigated to ${q(it.nav, 60)}`);
  if (it.shown?.length) parts.push(`showed ${it.shown.map(shown).join("; ")}`);
  if (it.changed?.length) parts.push(`text changed: ${it.changed.map((c) => `${at(c.sel) || q(c.sel, 40)} ${q(c.from, 30)} to ${q(c.to, 40)}`).join("; ")}`);
  if (it.events?.length) parts.push(it.events.map((e) => q(e, 80)).join("; "));
  if (it.requests?.length) parts.push(`blocked ${it.requests.map((r) => q(r, 60)).join(", ")}`);
  if (!it.error && !it.nav && !it.shown?.length && !it.changed?.length && !it.invalid?.length && !it.events?.length && !it.removed?.length) parts.push(`nothing visible changed within ${secs(SETTLE_MS)}`);
  const f = it.focus, on = it.control;
  if (f === "body") parts.push("focus fell to the page body");
  else if (f && on && f.sel === on.sel) parts.push(it.kind === "after click" ? "focus stayed on it" : "");
  else if (f) parts.push(`focus moved to ${at(f.sel) || ""}${at(f.sel) ? "" : f.role} ${f.name ? q(f.name, 40) : ""}`.trim());
  const dx = it.destructive;
  if (dx) parts.push(`destructive name, tried with fetch and navigation held back: ${dx.confirm ? "asked to confirm" : "no confirmation"}, ${dx.undo ? "undo offered" : "no undo"}${dx.removed.length ? `, removed ${dx.removed.map((x) => q(x, 40)).join(", ")}` : ""}`);
  if (it.submitted === "script") parts.push("sent by script (no submit control), so focus is not reported");
  const who = it.kind === "after click" ? `after ${at(on.sel) || ""}${at(on.sel) ? " " : ""}${on.role} ${on.name ? q(on.name, 40) : "(no name)"} was clicked` : `form ${it.form?.name ? q(it.form.name, 40) : at(it.form?.sel) || ""} submitted empty`;
  return `${it.ref} ${who}: ${parts.filter(Boolean).join("; ")}`;
}
// Lines for one page. Compact packets: at most `max` characters, the lines with something shown first.
export function stateLines(states, at, q, { max = Infinity, textOnly = false } = {}) {
  if (!states?.items) return [];
  let items = states.items;
  if (textOnly) items = items.filter((it) => it.shown?.some((s) => s.text) || it.invalid?.length || it.events?.length);
  const rank = (it) => (it.shown?.length || it.invalid?.length ? 0 : it.focus === "body" || it.events?.length ? 1 : 2);
  const out = [];
  let used = 0;
  for (const it of [...items].sort((a, b) => rank(a) - rank(b))) {
    const l = lineOf(it, at, q).slice(0, 240);
    if (used + l.length > max) continue;
    out.push(l); used += l.length + 1;
  }
  // Document order again, so S refs read in sequence.
  return out.sort((a, b) => +/^S(\d+)/.exec(a)[1] - +/^S(\d+)/.exec(b)[1]);
}

// Leads (WP2 item 5): a state that matches a rule a check states. Never a measured failure.
export function stateLeads(states) {
  const out = new Map();
  // One lead per defect: the same toast after two buttons is one lead citing both states.
  const add = (l) => { const k = `${l.rule}|${l.selector}|${l.key}`, o = out.get(k); if (o) o.where += `, ${l.where}`; else out.set(k, l); };
  for (const it of states?.items || []) {
    if (it.kind === "on load") continue;
    const c = it.control, who = c ? (c.name ? `"${c.name}"` : `an unnamed ${c.role}`) : "the empty form";
    if (it.focus === "body") add({ rule: "state-focus-lost", check: "interaction.focus-after-action", impact: "Major", where: it.ref, selector: c?.sel || it.form?.sel, key: "",
      problem: `After ${c ? `activating ${who}` : "submitting the empty form"}, keyboard focus fell to the page body`, fix: "Move focus to what the action opened or changed (the new heading, the dialog, the first invalid field), or keep it on the control" });
    for (const s of it.shown || []) {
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
export async function drivePages(browser, pages, { states, storageState, timeout, budget = BUDGET_MS }, onProgress = () => {}) {
  const ran = { pages: 0, controls: 0, forms: 0, blocked: 0, off: null }, unverified = [], t0 = Date.now(), notReached = [];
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
    const left = budget - (Date.now() - t0);
    if (left < 3000) { notReached.push(P.url); continue; }
    onProgress(`driving states on ${P.url}`);
    try {
      P.states = await driveStates(browser, P.url, { storageState, timeout, capMs: Math.min(CAP_MS, left) });
      ran.pages++; ran.controls += P.states.controls; ran.forms += P.states.forms; ran.blocked += P.states.blocked.length;
      if (P.states.stopped) unverified.push(`${P.url}: states were driven only in part: ${P.states.stopped}.`);
      for (const s of P.states.skippedForms || []) unverified.push(`${P.url}: form ${s.name || s.sel} was ${s.reason}.`);
      if (P.states.skipped) unverified.push(`${P.url}: ${P.states.skipped} control${P.states.skipped > 1 ? "s" : ""} named sign out, log out or a payment ${P.states.skipped > 1 ? "were" : "was"} not clicked.`);
    } catch (e) {
      unverified.push(`States were not driven on ${P.url}: ${clean(String(e.message).split("\n")[0]).slice(0, 160)}.`);
    }
  }
  if (notReached.length) unverified.push(`States were not driven on ${notReached.length} page${notReached.length > 1 ? "s" : ""}: the ${Math.round(budget / 1000)} s budget for driving was spent before ${notReached.length > 1 ? "them" : "it"}: ${notReached.join(", ")}.`);
  return { ran, unverified };
}
