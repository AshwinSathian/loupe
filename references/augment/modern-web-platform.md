# Modern web platform: performance, security, privacy, PWA, built-in AI, WebMCP, WebAssembly

<!-- contents -->
Contents: Built-in AI (on-device language APIs) · Loading, priority and images · Responsiveness, rendering cost and measurement · Sign-in and passkeys · Untrusted content, third-party assets and origins · Privacy, permissions and local network · Install and PWA · WebMCP and WebAssembly · Where loupe overrides these guides
<!-- /contents -->

Covers: platform guidance a design review can see, feel or be hurt by on the web: loading and layout shift, interaction delay, sign-in and passkey UI, untrusted HTML, third-party assets, permissions, install prompts, on-device AI output, agent-facing forms and Wasm jank.
Loaded by: 2 structure, 4 interaction and motion, 5 content, 6 accessibility, 7 platform fit, 9 red team
Snapshot: 2026-11-30 (Modern Web Guidance skill version 2026_11_16-268fb9ea)
Source: Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material. Summarised and modified by loupe; the source guides hold the authoritative text and code.
Tags: [MUST] only where breaking the rule is a WCAG A/AA failure or a security hole the guide states; [SHOULD] the guide's preferred or required modern practice; [CONSIDER] optional or progressive enhancement; [Taste] never used here. In reports a check labelled "Apple silent" shows Research, except WCAG-backed ones, which show Web. Test tags: (DOM) rendered DOM or computed style, (source) grep-able in source, (screenshot), (manual). A legacy pattern that works and breaks no rule is Minor at most; MWG alone never makes a Blocker.

Scope note: performance and security guides matter to a design review only where the user can see, feel or be hurt by them. Purely server, header or infrastructure rules are marked "not reviewed" in a Gotchas line. Features that are not Baseline widely available: present without fallback is the defect; absence is not.

## Built-in AI (on-device language APIs)
Every API here is Baseline limited, desktop Chromium only. Never flag absence. Flag a missing fallback, unlabelled output language, unsafe output insertion and silent overwrite of user text.

### language-detection
Pass: 5, 6 · Baseline: limited (Chrome 138, Edge 148; no Firefox or Safari) · Guide: built-in-ai/language-detection
Legacy: franc or cld bundled for detection, a server round-trip, or foreign-language text with no `lang` attribute.
Modern: `LanguageDetector.availability()`, then `LanguageDetector.create({monitor})`, then `detector.detect(text)` returns a ranked list of `{detectedLanguage, confidence 0..1}`, on-device. Use the result to set `lang`, pick a translator source or localize UI.
- [MUST] Text in a language other than the page's carries a correct `lang` on its element (WCAG 3.1.2). (DOM) foreign-language text node with no `lang` ancestor. — Apple silent
- [CONSIDER] A bundled detection library (`franc`, `cld`) is replaceable by the native API; present without a fallback is the defect, absence is not. (source) `LanguageDetector`, `franc`, `cld`. — Apple silent
- [SHOULD] `create()` when availability is `downloadable` or `downloading` runs from a user gesture, else `NotAllowedError`. (source) `LanguageDetector.create(` outside a click handler. — Apple silent
- [SHOULD] Feature-detect with `'LanguageDetector' in self`; if absent or `unavailable`, use a remote fallback or disable the control and say why, with no unhandled exception. (source) — Apple silent
Gotchas: accuracy drops on very short text or single words; cross-origin iframes need `allow="language-detector"`; not available in Web Workers; needs about 22 GB free disk (model removed under 10 GB), 16 GB RAM, 4+ cores, so desktop only in practice.

### language-model
Pass: 4, 5, 6, 9 · Baseline: limited (Chrome 148 desktop only; not Edge, Firefox or Safari) · Guide: built-in-ai/language-model (identical file prompt-api)
Legacy: cloud LLM calls for tiny tasks; model output written with `innerHTML`; streamed output with no live region; model download with no progress; AI output silently overwriting user text.
Modern: `LanguageModel.availability()`, then `LanguageModel.create({initialPrompts, expectedInputs, expectedOutputs, monitor})`, then `session.prompt()` or `promptStreaming()`. `responseConstraint` takes a JSON Schema object, not a string. `clone()` from a base session, `destroy()` when done; `initialPrompts` only at `create()`.
- [MUST] Model output is never assigned to `innerHTML`; use `textContent` or the Sanitizer API or DOMPurify, and sanitize the full combined stream, not chunks (XSS; guide says mandatory). (source) `innerHTML\s*[+=]` near `.prompt(` or `promptStreaming`. — Apple silent
- [MUST] Streamed output sits in a polite live region present at page load, `aria-busy="true"` while streaming and reset in `finally` (WCAG 4.1.3); focus does not move while streaming. (DOM) output container lacking `aria-live` or `aria-busy`. — Apple silent
- [MUST] Download progress is a `<progress>` with an accessible name, completion announced politely (4.1.3); if the start button is hidden while focused, move focus to the status text with `tabindex="-1"` (2.4.3). (DOM) — Apple silent
- [MUST] Output whose language differs from the page carries `lang` (3.1.2). (DOM) — Apple silent
- [MUST] Failures from `create`, `prompt`, `promptStreaming`, `JSON.parse` and the stream loop show a plain-language error in the live region (3.3.1); `AbortError` from a user stop is expected, not an error. (manual) — Apple silent
- [SHOULD] AI results never replace user text without undo or compare; the user is the final editor; keep versions. (screenshot, manual) — Apple silent
- [SHOULD] `create()` runs from a user gesture when `downloadable` or `downloading`, never when `unavailable`. (source) `LanguageModel.create(` outside a click handler. — Apple silent
- [SHOULD] `signal` goes to `prompt()`/`promptStreaming()`, not `create()`; a hidden stop button returns focus to the starter control. (source) — Apple silent
- [SHOULD] Feature-detect `'LanguageModel' in self`; if absent or `unavailable`, fall back (remote API, or Transformers.js locally) or disable the control with a message, no unhandled exception. (source) — Apple silent
- [CONSIDER] Cache repeated inferences (`sessionStorage` or IndexedDB, normalized key, short TTL, allow re-run); pre-warm once the user's intent is clear. (source) — Apple silent
Gotchas: do not put `maxLength` in a schema, truncate client-side; context overflow drops the oldest messages except the system prompt (`contextUsage`, `contextWindow`); history persisted in `localStorage` is unencrypted and may hold PII; iframes need `allow="language-model"`; missing `destroy()`.

### summarizer
Pass: 5, 6 · Baseline: limited (Chrome 138, Edge 138 using Phi; no Firefox or Safari) · Guide: built-in-ai/summarizer
Legacy: server-side summarization of page text; summary container with no `lang`; markdown summary injected as HTML.
Modern: `Summarizer.availability(options)`, then `Summarizer.create(options)`, then `summarize(text, {context})` or `summarizeStreaming()`. Options: `type` (`key-points|tldr|teaser|headline`), `format` (`markdown|plain-text`), `length` (`short|medium|long`), `preference`, `sharedContext`, `expectedInputLanguages`, `outputLanguage`.
- [MUST] A summary whose `outputLanguage` differs from the page has `lang` set to the BCP 47 code (3.1.2). (DOM) — Apple silent
- [MUST] XSS: `format: 'markdown'` output is never injected with `innerHTML`; treat as untrusted (see language-model). (source) — Apple silent
- [SHOULD] A `monitor` with a `downloadprogress` listener shows progress (guide: mandatory); `create()` runs inside the click handler when `downloadable` or `downloading`. (source) — Apple silent
- [SHOULD] Pass the identical options object to `availability()` and `create()`; do not use deprecated `window.ai.summarizer`. (source) `window.ai.summarizer`. — Apple silent
- [SHOULD] Feature-detect `'Summarizer' in self`; if absent or `unavailable`, use a remote API or disable the controls with a friendly message, never an unhandled exception. (source) — Apple silent
Gotchas: not in Web Workers; cross-origin iframe needs `allow="summarizer"`; fallbacks are a remote API, disabled or hidden controls with a friendly message, or polyfills (`built-in-ai-task-apis-polyfills`, `prompt-api-polyfill`) that may proxy to a cloud and nullify the on-device privacy claim; the guide's code handles `available` and `downloadable` but omits `downloading`.

### translator
Pass: 5, 6 · Baseline: limited (Chrome 138 desktop, Edge 148 desktop; no mobile, Firefox or Safari) · Guide: built-in-ai/translator
Legacy: cloud translate calls for ephemeral UI text; translated text with no `lang`; deprecated `window.ai.translator`.
Modern: `Translator.availability({sourceLanguage, targetLanguage})`, then `Translator.create({...same, monitor})`, then `translate()` or `translateStreaming()`. Codes are BCP 47.
- [MUST] The translated container carries `lang` matching the target language (3.1.2). (DOM) translated block without `lang`. — Apple silent
- [SHOULD] Use only the global `Translator`, never `window.ai.translator`, not even as fallback. (source) `window.ai.translator`. — Apple silent
- [SHOULD] `create()` runs from a user gesture on `downloadable` and `downloading`; `unavailable` runs the fallback; same options object to `availability()` and `create()`. (source) `Translator.create` outside a click handler. — Apple silent
- [SHOULD] Feature-detect `'Translator' in self`; if absent or `unavailable`, use a remote API or disable the controls with a friendly message, never an unhandled exception. (source) — Apple silent
- [CONSIDER] A progress monitor is recommended here (mandatory in summarizer). (source) — Apple silent
Gotchas: not in Web Workers; cross-origin iframe needs `allow="translator"`; not mobile; fallbacks as summarizer, including polyfills that may send text to the cloud.

## Loading, priority and images
Most entries are invisible unless they change what the user sees first or whether the page jumps. Check against the rendered page, not only the source.

### performance
Pass: 2, 3, 4, 7 · Baseline: mixed (overview) · Guide: performance/performance
Legacy: render-blocking head scripts, CSS `@import`, hero image lazy-loaded or script-inserted, unsized images, one huge JS bundle, `Cache-Control: no-store` on ordinary pages.
Modern: deferred scripts, an LCP image in the raw HTML with `fetchpriority="high"`, explicit dimensions, `content-visibility` on long pages, long tasks split, heavy work moved off the main thread.
- [SHOULD] The LCP image is an `<img>` (or `<link rel=preload as=image>` when CSS or JS sourced) in raw HTML with `fetchpriority="high"`, never lazy, no JS loader for the hero. (DOM) hero `img[loading=lazy]`. — Apple silent
- [SHOULD] Every image has `width` and `height` (HTML attributes or CSS) so layout does not shift; `srcset` comes with `sizes`, since without `sizes` the browser assumes 100vw. (DOM) `img` missing width/height; (screenshot) layout shift. — Apple silent
- [SHOULD] Below-fold images, iframes (with `title`), video and audio use `loading=lazy`; `<picture>` orders AVIF or JPEG XL, then WebP, then JPEG or PNG. (source) — Apple silent
- [SHOULD] Scripts are `defer`, `async` or `type=module`; no large non-critical JS in `<head>`; no CSS `@import`; critical CSS inlined and non-critical split with `media`. (source) `@import`, head scripts without defer/async. — Apple silent
- [SHOULD] Work under 50ms runs synchronously, 50-250ms yields, over 250ms goes to a Web Worker; no heavy `setInterval` polling; no layout thrashing. (manual) INP trace. — Apple silent
- [SHOULD] Handlers on `scroll`, `resize` or rapid `input` are debounced or throttled; heavy work goes after a synchronous UI update, and yielding uses `scheduler.yield()` with a `setTimeout` Promise fallback, not `setTimeout(0)` alone. (source) — Apple silent
- [SHOULD] Critical fonts are preloaded with `as=font type=font/woff2 crossorigin`, always `crossorigin`, subsetted, not all preloaded, never `fetchpriority=high`. (DOM) `link[rel=preload][as=font]` without `crossorigin`. — Apple silent
- [SHOULD] `content-visibility:auto` only on offscreen sections of large pages (not small pages, not above the fold), paired with `contain-intrinsic-size: auto <value>` derived from content in `rem`/`lh`/`cap`/`ch`, not `px`. (DOM) — Apple silent
- [SHOULD] Video has `width`/`height`, `poster`, `preload="none"` for non-critical, WebM plus MP4, captions `<track>`; no autoplay of large files. (DOM) — Apple silent
- [CONSIDER] Service worker: CacheFirst for hashed assets, stale-while-revalidate for non-critical API, NetworkFirst for HTML; limit cache size; do not cache POST or opaque responses blindly; use `no-cache` or `max-age=0` rather than `no-store` to keep bfcache. (source) — Apple silent
Gotchas: third-party scripts `defer`, but the footer placement the guide adds gives no benefit; the guide's deferred-CSS pattern uses an inline `onload` handler (CSP-hostile); preconnect for domains, preload for the viewport, prefetch for futures; use `will-change` sparingly; `contain: layout style paint` on isolated widgets; self-host critical third-party libraries.

### optimize-image-priority
Pass: 3, 7 · Baseline: newly (fetchpriority, since 2024-10-29) · Guide: performance/optimize-image-priority
Legacy: LCP hero `<img>` at default priority or `loading="lazy"`; `importance=` attribute; `loading="auto"`.
Modern: `fetchpriority="high"` on the LCP `<img>`; `fetchpriority="low"` on above-fold-but-hidden images (hidden carousel slides, mega-menu); plain `loading="lazy"` for ordinary below-fold images; omit `fetchpriority` for normal priority.
- [SHOULD] The LCP image has `fetchpriority="high"` and is not `loading="lazy"` (guide: mandatory). (DOM) LCP element `img[loading=lazy]`, hero without `fetchpriority=high`. — Apple silent
- [SHOULD] At most 1-2 images carry `fetchpriority="high"`; never `high` with `lazy`; never `low` on ordinary lazy below-fold images. (DOM) `img[fetchpriority=high]` count above 2. — Apple silent
- [SHOULD] Images above the fold but initially hidden (hidden carousel slides, mega-menu or post-interaction images) carry `fetchpriority="low"` (guide: mandatory). (DOM) hidden above-fold `img` without `fetchpriority`. — Apple silent
- [SHOULD] No `importance` attribute and no `loading="auto"` or `fetchpriority="auto"`; keep `width`/`height`. (source) `[importance]`, `loading="auto"`. — Apple silent
Gotchas: hidden slides may be `low` plus `lazy`; the guide says omit `fetchpriority` for normal priority rather than writing `auto`.

### optimize-preload-priority
Pass: 3, 7 · Baseline: newly (fetchpriority, 2024-10-29) · Guide: performance/optimize-preload-priority
Legacy: image preloads at default low priority; over-preloading; font preload without `crossorigin`.
Modern: `<link rel=preload as=image fetchpriority=high>` for the LCP image or a CSS-hidden background; `fetchpriority=low` for secondary font and video preloads.
- [SHOULD] At most 1-2 `high` image preloads and a total of at most 2 images and 2-3 fonts preloaded. (source) preload count. — Apple silent
- [SHOULD] Font preloads always carry `crossorigin` (even same-origin), the right `as` and a `type`; fonts are already high priority, so no `fetchpriority=high` on them. (source) `link[rel=preload][as=font]:not([crossorigin])`. — Apple silent
- [SHOULD] Prefer a statically discoverable `<img>` over preloading a CSS background; `[as=image]` preloads state `fetchpriority`; no `importance`. (source) — Apple silent

### optimize-script-priority
Pass: 9 · Baseline: newly (fetchpriority, 2024-10-29) · Guide: performance/optimize-script-priority
Legacy: critical async scripts at default priority; tracker and ad scripts competing with them; `importance`.
Modern: `fetchpriority="high"` on 1-2 critical `async` or `defer` scripts that gate interaction; `fetchpriority="low"` plus `async|defer|module` on non-essential scripts; `low` on late-body parser-blocking scripts.
- [SHOULD] `fetchpriority="high"` only on 1-2 critical `async` scripts (guide: mandatory) and never on every script tag; non-essential scripts (analytics, ads) get `low` with `async`, `defer` or `module`. (source) `script[fetchpriority]` count. — Apple silent
- [CONSIDER] No deprecated `importance`; attribute is ignored where unsupported, so absence is not a defect. (source) — Apple silent

### deprioritize-background-fetches
Pass: 9 · Baseline: newly (Fetch priority, since 2024-10-29; Safari 17.2) · Guide: performance/deprioritize-background-fetches
Legacy: analytics, telemetry or speculative `fetch()` at default priority competing with UI data; deprecated `importance` key.
Modern: `fetch(url, {priority: 'low'})` for analytics, telemetry and speculative prefetch; leave critical fetches default.
- [CONSIDER] Background fetches pass `priority: 'low'`; never mark user-critical fetches low. (source) background `fetch` lacking `priority`. — Apple silent
- [CONSIDER] The key is `priority`, never `importance`; unsupported browsers ignore it, no detection needed. (source) `importance:` in fetch init. — Apple silent

### deliver-optimized-decorative-images
Pass: 3, 7 · Baseline: widely (image-set(), since 2023-09-18) · Guide: performance/deliver-optimized-decorative-images
Legacy: single-format 1x CSS `background-image: url(x.jpg)`; `-webkit-image-set` only; `@media (min-resolution)` 2x swaps.
Modern: `background-image: image-set(url(a.avif) type("image/avif") 1x, url(a-2x.avif) type("image/avif") 2x, url(a.webp) ..., url(a.jpg) ...)`; also valid for `content` and `mask-image`.
- [SHOULD] Formats are ordered most to least optimized (the browser stops at the first supported), with a plain `background-image: url(x.jpg)` declared BEFORE the `image-set()` as fallback. (source) — Apple silent
- [SHOULD] A hero or banner that is the LCP is an `<img>`/`<picture>` or has a `<link rel=preload>` with `media`; CSS images are invisible to the preload scanner. (DOM) computed `background-image` with a single `url()` on a large hero; (screenshot). — Apple silent
Gotchas: `type()` and the resolution descriptor are each optional.

### resolution-optimized-pseudo-elements
Pass: 3, 7 · Baseline: widely (image-set(), since 2023-09-18) · Guide: performance/resolution-optimized-pseudo-elements
Legacy: `::before`/`::after` icons with single-resolution `url()`, or extra DOM nodes (`<span class=icon><img>`) for decorative icons.
Modern: `.x::before { content: image-set(url(i.avif) type("image/avif") 1x, url(i-2x.avif) ... 2x, url(i.png) ...); }`, or `background-image` with `content:""`.
- [SHOULD] A plain `content: url(icon.png)` is declared BEFORE the `image-set()` declaration as fallback; formats ordered best to worst. (source) `content:\s*url\(`. — Apple silent

### lazy-load-video-and-audio
Pass: 4, 6 · Baseline: limited (loading=lazy on media: Chrome 150, Edge 150; no Firefox or Safari) · Guide: performance/lazy-load-video-and-audio
Legacy: below-fold `<video>`/`<audio>` with eager poster and metadata; custom IntersectionObserver lazy-media scripts; autoplaying video with sound.
Modern: `loading="lazy"` on offscreen `<video>`/`<audio>` (defers poster, preload, autoplay). Omit the attribute for above-fold or LCP media; never write `loading="eager"`.
- [MUST] Audio that autoplays for over 3s has pause, stop or volume control (WCAG 1.4.2). (DOM) `audio[autoplay]` without `controls`. — Apple silent
- [SHOULD] `<video loading=lazy>` has integer `width`/`height`, since the unloaded default is 300x150 and may never intersect or may shift layout. (DOM) `video` missing width/height. — Apple silent
- [SHOULD] `<audio loading=lazy>` has `controls` or it never loads; lazy autoplay `<video>` is `muted playsinline` (an `<audio>` autoplay is opt-in with `controls`). (DOM) `audio:not([controls])`, `autoplay` without `muted`. — Apple silent
- [SHOULD] Honor `prefers-reduced-motion`: remove `autoplay` and `pause()`; the guide's sample handles only the reduce case and does not restore. See references/web-mapping.md Color, contrast, preferences. (screenshot) autoplay motion. — adds to Web
- [SHOULD] Video has `<track kind="captions">`; audio has `aria-labelledby` or `aria-details` plus a transcript. (DOM) no captions `track`. — Apple silent
Gotchas: do not rely on `window.load` for lazy media; deferral only when JS is enabled; unsupported browsers ignore the attribute but still honor `preload`; the IntersectionObserver fallback needs `Object.hasOwn(HTMLMediaElement.prototype,'loading')` and data-attribute swapping; autoplay motion over 5s also touches WCAG 2.2.2, which the guide does not cite.

### improve-next-page-load-performance
Pass: 7 · Baseline: limited (Speculation Rules: Chrome/Edge 109) · Guide: performance/improve-next-page-load-performance
Legacy: manual `<link rel=prefetch>` or hover-prefetch libraries (quicklink-style) on a multi-page site; slow page-to-page navigation.
Modern: `<script type="speculationrules">` JSON with `prefetch`/`prerender`; prefer document rules (`where: {href_matches, selector_matches, and/not}`) over `urls` lists; `eagerness`: `immediate|eager|moderate|conservative`; optional `tag` surfaces in `Sec-Speculation-Tags`.
- [CONSIDER] Speculation rules exclude state-changing URLs (`/logout`, `/add-to-cart`), `[rel~=nofollow]` and `.do-not-prerender`. (source) `script[type=speculationrules]`. — Apple silent
- [CONSIDER] Prefetch first, prerender later; `immediate` only for very few links; not for SPAs; absence on a static multi-page site is not a defect. (source) — Apple silent
Gotchas: browser limits apply (guide: 2 speculations for non-eager); prerender can cause side effects in dynamic-state apps and stale content; unsupported browsers ignore it.

### flicker-free-client-side-ab-testing
Pass: 1, 4 · Baseline: limited (blocking=render: Chrome/Edge 105, Safari 18.2; no Firefox) · Guide: performance/flicker-free-client-side-ab-testing
Legacy: anti-flicker snippet (`.async-hide{opacity:0 !important}` on `<html>` with a 4s timeout) from A/B tools; page hidden until the experiment loads.
Modern: `<script src=... async blocking="render">` in `<head>` (or inline `<script type="module" blocking="render">`). Variant through `document.documentElement.dataset.variant` and CSS `[data-variant="b"] .x`; `<link rel=stylesheet blocking="render">` for dynamically inserted variant CSS.
- [SHOULD] The page is not hidden behind `opacity:0` on `<html>`/`<body>` waiting for an experiment script; a blank first paint for up to 4s is a visible defect. (DOM) `html` with class `async-hide` or `ab-loading`, `opacity:0` at load. — Apple silent
- [SHOULD] `blocking="render"` only in `<head>`, only on `async` external or `type=module` inline scripts, execution under about 100ms, never on analytics or non-visual scripts. (source) — Apple silent
- [SHOULD] Where `blocking` is unsupported (`!Object.hasOwn(HTMLScriptElement.prototype,'blocking')`, Firefox) a feature-detected legacy fallback with `opacity:0`, a 4s timeout and class removal in the SDK callback is acceptable; prefer server-side variants. (source) — Apple silent
Gotchas: a third-party CDN outage can block render with no developer timeout; the guide's inline example awaits a `fetch` before first paint, contradicting its own 100ms budget.

### out-of-order-html-streaming
Pass: 4, 6 · Baseline: limited, not shipping (template[for] and processing instructions: Chrome 150, Edge 150; setters Chrome/Edge 157; no Firefox or Safari) · Guide: performance/out-of-order-html-streaming
Legacy: client-side placeholders replaced by JS after a JSON fetch; `innerHTML` for streamed partials; skeleton swaps.
Modern: placeholders `<?marker name>` or `<?start name>...<?end>` (fallback content between) patched later by `<template for="name">`; JS `setHTML`/`streamHTML` and 24 variants (`replaceWith`, `before`, `prepend`, `append`, `after` x static or stream x safe or Unsafe); `{runScripts:true}` only on Unsafe; `response.textStream().pipeTo(el.streamHTMLUnsafe(...))`.
- [MUST] A live region wraps only the progress text, never the patched content; not `role="alert"` for progress (NVDA says "Alert"); not nested inside an `aria-busy="true"` panel (WCAG 4.1.3). (DOM) live regions wrapping whole content. — Apple silent
- [MUST] Focus stays put while loading; in an SPA-style swap focus moves to the start of new content, and is preserved if the active element's placeholder is replaced (2.4.3). (manual) — Apple silent
- [SHOULD] Placeholders reserve stable dimensions (skeleton or `aspect-ratio`) to avoid layout shift. (DOM) skeletons without reserved size. — Apple silent
- [SHOULD] `aria-busy="true"` on the updating container, then `false`. (DOM) — Apple silent
- [SHOULD] `*Unsafe` setters and `{runScripts:true}` only with trusted content; use the safe `setHTML`/`streamHTML` family where it works. (source) `Unsafe(` , `runScripts`. — Apple silent
- [CONSIDER] Unsupported browsers parse processing instructions as comments; keep the PI syntax with `template-for-polyfill` and `html-setters-polyfill`; present without fallback is the defect. (source) `<template for=`, `<?start`. — Apple silent
Gotchas: script order not guaranteed; Trusted Types applies to Unsafe methods; over-fragmenting hurts; the guide says setters are "not natively supported by any major browser yet" while listing Chrome 157 (Nov 2026).

## Responsiveness, rendering cost and measurement
Interaction delay is user-visible; telemetry guides are not. Entries that only measure are marked not reviewed.

### break-up-long-tasks
Pass: 4 · Baseline: limited (scheduler.yield: Chrome/Edge 129, Firefox 142; no Safari) · Guide: performance/break-up-long-tasks
Legacy: long synchronous loops over big arrays in event handlers; `setTimeout(0)` chains for yielding; tasks over 50ms.
Modern: in an async function keep a `performance.now()` deadline (now + 50ms); when exceeded `await scheduler.yield()` and reset it. Continuations go to the front of the queue and inherit `postTask` priority and `TaskSignal`.
- [SHOULD] Heavy loops in click or input handlers yield at a 50ms deadline so the UI stays responsive (guide: mandatory). (source) tight `for`/`forEach` over large data in handlers; (manual) INP trace. — Apple silent
- [CONSIDER] Fallback when `!('scheduler' in window && 'yield' in window.scheduler)` is `await new Promise(r => setTimeout(r, 0))`; present without fallback is the defect. (source) `setTimeout\(.*,\s*0\)` yield loops. — Apple silent
Gotchas: `scheduler.yield()` does not order separate work streams, defer work before it starts, or replace `postTask`/`TaskController`; feature-detect `postTask` separately; the performance overview yields every 50 iterations instead of a 50ms deadline.

### schedule-tasks-by-priority
Pass: 4 · Baseline: limited (Scheduler: Chrome/Edge 129, Firefox 142; no Safari) · Guide: performance/schedule-tasks-by-priority
Legacy: `setTimeout`/`requestIdleCallback` used to order work; analytics and prefetch competing with input handling.
Modern: `scheduler.postTask(fn, {priority: 'user-blocking'|'user-visible'(default)|'background'})`; `TaskController` with `signal` to abort or `setPriority()`.
- [CONSIDER] Background work uses `postTask` priority `background` so input handling wins. (source) `requestIdleCallback`, `setTimeout(...,0)` sequencing. — Apple silent
- [SHOULD] Do not pass an explicit `priority` alongside `signal` (it overrides the controller and ignores `setPriority`); a callback over 50ms still needs `await scheduler.yield()`. (source) — Apple silent
Gotchas: fallback is `if (!('scheduler' in window && 'postTask' in window.scheduler)) await import('scheduler-polyfill')`, or `setTimeout(cb,0)` checking `signal?.aborted` when priority reordering is not needed.

### defer-rendering-heavy-content
Pass: 4, 6 · Baseline: newly (content-visibility, since 2025-09-15; Chrome 108, Firefox 130, Safari 26) · Guide: performance/defer-rendering-heavy-content
Legacy: long feeds or dense sections fully rendered up front; inactive views toggled with `display:none`.
Modern: below-fold heavy blocks get `content-visibility: auto` plus `contain-intrinsic-size: auto none auto 150px` (placeholder height, `auto` remembers real size). Toggled hidden views use `content-visibility: hidden` then `visible` or `auto`. Searchable collapsed content uses `hidden="until-found"`.
- [SHOULD] `content-visibility:auto` always pairs with `contain-intrinsic-size`, else the element collapses to 0px and the scrollbar jumps (guide: mandatory). (DOM) computed `contain-intrinsic-size` none or 0 on an `auto` section. — Apple silent
- [SHOULD] Never on above-the-fold elements; it delays load. (DOM) `content-visibility:auto` on the first viewport. — Apple silent
- [SHOULD] Tab across the boundaries: off-screen `auto` nodes "may be excluded from the accessibility tree or sequential navigation" in some assistive-technology setups (guide: mandatory keyboard check). (manual) — Apple silent
- [CONSIDER] Fallback: `.inactive{display:none}` then `@supports (content-visibility:hidden){display:block; content-visibility:hidden}`, since unsupported browsers leave `content-visibility:hidden` content visible. (source) — Apple silent
Gotchas: `hidden` removes the subtree from the accessibility tree and find-in-page.

### defer-work-until-scroll-ends
Pass: 4 · Baseline: newly (scrollend, since 2025-12-12; Safari 26.2) · Guide: performance/defer-work-until-scroll-ends
Legacy: `scroll` listeners with a `setTimeout` debounce to guess scroll end; heavy work (fetch, layout reads, beacons) in `scroll` handlers.
Modern: listen to `scrollend` on the scroller (or document) for expensive work; keep the `scroll` listener light.
- [SHOULD] Expensive work runs on `scrollend`, not a debounced `scroll`. (source) `clearTimeout` plus `setTimeout` inside a `scroll` listener. — Apple silent
- [CONSIDER] Fallback: `'onscrollend' in window`, else debounce `scroll` 100ms and dispatch `new CustomEvent('scrollend')`. (source) — Apple silent
Gotchas: fires after momentum and transitions finish and touch is released, and also for visual-viewport zoom and scroll; pair with `scrollSnapChange`/`scrollSnapChanging` for carousels; do not put layout-dependent updates in visual scroll callbacks; the guide's sample calls its init in both branches.

### efficient-background-processing
Pass: 4 · Baseline: newly (content-visibility, 2025-09-15) · Guide: performance/efficient-background-processing
Legacy: canvas or WebGL loops, WebSocket polling and simulations running while offscreen; IntersectionObserver used for render-heavy pause and resume.
Modern: `content-visibility: auto` plus `contain-intrinsic-size: auto none auto 500px` on the heavy container; listen to `contentvisibilityautostatechange`; `event.skipped` true means pause, false means resume.
- [SHOULD] Offscreen canvas, animation or polling loops pause while skipped. (source) `requestAnimationFrame` loops or `setInterval` with no pause; (DOM) canvas below the fold. — Apple silent
- [CONSIDER] Attach the event directly to the element or use `{capture: true}` for delegation (it may not bubble); IntersectionObserver for app logic (lazy data, infinite scroll), the event for rendering work. (source) — Apple silent
- [CONSIDER] Fallback is IntersectionObserver with `rootMargin:'200px'`, gated on `'contentVisibility' in document.documentElement.style`; do not run heavy mutation in the skipped branch. (source) — Apple silent

### faster-spa-view-transitions
Pass: 4, 6 · Baseline: newly (content-visibility, 2025-09-15) · Guide: performance/faster-spa-view-transitions
Legacy: SPA tabs or views destroyed on switch, or hidden with `display:none` and re-laid-out on return.
Modern: inactive views get `content-visibility: hidden` (cached render state, no layout or paint); remove the class to restore the active view. For a small, fixed set of views.
- [MUST] Inactive views are `inert` (remove it from the active view) and focus moves to the new view, with `tabindex="-1"` on the container so `focus()` works (WCAG 2.4.3; the guide omits the `tabindex`). (DOM) `content-visibility:hidden` panels lacking `inert`. — Apple silent
- [SHOULD] Unbounded dynamic views need LRU eviction (guide: mandatory); RAM cost is high since DOM, listeners and state stay in memory. (source) — Apple silent
- [CONSIDER] Fallback `@supports not (content-visibility:hidden){.spa-view.inactive{display:none}}`; inactive view also `position:absolute` since its own background, border, padding and margin still paint. (source) — Apple silent
Gotchas: the guide also toggles `aria-hidden`, redundant with `inert` and wrong on anything focusable.

### interactions-in-complex-layouts
Pass: 4 · Baseline: newly (content-visibility, 2025-09-15) · Guide: performance/interactions-in-complex-layouts
Legacy: Kanban or data grid where moving one card reflows the whole page.
Modern: `content-visibility: auto` plus `contain-intrinsic-size: auto 300px auto 800px` on self-contained columns; on-screen benefit comes from the implied layout, style and paint containment.
- [CONSIDER] The size placeholder is mandatory; fallback `@supports not (content-visibility:auto){.col{contain: layout style paint}}`. (DOM) `contain` or `content-visibility` on column wrappers. — Apple silent
- [SHOULD] Paint containment clips overflow (tooltips, shadows, drop targets); check they still show. (screenshot) — Apple silent
Gotchas: the guide applies it to visible columns, which conflicts with "never above the fold"; decide per case, containment value versus paint clipping.

### identify-heavy-scripts
Pass: 4 · Baseline: limited (LoAF: Chrome/Edge 123 only) · Guide: performance/identify-heavy-scripts
Legacy: no field attribution of slow scripts; JS Self-Profiling in production.
Modern: `PerformanceObserver` on `{type:'long-animation-frame', buffered:true}`; read `entry.scripts[].sourceURL/duration`, group by `sourceURL`, threshold (example 100ms total).
- [CONSIDER] Prefer Long Animation Frames over JS Self-Profiling in the field; no fallback needed (the observer ignores an unsupported type). (source) — Apple silent
Gotchas: not reviewed: field telemetry, nothing visible in the UI; loupe's live-page measure could read LoAF in Chromium only.

### identify-inp-causes
Pass: 4 · Baseline: Event Timing newly (2025-12-12); LoAF limited (Chrome/Edge 123) · Guide: performance/identify-inp-causes
Legacy: INP computed by hand from raw Event Timing; heavy profilers in the field.
Modern: `web-vitals/attribution` `onINP`, with subparts `inputDelay`, `processingDuration`, `presentationDelay`, plus LoAF `longestScript`, `forcedStyleDuration`/`forcedLayoutDuration`, frame `styleDuration`/`layoutDuration`.
- [CONSIDER] Forced reflow loops (`offsetWidth`, `getBoundingClientRect` after writes, `getComputedStyle` in loops) are batched reads then writes. (source) — Apple silent
Gotchas: high style duration means costly selectors or broad invalidation; high layout duration means geometry or thrashing (simplify DOM, containment); fallbacks `forcedStyleAndLayoutDuration`, `attribution.totalStyleAndLayoutDuration`, or `(paintTime || startTime+duration) - styleAndLayoutStart`; not reviewed: telemetry wiring; the sample calls `navigator.sendBeacon`, conflicting with full-session-analytics.

### interaction-paint-timing
Pass: 9 · Baseline: limited (interaction-contentful-paint and soft-navigation: Chrome/Edge 151, Jul 2026) · Guide: performance/interaction-paint-timing
Legacy: SPA route-change timing from URL watching; LCP assumed only for hard load.
Modern: `PerformanceObserver` for `interaction-contentful-paint` and `soft-navigation` with `buffered:true`, or `web-vitals` v6.0.0+ with `{reportSoftNavs: true}`.
- [CONSIDER] URL-watching route timers in SPAs are replaceable where the entry types exist, gated by `PerformanceObserver.supportedEntryTypes?.includes(...)`. (source) — Apple silent
Gotchas: not reviewed: measurement only, nothing visible in the UI; match ICP to the soft navigation by `interactionId`, not `navigationId`; use `entry.duration`, not raw `presentationTime`; buffer limited to the first 50 soft-nav entries; seed LCP via `softNavEntry.getLargestInteractionContentfulPaint()`; standard LCP stops at the first interaction.

### batch-analytics-events
Pass: 9 · Baseline: limited (fetchLater: Chrome/Edge 135 only; no Firefox or Safari) · Guide: performance/batch-analytics-events
Legacy: one beacon per analytics event; `unload`/`beforeunload`/`pagehide` handlers firing `sendBeacon`, `<img>` pixels or `fetch` per click.
Modern: `fetchLater(url, {method, headers, body, signal, activateAfter})`; on each new event abort the previous request through `AbortController` and re-call with the full queue; the browser sends at `activateAfter` expiry or page leave.
- [CONSIDER] Each new event aborts the pending `fetchLater()` and re-queues the full batch; feature-detect `globalThis.fetchLater` and fall back to the guide's polyfill. (source) `fetchLater(`, `sendBeacon\(`. — Apple silent
Gotchas: not reviewed: invisible in a UI review; wrap in try/catch (quota about 64KB per origin); reset the queue when `result.activated === true` or it exceeds a maximum; no `ReadableStream` body; the guide's polyfill sends on any `visibilitychange`, including to visible.

### full-session-analytics
Pass: 9 · Baseline: limited (fetchLater: Chrome/Edge 135) · Guide: performance/full-session-analytics
Legacy: an `unload` handler sending data or an `<img>` pixel (unreliable on mobile, blocks bfcache).
Modern: `fetchLater()` with a data snapshot; on update abort the old controller and call again; the browser sends on leave.
- [CONSIDER] No `unload` listeners (bfcache-ineligible) for analytics. (source) `unload`, `sendBeacon`. — Apple silent
Gotchas: not reviewed: telemetry; try/catch for quota (about 64KB per origin); feature-detect and polyfill (`fetchLater ??=`); no `ReadableStream` body; the guide says never call `fetch()` or `sendBeacon()` yourself, yet other guides' samples do.

### calculate-total-foreground-time
Pass: 9 · Baseline: limited (visibility-state entries: Chrome/Edge 115 only) · Guide: performance/calculate-total-foreground-time
Legacy: engagement or time-on-page computed from `Date.now()` deltas or hand-accumulated `visibilitychange` timers.
Modern: `performance.getEntriesByType('visibility-state')`; sum `visible` entries from `startTime` to the next entry's `startTime` (or `performance.now()` for the last).
- [CONSIDER] Hand-rolled `visibilitychange` accumulators are replaceable where supported. (source) `Date.now() - start` for session time. — Apple silent
Gotchas: not reviewed: telemetry; empty array in unsupported browsers; the fallback returns `performance.now()`, an upper bound that overstates engagement.

### detect-initial-visibility-state
Pass: 9 · Baseline: limited (Chrome/Edge 115 only) · Guide: performance/detect-initial-visibility-state
Legacy: `document.visibilityState === 'hidden'` read at script run time to decide whether the page loaded in the background.
Modern: `performance.getEntriesByType('visibility-state')`; a first entry named `hidden` means background load; its `startTime` is when it was backgrounded. Gate with `'VisibilityStateEntry' in window`.
- [CONSIDER] RUM that checks `document.visibilityState` once at load can filter background-loaded pages with the entry type. (source) — Apple silent
Gotchas: not reviewed: analytics only; the fallback via `document.visibilityState` or `visibilitychange` is racy and imprecise (an async script may run after the tab was foregrounded), skip it if precision matters.

### conditional-async-dependencies
Pass: 7 · Baseline: newly (top-level await, since 2026-09-14; Safari 27) · Guide: performance/conditional-async-dependencies
Legacy: always-loaded polyfills; `.then()` chains or load-order hacks to wait for a polyfill (for example a popover polyfill).
Modern: a small module does `if (!('popover' in HTMLElement.prototype)) await import('/polyfill.js')`; the entry module imports it, so dependents wait.
- [CONSIDER] Polyfills load only when the feature is missing; unconditional polyfill `<script>` tags are a subtraction opportunity. (source) — Apple silent
- [SHOULD] Do not write `import './polyfill.js'; import './app.js';` side by side (app runs concurrently), and do not import a top-level-await module from several sibling modules (Safari 15-26.6 fails; Safari 27 fixed it); chain `await import('./polyfill.js'); await import('./app.js');`. (source) — Apple silent
Gotchas: top-level await suspends only the importing parent; check `HTMLElement.prototype`, not window or document, for global DOM attributes; pre-2021 browsers avoid top-level await and use async functions or `.then()`.

## Sign-in and passkeys
Visible sign-in UI is a design concern: labels, focus, fallbacks, disabled states, account security page. Server verification rules are marked not reviewed.

### passkeys
Pass: 2, 9 · Baseline: n/a (orientation; see child guides) · Guide: security/passkeys
Legacy: SMS or password-only auth; client-side third-party WebAuthn wrappers; hand-rolled CBOR or attestation verification.
Modern: WebAuthn native browser APIs on the client directly; vetted server libraries per language (SimpleWebAuthn JS, py_webauthn, Yubico java-webauthn-server or WebAuthn4J, fido2-net-lib, go-webauthn, webauthn-ruby, webauthn-framework PHP).
- [SHOULD] Client code calls the native `navigator.credentials` APIs, not wrappers such as SimpleWebAuthn `startAuthentication`/`startRegistration` (library advice is server-side only). (source) `startAuthentication|startRegistration` in client. — Apple silent
- [SHOULD] AAGUID is a UX hint only and never drives an allow or deny decision (platform passkeys give no attestation). (manual) AAGUID in an access list. — Apple silent
- [SHOULD] rpId comes from the server options, never `window.location.hostname`; context is secure (`https://` or `http://localhost`). (source) — Apple silent
Gotchas: RP ID must equal or be a registrable-domain suffix of the origin, or be authorized by Related Origin Requests at `/.well-known/webauthn`, else `SecurityError`; routing: registration, conditional-create, authentication, quick-sign-ins, management, reauthentication.

### passkey-authentication
Pass: 2, 4, 6 · Baseline: getClientCapabilities newly (2025-02-06); parseRequestOptionsFromJSON newly (2025-03-31); Signal API limited (Chrome/Edge 132, Safari 26, no Firefox) · Guide: security/passkey-authentication
Legacy: password-only sign-in; username field without the `webauthn` token; wrapper-based passkey sign-in; manual base64 buffer encoding.
Modern: discoverable sign-in. Conditional UI: `<input autocomplete="username webauthn">` plus `navigator.credentials.get({publicKey, mediation:'conditional', signal})` once `PublicKeyCredential.getClientCapabilities()` reports `conditionalGet`, plus an explicit button flow. Server options use `allowCredentials: []` and `userVerification:'preferred'`.
- [MUST] Every sign-in input has a visible `<label for>`; `aria-describedby` only describes and does not name the field (WCAG 1.3.1, 3.3.2). (DOM) inputs lacking `<label>`. — Apple silent
- [SHOULD] `autofocus` only on dedicated sign-in pages or dialogs, not embedded forms or other dialogs; the page has a concise title and the dialog an accessible name; instructions via `aria-describedby` on the focused input. (DOM) `input[autofocus]` on non-dedicated pages. — Apple silent
- [SHOULD] The username field carries `autocomplete~="webauthn"` where password sign-in exists. (DOM) `input[autocomplete~="webauthn"]` absent beside `input[type=password]`. — Apple silent
- [SHOULD] Abort the pending conditional-get before the button flow and re-arm autofill after a cancelled button flow; swallow `NotAllowedError` and `AbortError` silently. (source) `credentials.get` without `mediation`. — Apple silent
Gotchas: not reviewed (server): persist requested user verification in the session, not the query string; `preferred` verifies with `requireUserVerification:false`; return HTTP 404 for an unknown credential ID and then call `signalUnknownCredential({rpId, credentialId: encoded.id})` (Base64URL string, not `rawId`) only when unauthenticated; use `credential.toJSON()` and `parseRequestOptionsFromJSON()` (polyfill `webauthn-polyfills`); a CDN polyfill pins an exact version (`esm.sh/webauthn-polyfills@0.1.7`) with SRI.

### passkey-registration
Pass: 2, 4, 5 · Baseline: parseCreationOptionsFromJSON newly (2025-03-31); Signal API limited · Guide: security/passkey-registration
Legacy: password-only account creation; "add security key" without discoverable credentials; `requireResidentKey` omitted; client hostname used as rpId; `alert()` error dialogs.
Modern: server creation options with constant `rp.id`, session challenge, `excludeCredentials`, `authenticatorSelection:{residentKey:'required', requireResidentKey:true, userVerification:'preferred'|'required'}`; `authenticatorAttachment:'platform'` in the promotion flow, omitted in the management flow. Client: `parseCreationOptionsFromJSON`, `navigator.credentials.create({publicKey})`, `credential.toJSON()`.
- [SHOULD] Registration errors show an inline, focusable, announced message, never blocking `alert()`; `InvalidStateError` (already registered), `NotAllowedError` (cancel or timeout), `AbortError` and `SecurityError` (non-HTTPS or rpId mismatch) each map to a plain message or silence. (DOM, source) `alert(` on WebAuthn errors. — Apple silent
- [SHOULD] The "Create passkey" button is hidden or replaced by the password fallback when `passkeyPlatformAuthenticator` or `conditionalGet` is missing; a disabled button needs an explanation. (DOM) enabled "Create passkey" in an unsupported browser. — Apple silent
- [SHOULD] Do not signal on user cancels; only a failed verification fetch calls `signalUnknownCredential({rpId: publicKey.rp.id, credentialId})`, gated by `if (PublicKeyCredential.signalUnknownCredential)`. (source) — Apple silent
Gotchas: not reviewed (server): schema fields (id, passkeyUserId, credentialPublicKey, credentialDeviceType `singleDevice|multiDevice`, credentialBackedUp, aaguid, name, providerIcon, transports, lastUsedAt, registeredAt, counter); verify the UP flag true, with UV `preferred` verify with `requireUserVerification:false`; source says "disable" in prose and "hide" in code.

### passkey-conditional-create
Pass: 4, 5 · Baseline: getClientCapabilities newly; parseCreationOptionsFromJSON newly (2025-03-31); Signal API limited · Guide: security/passkey-conditional-create
Legacy: modal "Set up a passkey?" interstitials after password login; no passkey promotion; error toasts on declined creation.
Modern: after a successful password sign-in call `navigator.credentials.create({publicKey, mediation:'conditional'})` when `getClientCapabilities().conditionalCreate`.
- [CONSIDER] Offer passkey creation without a blocking modal nag after password sign-in. (screenshot, manual) post-login passkey modals; (source) `mediation: 'conditional'` in `credentials.create`. — Apple silent
- [SHOULD] Only immediately after a full password sign-in (all MFA factors done), not after magic link, SMS OTP or federation; abort the pending autofill `get` first. (source) — Apple silent
- [SHOULD] Declined or failed creation shows no error UI (`InvalidStateError`, `NotAllowedError`, `AbortError` swallowed), yet the account still has a way to see and remove passkeys (see passkey-management), since silent creation weakens explicit consent. (manual) — Apple silent
Gotchas: not reviewed (server): options carry `rp.id` and `excludeCredentials` with existing IDs; relax `requireUserPresence:false` only for conditional-create verification; on failed verification or network throw call `signalUnknownCredential({rpId: publicKey.rp.id, credentialId})`, never `location.hostname`.

### passkey-management
Pass: 2, 5, 6 · Baseline: getClientCapabilities newly; Signal API limited (Chrome/Edge 132, Safari 26, no Firefox) · Guide: security/passkey-management
Legacy: no passkey list, rename or delete UI; passkey deleted server-side while it stays in the password manager; rows without provider info; "Create passkey" hidden with no MFA alternative.
Modern: a settings panel with list, rename and delete, plus the Signal API: `signalAllAcceptedCredentials({rpId, userId, allAcceptedCredentialIds})` on page load and after delete; `signalCurrentUserDetails({rpId, userId, name, displayName})` after an account rename.
- [SHOULD] Each row shows provider icon, provider or custom name, registered date, last-used date (if any), Rename and Delete; the empty state reads "No passkeys found". (screenshot, DOM) account security page lacking list rows with dates and provider. — Apple silent
- [SHOULD] "Create passkey" is hidden when `getClientCapabilities().passkeyPlatformAuthenticator` is false, with MFA enrollment offered; omit `authenticatorAttachment` so security keys work. (DOM) — Apple silent
- [SHOULD] An all-zero AAGUID (`00000000-0000-0000-0000-000000000000`) skips the registry lookup and shows "Unknown passkey provider" with no icon; AAGUID is UX only, spoofable unless attested. (screenshot) — Apple silent
- [CONSIDER] Feature-detect each Signal method, wrap in try/catch and log `console.warn`; the Signal API cannot be polyfilled, so skip it where absent. (source) `signalAllAcceptedCredentials` missing after delete; `window.location.hostname` as rpId. — Apple silent
Gotchas: not reviewed (server): credential rename is server-only and does not call `signalCurrentUserDetails`; `rpId` and `userId` come from the server and IDs are unpadded Base64URL (`[A-Za-z0-9_-]`, no `=`, `length % 4 !== 1`), including mock seed data, else `TypeError: Invalid base64url string`; ownership check on rename and delete (`cred.passkeyUserId === req.user.id`), 404 otherwise; registry `combined_aaguid.json` (`name`, `icon_light`, `icon_dark`); logging with `console.warn` is shaped for a Lighthouse score, not a platform rule.

### passkey-reauthentication
Pass: 2, 9 · Baseline: getClientCapabilities newly; parseRequestOptionsFromJSON newly; Signal limited · Guide: security/passkey-reauthentication
Legacy: password re-prompt only for sensitive actions; step-up that lets the user pick any passkey; empty `allowCredentials` on reauth.
Modern: step-up from a button ("Confirm Transaction"); the server builds options with `allowCredentials` listing all of the signed-in user's credentials (id, type `public-key`, transports); client `navigator.credentials.get({publicKey, signal})`.
- [MUST] Step-up verifies the returned credential belongs to the active user (`storedCredential.passkeyUserId === req.user.id`) and rejects otherwise; empty or omitted `allowCredentials` regresses to discoverable credentials and breaks session safety. (source) reauth endpoint with `allowCredentials: []`. — Apple silent
- [SHOULD] Sensitive actions (payment, password change) offer passkey confirmation, not only "confirm password" dialogs; abort background suggestion flows first. (manual) — Apple silent
Gotchas: not reviewed (server): on 404 call `signalUnknownCredential` with `publicKey.rpId`; polyfill pinning plus SRI as in passkey-authentication.

### quick-sign-ins
Pass: 4, 6, 7 · Baseline: not stated; `uiMode:'immediate'` gated on `capabilities.immediateGet`; PasswordCredential limited (Chrome 60, Edge 79; no Firefox or Safari); getClientCapabilities and JSON helpers newly; Signal limited · Guide: security/quick-sign-ins
Legacy: "Sign in", "Checkout", Favorite, Like, Save or a paywall continue link that navigates away to a login page; a modal chooser that opens QR codes by default.
Modern: in a user-gesture handler `navigator.credentials.get({password:true, publicKey, uiMode:'immediate'})`; on success complete the intent in place, on `NotAllowedError` fall back to the normal sign-in flow. Use at points of intent right before navigating away (header sign-in, checkout, micro-actions with `aria-pressed`, soft paywalls).
- [MUST] Moving the fallback form into view moves focus to its first control and announces through a polite `role="status"` live region (2.4.3, 4.1.3); after in-place sign-in focus returns to the originating control, not `document.body`, with the authenticated state announced. (manual) — Apple silent
- [SHOULD] Check `capabilities.immediateGet` first; unsupported browsers ignore `uiMode` and open a blocking QR modal, so treat unsupported like `NotAllowedError`. (source) `uiMode: 'immediate'` without the check. — Apple silent
- [SHOULD] Never on a dedicated sign-in page (it traps the user; use conditional UI plus a button there), never for step-up reauth, never on load; call only inside a click handler. (source) `uiMode: 'immediate'` on a sign-in page. — Apple silent
- [SHOULD] Do not pass non-empty `allowCredentials` or `signal`; abort the conditional-UI request first; guard double clicks with an `isAuthenticating` flag; branch on `cred.type === 'public-key' | 'password'`. (source) — Apple silent
- [CONSIDER] The sign-in link on header and checkout can complete in place instead of a plain `<a href="/login">`; incognito or private windows always reject with `NotAllowedError`. (DOM) — Apple silent
Gotchas: the call does not consume transient activation; not reviewed (server): options without `allowCredentials`, `userVerification:'preferred'`, two verify endpoints (passkey 404 plus `signalUnknownCredential({rpId: publicKey.rpId, credentialId: encoded.id})`; password via `cred.id`/`cred.password`); polyfill `webauthn-polyfills`.

### verify-email-ownership
Pass: 2, 5 · Baseline: not Baseline; Origin Trial (Email Verification API) · Guide: security/verify-email-ownership
Legacy: mandatory email OTP or magic-link round trips on every sign-up; "check your inbox" dead ends.
Modern: a hidden `<input type="hidden" name="token" nonce="..." autocomplete="email-verification-token">` in the same `<form>` as `<input type="email" autocomplete="email">`; the server verifies the returned SD-JWT and skips the email step when valid.
- [CONSIDER] Sign-up never blocks when the token is empty; it falls back to OTP or magic link, since the token proves account control, not inbox deliverability. (DOM) `input[autocomplete="email-verification-token"]`. — Apple silent
- [CONSIDER] Present in a page without the Origin Trial token (`Origin-Trial` header or `<meta http-equiv="origin-trial">`) is inert; absence is not a defect. (source) — Apple silent
Gotchas: not reviewed (server, all verification): nonce at least 128 bits random per form render, stored in the server session (HttpOnly, Secure, SameSite=Lax cookie), page `Cache-Control: no-store`, read and delete atomically on POST; `email_verified === true`, case-insensitive match, DNS TXT `_email-verification.<domain>`, HTTPS `/.well-known/email-verification`; algs `['Ed25519','EdDSA','ES256']`, `typ` `ev+sd-jwt` and `kb+jwt`, max token age 5m, clock tolerance 1m, `keyBindingMaxAgeSeconds:300`; Gmail omits `kid`, iterate keys on `ERR_JWKS_MULTIPLE_MATCHING_KEYS`; use `@sd-jwt/core` and `jose`.

## Untrusted content, third-party assets and origins
Reviewers act on what reaches the DOM and what loads from other origins. Headers and cookie rules are noted, not graded.

### security
Pass: 1, 9 · Baseline: mixed (overview/discipline guide) · Guide: security/security
Legacy: HTTP, string-built HTML, `innerHTML`, loose cookies, no CSP or allowlist-based CSP, `*` postMessage, unauthenticated WebSockets, missing headers.
Modern: HTTPS with HSTS, safe DOM sinks, hardened cookies, framing control, strict-origin `postMessage`, nonce-based CSP, Trusted Types, isolation headers and Fetch Metadata, all rolled out report-only first.
- [MUST] XSS: Untrusted data never reaches `innerHTML`, `outerHTML`, `document.write`, `eval`, `setTimeout(string)`, `script.src` or `setHTMLUnsafe`; use `textContent`/`innerText`, `setHTML()` for untrusted HTML, or `createElement`/DOMParser. (source) those sinks. — Apple silent
- [MUST] `message` listeners compare `event.origin` with strict equality to a trusted list (or the Origin API), send with a specific target origin never `*`, and validate the payload before DOM sinks. (source) `postMessage\(.*['"]\*['"]`, `message` listeners without an origin check. — Apple silent
- [MUST] security hole if missing: Session cookies are `HttpOnly`, `Secure`, explicit `SameSite=Lax`, with `__Host-` (Secure, Path=/, no Domain) for single-domain sessions or `__Secure-` otherwise; embedded use is `SameSite=None; Secure; Partitioned`, never unpartitioned `SameSite=None`. (source) `Set-Cookie`. — Apple silent
- [SHOULD] WebSocket uses `wss://`, validates `Origin` in the handshake (403 on missing or unknown), keeps no tokens in the URL or `Sec-WebSocket-Protocol`, and authenticates by hardened cookie or first-message auth with a timeout. (source) `ws://`. — Apple silent
- [SHOULD] Features delegated to an embedded `iframe` (camera, geolocation, fullscreen) are granted with the `allow` attribute in addition to the `Permissions-Policy` header, or the widget silently breaks. (DOM) `iframe` needing a delegated feature without `allow`. — Apple silent
Gotchas: not reviewed (headers and server): `Strict-Transport-Security: max-age=31536000; includeSubDomains; preload`, ramped from 300 s (`preload` is effectively irreversible); clickjacking via `frame-ancestors 'none'` plus `X-Frame-Options: DENY`, `'self'` plus `SAMEORIGIN`, or `frame-ancestors 'self' https://partner` with XFO omitted (ALLOW-FROM obsolete); report-only first (`Content-Security-Policy-Report-Only`, `Cross-Origin-Opener-Policy-Report-Only`, `Cross-Origin-Embedder-Policy-Report-Only`, `Document-Policy-Report-Only`) with `Reporting-Endpoints` default, run days to weeks, no PII, include `'report-sample'`; CSP `script-src 'nonce-{RANDOM}' 'strict-dynamic' 'report-sample'`, `object-src 'none'`, `base-uri 'none'`, `frame-ancestors`, `require-trusted-types-for 'script'`, `report-to`, optional `form-action 'self'`, fresh 16-byte nonce per request, no scheme or domain allowlists, no regex-stamping nonces; Trusted Types named policy, no pass-through `createHTML: s => s`; COOP `same-origin-allow-popups`, CORP `same-origin` default; cross-origin isolation only for `SharedArrayBuffer`: COOP `same-origin` plus COEP `require-corp` or `credentialless`, or `Document-Isolation-Policy: isolate-and-credentialless | isolate-and-require-corp` (Chrome/Edge 137 only); Fetch Metadata with `Vary: Sec-Fetch-Dest, Sec-Fetch-Mode, Sec-Fetch-Site`, not for WebSocket; `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), geolocation=(), microphone=()`, validated specific CORS origins, `Clear-Site-Data: "cookies", "storage", "cache"` on logout; disabling a feature through Permissions-Policy silently breaks embedded widgets.

### sanitize-untrusted-html
Pass: 1, 9 · Baseline: limited (Chrome/Edge 146 Mar 2026, Firefox 148 Feb 2026; no Safari) · Guide: security/sanitize-untrusted-html
Legacy: `el.innerHTML = userHtml`, `insertAdjacentHTML`, `document.write`, regex "sanitizers", `dangerouslySetInnerHTML` of raw user HTML.
Modern: `element.setHTML(html)` sanitizes by context and removes scripts, `on*` and other unsafe items; a custom `new Sanitizer({elements, attributes, replaceWithChildrenElements})` passed as `{sanitizer}`; `Document.parseHTML()` to inspect first, then `replaceChildren(...doc.body.childNodes)`.
- [MUST] User or CMS HTML is never rendered unsanitized (XSS). (source) `\.innerHTML\s*=`, `insertAdjacentHTML`, `outerHTML`, `dangerouslySetInnerHTML`, `v-html`, `\[innerHTML\]` fed by user data. — Apple silent
- [SHOULD] Where `setHTML` is missing (no Safari) the fallback is a lazy `import('dompurify')` behind `'setHTML' in Element.prototype`; native-only without fallback is the defect. (source) — Apple silent
- [SHOULD] Sanitized nodes are never serialized back to a string and re-parsed through `innerHTML` (mXSS). (source) — Apple silent
- [SHOULD] The native default strips `aria-*` and `data-*`; rich content that relied on ARIA loses semantics, so check the rendered result. (DOM) — Apple silent
Gotchas: `setHTML`/`parseHTML` cannot be more permissive than defaults, permissive configs need `setHTMLUnsafe`/`parseHTMLUnsafe`; elements not in `elements` are removed WITH their content, use `replaceWithChildrenElements` (for example `div`) to keep text; sanitize on the server too when content renders elsewhere; DOMPurify matching: `ALLOW_ARIA_ATTR:false`, `ALLOW_DATA_ATTR:false`, `KEEP_CONTENT:false`, allow `#text`; under Trusted Types `setHTML` needs no policy while the fallback needs `RETURN_TRUSTED_TYPE:true` and `dompurify` in `trusted-types`.

### trusted-types
Pass: 1, 9 · Baseline: newly (2026-02-24; Chrome/Edge 83, Safari 26, Firefox 148) · Guide: security/trusted-types
Legacy: string assignment to `innerHTML`, `outerHTML`, `document.write`, `eval`, `script.src`, `new Worker(string)` with no policy and no CSP enforcement.
Modern: `trustedTypes.createPolicy('name', {createHTML})` delegating to DOMPurify (`RETURN_TRUSTED_TYPE:false` inside), assign the result; enforce with `Content-Security-Policy: require-trusted-types-for 'script'` and optional `trusted-types name1 name2 dompurify`.
- [SHOULD] No string assignment to HTML, Script (`<script>` text, `eval`) or ScriptURL (`<script src>`, `Worker`, `SharedWorker`) sinks; HTML sinks include `setHTMLUnsafe` and `parseHTMLUnsafe`. (source) string sinks. — Apple silent
- [SHOULD] An HTML-escaping policy is not a sanitizer: use it only for plain text, never interpolate its output into unquoted attributes or `href` (`javascript:` is not neutralized); prefer `textContent`. (source) — Apple silent
Gotchas: not reviewed (headers): `require-trusted-types-for` missing; roll out through `Content-Security-Policy-Report-Only` first and audit framework and third-party writes before enforcing; a temporary `default` policy that `console.warn`s finds string sinks (list `default` in `trusted-types` during migration); policy names not in `trusted-types` throw; a `<meta>` CSP works but is weaker and must be the first child of `<head>`; tinyfill `window.trustedTypes ??= {createPolicy:(n, r) => r}`; `setHTML`/`Document.parseHTML` need no policy.

### secure-external-subresources
Pass: 1, 9 · Baseline: SRI and referrerpolicy widely; CSS `cross-origin()` and `referrer-policy()` limited (Chrome/Edge 150, Safari 26.2; no Firefox); CSS `integrity()` limited (Chrome/Edge 150 only) · Guide: security/secure-external-subresources
Legacy: `<script src="https://cdn...">` with no `integrity`, floating URLs (`@latest`, `/latest/`), third-party fonts, images or CSS loaded without CORS or referrer control.
Modern: `<script|link integrity="sha384-..." crossorigin="anonymous" referrerpolicy="no-referrer">` on version-pinned URLs; CSS `url("..." cross-origin(anonymous) referrer-policy(no-referrer) integrity("sha384-..."))`.
- [SHOULD] Third-party scripts and stylesheets are version-pinned with `integrity` and `crossorigin`; floating `@latest` or `/latest/` URLs are a supply-chain defect. (DOM) `script[src^="http"]:not([integrity])`, `link[rel=stylesheet][href^="http"]:not([integrity])`, `[src*="@latest"]`, `[src*="/latest/"]`. — Apple silent
- [SHOULD] `integrity` on a cross-origin resource needs `crossorigin`, else the fetch is opaque `no-cors` and blocked; a blocked stylesheet shows as `link.sheet === null` plus an `error` event. (DOM) — Apple silent
- [SHOULD] Mutable vendor scripts omit `integrity` and are restricted by CSP (`strict-dynamic`, nonces) or iframe sandbox. (source) — Apple silent
- [CONSIDER] CSS modifiers: cascade separate declarations (plain url, then +cross-origin/referrer, then +integrity) because an unsupported modifier drops the whole declaration; never put a verified and an unverified `url()` in one comma-list `src`; detect with `CSS.supports('background-image', 'url("..." cross-origin(anonymous) ...)')`. (source) `@font-face` with remote `url()` lacking modifiers. — Apple silent
Gotchas: compute hashes at build from known-good bytes (`openssl dgst -sha384 -binary f | openssl base64 -A`), never at runtime; multiple digests are space-separated with one algorithm; CSS modifiers need a quoted URL, each at most once; `@font-face src` and `mask-image` default to CORS, `background-image`, `content`, `border-image-source` and `@import` to `no-cors`, external SVG `filter` to `same-origin`; keep `format()`/`tech()` outside `url()`; prefer HTML `<link>` over `@import` for cross-browser SRI; the CDN must send `Access-Control-Allow-Origin`; `fetch` mismatch rejects `TypeError`; not reviewed: `Referrer-Policy: strict-origin-when-cross-origin` header.

### validate-origins
Pass: 9 · Baseline: limited (Chrome/Edge 145, Safari 26.5; no Firefox) · Guide: security/validate-origins
Legacy: `event.origin.startsWith('https://app.example.com')`, `includes`, `endsWith`, regex origin checks, `hostname.split('.')` same-site logic, `originA === originB` with "null".
Modern: `Origin.from(x)`, `a.isSameOrigin(b)`, `a.isSameSite(b)`, `origin.opaque`; `Origin.from(event)` on a real `MessageEvent` keeps opaque identity.
- [MUST] Origin checks never use string prefix, suffix or substring tests (open redirect and origin spoofing). (source) `origin.*(startsWith|includes|endsWith|indexOf)`, `returnTo` redirect checks with string operations. — Apple silent
- [SHOULD] Without the `Origin` API, parse with `new URL`, reject `origin === 'null'`, compare `.origin`; same-site only against a known domain you control with exact or dot-prefixed hostname match; for sandboxed iframes verify `event.source` or use a `MessageChannel` port. (source) `'Origin' in globalThis`. — Apple silent
Gotchas: `isSameOrigin`/`isSameSite` accept only `Origin` objects, strings throw `TypeError`; `Origin.from()` throws for invalid URLs and `'null'`, so wrap in try/catch and return false; it accepts strings, `Origin`, `URL`, `<a>`, `<area>`, same-origin `Window`/`WorkerGlobalScope`, `MessageEvent` but throws for `Location`, `Document`, `Request`, `Response` (use `.url`); a synthetic `new MessageEvent(...)` in tests lacks an internal origin; `isSameSite` is schemeful and uses the Public Suffix List; opaque origins (`sandbox="allow-scripts"`, `data:`) serialize as `"null"`, use a `new Origin()` sentinel and pin it once from the expected `event.source`.

### restrict-outbound-connections
Pass: 9 · Baseline: limited (Chrome/Edge 152, Aug 2026; no Firefox or Safari) · Guide: security/restrict-outbound-connections
Legacy: CSP-only egress control (`connect-src`, `img-src`), no control over `dns-prefetch`, `preconnect`, WebRTC or redirects; third-party scripts free to beacon out.
Modern: `Connection-Allowlist: (response-origin "https://api.example.com" "https://*.cdn.example.com/*"); report-to=conn-reports` as an RFC 9651 Inner List, plus `Reporting-Endpoints` and optional `Connection-Allowlist-Report-Only`.
- [CONSIDER] External link, form, OAuth and payment targets are in the allowlist, or they are blocked; the default blocks all 3xx redirects (`redirects=block`) and WebRTC (`webrtc=block`), opt in with `; redirects=allow` or `; webrtc=allow`. (manual) — Apple silent
- [CONSIDER] Client code try/catches `fetch` `TypeError` (`net::ERR_NETWORK_ACCESS_REVOKED`) and handles WebSocket `error`. (source) — Apple silent
Gotchas: not reviewed (response headers, defense in depth, no UI): honored only on document and worker responses (`Sec-Fetch-Dest`: document, iframe, worker, sharedworker, serviceworker) with `Vary: Sec-Fetch-Dest`; workers get their own allowlist, a Service Worker allowlist must be a superset of its documents'; covers fetch, XHR, subresources, `sendBeacon`, `<a ping>`, navigations, resource hints, Speculation Rules, WebSocket, WebTransport, WebRTC; a parse failure (missing `(...)`, single quotes, commas) fails closed and blocks ALL outbound, `()` revokes everything except `data:`, `blob:`, `about:`, `filesystem:`; omit the trailing slash for origin-wide patterns (`new URL().href` adds `/`) or use `/*`; no regex groups or relative paths; reports `type: "connection-allowlist"` with `{url, connection, allowlist, disposition}`; `<iframe connectionAllowlist>` and `Allow-Connection-Allowlist-From` are not production-ready; pair with CSP (`form-action`, `worker-src 'self'`, `wss://` in `connect-src`).

### client-side-encryption
Pass: 9 · Baseline: WebCrypto widely (2017); X25519 newly (2025-02-06); ML-KEM, ChaCha20-Poly1305 and `SubtleCrypto.supports()` not stated as Baseline · Guide: security/client-side-encryption
Legacy: hand-rolled crypto, CryptoJS or forge, RSA-OAEP or ECDH-only envelope schemes, `exportKey('raw')` on new algorithms, AES key reuse with the same IV, extractable private keys in `localStorage`.
Modern: `crypto.subtle` KEM: `generateKey('MLKEM768-X25519', false, ['encapsulateKey','decapsulateKey'])`, sender `encapsulateKey(alg, pubKey, 'ChaCha20-Poly1305'|'AES-GCM', false, ['encrypt','decrypt'])`, recipient `decapsulateKey`. Encrypt with AEAD, a fresh 12-byte IV per message, `additionalData` for metadata binding. Persist the non-extractable `CryptoKeyPair` in IndexedDB.
- [MUST] security hole if reused: Every encryption uses a fresh `crypto.getRandomValues` 12-byte IV; never reuse an (iv, key) pair. (source) constant or reused `iv` in `subtle.encrypt`. — Apple silent
- [SHOULD] KEM and signing keys are generated with `extractable: false` and persisted as the `CryptoKeyPair` in IndexedDB, never exported to storage. (source) `generateKey(..., true,` for KEM keys. — Apple silent
- [CONSIDER] The classical fallback (ephemeral X25519 plus HKDF plus AES-GCM, `'raw'` format) silently downgrades from post-quantum to classical; surface that. Feature-detect with the static `SubtleCrypto.supports()`. (source) `crypto.subtle.(importKey|exportKey)\(['"]raw['"]`. — Apple silent
Gotchas: default `'MLKEM768-X25519'`, `'ML-KEM-768'` only for pure FIPS 203, `'ML-KEM-1024'` for CNSA 2.0, aliases `'X-Wing'`, `'X25519MLKEM768'`, `'ML-KEM-512'` throw `NotSupportedError`; new algorithms reject `'raw'`, use `'raw-public'`, `'raw-seed'` (32 bytes hybrid, 64 for ML-KEM), `'raw-secret'`; hybrid supports only raw-public, raw-seed, jwk; import a private KEM key with `['decapsulateKey']` only (both usages throw `SyntaxError`), public with `['encapsulateKey']`; `getPublicKey(privateKey, ['encapsulateKey'])` derives a public key from a non-extractable one; HKDF option `['deriveKey']` with `info` and `salt` for domain separation, which the post-quantum path ignores; ChaCha20-Poly1305 `generateKey` takes no `length`, AES-GCM needs `{length:256}`; `SubtleCrypto.supports()` is static on the constructor, not `crypto.subtle`, and `encrypt` probes need an `iv`. Relevant only to apps that encrypt in the browser.

### digital-signatures
Pass: 9 · Baseline: WebCrypto widely; Ed25519 sign newly (2025-05-29); ML-DSA not stated · Guide: security/digital-signatures
Legacy: signing with RSA PKCS1v1.5 or ECDSA only, JWT HS256 with browser-held secrets, home-made HMAC "signatures", extractable signing keys.
Modern: `crypto.subtle.generateKey('ML-DSA-65', false, ['sign','verify'])`; `sign`/`verify` with the algorithm string or `{name:'ML-DSA-65', context}` for domain separation.
- [SHOULD] Signing keys are generated with `extractable: false`, `['sign','verify']` usages, and private keys import with `['sign']` only. (source) `generateKey('ML-DSA-65', true`. — Apple silent
- [MUST] security hole (the signature is not bound to the context): A `context` passed to Ed25519 or ECDSA P-256/SHA-256 is silently ignored (WebIDL drops unknown members); prepend a length-prefixed context header to the payload instead. (source) `context:` with Ed25519/ECDSA. — Apple silent
- [CONSIDER] Feature-detect with the static `SubtleCrypto.supports('sign','ML-DSA-65')`; absence is not a defect. (source) — Apple silent
Gotchas: default `ML-DSA-65`, `-44` small, `-87` for CNSA 2.0; names `Dilithium` and `CRYSTALS-Dilithium` throw `NotSupportedError`; no `hash` parameter on ML-DSA or Ed25519; ML-DSA rejects `'raw'`/`'raw-private'`, use `'raw-public'` (verify), `'raw-seed'` (32 bytes), `pkcs8`, `spki`, `jwk` (`kty:'AKP'`), import a private key with `['sign']` only; `context` is 0 to 255 bytes, over 255 rejects `OperationError`, and the verifier passes the identical context.

## Privacy, permissions and local network
Consent and permission UX is the design surface; header and cookie items are engineering and only noted.

### privacy
Pass: 5, 7, 9 · Baseline: mixed (PEPC `<permission>`, FedCM, CHIPS `Partitioned`; Clear-Site-Data status not stated) · Guide: privacy/privacy
Legacy: exact date-of-birth fields where a bracket will do, forced account creation at checkout, unexplained permission asks, third-party SDKs (social share buttons, embedded video loaded at page load), UA sniffing, fingerprinting scripts, tokens or PII in `localStorage`, unpartitioned `SameSite=None` cookies, hard-to-find account deletion.
Modern: collect the lowest granularity, explain before asking, load third parties on demand, make opt-out and deletion as easy as signup.
- [SHOULD] Forms collect the lowest granularity (a bracket, not an exact date of birth) and show an inline "why we ask" next to the field. (DOM) date-of-birth inputs. — Apple silent
- [SHOULD] Guest checkout exists; no forced account creation; no speculative collection and no repurposing without consent. (manual) — Apple silent
- [SHOULD] Explain before a powerful permission prompt and never fire it on load; consider `<permission type="geolocation">` (PEPC, no stated Baseline) with a `<button>` fallback inside. (DOM) permission requests firing on load. — Apple silent
- [SHOULD] No dark patterns in consent; opt-out and deletion are as easy as signup and findable; users can access, delete and correct their data. (manual) deletion flow, consent dialog design. — Apple silent
- [SHOULD] Heavy embeds use a facade (thumbnail, then iframe on click) and `youtube-nocookie.com`; share buttons are plain links with `rel=noopener`, not SDKs; FedCM for sign-in; no third-party scripts on checkout or health pages. (source) `<iframe src*="youtube.com/embed"` loaded eagerly, `connect.facebook.net`, `platform.twitter.com`. — Apple silent
- [SHOULD] The facade control is a real `<button>` (not a click handler on an `<img>`, which fails keyboard access, WCAG 2.1.1) and the injected iframe has a `title`. (DOM) — Apple silent
- [SHOULD] No tokens or email in `localStorage`; feature-detect instead of parsing `navigator.userAgent`; no canvas, font or device-enumeration fingerprinting (use `navigator.userAgentData.getHighEntropyValues` if targeting is needed). (source) `localStorage.setItem` with token or email, `navigator.userAgent`. — Apple silent
Gotchas: not reviewed (headers, cookies, server): `HttpOnly; Secure; SameSite=Lax` session cookie, CHIPS `Partitioned` for 1:1 embeds, `Permissions-Policy: geolocation=(), camera=(), microphone=(), accelerometer=()` (breaks pages that need them unless allowed per origin), `Referrer-Policy: strict-origin-when-cross-origin`, scrub PII from logs, rate-limit enumerable endpoints; `Clear-Site-Data` on logout, not on the main navigation response when clearing cache (it blocks rendering on slow devices), trigger via a subresource; the guide's facade sample and share example (`target=_blank` with `rel="noopener"`) are not to be copied as-is.

### local-network-access
Pass: 4, 7 · Baseline: limited (Chrome/Edge 145, Feb 2026; no Firefox or Safari) · Guide: security/local-network-access
Legacy: a public https page fetching `http://192.168.x.x`, `http://localhost:PORT` or `*.local` devices on load; Private Network Access preflight handling (`Access-Control-Request-Private-Network`); requests fired from a Service Worker.
Modern: gate on `navigator.permissions.query({name:'local-network'|'loopback-network'})`, trigger on a user gesture, pass `targetAddressSpace: 'local'|'loopback'` in `fetch`/`Request`; delegate to cross-origin iframes with `allow="local-network; loopback-network"` plus `Permissions-Policy` on the embedding document.
- [SHOULD] No local-network request fires on `DOMContentLoaded` when the state is `prompt`; never first-triggered from a Service or Shared Worker. (source) `fetch\(['"`]http://(192\.168|10\.|127\.|localhost)`, `ws://(192|10|127|localhost)`. — Apple silent
- [SHOULD] An `https://` page fetching an `http://` LAN or loopback endpoint passes `targetAddressSpace: 'local'` or `'loopback'` (mixed-content exemption before DNS). (source) `fetch`/`Request` to private or loopback `http://` without it. — Apple silent
- [SHOULD] Handle all three states in UI: granted connects; prompt explains and waits for a user gesture; denied shows remediation for re-enabling in Site settings; `TypeError` or connection failures give plain remediation text (device on, same network, permission). (manual) — Apple silent
- [SHOULD] Never query the legacy `{name:'local-network-access'}` (it crashes the renderer in older Chrome, try/catch cannot save it); treat an unknown-name `TypeError` as `'prompt'`. (source) `local-network-access`. — Apple silent
- [CONSIDER] New code adds no PNA preflight headers; `WebSocket` takes no options object as second argument (`SyntaxError`), and custom DNS names use `wss://`. (source) — Apple silent
Gotchas: checks fire only when crossing from less to more private space (public, local, loopback); `http://localhost` dev pages do not trigger, test with `--ip-address-space-overrides=127.0.0.1:8080=public,[::1]:8080=public` or Site settings; secure context required, denied automatically in `http://` top-level; `targetAddressSpace` exempts mixed content before DNS and aborts with `TypeError` if the resolved IP is outside the declared space; `ws://` is exempt only for private or loopback IP literals, `localhost` and `.local`; `WebTransport` needs https, no `targetAddressSpace`, and `transport.ready` is gated by the prompt; `Permissions-Policy` goes on the top-level embedding response, default allowlist `self`; iframes missing the `allow` value where used.

## Install and PWA

### install-web-app
Pass: 5, 7 · Baseline: limited (`<install>` and `navigator.install()` supported by no major browser yet; `beforeinstallprompt` Chrome 76/Edge 79 only; manifest not in Firefox) · Guide: pwa/install-web-app
Legacy: a custom "Install app" button wired only to `beforeinstallprompt`; an always-visible fake install button; "tap Share then Add to Home Screen" banners with no maintained flow; a button imitating the browser install control.
Modern: browser-owned `<install></install>`, or `navigator.install()` from a click handler for custom UI. The manifest is linked with `<link rel="manifest">` and declares a stable `id`. Cross-app: `<install manifest="https://app.example/manifest.webmanifest" manifestid="...">` or `navigator.install({manifest, manifestId})`. Handle the `installresult` event (`success`, `aborted`, `invalid-data`) or promise errors.
- [SHOULD] Do not show a non-functional install button; the custom button is `hidden` unless a mechanism exists. (DOM) visible install CTA in Safari or Firefox that does nothing; (source) `<button>` "Install" with no capability test. — Apple silent
- [MUST] While the call is in flight use `aria-disabled`, not `disabled`, so focus is not dropped, and announce the result in `role="status"` (WCAG 4.1.3). (DOM) — Apple silent
- [SHOULD] Do not imitate, overlay or transform the browser-controlled `<install>` element, and put no imitation button in its fallback child content (rendered only where unsupported, for example a link to install help). (screenshot) look-alike of a native install control. — Apple silent
- [SHOULD] `navigator.install()` runs inside the click handler (delayed calls lose user activation, `NotAllowedError`); core functionality is never blocked on installability. (source) `beforeinstallprompt` listener without a feature check. — Apple silent
- [CONSIDER] `beforeinstallprompt`: `preventDefault`, store, single use (clear before awaiting `prompt()`/`userChoice`); prefer `navigator.install()` when both exist. Missing manifest `id`. (source) — Apple silent
Gotchas: `<install>` has restricted visual customization and an anti-spam cap per page (use `navigator.install()` for large catalogs); `navigator.install()` triggers an extra `web-app-installation` permission prompt first; target manifest needs HTTPS, no credentials, no redirects, JSON MIME type, same-origin `start_url`, and without an `id` pass the computed ID (start_url resolved against the manifest URL, fragment stripped, query kept); `manifestid` verifies identity only; errors: AbortError, DataError, NotAllowedError, TypeError, InvalidStateError (subframe), SecurityError (`web-app-installation` Permissions Policy or sandbox). For Home Screen web apps on Apple platforms see references/web-mapping.md Safe areas and viewport.

### migrate-web-app-origin
Pass: 7 · Baseline: limited (Chrome 149, Edge 149, Jun 2026; no Firefox or Safari) · Guide: pwa/migrate-web-app-origin
Legacy: "we moved, please uninstall and reinstall" flows after a domain change; an installed PWA losing shortcuts on a move.
Modern: the new manifest declares `migrate_from: [{ id: "https://old/..." }]` (the new app has its own `id`); the old origin serves `/.well-known/web-app-origin-association` JSON `{ "<new app id URL>": { "allow_migration": true } }`. Optionally the old manifest sets `migrate_to: { id, install_url }`; `behavior: "force"` in `migrate_from` makes migration mandatory.
- [SHOULD] The user is told that only the installation migrates; LocalStorage, IndexedDB, cookies and permissions (notifications, geolocation) do not, so data moves by cross-origin messaging or server sync. (manual) migration notice UX. — Apple silent
- [CONSIDER] Fallback is a banner on the old origin pointing to the new site; the old app is not auto-uninstalled, and `force` never silently deletes (the user sees an "Update" or "Remove" dialog). (screenshot) — Apple silent
Gotchas: same registrable domain (eTLD+1) is mandatory: `app.example.com` to `new.example.com` works, `example.com` to `example.org` does not; absent where no domain move occurs is not a defect.

## WebMCP and WebAssembly
WebMCP is a Chromium early preview behind a flag (Chromium `146.0.7672.0` or higher with `#enable-webmcp-testing`); never flag its absence.

### webmcp
Pass: 7, 9 · Baseline: not Baseline (Chromium early preview, flag required) · Guide: webmcp/webmcp
Legacy: nothing to replace; reviewer cue is a site exposing client-side UI work through a backend MCP server, SSE or stdio.
Modern: client-side only. Imperative API `document.modelContext.registerTool()`; declarative API `<form toolname tooldescription>`. Tools only, no Resources or Prompts.
- [SHOULD] Destructive actions through agent tools need manual confirmation outside the agent's control; avoid auto-submit tools for them. (manual) — Apple silent
- [SHOULD] Tool names are specific verbs (`create-event`); descriptions say what and when without repeating parameter names, types, enums, defaults or limits, and carry no flow-control text. (source) `registerTool`, `toolname=`. — Apple silent
- [SHOULD] Tools accept raw user input (no agent math), validate in code with descriptive errors, are atomic and composable, run as ordinary client JS with no secrets, and register and unregister per page context through an `AbortSignal` (no `unregisterTool`). (source) `navigator.modelContext` (deprecated). — Apple silent
- [CONSIDER] In React, Angular and Vue use the official integrations (`use-webmcp-tool` `useWebMCP`, Angular `provideExperimentalWebMcpTools`/`declareExperimentalWebMcpTool`, `@vueuse/core` `useWebMCP`); do not call `registerTool()` from components. (source) — Apple silent
Gotchas: HTTPS only; draft Community Group spec, not standards-track; hyper-dynamic state may leave the agent with stale context; return after UI state updates.

### agentic-forms
Pass: 4, 7, 9 · Baseline: not supported by any major browser yet; safe to ship as inert attributes · Guide: webmcp/agentic-forms
Legacy: a plain form an agent would have to scrape; for review, a WebMCP form on a destructive or payment action with `toolautosubmit`.
Modern: `toolname`, `tooldescription`, optional `toolautosubmit`, optional `toolparamdescription` (on controls or on a `<fieldset>` for a radio group). The browser builds the JSON Schema from the controls. `SubmitEvent` gains `agentInvoked` and `respondWith(promise)`.
- [SHOULD] `toolautosubmit` only on read-only queries and low-risk reversible actions; omit it for destructive or irreversible, financial, high-impact communication and sensitive account changes. (source, DOM) `[toolautosubmit]` on forms whose action is delete, pay, send or password. — Apple silent
- [SHOULD] An agent-invoked submit handler must not call `event.preventDefault()` unconditionally; a human submit still performs the action and shows a result. (source) `agentInvoked`. — Apple silent
- [SHOULD] Agent-active CSS (`:tool-form-active` on the form, `:tool-submit-active` on the submit button while the browser pauses for user review) respects `prefers-reduced-motion` and keeps cues at 3:1 contrast. See references/web-mapping.md Color, contrast, preferences. (screenshot) — adds to Web
- [CONSIDER] Poor fit: dependent fields, custom UI components (canvas, rich text), multi-step wizards. (manual) — Apple silent
- [CONSIDER] In Angular Signal Forms do not add `toolname`/`tooldescription`; use `provideExperimentalWebMcpForms()` and the `experimentalWebMcpTool` option on `form()`, else the form registers twice. (source) — Apple silent
Gotchas: `toolparamdescription` resolves from the attribute, then label `textContent` (skipping labelable descendants), then `aria-description`; do not restate options or limits; lifecycle events `toolactivated` and `toolcancel` fire on `document.modelContext` from Chrome 156, on `window` before, so feature-detect `on${type}` in `document.modelContext`; unsupported browsers ignore the attributes, no feature detection required; the guide's `pulse` animation lacks `@keyframes` and any reduced-motion guard.

### agentic-javascript-tools
Pass: 7, 9 · Baseline: not supported by any major browser; individual features gated by Chrome version · Guide: webmcp/agentic-javascript-tools
Legacy: tool definitions that `throw new Error` for recoverable errors; unregistering through removed APIs; cross-frame tools with no `exposedTo`.
Modern: `await document.modelContext.registerTool({name, description, inputSchema, outputSchema?, execute(input, {signal}), annotations}, {signal, exposedTo})`. Unregister by aborting the registration `AbortSignal`.
- [SHOULD] Money and delete tools set `consequentialHint` and keep an in-app confirmation; the hint is a hint, not enforcement (also `readOnlyHint`, `untrustedContentHint`). (source) `registerTool(`. — Apple silent
- [SHOULD] `execute` validates input against `inputSchema` and applies defaults itself (the browser does neither) and returns `{error: "..."}` as a value instead of throwing, re-throwing only when `signal.aborted`; allow the error shape (`anyOf`) in `outputSchema`. (source) `throw new Error` inside `execute`. — Apple silent
- [SHOULD] Long-running work honors the per-execution `signal` (pass to `fetch`, else `signal.throwIfAborted()`, clear timers in an abort listener) and rolls back UI state set by a cancelled run; aborting the registration signal does not cancel running executions. (source) tools doing `fetch` without `signal`. — Apple silent
- [CONSIDER] Feature-detect with `'modelContext' in document`; guard the optional `document.modelContext` in TypeScript (`webmcp-types` in `tsconfig` `types`). (source) `unregisterTool`, `provideContext`. — Apple silent
Gotchas: `exposedTo` origins must be HTTPS or localhost or `registerTool()` rejects with `SecurityError`, and cross-origin discovery is a mutual opt-in (`getTools({fromOrigins})`); version gates: `consequentialHint` Chrome 154+, object `inputSchema` and object `executeTool` Chrome 155+ (JSON-string fallback for older), `debugging` annotation 156+, `outputSchema` 159+; `navigator.modelContext` deprecated in Chromium 150, `unregisterTool`, `provideContext`, `clearContext` removed; the page does not need `getTools()`/`executeTool()` (for in-page agents and test harnesses); in React and Vue pass `enabled` to offer a tool conditionally, never wrap the hook in a condition, and integrations may wrap results as `{content, isError}`.

### cpp-on-the-web
Pass: 4 · Baseline: n/a (toolchain guidance; Wasm not stated; `-pthread` needs cross-origin isolation) · Guide: wasm/cpp-on-the-web
Legacy: Emscripten builds with `-sWASM`, `-sMODULARIZE` plus `-sEXPORT_ES6`, `-sUSE_PTHREADS`, JSON-array export lists, global-namespace `Module`; per-pixel or per-sample JS-to-Wasm calls; heavy Wasm on the main thread; debug flags shipped; dynamic linking.
Modern: `-sSTRICT -sEXPORT_ES6 -sENVIRONMENT=web|worker -sALLOW_MEMORY_GROWTH -Werror -Wall`; release `-O3|-Os|-Oz -flto` at compile and link, `--closure=1`, no `-g` or `-sASSERTIONS`. Heavy Wasm runs in a module Worker with transferable buffers, or with `-pthread`, or yields via `emscripten_set_main_loop`, `-sJSPI` or `-sASYNCIFY`.
- [SHOULD] Any Wasm call over a few ms stays off the main thread, so input does not jank. (manual) long tasks in a performance trace; (source) `new Worker(` absent around Wasm calls. — Apple silent
- [CONSIDER] Release builds drop `-g` and `-sASSERTIONS` and use `-O3|-Os|-Oz -flto`; debug builds use `-g`, `-sASSERTIONS`, no `-O` or `-flto`. (source) build scripts. — Apple silent
- [SHOULD] `-pthread` ships with `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`, since it needs `SharedArrayBuffer`. (manual) no COOP/COEP headers while pthreads are used. — Apple silent
Gotchas: not reviewed otherwise (build tooling): omit defaults and `=1` suffixes, comma lists without brackets (`-sEXPORTED_FUNCTIONS=_render,_malloc,_free`), `@file` response files, `-pthread` and `-m64` not `-sUSE_PTHREADS`/`-sMEMORY64`, compile to `.o` then link; memory growth detaches old `ArrayBuffer`s, so re-read `wasm.HEAPU8` after any call that may grow memory and `.slice()` before transferring; default `-sSTACK_SIZE` is 64 KB, deep recursion corrupts memory, raise it (`=1MB`) or go iterative; avoid `-sMAIN_MODULE`/`-sSIDE_MODULE` unless runtime plugins are needed, prefer static `.a`; ports use `emcmake cmake`, `emmake make`, `emconfigure ./configure --host=wasm32-unknown-emscripten --disable-shared`; `-sJSPI` support needs verification.

## Where loupe overrides these guides
- privacy (facade example): a click handler on `<img alt="Play Video" id="play-btn">` is not keyboard operable (WCAG 2.1.1) and the injected iframe has no `title` (4.1.2); loupe asserts a real `<button>` and a titled iframe. Its `Permissions-Policy` example disables camera, microphone and geolocation globally, which breaks pages that need them; loupe asserts allowing them per origin where used.
- passkey-registration: `alert()` and `console.log` for WebAuthn errors are blocking and unannounced; loupe asserts an inline, focusable message, and a visible explanation instead of a silently disabled "Create passkey" button (the guide says "disable" in prose and "hide" in code).
- passkey-registration vs passkey-management: gating "Create passkey" on `conditionalGet` excludes users with only a hardware key, and `conditionalGet` is irrelevant to creation; loupe asserts the `passkeyPlatformAuthenticator` gate with security keys still allowed.
- passkey-authentication: `aria-describedby="signin-passkey"` points at an `<h1>`, an unusual description target; loupe asserts a visible `<label for>` names every input and `autofocus` only on dedicated pages.
- passkey-conditional-create: silently creating a credential (all errors swallowed, user presence relaxed) lowers explicit consent; loupe asserts the account still shows how to see and remove passkeys.
- passkey-management: logging with `console.warn` only to avoid Lighthouse `errors-in-console` is score shaping, not a platform rule; not asserted.
- performance: manual `aria-hidden` on offscreen `content-visibility:auto` content is a WCAG 4.1.2 problem on anything focusable; loupe asserts `inert`. It says `content-visibility:auto` "keeps elements in the DOM for screen readers" while defer-rendering-heavy-content warns of AT exclusion; loupe asserts a keyboard check across boundaries.
- performance (service-worker, deferred CSS, JPEG XL): the inline `onload` CSS-defer snippet conflicts with strict CSP; JPEG XL is shipped only by Safari; `will-change` set only in `:hover` gives the browser no lead time. Loupe treats none as a defect on its own.
- faster-spa-view-transitions: redundant `aria-hidden` beside `inert`, and `focus()` on a container without `tabindex="-1"`; loupe asserts `inert` plus `tabindex="-1"`.
- interactions-in-complex-layouts vs defer-rendering-heavy-content: containment on visible columns contradicts "never above the fold"; loupe judges per case by containment value against paint clipping.
- language-model: an artificial 1-2 second delay for "nearly instant" responses adds latency by design and gives screen reader users nothing; loupe does not assert it. "Pre-warm early" only works when the model is already `available` (`create()` throws `NotAllowedError` on `downloadable`/`downloading`), and hover-intent pre-warm loads a large model speculatively.
- summarizer, translator: they stream model text (summarizer `format: 'markdown'` is a likely `innerHTML` path) yet only language-model states the untrusted-output rule; loupe asserts it for all built-in AI output. Summarizer progress code uses `e.loaded / e.total`, others `e.loaded * 100` (`loaded` is a 0..1 fraction); loupe asserts the fraction reading.
- agentic-forms: its submit example calls `event.preventDefault()` unconditionally and, for non-agent submits, never performs the action; its `pulse` CSS has no `@keyframes`, no `prefers-reduced-motion` guard and unspecified cue contrast; loupe asserts a working human submit and a motion guard.
- agentic-forms vs webmcp: "safe in all browsers, no feature detection" against "flag-gated early preview"; both hold (inert attributes), but nothing is verifiable below Chromium `146.0.7672.0`. The version gates in agentic-javascript-tools (Chrome 154, 155, 156, 159) go beyond that minimum. Loupe flags no absence.
- webmcp family: "MANDATORY" mixes security items with design preferences; only confirmation for destructive actions and `toolautosubmit` limits are asserted as checks.
- security vs trusted-types: security lists `require-trusted-types-for 'script'` among mandatory CSP directives while trusted-types says to roll out incrementally through Report-Only; loupe treats it as staged. The security HSTS example (`max-age=31536000; includeSubDomains; preload`) conflicts with its own tip to start at 300 s. Its example Trusted Types policy is an HTML-escaping policy that trusted-types warns is not a sanitizer. Its `'strict-dynamic' https: 'unsafe-inline'` ladder is described but not shown in its examples.
- flicker-free-client-side-ab-testing: the inline example awaits a `fetch` before first paint, contradicting the guide's 100ms budget; loupe asserts no network await in a render-blocking script.
- full-session-analytics, identify-inp-causes, interaction-paint-timing: the first says never call `sendBeacon` or `fetch` yourself, the latter two samples call `navigator.sendBeacon`; analytics wiring is not reviewed.
- lazy-load-video-and-audio vs performance: performance says do not autoplay large video, lazy-load shows autoplaying muted looping video with `controls`; lazy-load cites only WCAG 1.4.2 (audio over 3 s) and `prefers-reduced-motion`, not 2.2.2 (pause, stop, hide for motion over 5s). Loupe asserts 2.2.2 and 1.4.2.
- out-of-order-html-streaming: its setter support is inconsistent ("no major browser yet" while listing Chrome 157, Nov 2026); loupe treats it as not shipping.
- passkeys and passkey-* use `esm.sh` polyfills that require pinning and SRI, meaningful only for classic scripts or import-map `integrity`; loupe asserts pinned version plus SRI where a CDN polyfill is used.
- client-side-encryption: the classical fallback silently downgrades from post-quantum protection, and the post-quantum path ignores `infoBytes` so envelopes differ by suite; loupe asserts the downgrade is surfaced.
