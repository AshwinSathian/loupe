// Minimal generic coding-agent loop over Ollama, for eval runs on pages you trust. The command filter is not a sandbox:
// run it in a container or VM if the page or the model is not trusted.
// Usage: node agent.mjs <skillDir> <workDir> <out.json> <mode skill|mcp> <prompt> [num_ctx] [maxTurns]
import { readFileSync, writeFileSync, readdirSync, realpathSync, mkdirSync } from "node:fs";
import { execFileSync, spawn } from "node:child_process";
import { resolve, dirname } from "node:path";
import readline from "node:readline";
const [,, skill, work, out, mode, prompt, ctx = "32768", max = "40"] = process.argv;
const MODEL = process.env.MODEL || "gpt-oss:20b";
const roots = [skill, work].map((p) => realpathSync(p));
const under = (p, root) => p === root || p.startsWith(root + "/");
const inside = (p) => { const a = resolve(work, p); const r = (() => { try { return realpathSync(a); } catch { return resolve(realpathSync(dirname(a)), a.split("/").pop()); } })(); if (!roots.some((x) => r === x || r.startsWith(x + "/"))) throw new Error("path outside allowed folders"); return r; };
const CAP = 12000; const cap = (s) => s.length > CAP ? s.slice(0, CAP) + `\n[truncated, ${s.length} chars]` : s;
const fnT = (name, description, properties, required) => ({ type: "function", function: { name, description, parameters: { type: "object", properties, required } } });
const str = { type: "string" }, int = { type: "integer" };
let tools = [], impl = {}, sys = "You are a coding agent. Use the tools to do the user's task, then reply with the final result.";
let mcp;
if (mode === "skill") {
  tools = [fnT("read_file", "Read a text file. offset and limit count lines.", { path: str, offset: int, limit: int }, ["path"]), fnT("list_dir", "List a directory", { path: str }, ["path"]), fnT("write_file", "Write a file in the working directory", { path: str, content: str }, ["path", "content"]), fnT("shell", "Run one command without pipes or redirects. Allowed: node, python3, grep, cat, head, sed, ls, wc", { command: str }, ["command"])];
  impl = {
    read_file: ({ path, offset = 1, limit = 400 }) => (offset = Math.max(1, offset), readFileSync)(inside(path), "utf8").split("\n").slice(offset - 1, offset - 1 + limit).join("\n"),
    list_dir: ({ path }) => readdirSync(inside(path)).join("\n"),
    write_file: ({ path, content }) => { const p = inside(path); if (!under(p, realpathSync(work))) throw new Error("only the working directory is writable"); writeFileSync(p, content); return "ok"; },
    shell: ({ command }) => {
      const a = [...command.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g)].map((m) => m[1] ?? m[2] ?? m[3]);
      if (/[|;&<>`$]/.test(command.replace(/"[^"]*"|'[^']*'/g, ""))) throw new Error("no pipes, redirects or substitutions");
      const bin = a.shift(); const s = realpathSync(skill);
      if (bin === "node") { if (!/bin\/loupe\.mjs$/.test(a[0] || "") || !under(inside(a[0]), s)) throw new Error("node may only run the skill's bin/loupe.mjs"); }
      else if (bin === "python3") { if (!/\.py$/.test(a[0] || "") || !under(inside(a[0]), s)) throw new Error("python3 may only run the skill's scripts, script first"); a.unshift("-I"); }
      else if (bin === "sed") { if (a.length !== 3 || a[0] !== "-n" || !/^\d+(,\d+)?p$/.test(a[1])) throw new Error("sed: only sed -n 'N,Mp' file"); inside(a[2]); }
      else if (!["grep", "cat", "head", "ls", "wc"].includes(bin)) throw new Error("command not allowed: " + bin);
      // Every argument that is not a flag must be a path inside the skill or the working folder (grep's pattern excepted).
      else {
        // Short flags that take no value only (grep -e and -f, and every --long form, are refused). A bare number is
        // head's count. Everything else is a path inside the two folders, except grep's pattern, its first plain word.
        const flag = bin === "grep" ? /^-[inrlcHhvwE]+$/ : /^-[A-Za-z0-9]+$/, pat = bin === "grep" ? a.findIndex((y) => !y.startsWith("-")) : -1;
        a.forEach((x, i) => { if (x.startsWith("-")) { if (!flag.test(x)) throw new Error("flag not allowed: " + x); } else if (i !== pat && !/^\d+$/.test(x)) inside(x); });
      }
      try { return execFileSync(bin, a, { cwd: work, encoding: "utf8", timeout: 180000, maxBuffer: 1e8 }); } catch (e) { return `exit ${e.status}\n${e.stdout || ""}\n${e.stderr || ""}`; }
    },
  };
  const desc = /^description: (.*)$/m.exec(readFileSync(`${skill}/SKILL.md`, "utf8"))[1];
  sys += `\nWorking directory: ${work}\nAvailable skill: loupe (${skill}/SKILL.md): ${desc}\nWhen a task matches the skill, read its SKILL.md first and follow it. The user is not available to answer questions.`;
} else {
  const p = spawn("node", [`${skill}/bin/loupe.mjs`, "mcp"], { cwd: work, stdio: ["pipe", "pipe", "inherit"] });
  const pend = new Map(); let id = 0;
  readline.createInterface({ input: p.stdout }).on("line", (l) => { const m = JSON.parse(l); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } });
  const rpc = (method, params) => new Promise((r) => { const i = ++id; pend.set(i, r); p.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: i, method, params }) + "\n"); });
  const init = await rpc("initialize", { protocolVersion: "2025-11-25", capabilities: {}, clientInfo: { name: "t", version: "0" } });
  p.stdin.write(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }) + "\n");
  const l = await rpc("tools/list", {});
  tools = l.result.tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.inputSchema } }));
  for (const t of l.result.tools) impl[t.name] = async (a) => { const r = await rpc("tools/call", { name: t.name, arguments: a }); return r.error ? "ERROR " + r.error.message : (r.result.isError ? "ERROR " : "") + r.result.content.map((c) => c.text || "").join("\n"); };
  sys += `\nThe user is not available to answer questions.\n${init.result.instructions || ""}`; mcp = p;
}
const messages = [{ role: "system", content: sys }, { role: "user", content: prompt }];
const log = { mode, ctx, turns: [], started: Date.now() };
let empty = 0;
for (let t = 0; t < +max; t++) {
  const r = await fetch("http://localhost:11434/api/chat", { method: "POST", body: JSON.stringify({ model: MODEL, messages, tools, stream: false, options: { num_ctx: +ctx, temperature: 0.3, seed: +(process.env.SEED || 1) } }), signal: AbortSignal.timeout(900000) }).then((r) => r.json()).catch((e) => ({ error: String(e) }));
  if (r.error) { log.error = r.error; console.log("ERR", r.error); if (++empty > 2) break; messages.push({ role: "user", content: "Your last tool call could not be parsed. Try again." }); continue; }
  const m = r.message; messages.push(m);
  log.turns.push({ prompt_tokens: r.prompt_eval_count, out: r.eval_count, calls: (m.tool_calls || []).map((c) => c.function), text: m.content });
  console.log(`#${t} in=${r.prompt_eval_count} out=${r.eval_count} ${(m.tool_calls || []).map((c) => c.function.name + " " + JSON.stringify(c.function.arguments).slice(0, 160)).join(" | ") || "TEXT " + m.content.length}`);
  if (!m.tool_calls?.length) { if (m.content.trim()) { log.final = m.content; break; } if (++empty > 2) break; messages.push({ role: "user", content: "Continue." }); continue; }
  for (const c of m.tool_calls) { let res; try { res = impl[c.function.name] ? await impl[c.function.name](c.function.arguments || {}) : "ERROR no such tool"; } catch (e) { res = "ERROR " + e.message; } res = cap(String(res)); log.turns.at(-1).results = [...(log.turns.at(-1).results || []), res.slice(0, 1500)]; messages.push({ role: "tool", tool_name: c.function.name, content: res }); }
}
log.seconds = Math.round((Date.now() - log.started) / 1000);
writeFileSync(out, JSON.stringify(log, null, 1)); if (log.final) writeFileSync(out.replace(/json$/, "md"), log.final);
mcp?.kill(); console.log("done", log.seconds, "s", log.final ? log.final.length : "no final");
