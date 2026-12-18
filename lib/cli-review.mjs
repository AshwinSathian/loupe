// The `review`, `lookup`, `brief`, `palette` and `mcp` subcommands of bin/loupe.mjs. main(argv) gets the arguments
// after `loupe` and returns an exit code: 0 done, 1 a step had refused findings or the palette fails,
// 2 usage or run error.
import { readFileSync, writeFileSync } from "node:fs";
import { parseArgs } from "node:util";
import { start, step, report, reportMessage, reviewSarif, verify, pageSource, ReviewError } from "./review.mjs";
import { lookup, brief } from "./checks.mjs";
import { PALETTE_HELP } from "./palette.mjs";
import { clean } from "./findings.mjs";

const HELP = `Usage:
  loupe review start <url>... [--compact|--full] [--states|--no-states] [--source <dir>] [--image <png>]... [--target web|apple] [--vision] [--out <dir>]
      [--allow-file] [--storage-state <file>] [--wait-for <selector>] [--timeout <ms>]
                                           measure the page(s) and print step 1 of 8
  loupe review step <dir> [--findings <file.json>|-] [--skip <reason>]
                                           send the findings for the current step and print the next one
  loupe review report <dir> [--sarif <file>]
                                           write report.md once every step is done; --sarif also writes the
                                           measured and judged findings as SARIF 2.1.0
  loupe review source <dir> [--find <words>] [--page <n>] [--slice <n>]
                                           read the page's saved HTML and scripts (what a control does), in slices
  loupe review verify <dir> [--allow-file] [--storage-state <file>] [--wait-for <selector>] [--timeout <ms>]
                                           after fixing: measure the pages again and write verify.md (fixed,
                                           still present, new; judged findings listed to check by eye)
  loupe lookup <words>                     the reference section for a check id, a guide id or a topic
  loupe brief <words> [--target web|apple] before building something: the checks it must pass, as a checklist
  loupe palette <palette.json>             check a colour scheme (loupe palette --help has the file format)
  loupe mcp                                the same review as an MCP server on stdio

review start options (give urls, --source, --image, or any mix):
  --source <dir>         project folder to scan with web_scan.py and, when it holds Swift, swift_scan.py (needs python3)
  --image <png>          a screenshot to review when there is no running page; repeat for more
  --target web|apple     which rules apply (default: web; apple when --source holds Swift and no url is given)
  --vision               the model can open image files: image checks are asked for, not listed as unverified
  --compact, --full      packet size. --full (the default here) gives every check's whole rule and all the evidence;
                         use --compact when the model's context window is under about 100,000 tokens
  --out <dir>            review folder (default: a new folder in the system temp directory)
  --states, --no-states  click each control and submit each form empty in a separate browser, recording what
                         appears (writes and other sites blocked); default: on for localhost, off elsewhere
  --allow-file, --storage-state <file>, --wait-for <selector>, --timeout <ms>   as for measuring (loupe --help)

review step:
  <dir>                  the review folder that review start printed
  --findings <file>      JSON: a list of findings, [] when nothing is wrong, or an object with "findings" and
                         the red-team fields. - reads stdin. Left out, the current step is printed again.
  --skip <reason>        skip the current step; the report lists it as unverified with the reason
  In the object form, "clear" lists the check ids judged and passing (the report lists the rest as not answered),
  and "saw_images": true says you opened the step's screenshots, so its image checks count.
  A finding: {"check": id from the step, "where": ref, selector, path:line or exact text, "problem": ...,
              "fix": ..., "impact": Blocker|Major|Minor|Polish, "lead": optional L id, "evidence": optional}

Exit codes: 0 done, 1 a finding was refused (the output says what to change), verify found a measured failure
still present or new, or the palette fails; 2 usage or run error (verify: a page could not be loaded).`;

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
    if (cmd === "brief") {
      const { values: b, positionals: w } = parseArgs({ args: rest, allowPositionals: true, options: { target: { type: "string" } } });
      if (b.target && !["web", "apple"].includes(b.target)) { err(`--target is web or apple, not ${b.target}`); return 2; }
      await out(brief(w.join(" "), b.target || "web"));
      return 0;
    }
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
      out: { type: "string" }, "allow-file": { type: "boolean" }, "storage-state": { type: "string" }, "wait-for": { type: "string" }, timeout: { type: "string" }, findings: { type: "string" }, skip: { type: "string" }, find: { type: "string" }, page: { type: "string" }, slice: { type: "string" }, sarif: { type: "string" }, compact: { type: "boolean" }, full: { type: "boolean" }, states: { type: "boolean" }, "no-states": { type: "boolean" },
    } });
    if (sub === "start") {
      const r = await start({ urls: pos, source: o.source, images: o.image, target: o.target, vision: !!o.vision, out: o.out, allowFile: !!o["allow-file"], storageState: o["storage-state"], waitFor: o["wait-for"], timeout: o.timeout, door: "cli", detail: o.compact ? "compact" : "full", states: o["no-states"] ? false : o.states ? true : undefined }, (m) => err(m));
      await out(r.text);
      return 0;
    }
    if (!pos[0]) { err(`${sub || "review"} needs the review folder\n\n${HELP}`); return 2; }
    if (sub === "step") {
      let input = {};
      if (o.findings) {
        const text = readFileSync(o.findings === "-" ? 0 : o.findings, "utf8");
        // The file may hold a findings list, one finding, or an object with findings and the red-team fields.
        const STEP_KEY = /^(findings|done|skip|rejected(_leads)?|summary|distinctiveness|enhancements|reworks|landscape(_skipped)?|assumptions|directions(_skipped)?|clear|saw_images)$/i;
        try { const j = JSON.parse(text); input = j && typeof j === "object" && !Array.isArray(j) && Object.keys(j).some((k) => STEP_KEY.test(k)) ? j : { findings: j }; } catch { input = { findings: text }; }
      }
      if (o.skip) input.skip = o.skip;
      const r = step(pos[0], input, "cli");
      await out(r.text);
      return r.ok ? 0 : 1;
    }
    if (sub === "source") { await out(pageSource(pos[0], { find: o.find, page: o.page, slice: o.slice }, "cli").text); return 0; }
    if (sub === "verify") { const r = await verify(pos[0], { allowFile: !!o["allow-file"], storageState: o["storage-state"], waitFor: o["wait-for"], timeout: o.timeout }, (m) => err(clean(m))); await out(r.text); return r.failed ? 2 : r.ok ? 0 : 1; }
    if (sub === "report") {
      const r = report(pos[0], "cli");
      if (r.path && o.sarif) writeFileSync(o.sarif, JSON.stringify(reviewSarif(pos[0]), null, 1) + "\n");
      await out(reportMessage(r));
      return r.path ? 0 : 1;
    }
    err(`unknown review command ${sub}\n\n${HELP}`);
    return 2;
  } catch (e) {
    if (e instanceof ReviewError || e.code === "ERR_PARSE_ARGS_UNKNOWN_OPTION" || e.code === "ENOENT") { err(clean(e.message)); return 2; }
    throw e;
  }
}
