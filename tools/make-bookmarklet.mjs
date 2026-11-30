// Prints a `javascript:` URL that runs scripts/measure.js on the open page and shows the result in a panel
// (tools/bookmarklet/panel.js). Save it as a bookmark's address: node tools/make-bookmarklet.mjs | pbcopy
// One width, one colour scheme, one motion setting; a full loupe review measures twelve combinations.
import { readFileSync } from "node:fs";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const strip = (src) => src.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n").trim().replace(/;$/, "");

export const bookmarkletCode = () =>
  `(()=>{try{const r=(${strip(read("../scripts/measure.js"))})();(${strip(read("./bookmarklet/panel.js"))})(r)}catch(e){alert('loupe could not measure this page: '+e.message)}})()`;

if (process.argv[1] === new URL(import.meta.url).pathname) {
  const code = bookmarkletCode();
  process.stdout.write("javascript:" + encodeURIComponent(code) + "\n");
  if (process.argv.includes("--code")) process.stderr.write(`${code.length} characters of code\n`);
}
