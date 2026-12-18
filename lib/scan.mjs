// `loupe scan <dir>`: the source scanners on their own, no browser, for an agent's edit loop and for CI.
// Runs scripts/web_scan.py and, when the folder holds Swift, scripts/swift_scan.py (as review --source does).
// main(argv) returns an exit code: 0 nothing rated Major or higher, 1 such a finding, 2 usage error or no python3.
import { execFile } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { SKILL_DIR } from "./runner.mjs";
import { clean } from "./findings.mjs";

export const SCAN_HELP = `Usage: loupe scan <dir> [--json]

Scans source for legacy web patterns (each names the Modern Web Guidance guide that replaces it) and, when the
folder holds Swift, for SwiftUI, UIKit and React Native text and button problems. No browser; needs python3.
Prints one line per finding: path:line, impact hint, rule, guide id, detail.

  --json      print one JSON object instead: { scanners, findings: [{ rule, guide, file, line, hint, detail }] }

Exit codes: 0 nothing rated Major or higher, 1 a Major or Blocker finding, 2 usage error or python3 missing.
Each finding is a lead to confirm in the file: the hint is the usual impact, not a verdict.`;

const SKIP = new Set(["node_modules", "dist", "build", "Pods", "vendor", "coverage", "out", "DerivedData"]);
const hasSwift = (dir, depth = 0) => {
  if (depth > 12) return false;
  for (const f of readdirSync(dir)) {
    if (f.startsWith(".") || SKIP.has(f)) continue;
    if (f.endsWith(".swift")) return true;
    const p = join(dir, f);
    try { if (statSync(p).isDirectory() && hasSwift(p, depth + 1)) return true; } catch { /* unreadable or broken link */ }
  }
  return false;
};
const py = (script, dir) => new Promise((res) => execFile("python3", ["-I", join(SKILL_DIR, "scripts", script), dir], { maxBuffer: 1e8, timeout: 300000 }, (err, stdout, stderr) => res({ err, stdout, stderr })));

export async function main(argv) {
  const say = (m) => { process.stderr.write(`loupe: ${clean(m)}\n`); return 2; };
  let a;
  try { a = parseArgs({ args: argv, allowPositionals: true, options: { json: { type: "boolean" }, help: { type: "boolean", short: "h" } } }); }
  catch (e) { return say(`${e.message} (loupe scan --help lists the options)`); }
  if (a.values.help) { console.log(SCAN_HELP); return 0; }
  const dir = a.positionals[0];
  if (!dir || a.positionals.length > 1) return say("give one folder to scan: loupe scan <dir>");
  try { if (!statSync(dir).isDirectory()) return say(`not a folder: ${dir}`); } catch { return say(`folder not found: ${dir}`); }
  const scanners = ["web_scan.py", ...(hasSwift(dir) ? ["swift_scan.py"] : [])];
  const findings = [], seen = new Set();
  for (const s of scanners) {
    const r = await py(s, dir);
    if (r.err && r.err.code === "ENOENT") return say("python3 is not installed; loupe scan needs it");
    let out;
    try { out = JSON.parse(r.stdout); } catch { return say(`${s} failed: ${(r.stderr || r.err?.message || "").split("\n")[0]}`); }
    for (const f of out.findings || []) {
      const k = `${f.rule}|${f.file}|${f.line}`;
      if (!seen.has(k)) { seen.add(k); findings.push({ rule: f.rule, guide: f.guide ?? null, file: f.file, line: f.line, hint: f.hint, detail: f.detail }); }
    }
  }
  const major = findings.filter((f) => f.hint === "Major" || f.hint === "Blocker").length;
  if (a.values.json) console.log(JSON.stringify({ scanners, findings }, null, 2));
  else {
    for (const f of findings) console.log(`${clean(f.file)}:${f.line}  ${f.hint}  ${f.rule}${f.guide ? ` (guide ${f.guide})` : ""}  ${clean(f.detail)}`);
    console.log(`loupe scan: ${findings.length} finding${findings.length === 1 ? "" : "s"}, ${major} rated Major or higher (${scanners.join(", ")})`);
  }
  return major ? 1 : 0;
}
