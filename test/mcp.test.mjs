// The MCP server over a real child process, and one end-to-end review of evals/fixtures/sloppy-app.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { readFileSync } from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CHECKS = fileURLToPath(new URL("./fixtures/review/checks", import.meta.url));

function server() {
  const p = spawn(process.execPath, ["--input-type=module", "-e", `const { main } = await import(${JSON.stringify(pathToFileURL(`${ROOT}lib/cli-review.mjs`).href)}); process.exitCode = await main(["mcp"]);`],
    { cwd: ROOT, env: { ...process.env, LOUPE_CHECKS_DIR: CHECKS }, stdio: ["pipe", "pipe", "pipe"] });
  const lines = [], waiters = [];
  createInterface({ input: p.stdout }).on("line", (l) => { lines.push(l); waiters.splice(0).forEach((w) => w()); });
  let id = 0;
  const raw = (s) => p.stdin.write(s + "\n");
  const until = async (pred) => { for (;;) { const hit = lines.map((l) => JSON.parse(l)).find(pred); if (hit) return hit; await new Promise((r) => waiters.push(r)); } };
  const send = (method, params, extra = {}) => { const i = ++id; raw(JSON.stringify({ jsonrpc: "2.0", id: i, method, params, ...extra })); return i; };
  const call = async (method, params) => { const i = send(method, params); return until((m) => m.id === i); };
  const exit = new Promise((r) => p.on("exit", (code) => r(code)));
  return { p, lines, raw, send, until, call, exit, order: () => lines.map((l) => JSON.parse(l)) };
}

test("mcp: handshake, flat schemas, errors, ping during long work, progress, clean exit", { timeout: 180000 }, async (t) => {
  const s = server();
  t.after(() => s.p.kill());
  const init = await s.call("initialize", { protocolVersion: "1999-01-01", capabilities: {}, clientInfo: { name: "t", version: "0" } });
  assert.equal(init.result.protocolVersion, "2025-11-25");
  assert.ok(init.result.instructions.split(/\s+/).length < 120);
  s.raw(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }));
  const modern = await s.call("tools/list", { _meta: { "io.modelcontextprotocol/protocolVersion": "1900-01-01" } });
  assert.equal(modern.error.code, -32022);
  const list = await s.call("tools/list", {});
  assert.deepEqual(list.result.tools.map((t) => t.name), ["review_start", "review_step", "review_report", "view_image", "page_source", "lookup", "brief", "check_palette"]);
  assert.doesNotMatch(JSON.stringify(list.result.tools), /\$ref|oneOf|anyOf|allOf/);
  for (const t of list.result.tools) assert.equal(typeof t.annotations.readOnlyHint, "boolean");
  assert.equal((await s.call("tools/call", { name: "nope", arguments: {} })).error.code, -32602);
  assert.equal((await s.call("no/such", {})).error.code, -32601);
  s.raw("{not json");
  await s.until((m) => m.error?.code === -32700);
  const outside = await s.call("tools/call", { name: "review_start", arguments: { urls: ["file:///etc/hosts"] } });
  assert.equal(outside.result.isError, true);
  assert.match(outside.result.content[0].text, /inside the working directory/);
  assert.ok(["storage_state", "wait_for"].every((k) => k in list.result.tools[0].inputSchema.properties));
  const state = await s.call("tools/call", { name: "review_start", arguments: { urls: ["http://127.0.0.1:9/"], storage_state: "/etc/signin-state.json" } });
  assert.equal(state.result.isError, true);
  assert.doesNotMatch(state.result.content[0].text, /signin-state/);

  // A real review: ping is answered while review_start is still measuring.
  const url = pathToFileURL(`${ROOT}evals/fixtures/sloppy-app/index.html`).href;
  const startId = s.send("tools/call", { name: "review_start", arguments: { urls: url }, _meta: { progressToken: "p1" } });
  const pingId = s.send("ping", {});
  const started = await s.until((m) => m.id === startId);
  const order = s.order();
  assert.ok(order.findIndex((m) => m.id === pingId) < order.findIndex((m) => m.id === startId), "ping waited for review_start");
  const prog = order.filter((m) => m.method === "notifications/progress").map((m) => m.params.progress);
  assert.ok(prog.length >= 2 && prog.every((v, i) => !i || v > prog[i - 1]));
  assert.equal(started.result.isError, false, started.result.content[0].text);
  const text = started.result.content[0].text;
  assert.match(text, /Step 1 of 8: purpose/);
  assert.match(text, /M1 Blocker/);
  // The same measuring as the CLI: the glass panel's white text is settled from pixels.
  assert.match(text, /M\d Blocker: \d text elements on one background \(.*"Swell height".*\) measure [\d.]+:1 to [\d.]+:1, #ffffff on #/);
  assert.ok(text.length < 20000);
  // view_image: a listed screenshot comes back as MCP image content; any other name is refused.
  const img = await s.call("tools/call", { name: "view_image", arguments: { review: "latest", name: "p1-1440-light.png" } });
  assert.equal(img.result.content[0].type, "image");
  assert.equal(img.result.content[0].mimeType, "image/png");
  assert.match(img.result.content[0].data, /^iVBORw0KGgo/);
  const bad = await s.call("tools/call", { name: "view_image", arguments: { review: "latest", name: "../evidence.json" } });
  assert.equal(bad.result.isError, true);
  const src = await s.call("tools/call", { name: "page_source", arguments: { review: "latest", find: "toast" } });
  assert.match(src.result.content[0].text, /<page-data>[\s\S]*toast\.classList\.add\('on'\)/);

  let r;
  for (let i = 0; i < 8; i++) {
    // The red team ends with its summary and verdict.
    const rt = i === 7 ? { summary: "A surf forecast whose conditions panel fails contrast.", distinctiveness: "default-assembled: a template hero and cards" } : {};
    r = await s.call("tools/call", { name: "review_step", arguments: { review: "latest", findings: [], ...rt } });
    assert.equal(r.result.isError, false);
    assert.ok(r.result.content[0].text.length < 20000);
  }
  assert.match(r.result.content[0].text, /All 8 steps are done/);
  const rep = await s.call("tools/call", { name: "review_report", arguments: { review: "latest" } });
  // The message is short; the full report, Coverage included, is in the file it names.
  const path = /the path of the full report, (\S+report\.md),/.exec(rep.result.content[0].text)[1];
  assert.match(readFileSync(path, "utf8"), /\| Text contrast \(1\.4\.3\) \| Measured \|/);

  // stdout held nothing but JSON-RPC, and closing stdin ends the server cleanly.
  for (const l of s.lines) assert.equal(JSON.parse(l).jsonrpc, "2.0");
  s.p.stdin.end();
  assert.equal(await s.exit, 0);
});

test("check_palette: reads only .json files and never echoes file content in a parse error", async () => {
  const { checkPalette } = await import("../lib/mcp.mjs");
  const { mkdtempSync, writeFileSync } = await import("node:fs");
  const { tmpdir } = await import("node:os");
  const { join } = await import("node:path");
  const d = mkdtempSync(join(tmpdir(), "loupe-pal-"));
  writeFileSync(join(d, "notes.txt"), "SECRET-LINE");
  await assert.rejects(checkPalette(join(d, "notes.txt"), true), (e) => /\.json/.test(e.message) && !/SECRET/.test(e.message));
  writeFileSync(join(d, "p.json"), '{"light": SECRET-VALUE}');
  await assert.rejects(checkPalette(join(d, "p.json"), true), (e) => /not valid JSON/.test(e.message) && !/SECRET/.test(e.message));
  await assert.rejects(checkPalette('{"x": SECRET-INLINE', true), (e) => /not valid JSON/.test(e.message) && !/SECRET/.test(e.message));
});

test("mcp: \"latest\" is refused once two reviews were started; lookup follows the started review's target", { timeout: 60000 }, async (t) => {
  const s = server();
  t.after(() => s.p.kill());
  await s.call("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "t", version: "0" } });
  const startRn = () => s.call("tools/call", { name: "review_start", arguments: { source: "test/fixtures/review/rn-app" } });
  const a = await startRn();
  assert.equal(a.result.isError, false, a.result.content[0].text);
  assert.match(a.result.content[0].text, /target apple/);
  const look = await s.call("tools/call", { name: "lookup", arguments: { query: "icons" } });
  assert.match(look.result.content[0].text.split("\n")[0], /\(references\/apple\//);
  const b = await startRn();
  const dirs = [a, b].map((r) => /Review folder: (.+)/.exec(r.result.content[0].text)[1]);
  const latest = await s.call("tools/call", { name: "review_step", arguments: { review: "latest", findings: [] } });
  assert.equal(latest.result.isError, true);
  for (const d of dirs) assert.ok(latest.result.content[0].text.includes(d));
  const named = await s.call("tools/call", { name: "review_step", arguments: { review: dirs[0], findings: [] } });
  assert.equal(named.result.isError, false, named.result.content[0].text);
  // A temp folder re-rooted under the working directory: the started review with that name is used, and said.
  const base = dirs[1].split("/").pop();
  const rerooted = await s.call("tools/call", { name: "review_step", arguments: { review: `${process.cwd()}/${base}`, findings: [] } });
  assert.equal(rerooted.result.isError, false, rerooted.result.content[0].text);
  assert.ok(rerooted.result.content[0].text.startsWith(`No review at ${process.cwd()}/${base}; used ${dirs[1]}`));
  const wrong = await s.call("tools/call", { name: "review_report", arguments: { review: "loupe-review-nothing" } });
  assert.equal(wrong.result.isError, true);
  assert.match(wrong.result.content[0].text, /Reviews started in this session: .*review="latest"/);
  s.p.stdin.end();
  assert.equal(await s.exit, 0);
});

test("mcp: packet size follows the client's name unless detail is given, and the first packet says which and why", { timeout: 60000 }, async (t) => {
  const { detailFor } = await import("../lib/mcp.mjs");
  assert.deepEqual(["claude-code", "Cursor", "Visual Studio Code", "vscode-copilot", "t", "", null].map(detailFor), ["full", "full", "compact", "full", "compact", "compact", "compact"]);
  const s = server();
  t.after(() => s.p.kill());
  await s.call("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "claude-code", version: "2" } });
  const run = async (args) => {
    const r = await s.call("tools/call", { name: "review_start", arguments: { source: "test/fixtures/review/rn-app", ...args } });
    const text = r.result.content[0].text, dir = /Review folder: (.+)/.exec(text)[1];
    return { text, detail: JSON.parse(readFileSync(`${dir}/review.json`, "utf8")).detail };
  };
  const auto = await run({});
  assert.equal(auto.detail, "full");
  assert.match(auto.text, /^Full packets, because the client is claude-code; pass detail: compact for a small context\.\nReview folder: /);
  const asked = await run({ detail: "compact" });
  assert.equal(asked.detail, "compact");
  assert.match(asked.text, /^Review folder: /);
  s.p.stdin.end();
  assert.equal(await s.exit, 0);
});
