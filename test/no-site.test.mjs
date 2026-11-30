import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

// The website was removed on purpose (last state: git tag site-final). Nothing may point at it again.
// The plan that records the removal has to name what it removed, so it is the one exception.
const BANNED = [/loupe\.ashwinsathian\.com/i, /loupe-site/i, /(^|[^\w-])site\//, /former-site/i];
const root = new URL("..", import.meta.url).pathname;
const files = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);

test("no tracked file mentions the old website or a site/ directory", () => {
  const hits = [];
  for (const f of files) {
    if (f === "test/no-site.test.mjs" || f.startsWith("docs/plans/readme-home/") || /\.(png|gif|jpg|webp|woff2?|tgz|gz)$/.test(f)) continue;
    let text;
    try { text = readFileSync(root + f, "utf8"); } catch (e) { if (e.code !== "ENOENT") throw e; continue; }
    text.split("\n").forEach((line, i) => BANNED.forEach((re) => re.test(line) && hits.push(`${f}:${i + 1}`)));
  }
  assert.deepEqual(hits, []);
});

test("site/ does not exist in the tree", () => {
  assert.ok(!files.some((f) => f.startsWith("site/")));
});
