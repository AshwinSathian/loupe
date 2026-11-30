// Fetches every URL in README.md and fails on any that does not answer 2xx. Network needed; not part of `npm test`.
// Usage: node tools/check-readme-links.mjs [ref]   (ref replaces `main` in this repository's own URLs, to test a branch before merge)
import { readFileSync } from "node:fs";

const ref = process.argv[2];
const readme = readFileSync(new URL("../README.md", import.meta.url), "utf8");
const urls = new Set([...readme.matchAll(/\]\((https:\/\/[^)\s]+)\)|(?:src|href)="(https:\/\/[^"]+)"/g)].map((m) => m[1] ?? m[2]));
const fix = (u) => (ref ? u.replace(/(AshwinSathian\/loupe\/(?:blob|tree)\/|AshwinSathian\/loupe\/)main\//, `$1${ref}/`) : u);
const bad = [];
await Promise.all([...urls].map(async (u) => {
  // npmjs.com answers scripts with 403 whatever the package; skip it, the badge and the package are checked by other means.
  if (/^https:\/\/www\.npmjs\.com\//.test(u)) return;
  const target = fix(u).split("#")[0];
  for (const method of ["HEAD", "GET"]) {
    try {
      const r = await fetch(target, { method, redirect: "follow", headers: { "user-agent": "loupe-readme-link-check" } });
      if (r.ok) return;
      if (method === "GET") bad.push(`${r.status} ${u}`);
    } catch (e) { if (method === "GET") bad.push(`ERR ${u} ${e.message}`); }
  }
}));
console.log(`${urls.size} URLs checked`);
if (bad.length) { console.error(bad.sort().join("\n")); process.exit(1); }
