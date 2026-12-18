// The `review`, `lookup`, `palette` and `mcp` subcommands of bin/loupe.mjs. main(argv) gets the arguments
// after `loupe` and returns an exit code: 0 done, 1 a step had refused findings or the palette fails,
// 2 usage or run error.
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { start, step, report, reportMessage, ReviewError } from "./review.mjs";
import { lookup } from "./checks.mjs";

const HELP = `Usage:
  loupe review start <url>... [--source <dir>] [--image <png>]... [--target web|apple] [--vision] [--out <dir>] [--allow-file]
      [--storage-state <file>] [--wait-for <selector>] [--timeout <ms>]
  loupe review step <dir> [--findings <file.json>|-] [--skip <reason>]
  loupe review report <dir>
  loupe lookup <words>
  loupe palette <palette.json>
  loupe mcp`;

const PALETTE_HELP = `Usage: loupe palette <palette.json>
Checks a palette's contrast pairs, colour-vision collapses and nearness to catalogued default palettes.
The file holds a "roles" object; each role is {"light": hex, "dark": hex}, or "none" where the product has no such state:
  {"name": "Harbour", "roles": {
    "base": {"light": "#f4f6f8", "dark": "#0b1620"}, "surface": {"light": "#ffffff", "dark": "#13212d"},
    "text": {"light": "#0b1620", "dark": "#e8eef2"}, "accent": {"light": "#a3126a", "dark": "#ff7ac0"},
    "onAccent": {"light": "#ffffff", "dark": "#0b1620"}, "focus": {"light": "#0b1620", "dark": "#ffd166"},
    "selected": {"light": "#4b6a82", "dark": "#6f93ad"}, "error": {"light": "#b3261e", "dark": "#ff9a8f"},
    "disabled": {"light": "#5b6b73", "dark": "#8fa1a8"}}}
textMuted is optional.`;

// Waits until stdout has taken the text, so the caller can exit at once without cutting a pipe short.
const out = (s) => new Promise((r) => process.stdout.write(s.endsWith("\n") ? s : s + "\n", r));
const err = (s) => process.stderr.write(`loupe: ${s}\n`);

export async function main(argv) {
  const [cmd, ...rest] = argv;
  if (rest.some((a) => a === "--help" || a === "-h")) { await out(cmd === "palette" ? PALETTE_HELP : HELP); return 0; }
  try {
    if (cmd === "mcp") {
      // stdout belongs to the protocol: anything a library logs goes to stderr instead.
      console.log = console.info = console.warn = console.error;
      const { serve } = await import("./mcp.mjs");
      await serve();
      return 0;
    }
    if (cmd === "lookup") { await out(lookup(rest.join(" "))); return 0; }
    if (cmd === "palette") {
      if (!rest[0]) { err(`palette needs a JSON file\n\n${PALETTE_HELP}`); return 2; }
      const { checkPalette } = await import("./mcp.mjs");
      const r = await checkPalette(rest[0]);
      await out(r.text);
      return r.ok ? 0 : 1;
    }
    if (cmd !== "review") { err(`unknown command ${cmd}\n\n${HELP}`); return 2; }
    const [sub, ...args] = rest;
    const { values: o, positionals: pos } = parseArgs({ args, allowPositionals: true, options: {
      source: { type: "string" }, image: { type: "string", multiple: true }, target: { type: "string" }, vision: { type: "boolean" },
      out: { type: "string" }, "allow-file": { type: "boolean" }, "storage-state": { type: "string" }, "wait-for": { type: "string" }, timeout: { type: "string" }, findings: { type: "string" }, skip: { type: "string" },
    } });
    if (sub === "start") {
      const r = await start({ urls: pos, source: o.source, images: o.image, target: o.target, vision: !!o.vision, out: o.out, allowFile: !!o["allow-file"], storageState: o["storage-state"], waitFor: o["wait-for"], timeout: o.timeout, door: "cli" }, (m) => err(m));
      await out(r.text);
      return 0;
    }
    if (!pos[0]) { err(`${sub || "review"} needs the review folder\n\n${HELP}`); return 2; }
    if (sub === "step") {
      let input = {};
      if (o.findings) {
        const text = readFileSync(o.findings === "-" ? 0 : o.findings, "utf8");
        // The file may hold a findings list, one finding, or an object with findings and the red-team fields.
        const STEP_KEY = /^(findings|done|skip|rejected(_leads)?|summary|distinctiveness|enhancements|reworks|landscape)$/i;
        try { const j = JSON.parse(text); input = j && typeof j === "object" && !Array.isArray(j) && Object.keys(j).some((k) => STEP_KEY.test(k)) ? j : { findings: j }; } catch { input = { findings: text }; }
      }
      if (o.skip) input.skip = o.skip;
      const r = step(pos[0], input, "cli");
      await out(r.text);
      return r.ok ? 0 : 1;
    }
    if (sub === "report") { const r = report(pos[0], "cli"); await out(reportMessage(r)); return r.path ? 0 : 1; }
    err(`unknown review command ${sub}\n\n${HELP}`);
    return 2;
  } catch (e) {
    if (e instanceof ReviewError || e.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION" || e.code === "ENOENT") { err(e.message); return 2; }
    throw e;
  }
}
