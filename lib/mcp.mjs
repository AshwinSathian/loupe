// `loupe mcp`: a stdio MCP server with no dependency. Newline-delimited JSON-RPC 2.0.
// Dual-era: legacy clients open with `initialize` (2025-11-25 and earlier); modern clients (2026-07-28)
// send the version in each request's _meta and may call server/discover. stdout carries protocol only;
// logs go to stderr. Tool schemas are flat (no $ref, oneOf or unions) because many open-model runtimes
// break on them, and descriptions are short because small models read every word of them.
import { createInterface } from "node:readline";
import { readFileSync, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { checkPalette as paletteCheck } from "./palette.mjs";
import { clean } from "./findings.mjs";
import { start, step, report, reportMessage, viewImage, pageSource, parseJSON, ReviewError, confine, VERSION } from "./review.mjs";
import { lookup, brief } from "./checks.mjs";

const MODERN = ["2026-07-28"], LEGACY = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SUPPORTED = [...MODERN, ...LEGACY];
const V = "io.modelcontextprotocol/protocolVersion";
const INFO = { name: "loupe", version: VERSION };
const INSTRUCTIONS = "loupe reviews a user interface in steps. Call review_start with the page URL (or a source folder, or PNG images). Each result says exactly what to send next: follow it, one step at a time, calling review_step with the review folder it gives you. Findings are checked when you send them; if one is refused, the message says how to fix it. When review_step says all steps are done, call review_report and show the user the report. Use lookup to read the rule behind a check id.";

// Clients that run a large-context agent model: their reviews get full packets by default. Matched as a
// case-insensitive substring of the initialize clientInfo.name; any other name, or none, gets compact
// (sized for a 32k model). An explicit detail argument always wins.
const LARGE_CONTEXT_CLIENTS = ["claude-code", "claude-ai", "claude desktop", "cursor", "codex", "gemini-cli", "vscode", "copilot", "windsurf", "zed", "cline", "continue"];
export const detailFor = (client) => (client && LARGE_CONTEXT_CLIENTS.some((c) => client.toLowerCase().includes(c)) ? "full" : "compact");

const S = (description, extra = {}) => ({ type: "string", description, ...extra });
const B = (description) => ({ type: "boolean", description });
const A = (description, items = { type: "string" }) => ({ type: "array", description, items });
const FINDING = { type: "object", properties: {
  check: S("Check id from the step, or \"other\""), where: S("Ref from the evidence such as B7, a selector, path:line, or the element's exact text"),
  problem: S("What is wrong, as a fact"), fix: S("What to change, specifically; copy fixes quote the new words"),
  impact: S("Blocker, Major, Minor or Polish"), lead: S("Optional: a lead id such as L2, to confirm that lead"),
  evidence: S("Optional: a measurement or a quoted string"),
  house: S("Optional, with a source folder: path:line of the team's own written rule this breaks (a brand book or spec line)"),
} };
const TOOLS = [
  { name: "review_start", description: "Start a design review. Opens and measures the page(s) and returns the first step. Give urls, or source (a folder), or images.",
    inputSchema: { type: "object", properties: {
      urls: A("Page addresses of the running app: http or https, or a file inside the working directory"), source: S("Project folder to scan, inside the working directory"),
      images: A("PNG screenshots, when there is no running page"), target: S("web or apple", { enum: ["web", "apple"] }),
      vision: B("Leave out unless you can see images. Text-only models leave it out."), out: S("Optional folder for the review files"),
      detail: S("Packet size. Left out, loupe picks from the client's name. compact for a context window under 100k tokens", { enum: ["compact", "full"] }),
      storage_state: S("Optional: a Playwright storage state file (inside the working directory) for pages behind a sign-in"),
      wait_for: S("Optional: a CSS selector to wait for after load, for slow pages"),
      states: B("Optional: click controls to record what appears; default on for localhost only"),
    } }, annotations: { title: "Start a design review", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true } },
  { name: "review_step", description: "Send the findings for the current step. Returns what was recorded, how to fix anything refused, and the next step.",
    inputSchema: { type: "object", properties: {
      review: S("The review folder from review_start, or \"latest\""), findings: A("Findings for this step; an empty list if nothing is wrong", FINDING),
      rejected_leads: A("Leads that are wrong, as \"L3: reason\""), clear: A("Check ids you judged and found passing"),
      saw_images: B("true if you looked at this step's screenshots"), skip: S("Skip this step, with the reason; the report lists it as unverified"), done: B("true to move to the next step (the default); false with no findings prints the current step again"),
      summary: S("Red team step: one-sentence verdict, then the most important thing to do"),
      distinctiveness: S("Red team step: authored, partly authored or default-assembled, then the reason"),
      enhancements: A("Red team step: improvements with no defect behind them"),
      reworks: A("Red team step: structural changes, or [\"No rework warranted: reason\"]; most reviews need none", { type: "object", properties: { what: S("What changes"), bar: S("cluster, premise, peer gap, identity or system"), findings: S("Finding ids, such as F2, F5, M1"), cost: S("Cost"), unlocks: S("What it unlocks"), experiment: S("Smallest experiment") } }),
      landscape: A("Red team step: peer products studied", { type: "object", properties: { product: S("Name"), url: S("http url"), date: S("Date checked"), point: S("What it shows") } }),
      rejected: A("Findings you dispute, as \"M2: reason\""),
      assumptions: A("Red team step: what you assumed where nobody could answer"),
      questions: A("Red team step: where a check and the team's own documented decision disagree, the question for the owner"),
      kept: A("Red team step: what looks like a tell but is deliberate, each naming where it is decided"),
      directions: A("Red team step, when the look is not the product's own: 2 or 3 directions. The engine checks each palette (contrast in light and dark, nearness to default palettes); two must differ in accent hue or type", { type: "object", properties: {
        name: S("Name"), idea: S("One sentence tied to the product's subject"),
        roles: { type: "object", description: "base, surface, text, accent, onAccent, focus, selected, error, disabled; each {\"light\": \"#hex\", \"dark\": \"#hex\"}" },
        type: { type: "object", description: "Open-licensed faces: {\"display\": face, \"text\": face, \"mono\": face}" },
        motion: A("Motion tokens", { type: "object", properties: { name: S("Name"), duration: S("Such as 180ms"), easing: S("Such as ease-out"), reduced: S("What happens with reduced motion") } }) } }),
      directions_skipped: S("Red team step: why no directions are proposed"), landscape_skipped: S("Red team step: why no landscape (no web access, say)"),
    }, required: ["review"] }, annotations: { title: "Submit one review step", readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false } },
  { name: "review_report", description: "Write the final report once every step is done. Returns the report.",
    inputSchema: { type: "object", properties: { review: S("The review folder, or \"latest\"") }, required: ["review"] },
    annotations: { title: "Write the review report", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "view_image", description: "Show a screenshot a step listed, by name.",
    inputSchema: { type: "object", properties: { review: S("The review folder, or \"latest\""), name: S("Screenshot name, such as p1-1440-light.png") }, required: ["review", "name"] },
    annotations: { title: "View a screenshot", readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "page_source", description: "Read the reviewed page's saved HTML and scripts, to see what a control does.",
    inputSchema: { type: "object", properties: { review: S("The review folder, or \"latest\""), find: S("Optional: words to find, such as a control's id or text"),
      page: { type: "number", description: "Optional: page number, default 1" }, slice: { type: "number", description: "Optional: slice number, default 1" } }, required: ["review"] },
    annotations: { title: "Read the page source", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "lookup", description: "Read the reference text for a check id or a topic, such as \"content.error-cause\" or \"focus visible\".",
    inputSchema: { type: "object", properties: { query: S("A check id or a few words") }, required: ["query"] },
    annotations: { title: "Look up a rule", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "brief", description: "Before building a component or task, list the checks it must pass.",
    inputSchema: { type: "object", properties: { query: S("What is being built, such as \"modal dialog\"") }, required: ["query"] },
    annotations: { title: "Brief before building", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
  { name: "check_palette", description: "Check a colour palette: contrast of every role pair in light and dark, and distance from common default palettes.",
    inputSchema: { type: "object", properties: { palette: S("The palette as JSON text, or the path of a JSON file") }, required: ["palette"] },
    annotations: { title: "Check a palette", readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } },
];

const MAX_TEXT = 20000; // about 5k tokens

// arg: palette JSON, or a file path (confined to the working or temp directory when strict, as for MCP).
export async function checkPalette(arg, strict = false) {
  const path = /^\s*[[{]/.test(arg) ? null : strict ? confine(arg, "palette") : arg;
  // Only .json files are read, and a parse error names a position, never the text: a path must not
  // become a way to read other files.
  if (path !== null && !/\.json$/i.test(path)) throw new ReviewError("palette is JSON text or the path of a .json file.");
  const text = path === null ? arg : existsSync(path) ? readFileSync(path, "utf8") : null;
  if (text == null) throw new ReviewError("palette is JSON text or the path of an existing .json file.");
  const sketch = parseJSON(text, "palette");
  const r = paletteCheck(sketch);
  return { ok: r.ok, text: r.markdown };
}

export function serve({ input = process.stdin, output = process.stdout, log = (m) => process.stderr.write(`loupe mcp: ${m}\n`) } = {}) {
  // "latest" is the review this session worked on last; with two reviews started it could be either, so
  // it is refused. target: the last started review's, for lookup.
  let latest = null, target, client = null;
  const started = [];
  const inflight = new Set(), cancelled = new Set();
  const send = (m) => output.write(JSON.stringify(m) + "\n");
  const reply = (id, result) => { if (!cancelled.has(id)) send({ jsonrpc: "2.0", id, result }); cancelled.delete(id); };
  const fail = (id, code, message, data) => send({ jsonrpc: "2.0", id, error: { code, message, ...(data ? { data } : {}) } });
  const text = (t, isError = false) => ({ resultType: "complete", content: [{ type: "text", text: t }], isError });

  // A wrong folder (relative, or a temp path re-rooted under the working directory) cost one small model
  // seven calls: when it names no review, the review this session started with that name, or the only
  // one, is used and the reply says so.
  const handle = (a) => {
    const r = String(a.review ?? "").trim();
    if (r && r !== "latest") {
      let dir = null, err = null;
      try { dir = confine(r, "review"); } catch (e) { err = e; }
      if (dir && existsSync(join(dir, "review.json"))) return { dir };
      const same = started.filter((s) => basename(s) === basename(r));
      const pick = same.length === 1 ? same[0] : started.length === 1 ? started[0] : null;
      if (pick) return { dir: pick, note: `No review at ${r}; used ${pick}, the review started in this session.` };
      if (err && !started.length) throw err;
      throw new ReviewError(`No review at ${r}.${started.length ? ` Reviews started in this session: ${started.join(", ")}.` : ""} Pass the folder path that review_start returned, or review="latest" for the review this session used last.`);
    }
    if (started.length > 1) throw new ReviewError(`${started.length} reviews were started in this session (${started.join(", ")}), so "latest" could mean either: pass the review folder instead.`);
    return { dir: latest };
  };
  async function call(name, a, progress) {
    if (name === "review_start") {
      const asked = ["full", "compact"].includes(a.detail) ? a.detail : null, detail = asked || detailFor(client);
      const why = asked ? "" : detail === "full" ? `Full packets, because the client is ${clean(client).slice(0, 40)}; pass detail: compact for a small context.\n`
        : `Compact packets (sized for a 32k context), because ${client ? `the client ${clean(client).slice(0, 40)} is not a known large-context agent` : "the client gave no name"}; pass detail: full if your context window is over 100k tokens.\n`;
      const r = await start({ urls: a.urls, source: a.source, images: a.images, target: a.target, vision: a.vision === true || a.vision === "true", out: a.out, storageState: a.storage_state, waitFor: a.wait_for, states: a.states === undefined ? undefined : a.states === true || a.states === "true", confine: true, allowFile: true, door: "mcp", detail }, progress);
      latest = r.dir; target = r.state.input.target; started.push(r.dir);
      return why + r.text;
    }
    if (name === "review_step" || name === "review_report" || name === "view_image" || name === "page_source") {
      const { dir, note } = handle(a);
      if (!dir) throw new ReviewError("review is missing. Pass the folder path that review_start returned.");
      latest = dir;
      const pre = note ? `${note}\n\n` : "";
      if (name === "review_report") return pre + reportMessage(report(dir, "mcp"), MAX_TEXT - 1000);
      if (name === "page_source") return pre + pageSource(dir, { find: a.find, page: a.page, slice: a.slice }).text;
      // Image content as every supported protocol version shapes it: base64 data with its MIME type.
      if (name === "view_image") { const v = viewImage(dir, a.name ?? ""); return { content: [{ type: "image", data: v.data, mimeType: "image/png" }, { type: "text", text: pre + v.text }] }; }
      const { review, ...rest } = a;
      return pre + step(dir, rest, "mcp").text;
    }
    if (name === "lookup") return lookup(a.query || "", undefined, undefined, target);
    if (name === "brief") return brief(String(a.query || ""), target);
    if (name === "check_palette") return (await checkPalette(typeof a.palette === "object" ? JSON.stringify(a.palette) : String(a.palette || ""), true)).text;
  }

  async function onMessage(m) {
    if (!m || m.jsonrpc !== "2.0" || typeof m.method !== "string") { if (m && m.id !== undefined && !("result" in m || "error" in m)) fail(m.id ?? null, -32600, "Invalid request"); return; }
    const isRequest = m.id !== undefined && m.id !== null;
    if (!isRequest) { if (m.method === "notifications/cancelled" && m.params?.requestId !== undefined) cancelled.add(m.params.requestId); return; }
    const p = m.params || {}, meta = p._meta || {};
    if (meta[V] && !SUPPORTED.includes(meta[V])) return fail(m.id, -32022, "Unsupported protocol version", { supported: SUPPORTED, requested: meta[V] });
    switch (m.method) {
      case "initialize": {
        const v = LEGACY.includes(p.protocolVersion) ? p.protocolVersion : LEGACY[0];
        if (typeof p.clientInfo?.name === "string") client = p.clientInfo.name;
        return reply(m.id, { protocolVersion: v, capabilities: { tools: {} }, serverInfo: INFO, instructions: INSTRUCTIONS });
      }
      case "server/discover":
        return reply(m.id, { resultType: "complete", supportedVersions: SUPPORTED, capabilities: { tools: {} }, _meta: { "io.modelcontextprotocol/serverInfo": INFO }, instructions: INSTRUCTIONS });
      case "ping": return reply(m.id, {});
      case "tools/list": return reply(m.id, { resultType: "complete", tools: TOOLS });
      case "tools/call": {
        const tool = TOOLS.find((t) => t.name === p.name);
        if (!tool) return fail(m.id, -32602, `Unknown tool: ${p.name}. Tools: ${TOOLS.map((t) => t.name).join(", ")}`);
        let args = p.arguments || {};
        if (typeof args === "string") try { args = JSON.parse(args); } catch { args = {}; }
        const token = meta.progressToken;
        let n = 0;
        const progress = token === undefined ? () => {} : (msg) => { if (!cancelled.has(m.id)) send({ jsonrpc: "2.0", method: "notifications/progress", params: { progressToken: token, progress: ++n, message: msg } }); };
        try { const r = await call(p.name, args, progress); return reply(m.id, typeof r === "object" ? { resultType: "complete", ...r, isError: false } : text(r)); }
        catch (e) {
          if (e instanceof ReviewError) return reply(m.id, text(e.message, true));
          log(e.stack || e.message);
          return reply(m.id, text(`loupe hit an internal error: ${e.message}. Try the call again; if it repeats, report it with the review folder.`, true));
        }
      }
      default: return fail(m.id, -32601, `Method not found: ${m.method}`);
    }
  }

  return new Promise((resolveDone) => {
    const rl = createInterface({ input, crlfDelay: Infinity });
    rl.on("line", (line) => {
      if (!line.trim()) return;
      let m;
      try { m = JSON.parse(line); } catch { return fail(null, -32700, "Parse error"); }
      if (Array.isArray(m)) return fail(null, -32600, "Batches are not supported");
      // Each message runs on its own, so a long review_start does not hold up ping.
      const job = onMessage(m).catch((e) => { log(e.stack || e.message); if (m.id != null) fail(m.id, -32603, "Internal error"); }).finally(() => inflight.delete(job));
      inflight.add(job);
    });
    rl.on("close", async () => { await Promise.allSettled([...inflight]); resolveDone(); });
  });
}
