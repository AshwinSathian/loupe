# 21 · Modern Web Guidance: performance, security, privacy, PWA, built-in AI, WebMCP, WebAssembly

Sources: guides under performance, security, privacy, pwa, built-in-ai, webmcp and wasm. Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, skill version 2026_11_16-268fb9ea (repo commit 2b4aa13), copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material.
Paraphrased digest for review purposes, summarised and modified by loupe. Short quotations are attributed; the source guides hold the authoritative text and code.

Digest for the `loupe` skill. Compiled 2026-11-30 by agents that read every guide in full; the reference file built from it is named in the file's own header. Entry shape: legacy pattern, modern rule, gotchas, detection, tag, pass, related.


[[category: built-in-ai]]
### language-detection | built-in-ai | Baseline: limited (Chrome 138, Edge 148; no Firefox/Safari)
- Legacy to flag: language detection via a bundled JS library (franc, cld) or a server round-trip; or text in a foreign language with no `lang` attribute.
- Modern rule: `LanguageDetector.availability()` then `LanguageDetector.create({monitor})` then `detector.detect(text)` returns a ranked list of `{detectedLanguage, confidence 0..1}`. Runs on-device. Use the result to set `lang` on content, pick a translator source, or localize UI.
- Gotchas:
  - "`create()` MUST be initiated by a user gesture" when availability is `downloadable` or `downloading`, or it throws `NotAllowedError`.
  - Accuracy drops on very short text or single words.
  - Cross-origin iframes need `allow="language-detector"`. Not available in Web Workers.
  - Needs about 22 GB free disk (model removed under 10 GB), 16 GB RAM, 4+ cores. Desktop only in practice.
  - Feature-detect with `'LanguageDetector' in self`. If absent or `unavailable`: remote API fallback, or disable the control and say why. No unhandled exceptions.
- Detect: (source) `LanguageDetector`, `franc`, `cld`; (DOM) foreign-language text nodes without `lang` ancestor.
- Tag: [CONSIDER] progressive enhancement; the `lang` labeling outcome it enables is a WCAG 3.1.2 AA concern, but the API itself is optional.
- Pass: 6, 5
- Related: translator, summarizer, html (lang rule)


[[category: built-in-ai]]
### language-model (identical file: prompt-api) | built-in-ai | Baseline: limited (Chrome 148 desktop only; not Edge/Firefox/Safari)
- Legacy to flag: LLM features that go to a cloud endpoint for tiny tasks; model output written with `innerHTML`; streamed output with no live region; model download with no progress; silent overwrite of user text by AI output.
- Modern rule: `LanguageModel.availability()`, `LanguageModel.create({initialPrompts, expectedInputs, expectedOutputs, monitor})`, then `session.prompt()` or `promptStreaming()`. `responseConstraint` takes a JSON Schema object (not stringified). Use `clone()` from a base session, `destroy()` when done.
- Gotchas:
  - `create()` needs a user gesture when availability is `downloadable`/`downloading`, else `NotAllowedError`. Do not call `create()` when `unavailable`.
  - "Never assign model output to `innerHTML`." Use `textContent`, or the Sanitizer API / DOMPurify. Sanitize the full combined stream, not chunks.
  - Download progress in a `<progress>` with an accessible name; announce completion in a polite live region (WCAG 4.1.3). If the start button is hidden while focused, move focus to the status text (`tabindex="-1"`) (2.4.3).
  - Streaming output: the target is a polite live region present at page load, `aria-busy="true"` while streaming, set back in `finally`. Do not move focus while streaming.
  - If output language differs from the page, set `lang` on the output element (3.1.2), from `expectedOutputs`.
  - `signal` goes to `prompt()`/`promptStreaming()`, not `create()`. `AbortError` from a user stop is expected, not an error. Hidden stop button: return focus to the starter control.
  - Wrap `create`, `prompt`, `promptStreaming`, `JSON.parse` and the stream loop in try/catch; show a plain-language error in the live region (3.3.1).
  - `initialPrompts` can only be set at `create()`. Pass system instructions there, not in the first `prompt()`.
  - Do not put `maxLength` in a schema; the model may switch to dense tokens or emoji. Truncate client-side.
  - Context overflow drops the oldest messages except the system prompt (`contextUsage`, `contextWindow`). Persisted history in `localStorage` is unencrypted and may hold PII.
  - UX rules: show progress or visual cues and announce updates; keep versions and let the user undo or compare; user is the final editor; cache repeated inferences (`sessionStorage`/`IndexedDB`, normalized key, short TTL, allow re-run); pre-warm the session once intent is clear. Iframes need `allow="language-model"`.
- Detect: (source) `innerHTML\s*[+=]` near `.prompt(`/`promptStreaming`; `LanguageModel.create(` outside a click handler; `window.ai.`; missing `destroy()`. (DOM) streamed output container lacking `aria-live`, `aria-busy`, or `lang`. (screenshot/manual) AI result replacing user text with no undo.
- Tag: [MUST] for the a11y rules the guide cites (4.1.3 live region, 3.1.2 `lang`, 3.3.1 error) and for model output into `innerHTML` (XSS, stated "MANDATORY"); the API itself is [CONSIDER].
- Pass: 4, 5, 6, 9
- Related: summarizer, translator, motion (referenced, not in my list), webmcp (agent side)


[[category: built-in-ai]]
### summarizer | built-in-ai | Baseline: limited (Chrome 138, Edge 138 using Phi; no Firefox/Safari)
- Legacy to flag: server-side summarization for page text; summary container without `lang`; markdown summary injected as HTML.
- Modern rule: `Summarizer.availability(options)` then `Summarizer.create(options)` then `summarize(text, {context})` or `summarizeStreaming()`. Options: `type` (`key-points|tldr|teaser|headline`), `format` (`markdown|plain-text`), `length` (`short|medium|long`), `preference`, `sharedContext`, `expectedInputLanguages`, `outputLanguage`.
- Gotchas:
  - Pass the identical options object to `availability()` and `create()`. Do not use deprecated `window.ai.summarizer`.
  - A `monitor(m)` with a `downloadprogress` listener is "MANDATORY". The create-in-click pattern is also mandatory when `downloadable`/`downloading` (`NotAllowedError`). `navigator.userActivation.isActive` can be used to check for a gesture.
  - "MUST apply the `lang` attribute" to the summary container if `outputLanguage` differs from the page, using the BCP 47 code.
  - Not available in Web Workers. Cross-origin iframe needs `allow="summarizer"`.
  - Fallbacks: remote API; disable or hide controls with a friendly message; polyfills (`built-in-ai-task-apis-polyfills`, `prompt-api-polyfill`) that may proxy to a cloud and "nullify" the on-device privacy claim and add cost.
  - The guide's code only handles `available` and `downloadable`; it omits `downloading` (translator handles it).
- Detect: (source) `Summarizer`, `window.ai.summarizer`; (DOM) summary region without `lang` when language differs.
- Tag: [MUST] `lang` on foreign-language output (WCAG 3.1.2, via the guide); the rest [CONSIDER].
- Pass: 6, 5
- Related: language-model (output safety, live region, UX rules apply but the guide does not repeat them), translator


[[category: built-in-ai]]
### translator | built-in-ai | Baseline: limited (Chrome 138 desktop, Edge 148 desktop; no mobile, Firefox, Safari)
- Legacy to flag: cloud translate calls for ephemeral UI text; translated text with no `lang`; deprecated `window.ai.translator`.
- Modern rule: `Translator.availability({sourceLanguage, targetLanguage})`, then `Translator.create({...same, monitor})`, then `translate()` or `translateStreaming()`. Language codes are BCP 47.
- Gotchas:
  - Same options object to `availability()` and `create()`. Use only global `Translator`; never `window.ai.translator`, not even as fallback.
  - `create()` needs a user gesture on `downloadable` and `downloading` (the latter attaches to the in-flight download). `unavailable` means run the fallback.
  - Progress monitor is "recommended" here (mandatory in summarizer).
  - "MANDATORY: Apply the `lang` attribute" to the translated container, matching the target language.
  - Not in Web Workers. Cross-origin iframe needs `allow="translator"`. Supported list given (ar, bg, bn ... zh, zh-Hant). Not mobile.
  - Fallbacks as summarizer, including polyfills that may send text to the cloud.
- Detect: (source) `window.ai.translator`, `Translator.create` outside a click handler; (DOM) translated block without `lang`.
- Tag: [MUST] `lang` on translated content (WCAG 3.1.2); API itself [CONSIDER].
- Pass: 6, 5
- Related: language-detection, language-model, summarizer

---

## webmcp


[[category: performance]]
### batch-analytics-events | performance | Baseline: limited (fetchLater: Chrome/Edge 135 only; no Firefox/Safari)
- Legacy to flag: one beacon per analytics event; `unload`/`beforeunload`/`pagehide` handlers firing `sendBeacon`, `<img>` pixels, or `fetch` per click.
- Modern rule: `fetchLater(url, {method, headers, body, signal, activateAfter})`. On each new event abort the previous request via `AbortController`, re-call `fetchLater` with the full queue; browser sends on `activateAfter` expiry or page leave.
- Gotchas: wrap call in try/catch (quota errors, about 64KB per origin). Reset queue when `result.activated === true` or queue exceeds a max. No `ReadableStream` body ("will error"). Feature-detect `globalThis.fetchLater`; guide supplies a polyfill (`??=`) that sends on `visibilitychange`, not on unload; polyfill's `sendNow` handler runs on any `visibilitychange`, including to visible (my reading).
- Detect: (source) `addEventListener\('(unload|beforeunload|pagehide)'`, `sendBeacon\(`, `new Image\(\)\.src` in analytics code; no `fetchLater`.
- Tag: [CONSIDER] progressive, Chrome-only; invisible in a UI review.
- Pass: 6 only as a perf note (mostly out of scope); 9.
- Related: full-session-analytics, deprioritize-background-fetches, identify-inp-causes (uses sendBeacon, conflicts).


[[category: performance]]
### break-up-long-tasks | performance | Baseline: limited (scheduler.yield: Chrome/Edge 129, Firefox 142; no Safari)
- Legacy to flag: long synchronous loops over big arrays in event handlers; `setTimeout(0)` chains for yielding; tasks over 50ms.
- Modern rule: in an async function, keep a `performance.now()` deadline (now+50ms); when exceeded `await scheduler.yield()` and reset the deadline. Continuations go to the front of the queue and inherit `postTask` priority/`TaskSignal`.
- Gotchas: `scheduler.yield()` does not order separate work streams, defer work before it starts, or replace `postTask`/`TaskController`. Fallback when `!('scheduler' in window && 'yield' in window.scheduler)`: `await new Promise(r => setTimeout(r, 0))`. Feature-detect `postTask` separately when combined.
- Detect: (source) tight `for`/`forEach` over large data in click/input handlers; `setTimeout\(.*,\s*0\)` yield loops; (manual) INP traces.
- Tag: [SHOULD] guide calls the yield "MANDATORY" for heavy loops.
- Pass: 4.
- Related: schedule-tasks-by-priority, identify-inp-causes, performance (uses `i % 50` yielding instead of a 50ms deadline, minor mismatch).


[[category: performance]]
### calculate-total-foreground-time | performance | Baseline: limited (visibility-state entries: Chrome/Edge 115 only)
- Legacy to flag: engagement/time-on-page computed from `Date.now()` deltas or hand-accumulated `visibilitychange` timers.
- Modern rule: `performance.getEntriesByType('visibility-state')`; sum `visible` entries from `startTime` to next entry's `startTime` (or `performance.now()` for the last).
- Gotchas: empty array in unsupported browsers; fallback returns `performance.now()` (an upper bound, overstates engagement).
- Detect: (source) `visibilitychange` accumulators, `Date.now() - start` for session time.
- Tag: [CONSIDER] measurement only.
- Pass: none (telemetry); 9 at most.
- Related: detect-initial-visibility-state.


[[category: performance]]
### conditional-async-dependencies | performance | Baseline: newly (top-level await, since 2026-09-14; Safari 27)
- Legacy to flag: always-loaded polyfills; `.then()` chains or load-order hacks to wait for a polyfill (for example popover polyfill).
- Modern rule: a small module does `if (!('popover' in HTMLElement.prototype)) await import('/polyfill.js')`; the entry module imports it, so dependents wait.
- Gotchas: TLA only suspends the importing parent, NOT sibling static imports. Never put `import './polyfill.js'; import './app.js';` side by side in an entry file (app runs concurrently). Never import the TLA module from several sibling modules: Safari 15-26.6 fails; Safari 27 fixed it. For separate app modules chain `await import('./polyfill.js'); await import('./app.js');`. Check `HTMLElement.prototype`, not window/document, for global DOM attributes. Pre-2021 browsers: avoid TLA, use async fn/.then().
- Detect: (source) polyfill `<script>` tags loaded unconditionally; multiple modules importing a TLA module.
- Tag: [CONSIDER] progressive loading.
- Pass: 7.
- Related: schedule-tasks-by-priority (conditional scheduler polyfill uses the same pattern).


[[category: performance]]
### defer-rendering-heavy-content | performance | Baseline: newly (content-visibility, since 2025-09-15; Chrome 108, Firefox 130, Safari 26)
- Legacy to flag: long feeds/dense sections fully rendered up front; inactive views toggled with `display:none`.
- Modern rule: below-fold heavy blocks get `content-visibility: auto` plus `contain-intrinsic-size: auto none auto 150px` (placeholder height, `auto` remembers real size). Toggled hidden views use `content-visibility: hidden` then `visible`/`auto` to reveal. Searchable collapsed content uses `hidden="until-found"` (see search-hidden-content).
- Gotchas: MANDATORY pair `auto` with `contain-intrinsic-size`, else element collapses to 0px and scrollbar jumps. Never apply to above-the-fold elements (delays load). `hidden` removes subtree from accessibility tree and find-in-page. MANDATORY keyboard check: off-screen `auto` nodes "may be excluded from the accessibility tree or sequential navigation" in some AT setups, so tab across boundaries. Unsupported browsers leave `content-visibility:hidden` content visible: fallback `.inactive{display:none}` then `@supports (content-visibility:hidden){display:block; content-visibility:hidden}`.
- Detect: (DOM) computed `content-visibility` and `contain-intrinsic-size` on sections; flag `auto` with intrinsic size `none`/0, or on the first viewport; (source) `content-visibility`.
- Tag: [SHOULD] preferred practice; keyboard/AT check is a real a11y risk.
- Pass: 4, 6.
- Related: search-hidden-content, performance, interactions-in-complex-layouts (conflicts), faster-spa-view-transitions.


[[category: performance]]
### defer-work-until-scroll-ends | performance | Baseline: newly (scrollend, since 2025-12-12; Safari 26.2)
- Legacy to flag: `scroll` listeners with `setTimeout` debounce to guess scroll end; heavy work (fetch, layout reads, beacons) inside `scroll` handlers.
- Modern rule: listen to `scrollend` on the scroller (or document) for expensive work; keep `scroll` listener light.
- Gotchas: fires after momentum/transitions finish and touch released; also fires for visual-viewport zoom/scroll. Pair with `scrollSnapChange`/`scrollSnapChanging` for carousels. Fallback: `'onscrollend' in window` else debounce `scroll` 100ms and dispatch `new CustomEvent('scrollend')` (guide's sample calls the init in both branches and is sloppy). Don't put layout-dependent updates in visual scroll callbacks.
- Detect: (source) `clearTimeout` + `setTimeout` inside a `scroll` listener; `addEventListener\('scroll'` without `scrollend`.
- Tag: [SHOULD] preferred; widely safe now.
- Pass: 4.
- Related: performance (says debounce/throttle scroll), efficient-background-processing.


[[category: performance]]
### deliver-optimized-decorative-images | performance | Baseline: widely (image-set(), since 2023-09-18)
- Legacy to flag: single-format 1x CSS `background-image: url(x.jpg)`; `-webkit-image-set` only; `@media (min-resolution)` 2x swaps.
- Modern rule: `background-image: image-set(url(a.avif) type("image/avif") 1x, url(a-2x.avif) type("image/avif") 2x, url(a.webp) ..., url(a.jpg) ...)`. Also valid for `content` and `mask-image`.
- Gotchas: order formats most optimized to least ("browser will stop at the first supported format"). Put a plain `background-image: url(x.jpg)` BEFORE the `image-set()` declaration as fallback. `type()` and resolution are each optional. CAUTION: CSS images are invisible to the preload scanner; for LCP candidates use `<img>/<picture>` or add `<link rel=preload>` with `media`.
- Detect: (DOM) computed `background-image` with a single `url()` on large hero/banner; (source) `background-image:\s*url\(` on big assets; hero background as LCP (screenshot + DOM).
- Tag: [SHOULD] preferred practice for CSS images; the LCP caveat is the main review point.
- Pass: 3, 7.
- Related: resolution-optimized-pseudo-elements, optimize-preload-priority, performance.


[[category: performance]]
### deprioritize-background-fetches | performance | Baseline: newly (Fetch priority, since 2024-10-29; Safari 17.2)
- Legacy to flag: analytics/prefetch `fetch()` at default priority competing with UI data; deprecated `importance` key.
- Modern rule: `fetch(url, {priority: 'low'})` for analytics, telemetry, speculative prefetch; leave critical fetches default.
- Gotchas: key is `priority`, never `importance`. Unsupported browsers ignore it; no detection needed. Never mark user-critical fetches low.
- Detect: (source) `importance:` in fetch init; background fetches lacking `priority`.
- Tag: [CONSIDER] progressive enhancement.
- Pass: none (network); 9.
- Related: optimize-image-priority, optimize-script-priority.


[[category: performance]]
### detect-initial-visibility-state | performance | Baseline: limited (Chrome/Edge 115 only)
- Legacy to flag: `document.visibilityState === 'hidden'` read at script run time to decide if a page loaded in background.
- Modern rule: `performance.getEntriesByType('visibility-state')`; first entry named `hidden` means background load; first `hidden` entry's `startTime` is when it was backgrounded. Gate with `'VisibilityStateEntry' in window`.
- Gotchas: fallback via `document.visibilityState`/`visibilitychange` is racy (async script may run after user foregrounded the tab) and imprecise; skip fallback if precision matters. Use the data to filter background-loaded pages out of perf metrics.
- Detect: (source) single `document.visibilityState` check at load for RUM.
- Tag: [CONSIDER] analytics only.
- Pass: none.
- Related: calculate-total-foreground-time.


[[category: performance]]
### efficient-background-processing | performance | Baseline: newly (content-visibility, 2025-09-15)
- Legacy to flag: canvas/WebGL loops, WebSocket polling, simulations running while offscreen; `IntersectionObserver` used for render-heavy pause/resume.
- Modern rule: `content-visibility: auto` + `contain-intrinsic-size: auto none auto 500px` on the heavy container; listen to `contentvisibilityautostatechange`; `event.skipped` true means pause, false means resume.
- Gotchas: event may not bubble in some browsers: attach directly to the element or use `{capture: true}` for delegation. Use `IntersectionObserver` for app logic (lazy data, infinite scroll), the event for rendering work (it fires in the pre-render margin, ahead of visibility). Unsupported: event never fires, work keeps running; fallback `IntersectionObserver` with `rootMargin:'200px'`, gated on `'contentVisibility' in document.documentElement.style`. Don't run heavy mutation inside the skipped branch.
- Detect: (source) `requestAnimationFrame` loops/`setInterval` with no pause on offscreen; (DOM) canvas elements below the fold.
- Tag: [CONSIDER] optional enhancement.
- Pass: 4.
- Related: defer-rendering-heavy-content, interactions-in-complex-layouts.


[[category: performance]]
### faster-spa-view-transitions | performance | Baseline: newly (content-visibility, 2025-09-15)
- Legacy to flag: SPA tabs/views destroyed on switch, or hidden with `display:none` and re-laid-out on return.
- Modern rule: inactive views get `content-visibility: hidden` (cached render state, no layout/paint); active view restored by removing the class. For a small, fixed set of views.
- Gotchas: RAM cost is high (DOM, listeners, state stay in memory). Unbounded dynamic views need an LRU eviction strategy (MANDATORY). The element's own background/border/padding/margin still paint; guide adds `position:absolute` on inactive to remove it from flow. Focus: set `inert` on inactive views, remove on active, MANDATORY move focus to new view (`activeView.focus()`; guide does not mention it needs `tabindex="-1"`). Guide also toggles `aria-hidden` (redundant with `inert`/`hidden`). Fallback: `@supports not (content-visibility:hidden){.spa-view.inactive{display:none}}`.
- Detect: (DOM) inactive panels with `display:none` plus large re-render, or `content-visibility:hidden` panels lacking `inert`; (source) `content-visibility`.
- Tag: [SHOULD] when caching views; focus management is required.
- Pass: 4, 6.
- Related: defer-rendering-heavy-content, search-hidden-content, performance.


[[category: performance]]
### flicker-free-client-side-ab-testing | performance | Baseline: limited (blocking=render: Chrome/Edge 105, Safari 18.2; no Firefox)
- Legacy to flag: anti-flicker snippet (`.async-hide{opacity:0 !important}` on `<html>` with 4s timeout) from A/B tools; page hidden until experiment loads.
- Modern rule: `<script src=... async blocking="render">` in `<head>` (or `<script type="module" blocking="render">` inline). Variant via `document.documentElement.dataset.variant` and CSS `[data-variant="b"] .x`. `<link rel=stylesheet blocking="render">` for dynamically inserted variant CSS.
- Gotchas: only works in `<head>`; script must be `async` (external) or `type=module` (inline). Keep execution under about 100ms budget; do not use on analytics/non-visual scripts; do not combine with legacy snippet except as feature-detected fallback (`!Object.hasOwn(HTMLScriptElement.prototype,'blocking')`, hide via `opacity:0`, 4s timeout, remove class in SDK callback). Firefox needs the fallback. Third-party CDN outage can block render with no developer timeout. Prefer server-side variants where feasible. Guide's inline example awaits a `fetch` before first paint, contradicting its own speed budget.
- Detect: (DOM/source) `html` with class like `async-hide`/`ab-loading`, `opacity:0` on documentElement/body at load; GTM/Optimize snippet `.async-hide`.
- Tag: [SHOULD] anti-flicker snippets hide content and delay paint.
- Pass: 1, 4.
- Related: optimize-script-priority, performance.


[[category: performance]]
### full-session-analytics | performance | Baseline: limited (fetchLater: Chrome/Edge 135)
- Legacy to flag: `unload` handler sending data or an `<img>` pixel (unreliable on mobile, blocks bfcache).
- Modern rule: `fetchLater()` with the data snapshot; on update abort the old controller and call again; browser sends on leave.
- Gotchas: try/catch for quota (about 64KB per origin); feature-detect and polyfill (`fetchLater ??=`); no `ReadableStream` body; minimize payload. Guide says own code must call `fetchLater` directly and "never call fetch(), sendBeacon()" yourself, yet other guides' samples call `sendBeacon`.
- Detect: (source) `unload` listeners (bfcache-ineligible), `sendBeacon`.
- Tag: [CONSIDER].
- Pass: none; 9.
- Related: batch-analytics-events, identify-inp-causes, interaction-paint-timing.


[[category: performance]]
### identify-heavy-scripts | performance | Baseline: limited (LoAF: Chrome/Edge 123 only)
- Legacy to flag: no field attribution of slow scripts; JS Self-Profiling in production.
- Modern rule: `PerformanceObserver` on `{type:'long-animation-frame', buffered:true}`; read `entry.scripts[].sourceURL/duration`, group by sourceURL, threshold (example 100ms total), beacon to analytics.
- Gotchas: prefer LoAF over JS Self-Profiling (lower overhead); safe without fallback (observer ignores unsupported type); summarize, since entries are large.
- Detect: (manual) loupe's live-page measure could read LoAF in Chromium only.
- Tag: [CONSIDER].
- Pass: 4 (measurement).
- Related: identify-inp-causes.


[[category: performance]]
### identify-inp-causes | performance | Baseline: Event Timing newly (2025-12-12); LoAF limited (Chrome/Edge 123)
- Legacy to flag: INP computed by hand from raw Event Timing; heavy profilers in the field.
- Modern rule: `web-vitals/attribution` `onINP`; use subparts `inputDelay`, `processingDuration`, `presentationDelay`, plus LoAF `longestScript`, `forcedStyleDuration`/`forcedLayoutDuration`, frame `styleDuration`/`layoutDuration`.
- Gotchas: style duration high means costly selectors/broad invalidation; layout duration high means geometry/thrashing (batch reads then writes, simplify DOM, containment). Fallbacks where split fields are missing: `forcedStyleAndLayoutDuration`, `attribution.totalStyleAndLayoutDuration`, or `(paintTime || startTime+duration) - styleAndLayoutStart`. Sample uses `navigator.sendBeacon` (conflicts with full-session-analytics rule).
- Detect: (manual) forced reflow loops `offsetWidth`/`getBoundingClientRect` after writes; (source) `getComputedStyle` in loops.
- Tag: [CONSIDER].
- Pass: 4.
- Related: identify-heavy-scripts, break-up-long-tasks, interactions-in-complex-layouts.


[[category: performance]]
### improve-next-page-load-performance | performance | Baseline: limited (Speculation Rules: Chrome/Edge 109)
- Legacy to flag: manual `<link rel=prefetch>`/hover-prefetch JS libs (quicklink-style) for MPA navigation; slow MPA nav.
- Modern rule: `<script type="speculationrules">` JSON with `prefetch`/`prerender`; prefer document rules (`where: {href_matches, selector_matches, and/not}`) over `urls` lists; `eagerness`: `immediate|eager|moderate|conservative`; optional `tag` surfaces in `Sec-Speculation-Tags`.
- Gotchas: prefetch first, prerender later. Exclude state-changing URLs (`/logout`, `/add-to-cart`) and `[rel~=nofollow]`/`.do-not-prerender`. Browser limits apply (guide: 2 speculations for non-eager). `immediate` only for very few links. Not for SPAs. Unsupported browsers ignore it. Prerender can cause side effects in dynamic-state apps and stale content.
- Detect: (source) `script[type=speculationrules]`; absence on a static MPA.
- Tag: [CONSIDER] progressive enhancement.
- Pass: 7.
- Related: performance.


[[category: performance]]
### interaction-paint-timing | performance | Baseline: limited (interaction-contentful-paint and soft-navigation: Chrome/Edge 151, Jul 2026)
- Legacy to flag: SPA route-change timing from URL watching; LCP assumed only for hard load.
- Modern rule: `PerformanceObserver` for `interaction-contentful-paint` and `soft-navigation` with `buffered:true`; or `web-vitals` v6.0.0+ with `{reportSoftNavs: true}`.
- Gotchas: seed LCP via `softNavEntry.getLargestInteractionContentfulPaint()`; match ICP to soft nav by `interactionId`, NOT `navigationId`. Use `entry.duration`, not raw `presentationTime` (timestamps are from hard-load origin). Buffer limited to first 50 soft-nav entries. Feature-detect via `PerformanceObserver.supportedEntryTypes?.includes(...)`. Standard LCP stops at first interaction.
- Detect: (manual) none visible in UI.
- Tag: [CONSIDER].
- Pass: none; 9.
- Related: identify-inp-causes, full-session-analytics.


[[category: performance]]
### interactions-in-complex-layouts | performance | Baseline: newly (content-visibility, 2025-09-15)
- Legacy to flag: Kanban/data-grid where moving one card reflows the whole page.
- Modern rule: `content-visibility: auto` + `contain-intrinsic-size: auto 300px auto 800px` on self-contained columns; benefit for on-screen elements comes from the implied layout/style/paint containment.
- Gotchas: size placeholder is mandatory. Fallback `@supports not (content-visibility:auto){.col{contain: layout style paint}}`. Guide applies it to visible columns, which conflicts with "never above the fold". Paint containment clips overflow (tooltips, shadows, drop targets), not mentioned by the guide.
- Detect: (DOM) `contain`/`content-visibility` computed on column wrappers.
- Tag: [CONSIDER].
- Pass: 4.
- Related: defer-rendering-heavy-content (conflict), performance.


[[category: performance]]
### lazy-load-video-and-audio | performance | Baseline: limited (loading=lazy on media: Chrome 150, Edge 150; no Firefox/Safari)
- Legacy to flag: below-fold `<video>/<audio>` with eager poster/metadata; custom IO lazy-media scripts; autoplaying video with sound.
- Modern rule: `loading="lazy"` on offscreen `<video>`/`<audio>` (defers poster, preload, autoplay). Omit attribute for above-fold/LCP media (never write `loading="eager"`).
- Gotchas: `<video>` needs integer `width`/`height` (unloaded default 300x150: may never intersect, or CLS). `<audio loading=lazy>` needs `controls` or it never loads. Pair with `preload="none"` (user presses play) or `"metadata"`. Lazy autoplay needs `muted playsinline`. Respect `prefers-reduced-motion` (remove `autoplay`, `pause()`; guide's sample only handles the reduce case, not restore). Audio over 3s autoplay needs pause/stop/volume control (WCAG 1.4.2). Do not rely on `window.load` for lazy media. Deferral only when JS enabled. Include `<track kind="captions">`, `aria-labelledby`/`aria-details` + transcript on audio. Fallback: ignored attribute still honors `preload`; IO version needs `Object.hasOwn(HTMLMediaElement.prototype,'loading')` detect and data-attribute swapping.
- Detect: (DOM) `video:not([loading])`, `video` missing `width/height`, `autoplay` without `muted`, `audio:not([controls])`, no captions `track`; (screenshot) autoplay motion.
- Tag: [MUST] audio autoplay without control over 3s (WCAG 1.4.2 A, guide-stated); rest [SHOULD].
- Pass: 6, 4.
- Related: performance, optimize-image-priority.


[[category: performance]]
### optimize-image-priority | performance | Baseline: newly (fetchpriority, since 2024-10-29)
- Legacy to flag: LCP hero `<img>` with default/lazy; `loading="lazy"` on hero; `importance=` attribute; `loading="auto"`.
- Modern rule: `fetchpriority="high"` on the LCP `<img>`; `fetchpriority="low"` on above-fold-but-hidden images (hidden carousel slides, mega-menu); plain `loading="lazy"` for ordinary below-fold images; omit `fetchpriority` for normal priority.
- Gotchas: at most 1-2 `high` images. Never `high` + `lazy`. Never `low` on standard lazy below-fold images (they should load normal once near). Don't write `fetchpriority="auto"`. `importance` and `loading="auto"` are unsupported. Keep `width`/`height`. Hidden slides may be `low` + `lazy`.
- Detect: (DOM) LCP element `img[loading=lazy]`, missing `fetchpriority=high` on the hero; `img[fetchpriority=high]` count > 2; `[importance]`; (source) `loading="auto"`.
- Tag: [SHOULD] guide marks MANDATORY on LCP image.
- Pass: 3, 7.
- Related: optimize-preload-priority, performance (writes `loading="eager"` explicitly; conflicts on style).


[[category: performance]]
### optimize-preload-priority | performance | Baseline: newly (fetchpriority, 2024-10-29)
- Legacy to flag: image preloads at default low priority; over-preloading; font preload without `crossorigin`.
- Modern rule: `<link rel=preload as=image fetchpriority=high>` for LCP image or CSS-hidden background; `fetchpriority=low` for secondary fonts/video preloads.
- Gotchas: at most 1-2 `high` image preloads; total preloads at most 2 images and 2-3 fonts. Correct `as`, and `type` for fonts. Font preloads always `crossorigin` (even same-origin). Fonts are already high by default. Prefer statically discoverable `<img>` over preloading CSS backgrounds. No `importance`.
- Detect: (source) `link[rel=preload][as=font]:not([crossorigin])`; preload count; `[as=image]` without `fetchpriority`.
- Tag: [SHOULD].
- Pass: 3, 7.
- Related: optimize-image-priority, deliver-optimized-decorative-images, performance.


[[category: performance]]
### optimize-script-priority | performance | Baseline: newly (fetchpriority, 2024-10-29)
- Legacy to flag: critical async scripts at default; tracker/ads scripts competing; `importance`.
- Modern rule: `fetchpriority="high"` on 1-2 critical `async`/`defer` scripts (INP-critical); `fetchpriority="low"` + `async|defer|module` on non-essential scripts; `low` on late-body parser-blocking scripts.
- Gotchas: do not put on every script; only override a heuristic known to be wrong. No deprecated `importance`. Ignored where unsupported.
- Detect: (source) `script[fetchpriority]` count; third-party scripts without defer/async.
- Tag: [CONSIDER].
- Pass: none; 9.
- Related: flicker-free-client-side-ab-testing, performance.


[[category: performance]]
### out-of-order-html-streaming | performance | Baseline: limited/not shipping (template[for] and PIs: Chrome 150, Edge 150; setters Chrome/Edge 157; no Firefox/Safari)
- Legacy to flag: client-side placeholders replaced by JS after JSON fetch; `innerHTML` for streamed partials; skeleton swaps.
- Modern rule: placeholders `<?marker name>` or `<?start name>...<?end>` (fallback content between) later patched by `<template for="name">`; JS: `setHTML/streamHTML` and 24 variants (`replaceWith`, `before`, `prepend`, `append`, `after` x static/stream x safe/Unsafe), `{runScripts:true}` only on Unsafe; `response.textStream().pipeTo(el.streamHTMLUnsafe(...))`.
- Gotchas: A11y (MANDATORY per guide): live region only on the progress text container, never wrap patched content; never `role="alert"` for progress (NVDA says "Alert"); do not nest the live region inside `aria-busy="true"` panels; `aria-busy="true"` on updating container then `false`; focus stays put while loading, and in an SPA-style swap move focus to the start of new content; preserve focus if the active element's placeholder is replaced. Stable placeholder dimensions (skeleton or `aspect-ratio`) to avoid CLS. Inserted placeholder is consumed; templates may contain new markers. Script order not guaranteed. Trusted Types with Unsafe methods. Unsupported browsers parse PIs as comments; keep PI syntax, use `template-for-polyfill` and `html-setters-polyfill`. Over-fragmenting hurts. Guide says setters are "not natively supported by any major browser yet" while listing Chrome 157 (Nov 2026).
- Detect: (source) `<template for=`, `<?start`; (DOM) skeletons without reserved size; live regions wrapping whole content.
- Tag: [SHOULD] a11y rules map to WCAG 4.1.3/2.4.3 but guide does not cite them.
- Pass: 4, 6.
- Related: performance, defer-rendering-heavy-content.


[[category: performance]]
### performance | performance | Baseline: mixed (overview)
Modern rules (each a bullet; legacy in parens):
- Critical path: inline critical CSS; `async`/`defer`/`type=module` for scripts (module is deferred already; `async` allowed on independent modules); split CSS with `media` on `<link>`; `preconnect`/`dns-prefetch` third-party origins. Hint model: preconnect for domains, preload for the viewport, prefetch for futures. Don't use CSS `@import` (request chains); no big non-critical JS in `<head>`; ship tree-shaken/minified CSS+JS. Deferred CSS pattern given is `rel=preload as=style onload="this.onload=null;this.rel='stylesheet'"` + `<noscript>` (inline handler; CSP-hostile, legacy loadCSS style).
- LCP: LCP image in raw HTML via `<img>` (or `<link rel=preload as=image>` for CSS/JS-sourced); `fetchpriority="high"` on it and its preload; `fetchpriority="low"` for non-viewport carousel images; `loading="lazy"` for far offscreen images, iframes, video/audio. Never lazy-load the LCP image; don't overuse `high`; no JS loaders for hero.
- INP: split tasks over 50ms; `scheduler.yield()` with `setTimeout` fallback; debounce/throttle `scroll`/`resize`/`input`; update UI first, push heavy work to worker/deferred task; avoid layout thrashing; no heavy `setInterval` polling. Slicing: under 50ms sync, 50-250ms yield, over 250ms Web Worker.
- Third party: `defer`; guide says place in footer; self-host critical third-party libs.
- CSS: `content-visibility:auto` on offscreen sections of large complex pages only (not small pages, not above fold); pair with `contain-intrinsic-size: auto <value>`, derive from content using `rem`/`lh`/`cap`/`ch`, not `px`, average if uneven (`contain-intrinsic-block-size: auto calc(...)`); `contain: layout style paint` on isolated widgets; don't overuse `will-change`.
- Images: `<picture>` with AVIF/JPEG XL then WebP then JPEG/PNG; explicit `width`/`height` (HTML attrs or CSS); `loading=lazy` below fold; `srcset` + `sizes` (without `sizes` browser assumes 100vw); lazy `<iframe loading=lazy title=...>`.
- Service worker (Workbox): CacheFirst for hashed static assets, SWR for non-critical API, NetworkFirst for HTML; limit cache size/expiry; don't blindly cache opaque responses; don't cache POST; keep versioning; avoid `Cache-Control: no-store` for non-sensitive pages (kills bfcache), use `no-cache`/`max-age=0`.
- Fonts: preload critical fonts with `as=font type=font/woff2 crossorigin` (always crossorigin); subset; don't preload all; no `fetchpriority=high` on fonts. Example `@font-face` omits `font-display`.
- Video: `width`/`height`, `poster`, preload poster with `fetchpriority=high` if LCP, `preload="none"` for non-critical, WebM + MP4, `loading=lazy`, captions `<track>`; no autoplay of large files.
- JS: dynamic `import()`, vendor/runtime chunking; no single huge bundle.
- Detect: (DOM) `img` missing width/height/alt; hero `loading=lazy`; (source) `@import`, head scripts without defer/async, `onload="this.rel"`, `no-store`, `unload`; (DOM) `link[rel=preload][as=font]` without `crossorigin`; (screenshot) layout shift.
- Tag: [SHOULD] overview of preferred practice; stated per-rule DO/DON'T, none a WCAG failure.
- Pass: 2, 3, 4, 7.
- Related: nearly every guide here; conflicts under "Conflicts and doubts".


[[category: performance]]
### resolution-optimized-pseudo-elements | performance | Baseline: widely (image-set(), since 2023-09-18)
- Legacy to flag: `::before/::after` icons with single-resolution `url()` or extra DOM nodes (`<span class=icon><img>`) for decorative icons.
- Modern rule: `.x::before { content: image-set(url(i.avif) type("image/avif") 1x, url(i-2x.avif) ... 2x, url(i.png) ...); }` or `background-image` with `content:""`.
- Gotchas: formats ordered best to worst. MANDATORY: a plain `content: url(icon.png)` declaration BEFORE the `image-set()` one as fallback. `type()` and resolution optional. No alt text mechanism given: treat as decorative only (my note).
- Detect: (DOM) `getComputedStyle(el,'::before').content` containing `url(`; (source) `content:\s*url\(`.
- Tag: [CONSIDER] optional polish.
- Pass: 3, 7.
- Related: deliver-optimized-decorative-images.


[[category: performance]]
### schedule-tasks-by-priority | performance | Baseline: limited (Scheduler: Chrome/Edge 129, Firefox 142; no Safari)
- Legacy to flag: `setTimeout`/`requestIdleCallback` used to order work; analytics and prefetch competing with input handling.
- Modern rule: `scheduler.postTask(fn, {priority: 'user-blocking'|'user-visible'(default)|'background'})`; `TaskController` with `signal` to abort or `setPriority()`.
- Gotchas: do not pass an explicit `priority` alongside `signal` (it overrides the controller and ignores `setPriority`). A callback over 50ms still blocks: `await scheduler.yield()` inside it (inherits priority/signal). Fallback: `if (!('scheduler' in window && 'postTask' in window.scheduler)) await import('scheduler-polyfill')`; or `setTimeout(cb,0)` checking `signal?.aborted` if no priority reordering needed.
- Detect: (source) `requestIdleCallback`, `setTimeout(...,0)` task sequencing.
- Tag: [CONSIDER].
- Pass: 4.
- Related: break-up-long-tasks, conditional-async-dependencies.


[[category: privacy]]
### privacy | privacy | Baseline: mixed (PEPC `<permission>`, FedCM, CHIPS `Partitioned`, Clear-Site-Data mentioned without status)
- Legacy to flag: exact-DOB fields where a bracket will do, forced account creation at checkout, unexplained permission asks, third-party SDKs (social share buttons, embedded video loaded at page load), UA sniffing, fingerprinting scripts, tokens/PII in `localStorage`, unpartitioned `SameSite=None` cookies, hard-to-find account deletion.
- Modern rule (bullets):
  - Data minimization: collect lowest granularity; guest checkout; delete when purpose done; no speculative collection; no repurposing without consent.
  - Transparency: inline "why we ask" next to the field; explain before powerful permission prompts; consider `<permission type="geolocation">` (PEPC) with a `<button>` fallback inside; `Clear-Site-Data` on logout; opt-out/delete as easy as signup; no dark patterns.
  - Security: scrub PII from logs; `HttpOnly; Secure; SameSite=Lax` session cookie; rate-limit enumerable endpoints; CHIPS `Partitioned` for 1:1 embeds.
  - Third parties: audit network requests; facade pattern for heavy embeds (thumbnail then iframe on click); `youtube-nocookie.com`; plain share links (`rel=noopener`) instead of SDKs; FedCM for sign-in; no third-party scripts on checkout/health pages.
  - Headers: `Permissions-Policy: geolocation=(), camera=(), microphone=(), accelerometer=()`; `Referrer-Policy: strict-origin-when-cross-origin`.
  - Fingerprinting: feature-detect, don't UA-sniff; UA-CH (`navigator.userAgentData.getHighEntropyValues`) if targeting needed; no canvas/font/device enumeration fingerprinting.
  - Rights: access, delete, correct.
- Gotchas:
  - `Clear-Site-Data` with cache clearing: don't send on the main navigation response (blocks rendering on slow devices), trigger via subresource.
  - Facade example's thumbnail `<img alt="Play Video" id="play-btn">` is a click handler on an img: not keyboard-focusable; a real button is needed (the guide's own example fails 2.1.1).
  - Facade iframe built with innerHTML lacks `title` (accessibility guide requires one).
  - Social share example uses `target=_blank` with `rel="noopener"`.
- Detect: (source) `localStorage.setItem` with token/email; `navigator.userAgent` parsing; `<iframe src*="youtube.com/embed"` eager; third-party SDK scripts (`connect.facebook.net`, `platform.twitter.com`); `SameSite=None` without `Partitioned`; missing `Permissions-Policy`/`Referrer-Policy` (response headers); (DOM) date-of-birth inputs, permission requests firing on load; (manual) deletion flow, consent dialog design.
- Tag: [SHOULD] for design-relevant items (inline why-we-ask, no dark-pattern consent, permission context, no forced account); [MUST] none stated by the guide. Header/cookie items are security/engineering, out of loupe's scope but flag if seen.
- Pass: 5, 7, 9 (consent and permission UX); header/cookie items are outside the 9 passes (note only).
- Related: security (not in list); form-factor-adaptation (n/a).


[[category: pwa]]
### install-web-app | pwa | Baseline: limited (`<install>` and `navigator.install()` supported by no major browser yet; `beforeinstallprompt` Chrome 76/Edge 79 only; manifest not in Firefox)
- Legacy to flag: custom "Install app" button wired only to `beforeinstallprompt`; always-visible fake install button; instruction banners "tap Share then Add to Home Screen" with no maintained flow; button imitating browser install control.
- Modern rule: use `<install></install>` (browser-owned, trustworthy) or `navigator.install()` from a click handler (custom UI). Manifest must link `<link rel="manifest">` and declare stable `id`. Cross-app: `<install manifest="https://app.example/manifest.webmanifest" manifestid="...">` or `navigator.install({manifest, manifestId})`. Handle `installresult` event (`success`/`aborted`/`invalid-data`) or promise errors.
- Gotchas:
  - `<install>`: restricted visual customization; number per page capped by anti-spam, use `navigator.install()` for large catalogs. `navigator.install()` triggers an extra `web-app-installation` permission prompt first.
  - "MANDATORY: Call during the click handler; delayed calls lose user activation" (`NotAllowedError`).
  - Target manifest: HTTPS, no credentials, no redirects, JSON MIME type, `start_url` same-origin with manifest; if no `id`, pass computed ID (start_url resolved against manifest URL, fragment stripped, query kept). `manifestid` verifies identity only, does not keep it stable.
  - Errors: AbortError (cancel/denied/unsupported/concurrent/navigation), DataError, NotAllowedError, TypeError, InvalidStateError (subframe), SecurityError (`web-app-installation` Permissions Policy or sandbox).
  - Use `aria-disabled` not `disabled` during the call so focus isn't dropped; announce result in `role="status"`.
  - `beforeinstallprompt`: `preventDefault`, store, single-use (clear before awaiting `prompt()`/`userChoice`); prefer `navigator.install()` when both exist.
  - Hide custom button (`hidden`) unless a mechanism exists; `<install>` fallback child content (e.g. link to install help) rendered only where unsupported; don't put imitation button in fallback. Do not imitate, overlay or transform the browser-controlled element.
  - Never block core functionality on installability.
- Detect: (source) `beforeinstallprompt` listener without feature check; `<button>` text "Install" visible with no capability test; missing manifest `id`; (DOM) visible install CTA in Safari/Firefox that does nothing; (screenshot) look-alike of a native install control.
- Tag: [CONSIDER] progressive enhancement, unsupported in major browsers. Dead visible install button is [SHOULD] fix (guide: "Do not show a non-functional install button").
- Pass: 7, 5.
- Related: migrate-web-app-origin.


[[category: pwa]]
### migrate-web-app-origin | pwa | Baseline: limited (Chrome 149 / Edge 149, Jun 2026; no Firefox, Safari)
- Legacy to flag: "we moved, please uninstall and reinstall" flows after a domain change; installed PWA losing shortcuts on a move.
- Modern rule: new manifest declares `migrate_from: [{ id: "https://old/..." }]` (new app needs its own `id`); old origin serves `/.well-known/web-app-origin-association` JSON `{ "<new app id URL>": { "allow_migration": true } }`. Optional: old manifest `migrate_to: { id, install_url }` to signal proactively; `behavior: "force"` in `migrate_from` makes migration mandatory.
- Gotchas:
  - Only the installation migrates; LocalStorage, IndexedDB, cookies and permissions (notifications, geolocation) do not. Move data via cross-origin messaging or server sync.
  - MANDATORY same-site: shared registrable domain (eTLD+1). `app.example.com` to `new.example.com` ok; `example.com` to `example.org` prohibited.
  - `force` never silently deletes: user sees dialog "Update" or "Remove".
  - Fallback: banner on old origin directing users to new site; old app is not auto-uninstalled.
- Detect: (source) `manifest.json` `migrate_from/migrate_to`; absence of `.well-known/web-app-origin-association` where a domain move occurs; (manual) migration notice UX.
- Tag: [CONSIDER] limited availability, rare scenario.
- Pass: 7.
- Related: install-web-app.


[[category: security]]
### client-side-encryption | security | Baseline: WebCrypto widely (2017); X25519 newly (2025-02-06); ML-KEM, ChaCha20-Poly1305, SubtleCrypto.supports() not stated as Baseline
- Legacy to flag: hand-rolled crypto, CryptoJS/forge, RSA-OAEP or ECDH-only envelope schemes, `exportKey('raw')` on new algorithms, AES key reuse with same IV, extractable private keys stored in localStorage.
- Modern rule: `crypto.subtle` KEM: `generateKey('MLKEM768-X25519', false, ['encapsulateKey','decapsulateKey'])`, sender `encapsulateKey(alg, pubKey, 'ChaCha20-Poly1305'|'AES-GCM', false, ['encrypt','decrypt'])`, recipient `decapsulateKey`. Encrypt with AEAD, fresh 12-byte IV per message, `additionalData` for metadata binding. Persist non-extractable `CryptoKeyPair` in IndexedDB via structured clone.
- Gotchas:
  - Default `'MLKEM768-X25519'`; `'ML-KEM-768'` only for pure FIPS 203; `'ML-KEM-1024'` for CNSA 2.0. Aliases `'X-Wing'`, `'X25519MLKEM768'`, `'ML-KEM-512'` throw NotSupportedError.
  - New algorithms "reject the legacy 'raw' format"; use `'raw-public'`, `'raw-seed'` (32 bytes hybrid, 64 for ML-KEM), `'raw-secret'`. Hybrid supports only raw-public, raw-seed, jwk (no spki/pkcs8).
  - Import private KEM key with `['decapsulateKey']` only; passing both usages throws SyntaxError. Public import usage `['encapsulateKey']`.
  - `getPublicKey(privateKey, ['encapsulateKey'])` derives public key even if non-extractable.
  - HKDF option (`['deriveKey']`) for domain separation (`info`, `salt`).
  - ChaCha20-Poly1305 `generateKey` takes no `length`; AES-GCM needs `{length:256}`. Never reuse (iv,key).
  - `SubtleCrypto.supports()` is static on the constructor, not `crypto.subtle`; `encrypt` probes need an `iv`.
  - Fallback: ephemeral X25519 + HKDF + AES-GCM, using `'raw'` format for older browsers. Fallback silently downgrades from post-quantum to classical.
- Detect: (source) `crypto.subtle.(importKey|exportKey)\(['"]raw['"]`, `CryptoJS`, `forge`, `RSA-OAEP`, `Math.random` near key/iv generation, `iv` constants.
- Tag: [CONSIDER] optional; only applies to apps encrypting in the browser. Reuse of IV or Math.random is a security hole but the guide states it only as a rule.
- Pass: 9 (red team); 1 only if visible.
- Related: digital-signatures, security


[[category: security]]
### digital-signatures | security | Baseline: WebCrypto widely; Ed25519 sign newly (2025-05-29); ML-DSA not stated
- Legacy to flag: signing with RSA PKCS1v1.5 or ECDSA only, JWT HS256 with browser-held secrets, home-made HMAC "signatures", extractable signing keys.
- Modern rule: `crypto.subtle.generateKey('ML-DSA-65', false, ['sign','verify'])`; `sign`/`verify` with algorithm string or `{name:'ML-DSA-65', context}` for domain separation.
- Gotchas:
  - Default `ML-DSA-65`; `-44` small, `-87` for CNSA 2.0. Names `Dilithium`/`CRYSTALS-Dilithium` throw NotSupportedError.
  - No `hash` parameter on ML-DSA or Ed25519.
  - ML-DSA rejects `'raw'`/`'raw-private'`; use `'raw-public'` (verify), `'raw-seed'` (32 bytes), `pkcs8`, `spki`, `jwk` (`kty:'AKP'`). Import private with `['sign']` only (both usages throws SyntaxError).
  - `context` 0 to 255 bytes; over 255 rejects `OperationError`; verifier must pass identical context.
  - Fallback `Ed25519` or `ECDSA` P-256/SHA-256 ignore `context` silently (WebIDL drops unknown members): prepend a length-prefixed context header to the payload.
  - Feature-detect with static `SubtleCrypto.supports('sign','ML-DSA-65')`.
- Detect: (source) `subtle.sign\(` with `HMAC`/`RSASSA-PKCS1`; `context:` passed to Ed25519/ECDSA (silently ignored).
- Tag: [CONSIDER] optional crypto modernization.
- Pass: 9.
- Related: client-side-encryption


[[category: security]]
### local-network-access | security | Baseline: Limited (Chrome/Edge 145, Feb 2026; no Firefox/Safari)
- Legacy to flag: public https page fetching `http://192.168.x.x`, `http://localhost:PORT`, `*.local` devices on load; Private Network Access preflight handling (`Access-Control-Request-Private-Network`); firing requests from Service Worker.
- Modern rule: gate on `navigator.permissions.query({name:'local-network'|'loopback-network'})`, trigger on user gesture, pass `targetAddressSpace: 'local'|'loopback'` in `fetch`/`Request`. Delegate to cross-origin iframes with `allow="local-network; loopback-network"` plus `Permissions-Policy` on the embedding document.
- Gotchas:
  - Checks only fire when crossing from less private to more private space (public -> local -> loopback). `http://localhost` dev pages do not trigger; test with `--ip-address-space-overrides=127.0.0.1:8080=public,[::1]:8080=public` or Site settings.
  - Must be a secure context; denied automatically in `http://` top-level.
  - Do not add PNA preflight headers in new code (harmless if already present).
  - Never fire on `DOMContentLoaded` when state is `prompt`; never first-trigger from Service/Shared Worker (no Document, fails).
  - States: granted = connect; prompt = explain UI + user gesture; denied = remediation UI with how to re-enable in Site settings.
  - `targetAddressSpace` exempts mixed content before DNS and aborts with `TypeError` if the resolved IP is not in the declared space.
  - `WebSocket`: do NOT pass an options object as second arg (SyntaxError); `ws://` exempt only for private/loopback IP literals, `localhost`, `.local`; custom DNS names must use `wss://`.
  - `WebTransport` needs https, no `targetAddressSpace`; `transport.ready` is gated by the prompt.
  - `Permissions-Policy` header goes on the top-level embedding response, default allowlist `self`.
  - Never query legacy `{name:'local-network-access'}`: crashes the renderer in older Chrome, try/catch cannot save it. Treat unknown-name `TypeError` as `'prompt'`.
  - Handle `TypeError`/connection failures with clear remediation text (device on, same network, permission).
- Detect: (source) `fetch\(['"`]http://(192\.168|10\.|127\.|localhost)`, `ws://(192|10|127|localhost)`, `local-network-access`; (DOM) `iframe[allow]` missing local-network where used.
- Tag: [CONSIDER] limited availability; progressive enhancement. Fire-on-load prompt is a UX defect [SHOULD].
- Pass: 4, 7.
- Related: security (WebSocket 1.6)


[[category: security]]
### passkey-authentication | security | Baseline: getClientCapabilities newly (2025-02-06); parseRequestOptionsFromJSON newly (2025-03-31); Signal API limited (Chrome/Edge 132, Safari 26, no Firefox)
- Legacy to flag: password-only sign-in, username field without `webauthn` token, "Sign in with passkey" via third-party client wrappers (SimpleWebAuthn `startAuthentication`), manual base64 buffer encoding.
- Modern rule: discoverable sign-in. Conditional UI: `<input autocomplete="username webauthn">` and `navigator.credentials.get({publicKey, mediation:'conditional', signal})` after `PublicKeyCredential.getClientCapabilities()` reports `conditionalGet`. Plus explicit button flow. Server options: `allowCredentials: []`, `userVerification:'preferred'`, server-stored challenge and expected UV.
- Gotchas:
  - Server returns `rpId` so client passes `publicKey.rpId` to Signal API; never `window.location.hostname`.
  - Persist requested UV in session, not from client query string; `preferred` -> verify with `requireUserVerification:false`.
  - Return HTTP 404 for unknown credential ID; client then calls `signalUnknownCredential({rpId, credentialId: encoded.id})` (Base64URL string, not `rawId`), only when unauthenticated.
  - Abort the pending conditional-get `AbortController` before the button flow; re-arm autofill after a cancelled button flow.
  - Swallow `NotAllowedError` and `AbortError`; wrap verify fetch in its own try/catch.
  - Use `credential.toJSON()` and `parseRequestOptionsFromJSON()` (polyfill `webauthn-polyfills`).
  - a11y: `autofocus` only on dedicated sign-in pages/dialogs, not embedded forms or other dialogs; page needs concise title, dialog needs accessible name; `aria-describedby` on the autofocused input for instructions; every input needs a visible `<label for>` ("`aria-describedby` only adds a description; it does not name the field").
  - Polyfill via CDN: pin exact version (`esm.sh/webauthn-polyfills@0.1.7`) and add SRI.
- Detect: (DOM) `input[autocomplete~="webauthn"]` absent on login form (`input[type=password]` present); `input[autofocus]` on non-dedicated pages; inputs lacking `<label>`; (source) `startAuthentication`, `credentials.get` without `mediation`.
- Tag: [SHOULD] preferred sign-in practice; label/autofocus rules are [MUST] only as WCAG 1.3.1/3.3.2 (unlabeled input).
- Pass: 2, 4, 6.
- Related: passkeys, passkey-registration, quick-sign-ins, passkey-reauthentication


[[category: security]]
### passkey-conditional-create | security | Baseline: getClientCapabilities newly; parseCreationOptionsFromJSON newly (2025-03-31); Signal API limited
- Legacy to flag: modal "Set up a passkey?" interstitials after password login; no passkey promotion; error toasts on declined creation.
- Modern rule: after a successful password sign-in, call `navigator.credentials.create({publicKey, mediation:'conditional'})` if `getClientCapabilities().conditionalCreate`.
- Gotchas:
  - Only immediately after a full password sign-in (all MFA factors done); not magic link, SMS OTP or federation; requires valid session.
  - Abort the pending autofill `navigator.credentials.get` first.
  - Options must carry `rp.id`; `excludeCredentials` filled with existing IDs.
  - Silently swallow `InvalidStateError`, `NotAllowedError`, `AbortError` with no error UI.
  - Server relaxes `requireUserPresence:false` ONLY for conditional-create verification.
  - If server verification fails or network throws, call `signalUnknownCredential({rpId: publicKey.rp.id, credentialId})` to avoid orphaned credentials; never `location.hostname`.
- Detect: (source) `mediation: 'conditional'` in `credentials.create`; (screenshot/manual) post-login passkey nag modals.
- Tag: [CONSIDER] optional progressive enhancement. Silent creation arguably weakens user consent (see doubts).
- Pass: 4, 5.
- Related: passkey-registration, passkey-authentication


[[category: security]]
### passkey-management | security | Baseline: getClientCapabilities newly; Signal API limited (Chrome/Edge 132, Safari 26, no Firefox)
- Legacy to flag: no passkey list/rename/delete UI; deleting a passkey server-side while it stays in the user's password manager; list rows without provider info; hiding "Create passkey" with no MFA alternative.
- Modern rule: settings panel with CRUD endpoints, plus Signal API: `signalAllAcceptedCredentials({rpId, userId, allAcceptedCredentialIds})` on page load and after delete; `signalCurrentUserDetails({rpId, userId, name, displayName})` after account rename.
- Gotchas:
  - Each row MUST show provider icon, provider or custom name, registered date, last-used date (if any), Rename, Delete. Empty state text ("No passkeys found").
  - Credential rename is server-only and does not call `signalCurrentUserDetails`; account username/displayName change does.
  - `rpId` and `userId` come from the server; IDs must be valid unpadded Base64URL (`[A-Za-z0-9_-]`, no `=`, `length % 4 !== 1`) including mock seed data, else `TypeError: Invalid base64url string` on load. Validate before calling.
  - Feature-detect each Signal method; wrap in try/catch and log `console.warn` not `console.error` (avoids Lighthouse `errors-in-console`).
  - "Create passkey" button: feature-detect `getClientCapabilities().passkeyPlatformAuthenticator`; hide if unsupported and offer MFA enrollment. Omit `authenticatorAttachment` to allow security keys.
  - AAGUID: all-zero `00000000-0000-0000-0000-000000000000` means skip registry lookup, use fallback name ("Unknown passkey provider") and no icon. Registry: passkeydeveloper `combined_aaguid.json` (`name`, `icon_light`, `icon_dark`). AAGUID is UX only; it can be spoofed unless attested.
  - Ownership check on rename/delete (cred.passkeyUserId === req.user.id), 404 otherwise.
  - Not-polyfillable Signal API: just skip.
- Detect: (screenshot/DOM) account security page lacking passkey list rows with dates/provider; (source) `signalAllAcceptedCredentials` missing after delete; `window.location.hostname` passed as rpId.
- Tag: [SHOULD] preferred management pattern.
- Pass: 2, 5, 6.
- Related: passkey-registration, passkeys


[[category: security]]
### passkey-reauthentication | security | Baseline: getClientCapabilities newly; parseRequestOptionsFromJSON newly; Signal limited
- Legacy to flag: re-prompting a password for sensitive actions only; step-up that lets the user pick any passkey; empty `allowCredentials` on reauth.
- Modern rule: step-up via a button ("Confirm Transaction"): server builds options with `allowCredentials` = all of the signed-in user's credentials (id, type `public-key`, transports); client `navigator.credentials.get({publicKey, signal})`.
- Gotchas:
  - Empty/omitted `allowCredentials` regresses to discoverable creds and violates session safety.
  - Verify returned credential belongs to the active user (`storedCredential.passkeyUserId === req.user.id`); reject otherwise.
  - On 404 call `signalUnknownCredential` with `publicKey.rpId`.
  - Abort background suggestion flows first.
  - Polyfill pinning + SRI as in passkey-authentication.
- Detect: (source) reauth endpoint with `allowCredentials: []`; (manual) "confirm password" dialogs before payments/password change.
- Tag: [SHOULD] preferred; the user-ownership check is a security rule the guide states as MUST (security hole if skipped).
- Pass: 2, 9.
- Related: passkey-authentication, quick-sign-ins (must not use Immediate UI here)


[[category: security]]
### passkey-registration | security | Baseline: parseCreationOptionsFromJSON newly (2025-03-31); Signal API limited
- Legacy to flag: password-only account creation, "add security key" without discoverable credentials, `requireResidentKey` omitted, client hostname used as rpId, `alert()` error dialogs.
- Modern rule: server creation options: `rp.id` constant, session challenge, `excludeCredentials`, `authenticatorSelection:{residentKey:'required', requireResidentKey:true, userVerification:'preferred'|'required'}`; `authenticatorAttachment:'platform'` for promotion flow, omit in management flow. Client: `parseCreationOptionsFromJSON` then `navigator.credentials.create({publicKey})`, `credential.toJSON()`.
- Gotchas:
  - DB schema: id, passkeyUserId, credentialPublicKey, credentialDeviceType (`singleDevice|multiDevice`), credentialBackedUp, aaguid, name, providerIcon, transports, lastUsedAt, registeredAt, counter.
  - Verify UP flag true; with UV `preferred` verify with `requireUserVerification:false`.
  - Disable the "Create passkey" button on load if `passkeyPlatformAuthenticator` or `conditionalGet` capability is missing; show password fallback UI.
  - Errors: `InvalidStateError` (already registered), `NotAllowedError` (cancel/timeout), `AbortError`, `SecurityError` (non-HTTPS or rpId mismatch).
  - If verification fetch fails (`!response.ok` or network throw), `signalUnknownCredential({rpId: publicKey.rp.id, credentialId})`; do not signal on user cancels.
  - Signal call gated by `if (PublicKeyCredential.signalUnknownCredential)`.
- Detect: (source) `authenticatorSelection` missing `residentKey:'required'`; `alert(` on WebAuthn errors; (DOM) enabled "Create passkey" button in unsupported browsers.
- Tag: [SHOULD] preferred.
- Pass: 2, 4, 5.
- Related: passkeys, passkey-conditional-create, passkey-management


[[category: security]]
### passkeys | security | Baseline: n/a (orientation); see child guides
- Legacy to flag: SMS/password-only auth; client-side third-party WebAuthn wrappers; hand-rolled CBOR/attestation verification.
- Modern rule: WebAuthn native browser APIs on the client directly; vetted server libraries per language (SimpleWebAuthn JS, py_webauthn, Yubico java-webauthn-server / WebAuthn4J, fido2-net-lib, go-webauthn, webauthn-ruby, webauthn-framework PHP).
- Gotchas:
  - Secure context only: `https://` or `http://localhost`.
  - RP ID must equal or be a registrable-domain suffix of the origin, or authorized via Related Origin Requests `/.well-known/webauthn`; mismatch gives `SecurityError`. Read rpId from server options, never `window.location.hostname`.
  - AAGUID = UX hint only; "MUST NOT" use for access decisions (no attestation for platform passkeys).
  - Client wrappers (SimpleWebAuthn `startAuthentication`/`startRegistration`) are not to be substituted; library advice is server-side only.
  - Routing: registration, conditional-create, authentication, quick-sign-ins, management, reauthentication.
- Detect: (source) `startAuthentication|startRegistration` in client; (manual) AAGUID used in an allow/deny list.
- Tag: [SHOULD] orientation; AAGUID-for-security is a hole [MUST NOT].
- Pass: 2, 9.
- Related: all passkey-* and quick-sign-ins


[[category: security]]
### quick-sign-ins | security | Baseline: not stated; `uiMode:'immediate'` gated on `capabilities.immediateGet` runtime check; PasswordCredential limited (Chrome 60, Edge 79; no Firefox/Safari); getClientCapabilities/JSON newly; Signal limited
- Legacy to flag: clicking "Sign in", "Checkout", Favorite/Like/Save or a paywall continue link that navigates away to a login page; modal chooser that opens QR codes by default.
- Modern rule: in a user-gesture handler, `navigator.credentials.get({password:true, publicKey, uiMode:'immediate'})`; on success complete the intent in place, on `NotAllowedError` fall back to the normal sign-in flow.
- Gotchas:
  - Use at points of intent right before navigating away (header sign-in, checkout, micro-actions with `aria-pressed`, soft paywalls).
  - NEVER on a dedicated sign-in page (traps user: no QR/security key, throws NotAllowedError); use Conditional UI + modal button there. NEVER for step-up reauth (needs `allowCredentials`).
  - Must run in a click handler; never on load. Call does not consume transient activation.
  - Do NOT pass non-empty `allowCredentials` or `signal` (not dismissible programmatically); abort conditional-UI request first.
  - Incognito/private always rejects `NotAllowedError`.
  - MUST check `capabilities.immediateGet` first: unsupported browsers ignore `uiMode` and open a blocking QR modal. Treat unsupported like NotAllowedError.
  - Server: options without `allowCredentials`, `userVerification:'preferred'`; two verify endpoints (passkey -> 404 + `signalUnknownCredential({rpId: publicKey.rpId, credentialId: encoded.id})`; password: `cred.id`/`cred.password`).
  - Branch on `cred.type === 'public-key' | 'password'`.
  - a11y: moving fallback form into view must move focus to first control and announce via polite live region `role="status"`; after in-place sign-in restore focus to originating control (not `document.body`) and announce authenticated state.
  - Guard double-click with an `isAuthenticating` flag.
  - Polyfill `webauthn-polyfills`.
- Detect: (DOM) sign-in link is a plain `<a href="/login">` on header/checkout; (source) `uiMode: 'immediate'` on sign-in page or with `signal`/`allowCredentials`; no focus restoration after hide; `isAuthenticating` absent.
- Tag: [CONSIDER] progressive enhancement; focus/status announcements are [MUST] under WCAG 2.4.3 / 4.1.3.
- Pass: 4, 6, 7.
- Related: passkey-authentication, passkey-reauthentication


[[category: security]]
### restrict-outbound-connections | security | Baseline: Limited (Chrome/Edge 152, Aug 2026; no Firefox/Safari)
- Legacy to flag: CSP-only egress control (`connect-src`, `img-src`...), no control over `dns-prefetch`, `preconnect`, WebRTC, redirects; third-party scripts free to beacon out.
- Modern rule: `Connection-Allowlist: (response-origin "https://api.example.com" "https://*.cdn.example.com/*"); report-to=conn-reports` as RFC 9651 Inner List, plus `Reporting-Endpoints` and optional `Connection-Allowlist-Report-Only`.
- Gotchas:
  - Honored only on document/worker responses (`Sec-Fetch-Dest`: document, iframe, worker, sharedworker, serviceworker); add `Vary: Sec-Fetch-Dest`. Give workers their own allowlist; Service Worker allowlist must be a superset of controlled documents'.
  - Covers fetch, XHR, subresources, `sendBeacon`, `<a ping>`, navigations, resource hints, Speculation Rules, WebSocket, WebTransport, WebRTC.
  - Default blocks all 3xx redirects (`redirects=block`, even same-origin) and WebRTC (`webrtc=block`); opt in with `; redirects=allow` / `; webrtc=allow`.
  - Include external link/form/OAuth/payment targets or they are blocked.
  - Parse failure (missing `(...)`, single quotes, commas) fails closed: blocks ALL outbound. `()` revokes everything except `data:`, `blob:`, `about:`, `filesystem:`.
  - Patterns: omit trailing slash for origin-wide (`new URL().href` adds `/`, matching root only) or use `/*`; WebSocket via `http(s)://` patterns; no regex groups or relative paths; `response-origin` and params unquoted.
  - Violation reports `type: "connection-allowlist"`, body `{url, connection, allowlist, disposition}`.
  - Client: try/catch `fetch` `TypeError` (`net::ERR_NETWORK_ACCESS_REVOKED`), handle WebSocket `error`.
  - `<iframe connectionAllowlist>` and `Allow-Connection-Allowlist-From` not production-ready.
  - Fallback: pair with CSP (cover `form-action` explicitly, `worker-src 'self'`, `wss://` in `connect-src`), `<meta http-equiv>` CSP if headers impossible.
- Detect: (manual headers) absence of `Connection-Allowlist` on high-risk app; syntactically bad header.
- Tag: [CONSIDER] limited availability, defense in depth.
- Pass: 9.
- Related: security, secure-external-subresources, local-network-access


[[category: security]]
### sanitize-untrusted-html | security | Baseline: Limited (Chrome/Edge 146 Mar 2026, Firefox 148 Feb 2026; no Safari)
- Legacy to flag: `el.innerHTML = userHtml`, `insertAdjacentHTML`, `document.write`, regex "sanitizers", `dangerouslySetInnerHTML` of raw user HTML.
- Modern rule: `element.setHTML(html)` (sanitizes by context, removes scripts, `on*`, other unsafe items); custom `new Sanitizer({elements, attributes, replaceWithChildrenElements})` passed as `{sanitizer}` (a plain config object also works); `Document.parseHTML()` to inspect first, then `replaceChildren(...doc.body.childNodes)`.
- Gotchas:
  - Cannot be made more permissive than defaults with `setHTML`/`parseHTML`; permissive configs only via `setHTMLUnsafe`/`parseHTMLUnsafe`.
  - Elements not in `elements` are removed WITH content; use `replaceWithChildrenElements` (e.g. `div`) to keep text.
  - Do not serialize sanitized nodes back to a string and re-parse via `innerHTML` (mXSS).
  - Sanitize on the server too if content is rendered elsewhere; keep rules non-conflicting.
  - Fallback: `'setHTML' in Element.prototype` check, lazy `import('dompurify')`; match native behavior with `ALLOW_ARIA_ATTR:false`, `ALLOW_DATA_ATTR:false`, `KEEP_CONTENT:false`, allow `#text`; DOMPurify has no `replaceWithChildrenElements` equivalent.
  - Under Trusted Types, `innerHTML = string` throws; `setHTML` needs no policy, the fallback needs `RETURN_TRUSTED_TYPE:true` and `dompurify` in `trusted-types`.
  - Native default strips `aria-*` and `data-*` (a11y impact for rich content).
- Detect: (source) `\.innerHTML\s*=`, `insertAdjacentHTML`, `outerHTML`, `dangerouslySetInnerHTML`, `v-html`, `\[innerHTML\]` fed by user/CMS data.
- Tag: [MUST] for user-supplied HTML rendered unsanitized (XSS); API choice itself [SHOULD].
- Pass: 1, 9.
- Related: trusted-types, security


[[category: security]]
### secure-external-subresources | security | Baseline: SRI/referrerpolicy widely; CSS `cross-origin()` and `referrer-policy()` limited (Chrome/Edge 150, Safari 26.2; no Firefox); CSS `integrity()` limited (Chrome/Edge 150 only)
- Legacy to flag: `<script src="https://cdn...">` with no `integrity`, floating URLs (`@latest`, `/latest/`), third-party fonts/images/CSS loaded without CORS or referrer control.
- Modern rule: `<script|link integrity="sha384-..." crossorigin="anonymous" referrerpolicy="no-referrer">` on version-pinned URLs; document `Referrer-Policy: strict-origin-when-cross-origin` (or `<meta name="referrer">`); CSS `url("..." cross-origin(anonymous) referrer-policy(no-referrer) integrity("sha384-..."))`.
- Gotchas:
  - Compute hashes at build from known-good bytes (`openssl dgst -sha384 -binary f | openssl base64 -A`); never fetch at runtime to hash.
  - Mutable vendor scripts: omit `integrity`, restrict via CSP (`strict-dynamic`/nonces) or iframe sandbox.
  - Multiple digests space-separated, same algorithm; any match passes.
  - `integrity` on cross-origin needs `crossorigin`; without it fetch is `no-cors` opaque and the resource is blocked. CDN must send `Access-Control-Allow-Origin`.
  - Blocked `<link rel=stylesheet>`: `link.sheet === null` plus `error` event. `fetch` mismatch rejects `TypeError`.
  - CSS modifiers require quoted URL; each modifier at most once; `cross-origin()`/`referrer-policy()` take unquoted idents, `integrity("...")` a quoted string. `@font-face src` and `mask-image` default to CORS; `background-image`, `content`, `border-image-source`, `@import` default `no-cors`; external SVG `filter` default `same-origin`. Keep `format()`/`tech()` outside `url()`.
  - Fallback: prefer HTML `<link>` over `@import` for cross-browser SRI; cascade separate declarations (plain url, then +cross-origin/referrer, then +integrity) because unsupported modifiers drop the whole declaration at parse time. NEVER put a verified and unverified `url()` in the same comma-list `src` (integrity failure falls back to the unverified one).
  - Detect support with `CSS.supports('background-image', 'url("..." cross-origin(anonymous) ...)')`.
- Detect: (DOM) `script[src^="http"]:not([integrity])`, `link[rel=stylesheet][href^="http"]:not([integrity])`, `[src*="@latest"]`, `[src*="/latest/"]`; (source) `@font-face` with remote `url()` lacking modifiers.
- Tag: [SHOULD] preferred; supply-chain protection.
- Pass: 1, 9.
- Related: security, restrict-outbound-connections


[[category: security]]
### security | security | Baseline: mixed (see Not yet safe); overview/discipline guide
- Legacy to flag: HTTP, string-built HTML, `innerHTML`, loose cookies, no CSP or allowlist-based CSP, `*` postMessage, unauthenticated WebSockets, missing headers.
- Modern rule (every distinct rule):
  - Secure contexts: HTTPS; `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`, ramp from 300 s (long max-age mistakes can lock the site out).
  - DOM sinks: prefer `textContent`/`innerText`; `setHTML()` for untrusted HTML; never `innerHTML`/`setHTMLUnsafe` with untrusted input; build with `createElement`/DOMParser. Grep: `innerHTML`, `outerHTML`, `document.write`, `eval`, `setTimeout(string)`, `script.src`.
  - Cookies: `__Host-` prefix (Secure, Path=/, no Domain) for single-domain sessions; `__Secure-` otherwise; `HttpOnly`; explicit `SameSite=Lax`; embedded use `SameSite=None; Secure; Partitioned`; avoid unpartitioned `SameSite=None`.
  - Clickjacking: `frame-ancestors 'none'` + `X-Frame-Options: DENY`; `'self'` + `SAMEORIGIN`; specific partners: `frame-ancestors 'self' https://partner` and omit XFO (ALLOW-FROM obsolete); omit both only for public widgets.
  - postMessage: strict-equal `event.origin` against trusted list (or Origin API); specify target origin when sending; validate payload before DOM sinks; no manual JSON.
  - WebSocket: `wss://`; validate `Origin` in the handshake (403 on missing/unknown); do not rely on `Sec-Fetch-*` for WS; no tokens in URL or `Sec-WebSocket-Protocol`; auth via hardened cookie (`__Host-` not sent to separate WS subdomain) or first-message auth with timeout. Use `noServer` and handle socket errors.
  - Discovery: inspect headers, inline scripts/styles, third-party script origins, popup flows (OAuth/payment) for COOP, embeds for COEP/CORP/frame-ancestors, feature use for Permissions-Policy, SRI feasibility, cross-site integrations for Fetch Metadata.
  - Report-only first: `Content-Security-Policy-Report-Only`, `Cross-Origin-Opener-Policy-Report-Only`, `Cross-Origin-Embedder-Policy-Report-Only`, `Document-Policy-Report-Only`; `Reporting-Endpoints` with a `default` endpoint; run days to weeks; filter noise (extensions, old browsers); no PII in reports; include `'report-sample'`.
  - CSP: `script-src 'nonce-{RANDOM}' 'strict-dynamic' 'report-sample'` (or hashes for static HTML); `object-src 'none'`; `base-uri 'none'`; `frame-ancestors`; `require-trusted-types-for 'script'`; `report-to`; optional `form-action 'self'`. Fresh 16-byte nonce per request. Avoid scheme/domain allowlists and avoid regex-stamping nonces on rendered HTML. Third-party analytics: `strict-dynamic` + nonce, not origin allowlist.
  - Trusted Types: named policy, no pass-through `createHTML: s => s`; defer to `trusted-types` guide.
  - COOP `same-origin-allow-popups` (do not jump to `same-origin` unless verified); CORP `same-origin` default, `same-site` for sibling subdomains, `cross-origin` only for public assets.
  - Cross-origin isolation only if `SharedArrayBuffer` needed: COOP `same-origin` + COEP `require-corp` (or `credentialless`); or `Document-Isolation-Policy: isolate-and-credentialless | isolate-and-require-corp` (Chrome/Edge 137 only).
  - Fetch Metadata: reject cross-site non-navigational requests before auth; `Vary: Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site`; `same-site` trusts every subdomain; not for WebSocket.
  - Companions: `X-Content-Type-Options: nosniff` with correct Content-Types; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy: camera=(), geolocation=(), microphone=()` plus iframe `allow`; SRI only for immutable assets; CORS validated specific origins, no `*` with credentials; `Clear-Site-Data: "cookies", "storage", "cache"` on logout.
- Gotchas: CSP `'strict-dynamic' https: 'unsafe-inline'` backwards-compat ladder note; disabling a feature via Permissions-Policy silently breaks embedded widgets.
- Detect: (manual headers) missing CSP/HSTS/nosniff/Referrer-Policy/Permissions-Policy/XFO; (DOM) `a[target=_blank]` etc not covered; `iframe` without `sandbox`/`allow`; (source) `innerHTML`, `eval(`, `postMessage\(.*['"]\*['"]`, `message` listeners without origin check, `Set-Cookie` without `__Host-`/`HttpOnly`/`SameSite`, `ws://`.
- Tag: [MUST] for unvalidated `postMessage` origin, XSS sinks with untrusted data, session cookie flags; [SHOULD] for headers; [CONSIDER] isolation/COEP.
- Pass: 1, 9.
- Related: sanitize-untrusted-html, trusted-types, validate-origins, local-network-access, secure-external-subresources, restrict-outbound-connections


[[category: security]]
### trusted-types | security | Baseline: newly (2026-02-24; Chrome/Edge 83, Safari 26, Firefox 148)
- Legacy to flag: string assignment to `innerHTML`, `outerHTML`, `document.write`, `eval`, `script.src`, `new Worker(string)` with no policy and no CSP enforcement.
- Modern rule: `trustedTypes.createPolicy('name', {createHTML})` delegating to DOMPurify (`RETURN_TRUSTED_TYPE:false` inside) then assign result; enforce with `Content-Security-Policy: require-trusted-types-for 'script'` and optional `trusted-types name1 name2 dompurify`.
- Gotchas:
  - Sinks: HTML (`innerHTML`, `outerHTML`, `document.write`, `setHTMLUnsafe`, `parseHTMLUnsafe`), Script (`<script>` text, `eval`), ScriptURL (`<script src>`, `Worker`, `SharedWorker`).
  - Temporary `default` policy that `console.warn`s helps find string sinks; list `default` in `trusted-types` during migration.
  - HTML escaping policy turns markup to text and is not a sanitizer; never interpolate its output into unquoted attributes or `href` (`javascript:` not neutralized). Use `textContent` for plain text.
  - `setHTML`/`Document.parseHTML` need no policy.
  - Roll out via `Content-Security-Policy-Report-Only` first; audit framework/third-party writes before enforcing. Policy names not in `trusted-types` throw. `<meta>` CSP works but is weaker, must be first child of `<head>`.
  - Tinyfill for old browsers: `window.trustedTypes ??= {createPolicy:(n, r) => r}`.
- Detect: (source) string sinks as in security.md; (manual headers) missing `require-trusted-types-for`.
- Tag: [SHOULD] preferred; enforcement carries breakage risk.
- Pass: 1, 9.
- Related: sanitize-untrusted-html, security


[[category: security]]
### validate-origins | security | Baseline: Limited (Chrome/Edge 145, Safari 26.5, no Firefox)
- Legacy to flag: `event.origin.startsWith('https://app.example.com')`, `includes`, `endsWith`, regex origin checks, `hostname.split('.')` same-site logic, `originA === originB` with "null".
- Modern rule: `Origin.from(x)`, `a.isSameOrigin(b)`, `a.isSameSite(b)`, `origin.opaque`. `Origin.from(event)` on real `MessageEvent` retains opaque identity.
- Gotchas:
  - `isSameOrigin`/`isSameSite` accept only `Origin`, strings throw `TypeError`.
  - `Origin.from()` throws for invalid URLs and `'null'`; wrap in try/catch and return false.
  - Accepts strings, `Origin`, `URL`, `<a>`, `<area>`, same-origin `Window`/`WorkerGlobalScope` (`Origin.from(self)`), `MessageEvent`; throws for `Location`, `Document`, `Request`, `Response` (use `.url`).
  - Synthetic `new MessageEvent(...)` in tests lacks internal origin: fall back to `Origin.from(event.origin)`.
  - `isSameSite` is schemeful, uses Public Suffix List; rejects http vs https and sibling tenants on `.github.io`/`.co.uk`.
  - Opaque origins (`sandbox="allow-scripts"`, `data:`) serialize as `"null"`; use `new Origin()` sentinel then pin once from the expected `event.source`.
  - Fallback: `'Origin' in globalThis`; parse with `new URL`, reject `origin === 'null'`, compare `.origin`; same-site only against a known domain you control with exact/dot-prefixed hostname match; for sandboxed iframes verify `event.source` or use a `MessageChannel` port.
- Detect: (source) `origin.*(startsWith|includes|endsWith|indexOf)`, `event.origin ===` with unnormalized values, `returnTo` redirect checks via string ops.
- Tag: [SHOULD] preferred; open-redirect/origin spoofing is a security hole [MUST] to avoid.
- Pass: 9.
- Related: security (1.5 postMessage)


[[category: security]]
### verify-email-ownership | security | Baseline: not Baseline; Origin Trial (Email Verification API / EVP)
- Legacy to flag: mandatory email OTP or magic-link round trips on every sign-up; "check your inbox" dead-end screens.
- Modern rule: hidden `<input type="hidden" name="token" nonce="..." autocomplete="email-verification-token">` in the same `<form>` as `<input type="email" autocomplete="email">`; server verifies the returned SD-JWT (EVT + KB-JWT) and skips the email step when valid.
- Gotchas:
  - Origin Trial token via `Origin-Trial` header or `<meta http-equiv="origin-trial">`; third-party trial registrant must be same-site with the issuer.
  - Nonce: at least 128 bits random per form render, stored in server session (HttpOnly, Secure, SameSite=Lax cookie), never in a client cookie; page `Cache-Control: no-store`; read-and-delete atomically on POST.
  - Verify server-side only: `email_verified === true`, case-insensitive email match, DNS TXT `_email-verification.<domain>` `iss=<host>` equals `iss`, fetch `${iss}/.well-known/email-verification` over HTTPS, `metadata.issuer === iss`, HTTPS `jwks_uri`.
  - Allowed algs `['Ed25519','EdDSA','ES256']` (EdDSA temporary); `typ` `ev+sd-jwt` / `kb+jwt`; `maxTokenAge 5m`, `clockTolerance 1m`; pass `keyBindingNonce`, `expectedKeyBindingAudience`, `keyBindingMaxAgeSeconds:300` or `@sd-jwt/core` skips KB checks.
  - Gmail omits `kid`: iterate keys on `ERR_JWKS_MULTIPLE_MATCHING_KEYS`.
  - Use libraries (`@sd-jwt/core`, `jose`); never hand-roll.
  - Proves control of account, not inbox deliverability; never block when token empty; fall back to OTP/magic link.
- Detect: (DOM) `input[autocomplete="email-verification-token"]` present/absent; (source) client-side token verification.
- Tag: [CONSIDER] experimental progressive enhancement.
- Pass: 2, 5.
- Related: passkeys (account flows)


[[category: wasm]]
### cpp-on-the-web | wasm | Baseline: n/a (toolchain guidance; Wasm itself not stated; `-pthread` needs cross-origin isolation)
- Legacy to flag: Emscripten builds with `-sWASM`, `-sMODULARIZE` plus `-sEXPORT_ES6`, `-sUSE_PTHREADS`, JSON-array export lists, global-namespace `Module`; per-pixel/per-sample JS-to-Wasm calls; heavy Wasm on main thread; debug flags shipped; dynamic linking.
- Modern rule: `-sSTRICT -sEXPORT_ES6 -sENVIRONMENT=web|worker -sALLOW_MEMORY_GROWTH -Werror -Wall`; release `-O3|-Os|-Oz -flto` at compile and link, `--closure=1`; no `-g`/`-sASSERTIONS`. Run heavy Wasm in a module Worker with transferable buffers, or `-pthread`, or yield via `emscripten_set_main_loop` / `-sJSPI` / `-sASYNCIFY`.
- Gotchas:
  - Omit defaults and `=1` suffixes; comma lists without brackets (`-sEXPORTED_FUNCTIONS=_render,_malloc,_free`); `@file` response files for long lists; use `-pthread` and `-m64` not `-sUSE_PTHREADS`/`-sMEMORY64`; compile to `.o` then link.
  - `-pthread` needs `SharedArrayBuffer`, so serve `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`.
  - Memory growth detaches old `ArrayBuffer`: re-read `wasm.HEAPU8` after every call that may grow memory; `.slice()` before transferring.
  - Default stack `-sSTACK_SIZE` is 64 KB; deep recursion corrupts memory; raise (`=1MB`) or go iterative.
  - Avoid `-sMAIN_MODULE`/`-sSIDE_MODULE` unless runtime plugins are needed; prefer static `.a`.
  - Debug: `-g`, `-sASSERTIONS`, no `-O`/`-flto`. Ports: `emcmake cmake`, `emmake make`, `emconfigure ./configure --host=wasm32-unknown-emscripten --disable-shared`.
  - Any Wasm call over a few ms must not run on main thread.
- Detect: (source) build scripts/Makefile for the flags above; `new Worker(` absent around Wasm calls; (DOM/manual) long tasks / input jank from Wasm on main thread (performance trace); no COOP/COEP headers while pthreads are used.
- Tag: [SHOULD] main-thread blocking and boundary efficiency (UX responsiveness); build flags [CONSIDER]. Mostly outside UI review; only the main-thread/jank point matters to loupe.
- Pass: 4 (responsiveness), otherwise out of scope.
- Related: none.


[[category: webmcp]]
### agentic-forms | webmcp | Baseline: not supported by any major browser yet; safe to ship as inert attributes
- Legacy to flag: a plain form that an agent would have to scrape; for review, a WebMCP form annotated on a destructive or payment action with `toolautosubmit`.
- Modern rule: `toolname`, `tooldescription`, optional `toolautosubmit`, optional `toolparamdescription` (on controls or on a `<fieldset>` for a radio group). The browser builds the JSON Schema from the controls. `SubmitEvent` gains `agentInvoked` and `respondWith(promise)`.
- Gotchas:
  - `toolparamdescription` resolution order: the attribute, then label `textContent` (skipping labelable descendants), then `aria-description`. Do not restate options or limits in descriptions.
  - Angular Signal Forms: do NOT add `toolname`/`tooldescription`. Use `provideExperimentalWebMcpForms()` and the `experimentalWebMcpTool` option on `form()`. Doing both registers the form twice.
  - Lifecycle events `toolactivated` and `toolcancel` fire on `document.modelContext` from Chrome 156; older versions use `window`. Feature-detect `on${type}` in `document.modelContext`.
  - CSS: `:tool-form-active` on the form, `:tool-submit-active` on the submit button when the browser pauses for user review (no `toolautosubmit`).
  - Poor fit: dependent fields, custom UI components (canvas, rich text), multi-step wizards.
  - Use `toolautosubmit` only for read-only queries and low-risk reversible actions. Omit it for destructive/irreversible, financial, high-impact communication, and sensitive account changes.
  - Fallback: unsupported browsers ignore the attributes; "No feature detection is required".
- Detect: (source/DOM) `form[toolname]`, `[toolautosubmit]` on forms whose action is delete/pay/send/password.
- Tag: [SHOULD] the `toolautosubmit` omission rule for destructive or financial forms (guide frames it as the rule); everything else [CONSIDER].
- Pass: 7, 9, 4
- Related: webmcp, agentic-javascript-tools, forms (referenced elsewhere)


[[category: webmcp]]
### agentic-javascript-tools | webmcp | Baseline: not supported by any major browser; individual features gated by Chrome version
- Legacy to flag: tool definitions with `throw new Error` for recoverable errors; unregister via removed APIs; cross-frame tools with no `exposedTo`.
- Modern rule: `await document.modelContext.registerTool({name, description, inputSchema, outputSchema?, execute(input, {signal}), annotations}, {signal, exposedTo})`. Unregister by aborting the registration `AbortSignal`.
- Gotchas:
  - Feature-detect with `'modelContext' in document`. The page does not need `getTools()`/`executeTool()`; those are for in-page agents and test harnesses.
  - The browser does not validate input against `inputSchema` nor apply `default`; do both in `execute`.
  - A thrown error reaches the agent only as a generic failure. Return `{error: "..."}` as a value. Re-throw only when `signal.aborted`. If `outputSchema` is set, allow the error shape (`anyOf`) or the agent may never see it.
  - "MANDATORY": long-running work must honor the per-execution `signal` (pass to `fetch`; else `signal.throwIfAborted()`, clear timers in an abort listener). Aborting the registration signal does not cancel running executions. Roll back UI state set by a cancelled run.
  - `exposedTo`: origins must be HTTPS or localhost or `registerTool()` rejects with `SecurityError`. Cross-origin discovery is a mutual opt-in (`getTools({fromOrigins})`).
  - Version gates: `consequentialHint` Chrome 154+; `inputSchema` returned as an object and `executeTool` accepting an object Chrome 155+ (JSON-string fallback for older); `debugging` annotation 156+; `outputSchema` 159+. `navigator.modelContext` deprecated in Chromium 150; `unregisterTool`, `provideContext`, `clearContext` removed.
  - "Treat `consequentialHint` as a hint, not an enforcement mechanism." Keep the in-app confirmation. Also `readOnlyHint`, `untrustedContentHint`.
  - TypeScript: install `webmcp-types` and add it to `tsconfig` `types`; `document.modelContext` is optional, guard it.
  - Frameworks: use the integration; to offer a tool conditionally pass `enabled` (React, Vue), never wrap the hook in a condition. Integrations may wrap results as `{content, isError}`.
- Detect: (source) `registerTool(`, `unregisterTool`, `provideContext`, `throw new Error` inside `execute`, tools doing `fetch` without `signal`.
- Tag: [CONSIDER] overall (experimental); `consequentialHint` plus an in-app confirmation for money and delete actions is [SHOULD].
- Pass: 7, 9
- Related: webmcp, agentic-forms

---

## html (web components and HTML overview)


[[category: webmcp]]
### webmcp | webmcp | Baseline: not Baseline (Chromium early preview, flag required)
- Legacy to flag: nothing to replace. Reviewer cue: a site that exposes agent tools through a backend MCP server, SSE, or stdio when the tool is client-side UI work.
- Modern rule: WebMCP is client-side only. Imperative API is `document.modelContext.registerTool()`; declarative API is `<form toolname tooldescription>`. Tools only (no Resources, no Prompts).
- Gotchas:
  - "Requires Chromium `146.0.7672.0` or higher and the `#enable-webmcp-testing` flag" (`chrome://flags` or `edge://flags`). Draft Community Group spec, not standards-track. HTTPS only.
  - React/Angular/Vue: use the official integrations (`use-webmcp-tool` `useWebMCP`, Angular `provideExperimentalWebMcpTools`/`declareExperimentalWebMcpTool`, `@vueuse/core` `useWebMCP`). "DO NOT call `registerTool()` from components."
  - Names: specific verbs (`create-event`). Descriptions say what and when; do not repeat parameter names, types, enums, defaults or limits (they live in the schema). No flow-control text in descriptions.
  - Accept raw user input (no agent math). Validate in code; return descriptive errors. Return after UI state updates.
  - Tools atomic and composable; register and unregister per page context via `AbortSignal` (no `unregisterTool`).
  - Tools run as ordinary client JS: no secrets, backend through API layers.
  - Avoid auto-submit tools for destructive actions unless the UI forces manual confirmation outside the agent's control. Hyper-dynamic state may leave the agent with stale context.
- Detect: (source) `registerTool`, `toolname=`, `navigator.modelContext` (deprecated); (DOM) `form[toolname]`.
- Tag: [CONSIDER] early preview, not a reviewer MUST. The confirmation-for-destructive-actions rule is [SHOULD] (security flavored).
- Pass: 7, 9
- Related: agentic-forms, agentic-javascript-tools

