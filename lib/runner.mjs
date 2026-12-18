// Runs loupe's runner scripts. Two paths share the same runner files:
//   runScript: exactly what Playwright MCP's browser_run_code_unsafe does with scripts/run.js: a vm
//     context holding only `page`, the runner read from disk through a file input, page.evaluate.
//   measurePage: the CLI's path (and the review engine's): the runner gets its sources from fs, an
//     evaluator that runs in an isolated world in Chromium, pixel checks (lib/pixels.mjs), and a wait
//     for the page to go quiet first.
// The JSON round trip gives plain objects back, since objects made inside the vm context have another
// realm's prototypes.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import vm from "node:vm";
import { settleContrast, decodePng, ringContrast } from "./pixels.mjs";
import { toFindings, clean } from "./findings.mjs";

export const SKILL_DIR = fileURLToPath(new URL("..", import.meta.url));
const source = (name) => readFileSync(`${SKILL_DIR}scripts/${name}`, "utf8");

export async function runScript(name, page, opts = {}) {
  const run = vm.runInContext(`(${source("run.js")})`, vm.createContext({ page }));
  return JSON.parse(JSON.stringify(await run(page, { skillDir: SKILL_DIR, script: name, opts })));
}

// Chromium: evaluate in an isolated world (CDP Page.createIsolatedWorld). It shares the DOM with the
// page but not its JavaScript, so a page that wraps getComputedStyle or getBoundingClientRect (a
// polyfill, a test double, or on purpose) cannot change a measurement. The world is created once per
// document and found again by name; a navigation drops it, and the next call makes a new one.
// Firefox and WebKit have no CDP: page.evaluate, the page's own world.
// ev(fn, arg) or ev("expression"); arg must survive JSON.
export async function evaluator(page) {
  let cdp = null;
  try { cdp = await page.context().newCDPSession(page); } catch { /* not Chromium */ }
  if (!cdp) return { ev: (fn, arg) => page.evaluate(fn, arg), close: async () => {}, isolated: false };
  const ev = async (fn, arg) => {
    const expression = typeof fn === "function" ? `(${fn})(${arg === undefined ? "" : JSON.stringify(arg)})` : fn;
    const { frameTree } = await cdp.send("Page.getFrameTree");
    const { executionContextId } = await cdp.send("Page.createIsolatedWorld", { frameId: frameTree.frame.id, worldName: "loupe" });
    const r = await cdp.send("Runtime.evaluate", { expression, contextId: executionContextId, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split("\n")[0]);
    return r.result.value;
  };
  return { ev, close: () => cdp.detach().catch(() => {}), isolated: true };
}

// Requests of one page, for quiet(): call before page.goto so requests made during load are seen.
// A request open for more than 2 s (long polling, a stream, a beacon) no longer counts as pending.
export function watchNetwork(page) {
  const open = new Map();
  let last = Date.now();
  page.on("request", (r) => { open.set(r, Date.now()); last = Date.now(); });
  const done = (r) => { open.delete(r); last = Date.now(); };
  page.on("requestfinished", done);
  page.on("requestfailed", done);
  return { busy: (ms) => Date.now() - last < ms || [...open.values()].some((t) => Date.now() - t < 2000) };
}

// After load, wait until the DOM has had no mutation for quietMs and, with a watchNetwork() tracker,
// no request has started or finished for quietMs and none started in the last 2 s is still open; at
// most maxMs. Not networkidle: long polling and analytics beacons never settle. Content a page
// renders from a timer alone, with no request and no DOM change for longer than quietMs, is not
// waited for: --wait-for <selector> covers that.
export async function quiet(page, ev, { quietMs = 500, maxMs = 5000, network } = {}) {
  const end = Date.now() + maxMs;
  for (;;) {
    const left = end - Date.now();
    if (left <= 0) break;
    await ev(({ q, left }) => new Promise((done) => {
      let t;
      const finish = () => { mo.disconnect(); clearTimeout(t); clearTimeout(cap); done(); };
      const mo = new MutationObserver(() => { clearTimeout(t); t = setTimeout(finish, q); });
      const cap = setTimeout(finish, left);
      mo.observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
      t = setTimeout(finish, q);
    }), { q: quietMs, left });
    if (!network || !network.busy(quietMs)) break;
    await new Promise((d) => setTimeout(d, 100));
  }
  await ev(() => document.fonts && document.fonts.ready.then(() => true));
}

// Measures one loaded page the way the CLI does. only: which runners; widths: for measure and stress;
// measure/interact/stress: extra options for each runner. pixelBudget: rows settled from screenshots
// per page (each costs two small screenshots). network: a watchNetwork(page) made before page.goto,
// so the quiet wait also waits for data requests. requireText: a page with no text to measure (blank,
// still rendering, or text only in canvas or images) is an error, not a pass.
// axe: axe-core's source text; when given, axe runs after loupe's runners (see runAxe).
// Returns { measure, interact, stress, axe } for the runners that ran (measure is the { full: true } form).
export async function measurePage(page, { only = ["measure", "interact", "stress"], widths, measure = {}, interact = {}, stress = {}, pixelBudget = 120, requireText = true, quietMs, maxQuietMs, network, axe } = {}) {
  const { ev, close, isolated } = await evaluator(page);
  const budget = { left: pixelBudget };
  const hooks = {
    read: async (name) => source(name),
    evaluate: ev,
    pixels: (result, rows) => settleContrast(page, ev, result, budget, rows),
    ring: (focused, blurred, perimeter) => ringContrast(decodePng(focused), decodePng(blurred), perimeter),
  };
  const run = async (name, opts) => {
    const fn = vm.runInContext(`(${source(name)})`, vm.createContext({ page }));
    return JSON.parse(JSON.stringify(await fn(page, { skillDir: SKILL_DIR, ...hooks, ...opts })));
  };
  const all = async () => {
    await quiet(page, ev, { quietMs, maxMs: maxQuietMs, network });
    const raw = {};
    if (only.includes("measure")) raw.measure = await run("measure-runner.js", { full: true, ...(widths ? { widths } : {}), ...measure });
    if (only.includes("interact")) raw.interact = await run("interact-runner.js", interact);
    if (only.includes("stress")) raw.stress = await run("stress-runner.js", { ...(widths ? { widths } : {}), ...stress });
    if (axe) raw.axe = { ...(await runAxe(ev, axe, toFindings(raw))), world: isolated ? "isolated" : "page" };
    return raw;
  };
  try {
    let raw;
    // A page that navigates again after load (redirects, client-side routing) destroys the context
    // mid-run: wait for the new document and measure once more.
    try { raw = await all(); } catch (e) {
      if (!/Execution context was destroyed|not attached|Cannot find context|frame was detached|navigat/i.test(e.message)) throw e;
      await page.waitForLoadState("load");
      budget.left = pixelBudget;
      raw = await all();
    }
    if (requireText && raw.measure && raw.measure.every((r) => !r.contrast.length))
      throw new Error("no text to measure: the page is blank, still rendering, or draws its text in canvas or images (try --wait-for <selector>)");
    return raw;
  } finally {
    await close();
  }
}

// Runs axe-core (its source text, from the user's project) in the same world as loupe's runners, after them:
// an isolated world in Chromium, the page's own world elsewhere (measurePage records which). Each violation
// node says whether loupe already reports that element for a criterion the axe rule maps to (axe's wcag143
// tag is 1.4.3), so toFindings can drop the duplicate. Targets inside iframes are kept but never matched.
// The page can reach axe in its own world, so every field is checked here before use: a violation with an
// odd id is dropped, an unknown impact counts as minor. Returns { version, rules (how many ran),
// violations: [{ id, impact, tags, help, nodes: [{ selector, key?, impact, dup }] }] }.
export async function runAxe(ev, source, findings) {
  await ev(source);
  const loupe = findings.filter((f) => !f.selector.startsWith("(")).map((f) => ({ sc: f.sc.split("/"), selectors: f.selectors || [f.selector] }));
  const got = await ev(async (loupe) => {
    const arr = (x) => (Array.isArray(x) ? x : []);
    const find = (sel) => { let root = document, el = null; try { for (const p of sel.split(" >>> ")) { el = root && root.querySelector(p); root = el && el.shadowRoot; } } catch (e) { return null; } return el; };
    const r = await axe.run(document, { resultTypes: ["violations"] });
    const rules = new Set([...arr(r.violations), ...arr(r.passes), ...arr(r.incomplete), ...arr(r.inapplicable)].map((x) => x && x.id)).size;
    const wcag = (tags) => arr(tags).map((t) => /^wcag(\d)(\d)(\d+)$/.exec(t)).filter(Boolean).map((m) => `${m[1]}.${m[2]}.${m[3]}`);
    return { version: axe.version, rules, violations: arr(r.violations).map((v) => ({ id: v.id, impact: v.impact, tags: v.tags, help: v.help,
      nodes: arr(v.nodes).map((n) => {
        const t = arr(n && n.target);
        const ok = t.length && t.every((x) => typeof x === "string" || (Array.isArray(x) && x.every((y) => typeof y === "string")));
        const selector = ok ? t.map((x) => (Array.isArray(x) ? x.join(" >>> ") : x)).join(" >>> ") : null;
        const el = selector && t.length === 1 ? find(selector) : null;
        const sc = wcag(v.tags);
        // What names the element apart from its position, so inserting a sibling does not re-id the finding:
        // its id, else its name or text (clipped), else its role or tag. None when the element is not found.
        const name = el && String(el.getAttribute("aria-label") || el.getAttribute("alt") || el.getAttribute("title") || el.innerText || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 60);
        const key = !el ? null : el.id ? `#${el.id}` : `${el.getAttribute("role") || el.tagName.toLowerCase()}${name ? `|${name}` : ""}`;
        return { selector, key, impact: n && n.impact, dup: !!el && loupe.some((f) => f.sc.some((x) => sc.includes(x)) && f.selectors.some((s) => find(s) === el)) };
      }) })) };
  }, loupe);
  const IMPACT = /^(minor|moderate|serious|critical)$/;
  const impact = (x, fallback = "minor") => (typeof x === "string" && IMPACT.test(x) ? x : fallback);
  const list = (x) => (Array.isArray(x) ? x : []);
  return {
    version: typeof got?.version === "string" && /^[\w.+-]{1,32}$/.test(got.version) ? got.version : "unknown",
    rules: Math.max(0, Math.trunc(Number(got?.rules) || 0)),
    violations: list(got?.violations).filter((v) => typeof v?.id === "string" && /^[a-z0-9-]{1,64}$/.test(v.id)).map((v) => {
      const vi = impact(v.impact);
      return { id: v.id, impact: vi, tags: list(v.tags).filter((t) => typeof t === "string" && t.length <= 40).slice(0, 50),
        help: clean(typeof v.help === "string" ? v.help : v.id).slice(0, 200),
        nodes: list(v.nodes).filter((n) => typeof n?.selector === "string" && n.selector).map((n) => ({ selector: n.selector.slice(0, 300), ...(typeof n.key === "string" && n.key ? { key: n.key.slice(0, 200) } : {}), impact: impact(n.impact, vi), dup: n.dup === true })) };
    }),
  };
}
