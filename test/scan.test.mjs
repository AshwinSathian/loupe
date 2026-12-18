import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { execFile } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";

const bin = new URL("../bin/loupe.mjs", import.meta.url).pathname;
const scan = (args, env = process.env) => new Promise((resolve) =>
  execFile(process.execPath, [bin, "scan", ...args], { timeout: 60000, env }, (err, stdout, stderr) => resolve({ code: err ? err.code : 0, stdout, stderr })));

test("scan: path:line with guide ids, exit 1 on Major, 0 on Minor only, 2 on usage or no python3", async () => {
  const dir = mkdtempSync(join(tmpdir(), "loupe-scan-"));
  mkdirSync(join(dir, "node_modules"));
  writeFileSync(join(dir, "node_modules", "x.html"), '<meta name="viewport" content="user-scalable=no">');
  writeFileSync(join(dir, "copy.js"), "const b = JSON.parse(JSON.stringify(a));\n");
  const minor = await scan([dir]);
  assert.equal(minor.code, 0, minor.stderr);
  assert.match(minor.stdout, /^copy\.js:1 {2}Minor {2}json-deep-clone \(guide js\) {2}/m);
  assert.match(minor.stdout, /1 finding, 0 rated Major or higher \(web_scan\.py\)/);
  writeFileSync(join(dir, "index.html"), '<head>\n<meta name="viewport" content="width=device-width, user-scalable=no">\n</head>');
  const major = await scan([dir, "--json"]);
  assert.equal(major.code, 1, major.stderr);
  const out = JSON.parse(major.stdout);
  assert.deepEqual(out.scanners, ["web_scan.py"]);
  assert.deepEqual(out.findings.map((f) => `${f.file}:${f.line} ${f.rule} ${f.hint}`).sort(), ["copy.js:1 json-deep-clone Minor", "index.html:2 viewport-zoom-disabled Major"]);
  // Swift in the folder adds the Swift scan.
  writeFileSync(join(dir, "V.swift"), 'Text("Hi").font(.system(size: 12))\n');
  const swift = JSON.parse((await scan([dir, "--json"])).stdout);
  assert.deepEqual(swift.scanners, ["web_scan.py", "swift_scan.py"]);
  assert.ok(swift.findings.some((f) => f.rule === "fixed-font" && f.file === "V.swift" && f.guide === null));
  for (const r of [await scan([]), await scan([join(dir, "nope")]), await scan([dir, "--nope"]), await scan([dir], { PATH: "" })]) {
    assert.equal(r.code, 2, r.stdout);
    assert.equal(r.stderr.trim().split("\n").length, 1, r.stderr);
  }
  assert.match((await scan([dir], { PATH: "" })).stderr, /python3 is not installed/);
});
