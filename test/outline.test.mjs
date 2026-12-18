import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chromium } from "playwright";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const src = read("../scripts/outline.js");
let browser, page;
before(async () => { browser = await chromium.launch(); page = await browser.newPage({ viewport: { width: 1280, height: 800 } }); });
after(() => browser.close());

async function outline(html, opts = {}) {
  await page.setContent(html);
  await page.waitForFunction(() => document.readyState === "complete");
  return page.evaluate(`(${src})(${JSON.stringify(opts)})`);
}
const fixture = () => outline(read("./fixtures/outline/template.html"));
const lineOf = (o, ref) => o.text.split("\n").find((l) => l.startsWith(ref + " "));

test("meta: title, lang, description, viewport in the first lines", async () => {
  const o = await fixture();
  assert.equal(o.meta.title, "Tides");
  assert.equal(o.meta.lang, "en");
  assert.match(o.text.split("\n")[0], /"Tides" lang=en viewport="width=device-width, initial-scale=1"/);
  assert.match(o.text, /description="Tide charts for surfers"/);
});

test("template looks are visible as text: gradient, centring, caps and tracking, emoji icons, glass", async () => {
  const o = await fixture();
  assert.match(o.text, /## div\.hero "Know the tide" @0,0 1280x\d+ bg linear-gradient\(135deg #4f46e5→#7c3aed\) center/);
  assert.match(o.text, /p "NEW SEASON" 12\/400 #fff on linear-gradient.* center tracking 0\.12em, uppercase/);
  assert.match(o.text, /I1 div "🌊" 16\/400 @/);
  assert.match(o.text, /"4\.2 ft swell" .*on glass blur\(8px\) #fff 20% over linear-gradient\(90deg #0e7490→#38bdf8\)/);
  assert.ok(!/emoji/.test(lineOf(o, o.items.find((i) => i.text.includes("©")).ref)), "© is text, not an emoji");
});

test("repeated cards: two in full, then the count with the rest's titles", async () => {
  const o = await fixture();
  assert.match(o.text, /\[3x article\.card 400x\d+ r12 shadow bg #fff; first 2:\]/);
  assert.match(o.text, /\[\+1 like it: "Smart alerts"\]/);
  assert.ok(!o.items.some((i) => i.text === "Smart alerts"));
  assert.equal(o.groups[0].count, 3);
});

test("controls: placeholder-only field, unnamed icon button, role on a div, label kept", async () => {
  const o = await fixture();
  const email = o.items.find((i) => i.type === "email");
  assert.match(lineOf(o, email.ref), /input\[email\] label=none name="Email \(placeholder\)" placeholder="Email" .*required/);
  assert.match(lineOf(o, o.items.find((i) => i.selector.includes("#icon")).ref), /button \(no text\) name="none" @.* icon 16x16/);
  assert.match(lineOf(o, o.items.find((i) => i.selector.includes("#fake")).ref), /button<div> "Book"/);
  assert.match(lineOf(o, o.items.find((i) => i.selector.includes("#n")).ref), /label="Name"/);
});

test("text blocks: inline links in brackets, data rows on one line each", async () => {
  const o = await fixture();
  assert.ok(o.items.some((i) => i.text === "Read the [terms] first. © 2026" && i.flags.includes("1 inline link")));
  assert.ok(o.items.some((i) => i.tag === "tr" && i.text === "Time | Height" && i.flags.includes("header row")));
  assert.ok(o.items.some((i) => i.tag === "tr" && i.text === "04:41 | 0.6 ft"));
  assert.ok(!o.items.some((i) => i.tag === "td" || i.tag === "th"));
});

test("form fields are never collapsed as repeated siblings", async () => {
  const o = await outline(`<!doctype html><title>f</title><form><input placeholder="Name"><input placeholder="Email"><input placeholder="Home break"></form>`);
  assert.deepEqual(o.items.map((i) => i.placeholder), ["Name", "Email", "Home break"]);
});

test("images: no alt vs empty alt", async () => {
  const o = await fixture();
  assert.match(lineOf(o, o.items.find((i) => i.selector.includes("#noalt")).ref), / no alt /);
  assert.match(lineOf(o, o.items.find((i) => i.selector.includes("#deco")).ref), / alt="" /);
});

test("hidden strings: closed dialog, hidden error, template, empty live region, screen-reader text, skip link", async () => {
  const o = await fixture();
  const why = Object.fromEntries(o.hidden.map((h) => [h.text || h.why, h.why]));
  assert.equal(why["Delete this spot?"], "closed dialog");
  assert.equal(why["Card declined. Try another card."], "hidden attribute");
  assert.equal(why["Row template text"], "template");
  assert.equal(why["Opens in a new tab"], "visually hidden (screen readers only)");
  assert.equal(why["Skip to content"], "off the page");
  assert.ok(o.hidden.some((h) => h.why === "empty live region (status)"));
  assert.match(o.text, /## hidden now/);
});

test("reveal-on-scroll content is listed with a flag; a clipped slide is not shown", async () => {
  const o = await fixture();
  const later = o.items.find((i) => i.text === "Later section");
  assert.ok(later.flags.includes("opacity 0 now"));
  const slide = o.items.find((i) => i.text === "Slide one");
  assert.ok(slide && !slide.flags.includes("opacity 0 now"), "a transparent empty live region before it does not leak the flag");
  assert.ok(!o.items.some((i) => i.text.includes("Slide two")));
});

test("visual order: a fixed bar last in the DOM is listed first; shadow DOM content is read", async () => {
  const o = await fixture();
  const lines = o.text.split("\n");
  assert.ok(lines.findIndex((l) => l.includes("Pinned bar")) < lines.findIndex((l) => l.includes("Know the tide")));
  assert.ok(o.items.some((i) => i.text === "Shadow title" && i.selector.includes(">>>")));
});

test("fold: marker line and refs above the window's bottom", async () => {
  const o = await fixture();
  assert.match(o.text, /-- fold: window bottom at 800px --/);
  assert.ok(o.fold.above.includes("H1"));
  assert.ok(!o.fold.above.includes(o.items.find((i) => i.text === "Later section").ref));
  assert.match(o.text, /above the fold \(1280x800\): .*H1/);
});

test("refs follow document order, so they match at another width", async () => {
  const a = await fixture();
  await page.setViewportSize({ width: 390, height: 844 });
  const b = await fixture();
  await page.setViewportSize({ width: 1280, height: 800 });
  const pick = (o) => o.items.filter((i) => i.kind !== "text").map((i) => `${i.ref}:${i.text}`);
  assert.deepEqual(pick(b), pick(a));
});

test("token cap: a long page is cut with an explicit count", async () => {
  // Letter-only class names make every block distinct, so nothing collapses as repeated siblings.
  const name = (i) => i.toString(26).replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 26)));
  const rows = Array.from({ length: 400 }, (_, i) => `<h2 class="h${name(i)}">Heading ${i}</h2><p class="p${name(i)}">Paragraph ${i} with a few words of copy to read.</p><button class="b${name(i)}">Act ${i}</button>`).join("");
  const o = await outline(`<!doctype html><title>Long</title><body>${rows}</body>`, { maxTokens: 1500 });
  assert.ok(o.text.length / 3.5 <= 1500, o.text.length);
  assert.match(o.text, /\[\d+ more not shown: .*\d+ H.*; ask for a section by selector\]/);
  assert.ok(o.items.length > 300, "structured items are not cut by the text budget");
});

test("text over a sibling picture is marked; gradient text is named", async () => {
  const o = await outline(`<!doctype html><title>x</title><body style="margin:0">
    <div style="position:relative;height:300px"><img src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style="position:absolute;inset:0;width:600px;height:300px" alt="Sea">
    <p style="position:relative;color:#fff;margin:0;padding:40px">Over the photo</p></div>
    <h1 style="background:linear-gradient(90deg,#f0f,#0ff);-webkit-background-clip:text;background-clip:text;color:transparent">Shiny</h1></body>`);
  const over = o.items.find((i) => i.text === "Over the photo");
  assert.match(over.bg, /overlapping I1$/);
  assert.equal(over.plainBg, false);
  assert.ok(o.items.find((i) => i.text === "Shiny").flags.some((f) => /^gradient text linear-gradient\(90deg #f0f→#0ff\)/.test(f)));
});

test("page strings cannot break the line format", async () => {
  const o = await outline(`<!doctype html><title>x</title><h1>Bad\nline "quoted"</h1>`);
  assert.match(o.text, /H1 h1 "Bad line \\"quoted\\"" /);
});

test("leaves no globals and does not change the page", async () => {
  await page.setContent(read("./fixtures/outline/template.html"));
  const before = await page.evaluate(() => [Object.keys(window).length, document.documentElement.outerHTML.length]);
  await page.evaluate(`(${src})()`);
  const after = await page.evaluate(() => [Object.keys(window).length, document.documentElement.outerHTML.length]);
  assert.deepEqual(after, before);
});
