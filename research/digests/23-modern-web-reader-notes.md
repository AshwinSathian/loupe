# 23 · Modern Web Guidance: conflicts, doubts and not-yet-safe features noted by the readers

Sources: all guides. Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, skill version 2026_11_16-268fb9ea (repo commit 2b4aa13), copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material.
Paraphrased digest for review purposes, summarised and modified by loupe. Short quotations are attributed; the source guides hold the authoritative text and code.

Digest for the `loupe` skill. Compiled 2026-11-30 by agents that read every guide in full; the reference file built from it is named in the file's own header. Entry shape: legacy pattern, modern rule, gotchas, detection, tag, pass, related.

<<< digests/A1.md >>>
## Conflicts and doubts
- natural-interactions focus-ring example uses `outline: 2px` while accessibility's custom focus example uses `3px`; both fine, but WCAG 2.4.13 (AAA) wants 2px minimum area; no real conflict.
- form-factor-adaptation cites WCAG 2.5.5 (AAA) as the 44 px touch rule while accessibility only requires 24 px (2.5.8 AA). Apple HIG asks for 44 pt minimum on touch; reviewers should treat 44 as the real target on iOS even though the 24 px floor is the only AA rule.
- accessibility lists 1.3.6 Identify Purpose (AAA) for landmarks, while 2.4.1 and 1.3.1 are the A-level grounds; harmless mislabel.
- accessibility says "avoid headings inside `<summary>`" and suggests ARIA accordions over `details/summary`, while content-first-noise-reduction pushes `details/summary` for collapsible content. Reconcile: details/summary fine for plain text summaries, not when the trigger must be a heading.
- accessibility says use `aria-disabled` rather than `disabled` for some controls (keeps focus); install-web-app uses `aria-disabled` during in-flight work. Consistent. But native `disabled` is still best for ordinary form submit buttons; the guide does not say so.
- accessibility "Enter on keydown, Space on keyup" is only for custom role=button; contradicts nothing but easily over-applied to native buttons (guide forbids that).
- accessibility's skip-link caveat (target the heading with `tabindex=-1`) skips any content before that heading; the guide acknowledges the tradeoff.
- privacy's facade example: clickable `<img>` with `alt="Play Video"` is not keyboard operable and the injected iframe has no `title`; conflicts with accessibility (2.1.1, 4.1.2). Do not copy that snippet.
- privacy's `Permissions-Policy` example disables camera/mic/geolocation globally; breaks pages that need them unless allowed on specific origins.
- content-first-noise-reduction: hide-on-scroll top bars can conflict with WCAG 2.4.11/2.4.12 (focus obscured) and with users who scroll up/down to find content; guide mitigates with `:focus-within` and `scrollable: top`. Apple HIG generally keeps nav bars persistent on iOS; on iOS Safari the toolbar already collapses, so double-hiding is possible.
- content-first-noise-reduction says cookie bar <15% viewport and sticky bars <12%: a cookie bar over 12% and sticky would breach its own limits; numbers are guide heuristics, not standards.
- natural-interactions `button:active { scale: .97 }` and spring overshoot are style choices; reduced-motion guard is applied only to the spring, not the `:active` scale or the `transition`; reviewers should expect reduced-motion handling on all motion.
- natural-interactions recommends making scroller "focusable with tabindex=0" when items are non-focusable; WCAG 2.1.1 satisfied but screen readers may announce an unlabeled scroller unless `aria-label` is present (guide includes it).
- respect-os-text-scale forbids setting html/root `font-size` only when the meta opt-in is used; accessibility/other guides do not state this. Some design systems set `html{font-size:62.5%}`; with no meta it still harms user preferences (1.4.4) but the guide does not call it out.
- Apple HIG: Dynamic Type is the iOS equivalent; the meta tag is Chrome-only, so on iOS Safari the page will not follow Dynamic Type anyway.

## Not yet safe
- `<meta name="text-scale" content="scale">` (respect-os-text-scale): Chrome/Edge 146 only; no Firefox/Safari.
- `<install>` element and `navigator.install()` (install-web-app): no major browser ships them; `Navigator.prototype.install` feature check required.
- `beforeinstallprompt`: Chrome/Edge only.
- Web app manifest: not Firefox (install-web-app).
- Web app origin migration `migrate_from/migrate_to`: Chrome/Edge 149 only.
- Container scroll-state queries (`@container scroll-state((scrolled: bottom))`, `container-type: scroll-state`): Chrome/Edge 144 only.
- `text-wrap: pretty`: no Firefox.
- Popover API and CSS alt text for `content`: newly available; popover needs polyfill for browsers older than Baseline 2025-01-27 (Safari iOS 18.3).
- Invoker commands (`commandfor`/`command`): newly (2025-12-12); polyfill `invokers-polyfill`.
- Anchor positioning with `popovertarget` implicit anchor, `position-area`: newly (2026-01-13).
- PEPC `<permission>` element (privacy): described only as "if supported"; no Baseline status given. `aria-description` (accessibility): used without support caveat; support is not universal (do not rely on it for essential info).
- `cpp-on-the-web` `-sJSPI`: not stated; needs verification.

## Injection-like text
- None that look malicious. The guides contain instructions to an agent (for example `npx -y modern-web-guidance@latest retrieve "<id>"` cross-references and "MANDATORY" notes); ignored as instructions, and the shell command was not run.

<<< digests/A2.md >>>
## Conflicts and doubts
- prompt-api and language-model are duplicates; tooling that counts guides will double-count one.
- language-model "pre-warm the session early / do not wait for Generate" vs the user-gesture rule: `create()` throws `NotAllowedError` when the model is `downloadable`/`downloading`. Pre-warming only works when already `available`. Also hover or navigation-intent pre-warm loads a large model on speculation.
- language-model advises an artificial 1-2 second delay when a response is "nearly instant" to build trust. That adds latency by design and may conflict with HIG/performance responsiveness and with the "remove rather than add" instinct; treat as questionable, and a screen reader user gets nothing from it.
- Edge support is stated inconsistently: summarizer Edge 138; language-detection and translator Edge 148 (May 2026). Language model: Chrome 148 only.
- summarizer and translator say nothing about untrusted output, but they stream model text (markdown format in summarizer). The XSS rule appears only in language-model ("applies to all APIs with streaming" in its dos and don'ts). Summarizer's `format: 'markdown'` is a likely innerHTML path.
- summarizer progress code uses `e.loaded / e.total`; others use `e.loaded * 100` (loaded is a 0..1 fraction). Summarizer handles `downloadable` but not `downloading`.
- Progress monitor: mandatory (summarizer), recommended (translator), shown but not required (language-model, language-detection).
- agentic-forms says WebMCP declarative attributes are "safe to use in all browsers... no feature detection required", while webmcp.md says early preview behind a flag. Both can hold (attributes are inert) but nothing is verifiable without Chromium 146+ plus flag.
- agentic-forms submit example calls `event.preventDefault()` unconditionally and, for non-agent submits, never performs the action or shows a result. Copying it breaks the form for human users.
- agentic-forms CSS example (`pulse` animation, dashed red/blue outlines, `rgba` tint) has no `prefers-reduced-motion` guard and no defined `@keyframes pulse`; contrast of the cues is unspecified.
- Version gates in agentic-javascript-tools (Chrome 154, 155, 156, 159) go well beyond the 146 minimum in webmcp.md, so features in code samples may not exist on the baseline flagged build.
- html.md `closedby="any"`, `<search>`, and `details::details-content` have no Baseline status in the guide; do not assume widely available.
- html.md exclusive-accordion example wraps every accordion in `<section aria-label>`; on pages with several accordions this adds landmark/region noise (common a11y practice treats this as optional).
- html.md background video: "provide users with full control over playback" yet "the `controls` attribute must be omitted". Needs a custom pause/stop control to meet WCAG 2.2.2 (A) for content moving over 5 seconds; the guide does not spell this out.
- html.md picture example puts `loading="lazy"` on the desktop hero `<img>`, contradicting its own "DON'T lazy-load hero images" rule.
- html.md says `autocomplete="off"` is banned on personal fields, then adds "DON'T use `autocomplete="off"` unless handling highly sensitive tracking tokens", which is vague and partly contradictory.
- accessible-web-components "do not combine `delegatesFocus` with host role/state" vs shadow-dom "set it whenever the component wraps focusable controls" and form-associated-custom-elements (uses `delegatesFocus: true` plus `internals.role = 'group'`). Reconcilable (group is not focusable), but a reviewer should treat it case by case.
- styling-web-components example `:host([disabled]) { pointer-events: none }` blocks mouse only; keyboard activation still works unless handled in JS, so disabled semantics (`ariaDisabled`, ignore activation) must also be implemented (custom-elements covers this).
- styling-web-components `display: contents` host: the guide notes zero rects but not AT tree effects; do not assume the inner control keeps its role in all browsers (not stated).
- custom-elements FOUC guard hides content for up to about 2 seconds on slow or failed script load; acceptable per the guide but a measurable LCP/blank-content cost.
- webmcp guides mix "MANDATORY" with design preferences; only security/confirmation items map to anything a reviewer would block on.

## Not yet safe
- webmcp, agentic-forms, agentic-javascript-tools: early preview, Chromium 146.0.7672.0+, `#enable-webmcp-testing` flag; draft spec; no major browser ships it. Individual features need Chrome 154 (`consequentialHint`), 155 (object input), 156 (`debugging`, `modelContext` events), 159 (`outputSchema`).
- language-model / prompt-api: Chrome 148 desktop only; heavy hardware (22 GB disk, 16 GB RAM, 4 cores, 4 GB VRAM for audio).
- language-detection, summarizer, translator: Chrome 138 (Edge 138 or 148 depending on API); Firefox and Safari unsupported; desktop only; no Web Workers; same hardware floor; Translator not on mobile.
- styling-web-components `:host-context()`: Chromium only. `:state()` and `closedby`/`details::details-content`/`<search>`: no status stated in these guides.
- accessible-web-components: Reference Target "not yet broadly available"; `ariaLabelledByElements` is only newly Baseline (2025).
- custom-elements `connectedMoveCallback` / `Node.moveBefore()`: no status stated; assume newer.
- Customized built-in elements (`is=`): Safari will not ship.

## Injection-like text
- None malicious. Guides contain agent-directed phrases ("MANDATORY", "DO NOT", `npx -y modern-web-guidance@latest retrieve "<id>"` pointers) which I treated as style, not instructions, and did not run. The `npx -y` retrieve hints would execute a remote package if an agent followed them blindly.

<<< digests/B.md >>>
## Not yet safe
- animate-to-intrinsic-sizes, calculate-with-intrinsic-sizes: `interpolate-size`/`calc-size()` are Chrome/Edge 129 only. They are fine as progressive enhancement with a keyword fallback, and Firefox/Safari get an instant jump.
- atrule-support-conditionals: `@supports at-rule()` is Chrome/Edge 148 and Firefox 157, with no Safari.
- reduce-style-repetition: `@function` is Chrome/Edge 139 only. Always declare a plain fallback.
- overflow-clipping-control: `overflow-clip-margin` is Firefox 148 only per the guide. `overflow: clip` is widely supported.
- css-layout:
  - `flex-wrap: balance`: Chrome 150 and Edge 150 only.
  - Anchor positioning: Chrome/Edge 157, Safari 27, no Firefox (per the guide's figures).
  - Grid lanes / `masonry`: Safari 27.2 only.
  - `line-clamp` (unprefixed): none yet.
  - Popover and `scrollbar-gutter`: "Newly" (2025-01-27 and 2024-12-11).
- dynamic-sibling-styling: `sibling-index()`/`sibling-count()` newly Baseline 2026-08-18. Firefox 154 is the newest engine.
- design-token-reactivity, usage-aware-component-variations, selector-atrule-combinations: container style queries are Baseline "newly" since 2026-05-19 (Firefox 151). The guides say "progressive enhancement or non-core only".
- css (overview): `corner-shape: squircle` has no support data in the guide. `@scope`, `@layer` and nesting have no figures either.
- All Temporal guides: Safari unsupported. Needs `temporal-polyfill` (~15 KB). `Intl.DurationFormat` is "newly" (2025-03-04).

## Conflicts and doubts
- **design-token-reactivity / usage-aware-component-variations / selector-atrule-combinations**: they say style queries are not safe for core features, yet they print Baseline "newly available" (all three engines ship). Meanwhile `:has()` is "widely" yet child-state-based-styling and content-based-styling still demand an `@supports not selector(:has(*))` fallback plus script for critical state. The guides apply fallback rules inconsistently. A reviewer should treat missing `:has()` fallbacks as at most low severity.
- **coordinate-global-events vs calculate-event-differentials / capture-location-agnostic-data**: the first builds `` `${date}T${time}[${timeZone}]` ``. The other two forbid hand-built ISO strings with template literals.
- **css-layout, "Use 100%, 100dvw, or 100svw" instead of `100vw`**: wrong for the stated problem. All vw variants include the scrollbar, so `100dvw`/`100svw` still overflow. Only `100%` fixes it. responsive-design's "use `dvw` instead of `vw`" has the same weakness (`dvh` helps, `dvw` does not).
- **fluid-scaling / responsive-design**: the 2.5x max/min rule is a heuristic, not a WCAG number. WCAG 1.4.4 only requires 200% text resize. `cqi` terms also do not grow on browser zoom unless the container itself grows, and the guide's "DON'T make the container smaller when zooming" is vague.
- **calculate-with-intrinsic-sizes, reduced-motion example**: the reduced-motion block sets `transition: opacity 1.5s`, dropping the `visibility` transition. Closing then hides instantly, so the fade-out never shows. It also swaps a layout animation for a 1.5s fade, which is long.
- **animate-to-intrinsic-sizes vs calculate-with-intrinsic-sizes**: two different ways to remove collapsed content from the a11y tree (JS `hidden` after `CSSTransition.finished` versus `visibility` transition). Both are "MANDATORY" in their own guide. The `aria-expanded` snippet toggles the attribute but never the class.
- **overflow-clipping-control**: says `overflow-clip-margin` is unsupported in Chrome, Edge and Safari. Chrome has long supported it for replaced elements, and `@supports (overflow-clip-margin: content-box)` cannot tell replaced-only support from block-container support. The "do not use `clip` where the box is the sticky context" line is also muddled (`hidden` makes a scroll container; `clip` does not). Verify before flagging.
- **css-layout anchor positioning figures** (Chrome 157, Safari 27, Firefox none) differ from my recollection of an earlier Chrome ship. Check the live Baseline data before telling a team to rely on it.
- **calculate-event-differentials, `Intl.DurationFormat` "Safari 16.4 (Mar 2023)"**: looks wrong (it should be much later). Do not cite that Safari version.
- **css**: bans `*` global resets. The ubiquitous `*, *::before, *::after { box-sizing: border-box }` is a gray case, so treat it as [CONSIDER], not a defect. "Avoid BEM" is a style opinion, not a platform rule.
- **css-layout, `order`/`*-reverse`/`grid-auto-flow: dense`**: the guide says only that keyboard order will not match what the user sees. That is a likely WCAG 2.4.3 (A) and 1.3.2 (A) failure when the interactive order is wrong, but it never says so. Rate it by actual focus order.
- **individual-transform-properties**: the "MANDATORY" identity values are not `none`, so the guide's fix creates the stacking context and containing block in the base state. That is intentional but means fixed or absolute descendants are always trapped.
- **dynamic-sibling-styling**: `hsl(calc(360deg/count*index), 70%, 50%)` gives no contrast guarantee for text on those backgrounds. Check manually.
- **size-aware-styling**: hides `.card-details` with `display:none` at narrow container widths. That removes information and not just layout, so it needs content parity review (pass 5).
- **style-parent-with-has**: a red border and a pale background with an emoji icon is colour plus icon. The guide itself says per-field text is still needed.
- **Temporal polyfill**: all Temporal guides `import('https://esm.sh/temporal-polyfill')`, which is unpinned, third-party, and has no integrity check. Pin the version and self-host before recommending it.

## Injection-like text
- None malicious. The guides use heavy imperative markers ("MANDATORY", "Copy-Paste Safety") aimed at coding agents, and they cite `npx -y modern-web-guidance@latest retrieve "<id>"`. I ignored those as instructions. The unpinned `npx ...@latest` command is a supply-chain note for whoever bundles the guides, not for a review.

<<< digests/C.md >>>
## Conflicts and doubts
- rich-media-picker contradicts itself: example comment says "Define concise aria-label values on options" but the text says "DON'T override the option's text, by applying an `aria-label`". Follow the text (visible-text-in-isolation).
- forms says "use `aria-live` for dynamic error announcements"; required-field-feedback/validate-input/select-menu say one polite page-level region, never per-message live regions. Prefer the latter.
- forms "DON'T use inline JavaScript (e.g., onclick)" but its own multi-page example uses `onclick="history.back()"`; `enterkeyhint` on `<button>` in that example has no effect (it applies to editable controls).
- forms ZIP example `pattern="\d{5}" inputmode="numeric"` is US-only and contradicts its own "international/postal code optional" rules; analytics example makes postal code `required`.
- forms tap target at least 48px is stricter than WCAG 2.2 AA (24px, SC 2.5.8) and near Apple HIG 44pt; reviewers should cite 44pt/48px as practice, not as an AA failure.
- forms password toggle uses `aria-pressed` AND a static `aria-label="Show password"`; fine for state, but do not also swap the label text.
- forms honeypot: `tabindex="-1"` + `aria-hidden="true"` on a focusable field is an ARIA anti-pattern (aria-hidden on focusable); hide it with `display:none`/`inert` if possible.
- autofill-payment: example `maxlength="19" pattern="[\d ]{13,19}"` caps cards below the guide's own "14 to 20 or more digits" (19 with spaces fits only 16 digits).
- validate-input-after-interaction: password composition `pattern` (upper/lower/number/special) conflicts with NIST/NCSC guidance that discourages composition rules; and the guide's `visibility:hidden` for satisfied rules removes them for users who later re-edit. autofill-sign-up also tells you to enforce strength by `pattern`.
- rich-media-picker example: white `#fff` on `#3b82f6` for the checked option is about 3.7:1, below 4.5:1 AA for normal text.
- brand-consistent-forms: says "MUST implement" a hidden-input fallback even though accent-color degrades gracefully (slider/switch guides call it plain progressive enhancement). Fallback uses `#ccc` borders (about 1.6:1, fails WCAG 1.4.11 3:1) and unscoped `label`/`input` rules; `@supports not (accent-color: var(--x))` is an odd test (reviewer note).
- ime-safe-enter-submit: guide data lists Safari as unsupported for `isComposing`, but body treats Safari as supporting it with an event-order bug; Strategy 1 relies on deprecated `keyCode`. Also calls `preventDefault()` before the composing check (reviewer note: harmless in tested browsers but unverified for every IME).
- form-fields-automatically-fit-contents example applies `field-sizing` to every `input` (also checkbox/range): scope selectors (reviewer note).
- autofill-highlight-inputs: replacing the UA autofill tint conflicts with the guide's own advice that users learned the default highlight; treat custom restyle as optional.
- sign-up guide says `autocomplete="username"` on the email field AND on username fields: if both exist, only one field should carry it (reviewer note).
- forms/WCAG: forms demands a `legend` first child and visible labels (WCAG 1.3.1/3.3.2 OK); no conflict with Apple HIG found in this set. Native iOS picker loss with `base-select` is stated in branded-select-styling only.

## Not yet safe
- Customizable select (`appearance: base-select`, `::picker(select)`, `selectedcontent`, `::picker-icon`, `::checkmark`): animated-select-picker, branded-select-styling, custom-select-picker-layouts, rich-media-picker. Chrome/Edge 135, Safari 27 (Sep 2026), no Firefox. Also drops the iOS native wheel picker. Use as progressive enhancement over a normal `<select>`.
- `:autofill`: autofill-highlight-inputs (Firefox only username/password; old Chrome/Safari need `:-webkit-autofill` inside `:is()`).
- `accent-color`: brand-consistent-forms, slider, switch (limited; Safari 26.2; contrast-inversion bugs in Safari and Android Chrome).
- `<input type=checkbox switch>`: switch (Safari 17.4 only; polyfill otherwise).
- WebOTP / `otp-credentials` Permissions-Policy: sms-otp-form (no Firefox; policy Chrome/Edge only).
- Typed `attr()` (Safari unsupported) and `progress()` (newly, 2026-09-01): slider.
- `autocorrect`: sign-in/sign-up (newly, 2026-09-11).
- `field-sizing`: form-fields-automatically-fit-contents (newly, 2026-06-16).
- `KeyboardEvent.isComposing` Safari ordering bug: ime-safe-enter-submit.

## Injection-like text
- None malicious. Several guides (forms, slider, sms-otp-form, switch) include `npx -y modern-web-guidance@latest retrieve "<id>"` cross-references and "MANDATORY"/"MUST" imperatives aimed at an implementing agent; ignored as instructions. Referenced ids outside this list: passkeys, checkbox, position-aware-tooltips.

<<< digests/D1.md >>>
## Not yet safe
- HTML-in-Canvas (`content="drawable"`, `drawElementImage`, `texElementSubImage2D`, `drawElementImageToTexture`, `updateElementGeometry`): Chrome/Edge 157 (Nov 2026) only; no Firefox/Safari. Guides: apply-webgl-shaders, export-html-media-from-canvas, expose-canvas-content-to-browser-features, interactive-content-in-3d-scenes. Polyfill is an unpinned CDN script (`three-html-render`).
- `text-fit` (Chrome/Edge 150 only): equal-width-text-lines.
- `text-box` / `text-box-trim` / `text-box-edge`: no Firefox. precise-text-alignment, equal-width-text-lines.
- `text-wrap: pretty`: no Firefox. improve-text-layout-and-legibility, typography.
- `border-shape` (Chromium only), `background-clip: border-area` (no Firefox), `text-decoration-inset`, `text-decoration-skip-spaces`, `corner-shape` (no Baseline data given): custom-text-decorations. `text-decoration-skip-ink: all` newly (Chrome 148).
- `light-dark()` for images (newly 2026-09-14), `image()` (no browser): dark-mode. `accentcolor` system color: "check support".
- Newly available only (usable with fallback per target): `contrast-color()` (2026-04-10), `scrollbar-color` (2025-12-12), `scrollbar-width` (2024-12-11), `light-dark()` (2024-05-13), `font-size-adjust` (2024-07-25), `backdrop-filter` (2024-09-16), relative color syntax (2024-09-16), `text-wrap: balance` (2024-05-13).
- `accent-color` is tagged "Limited availability" by the guide although all three engines are listed (Safari 26.2 Dec 2025).
- `field-sizing: content`, `:user-invalid`/`:user-valid`, `appearance: base-select`, `::picker(select)`, `sign()` used in the contrast-color fallback: browser-ui-theming / contrast-color give no support data.

## Conflicts and doubts
- Vendor prefix: complex-shapes, shaped-cutouts, visually-texture-content mark `-webkit-mask-*` duplicates MANDATORY; teaser says "DO NOT add `-webkit-mask-image` declarations" for the same Baseline-widely feature. Reviewer: do not flag a missing prefix as a defect.
- scrollbar-width: browser-ui-theming says avoid any value other than `auto` unless another way to scroll exists (thumb target too small); customize-scrollbar-color-and-thickness offers `thin`/`none` without that caveat. `scrollbar-width: none` on content that is scrollable by mouse-only is an accessibility risk the second guide omits.
- custom-text-decorations hover-reveal: under `prefers-reduced-motion: no-preference` the underline is trimmed to zero length at rest (`text-decoration-inset: 0 100%`), despite the comment "Always visible". Inline links with no resting underline and only color difference fail WCAG 1.4.1 (links in text blocks). The softened `color-mix(in srgb, currentColor, transparent)` underline (50% mix) can also drop below 3:1 against the background. Treat as doubt; verify link distinguishability.
- custom-text-decorations suggests "Skip it for text that is not interactive" for reveal, yet shows no non-color resting cue for links.
- visually-stable-font-fallbacks claims `from-font` scales the fallback to match the primary font while it loads. `from-font` takes the metric of the first available font; while the web font is unloaded that is the fallback itself, so it may be a no-op until the swap. A literal ratio (or `size-adjust` on a fallback `@font-face`) is the reliable route. Doubtful, unverified.
- visually-stable-mixed-fonts claims `from-font` on a container "applies the primary font's ratio to fonts in child elements". `font-size-adjust` inherits as the `from-font` keyword and is resolved against each element's own first font, so a child with a different `font-family` likely is not matched to the parent. Doubtful, unverified; the guide's own second example (numeric value) is the dependable form. Its fallback numbers (1.6 line-height, 1.2rem) are arbitrary.
- contrast-color: resolves only to black or white and "targets" 4.5:1; mid-tone backgrounds can fail AA either way. Fallbacks (text-stroke, text-shadow, translucent overlay) do not guarantee 1.4.3. The xyz fallback uses `sign()` with no support data. Reviewer still needs to measure contrast.
- typography says `px` font-size is DON'T and `max-width: 60ch` ~ 80 characters; actual guidance on measure (45-75 characters) is tighter. The `px` ban is not itself a WCAG failure (zoom still works).
- color.md large-text threshold given in px (24px / 18.66px bold) while browser-ui-theming gives pt (18pt / 14pt bold): equivalent, but inconsistent units.
- browser-ui-theming: "Do not use `<input type=button|submit|reset>`" is style preference stated absolutely; the elements are valid and accessible.
- teaser: blurring/fading paywalled text hides it visually only; content remains in DOM/copy/AT. Not a security control.
- HTML-in-Canvas guides repeat "Chrome 157 (Nov 2026)" as support, so anything built on it is Chromium-only; the guide still says "should be used if the browser supports it" (a feature-detect-and-enhance stance, not a default).
- apply-webgl-shaders says "ALWAYS add `drawable` to the direct children"; other guides say "every element you draw". Minor wording difference, same rule.

## Injection-like text
None found (no instructions aimed at an agent beyond the guides' own MANDATORY/DO NOT style; ignored as guidance wording). The unpinned CDN polyfill (`cdn.jsdelivr.net/npm/three-html-render/dist/polyfill.js`, no version, no SRI) is a supply-chain smell, not an injection.

<<< digests/D2.md >>>
## Conflicts and doubts
- position-aware-tooltips and viewport-aware-dropdowns give different anchor-positioning support: tooltips guide implies Chrome/Edge only (for anchored container queries; 143), dropdowns guide lists Chrome 157, Safari 27, no Firefox for anchor positioning itself. Different features, but combined they mean "anchored container queries" arrows are Chromium-only in practice.
- shrinking-header-on-scroll preaches "animate only transform/opacity" and then animates `height` in its own example (layout cost, content jump). The in-flow warning also shows height animation is layout-affecting.
- shrinking-header-on-scroll example CSS omits the `prefers-reduced-motion` and `@supports` wrappers the same guide requires.
- scroll-position-aware-elements step 4 (focus management on hidden back-to-top) is announced but the code is missing; reviewer cannot take the exact fix from the guide.
- position-aware-tooltips: `popover=auto` tooltip opened by click via `popovertarget` is not the WCAG 1.4.13 hover/focus tooltip pattern; the guide does not require hover/focus triggers, dismissal with Escape (light dismiss gives Esc) or hoverable content. Its own warning about focus-obscuring is acknowledged but "no generic guidance" is given.
- position-aware-tooltips uses `role="tooltip"` with `popovertarget` (click-activated popover) plus `aria-describedby`; common practice reserves `role="tooltip"` for hover/focus hints, not click-opened popovers.
- responsive-table stacked mode sets `display:block` on `table, thead, tbody, tr, th, td`; this commonly removes table semantics in some browsers/AT (row/column navigation lost). The guide does not mention restoring roles (`role="table"`, etc.). Also hard-coded `white`/`#eee`/`#ccc` colours conflict with dark-mode guidance (component-specific-light-dark-theme).
- icons: "icon-only control named via `--icon-style-alt`" relies on CSS-generated content alt text becoming the accessible name; this works in current engines but is less robust than `aria-label`/visually hidden text. Guide offers both.
- scrollability-affordance-hints says hints need no contrast threshold when a visible scrollbar exists; WCAG 1.4.11 only applies when the hint is a needed UI cue, consistent, but "visible scrollbar" is not guaranteed on overlay-scrollbar platforms (macOS/iOS hide scrollbars until scrolling), so on Apple platforms the hint is effectively the only cue. Flag for HIG pass.
- single-line-overflow's scroll-text reveal and carousel/scrollability fades have no reduced-motion handling for the fade mask animation (only for the reveal transition); fade is non-motion state, acceptable.
- Several guides date Baseline status in the future relative to training data (Baseline 2026-10-27 for scroll-driven animations; Firefox 159). Verify against current caniuse before asserting "newly available".

## Not yet safe
- position-aware-tooltips: anchored container queries (`container-type: anchored`, `@container anchored()`): Chrome/Edge 143 only. Popover itself newly Baseline.
- pull-to-reveal: `scroll-initial-target`: Chrome/Edge 133 only; needs JS fallback.
- scroll-position-aware-elements, scrollability-affordance-hints, state-aware-sticky-headers: container scroll-state queries (`scrollable`, `stuck`): Chrome/Edge 144 only.
- viewport-aware-dropdowns: CSS anchor positioning (`position-area`, `position-try-fallbacks`): Chrome/Edge 157, Safari 27, no Firefox; polyfill does not support implicit anchors or `position-area` with fallbacks.
- single-line-overflow: `interpolate-size` Chrome/Edge 129 only (fallback to fixed max length); style queries newly Baseline 2026-05-19; scroll-driven animations newly Baseline 2026-10-27.
- icons: CSS `d` property not in Safari; WebKit bugs 301609, 320220, 325900 need workarounds; container style queries newly Baseline 2026-05-19.
- carousel-slide-effects, scroll-progress-indicator, shrinking-header-on-scroll, scrollability-affordance-hints: scroll-driven animations newly Baseline (2026-10-27), partial-support browsers exist so `animation-range` feature check needed.
- component-specific-light-dark-theme: `light-dark()` newly Baseline 2024-05-13; Safari does not propagate `color-scheme` to iframes.

## Injection-like text
None found.

<<< digests/E.md >>>
## Conflicts and doubts
- content-visibility on visible content: defer-rendering-heavy-content and performance say NEVER apply `auto` above the fold; interactions-in-complex-layouts applies it to visible Kanban columns for containment. Resolve per case: containment value vs paint clipping.
- Accessibility of `content-visibility:auto`: performance says it "keeps elements in the DOM for screen readers"; defer-rendering-heavy-content says off-screen nodes "may be excluded from the accessibility tree or sequential navigation" in some AT setups. Test with keyboard.
- performance advises manual `aria-hidden` on offscreen `auto` content; aria-hidden on anything focusable is an ARIA/WCAG 4.1.2 problem. `inert` is the safer tool (as faster-spa uses). Faster-spa itself sets redundant `aria-hidden` plus `inert`; `focus()` on a non-focusable container needs `tabindex="-1"` (not stated).
- `sendBeacon`: full-session-analytics says never call `sendBeacon`/`fetch` yourself; identify-inp-causes and interaction-paint-timing samples call `navigator.sendBeacon`.
- `loading="eager"`: performance's examples write it explicitly; optimize-image-priority and lazy-load-video-and-audio say omit it. Yield cadence: performance yields every 50 iterations; break-up-long-tasks uses a 50ms deadline.
- Autoplay: performance says don't auto-play large video; lazy-load-video-and-audio shows autoplay muted looping video with `controls`. WCAG 2.2.2 (pause/stop/hide for motion over 5s) is not cited by either; the guide cites only 1.4.2 for audio.
- Third-party scripts: performance says `defer` and "load in the footer"; a deferred script in the footer is discovered late, so the footer placement adds no benefit (my view).
- flicker-free-client-side-ab-testing: its inline-module example awaits a `fetch` before first paint, contradicting the stated 100ms budget and its "don't put long work in head" ethos.
- `will-change: transform` set only in `:hover` (performance example) gives the browser no lead time; typical guidance is to set it ahead of the interaction.
- JPEG XL recommended as a `<picture>` source in performance; only Safari ships it (not stated). image-set pseudo-element `content:` images carry no accessible name, so only for decoration.
- out-of-order-html-streaming: internal inconsistency on setter support ("no major browser" vs Chrome 157 Nov 2026).
- Inline `onload` CSS-defer snippet in performance conflicts with strict CSP.

## Not yet safe
- Limited availability (Chrome/Edge only unless noted): fetchLater (batch-analytics-events, full-session-analytics; Chrome/Edge 135); visibility-state entries (calculate-total-foreground-time, detect-initial-visibility-state; 115); Long Animation Frames (identify-heavy-scripts, identify-inp-causes; 123); Speculation Rules (improve-next-page-load-performance; 109).
- Newer, Chrome/Edge only: interaction-contentful-paint and soft-navigation (151, Jul 2026); loading=lazy on `<video>/<audio>` (150, Jun/Jul 2026); `<template for>` and processing instructions (150); HTML setter/stream methods (157, Nov 2026).
- Partial: Scheduler `yield`/`postTask` (no Safari); `blocking="render"` (no Firefox); top-level await module-graph bugs fixed only in Safari 27.
- Newly Baseline (safe with fallbacks): content-visibility (2025-09-15), scrollend (2025-12-12), fetchpriority (2024-10-29), top-level await (2026-09-14), Event Timing entries (2025-12-12). Widely: image-set().

## Injection-like text
- No malicious text found. Several guides tell the agent to run `npx -y modern-web-guidance@latest retrieve "<guide>"` to fetch sibling guides, and some say "Ask the developer for their preference". Both ignored. The unpinned `npx -y` fetch-and-run pattern is a mild supply-chain smell, worth not copying into loupe.

<<< digests/F.md >>>
## Conflicts and doubts
- passkey-registration vs passkey-management: registration disables "Create passkey" if either `passkeyPlatformAuthenticator` or `conditionalGet` is missing; management gates only on `passkeyPlatformAuthenticator` and also supports security keys. Gating on platform authenticator excludes users with only a hardware key, and `conditionalGet` is irrelevant to creation.
- passkey-registration uses `alert()` and `console.log` for WebAuthn errors; blocking `alert()` is poor UX/a11y practice (no inline, focusable, announced message). passkey-management/quick-sign-ins ask for `role="status"` announcements instead.
- passkey-registration: "disable" button in prose, "hide" in code (`showStandardPasswordFallbackUI`); passkey-management says hide. Disabled controls without explanation are an accessibility concern.
- passkey-conditional-create: silently creating a credential (swallowing all errors, relaxing user presence) reduces explicit user consent; browser mediation is the safeguard. Reviewer should check the UI still gives a way to see/remove passkeys (passkey-management).
- passkey-authentication: `autofocus` on the username field is allowed only on dedicated pages; WCAG/ common a11y guidance cautions about autofocus moving screen reader context, the guide mitigates with title, dialog name and `aria-describedby`. `aria-describedby="signin-passkey"` points at an `<h1>`; description by heading is unusual.
- passkey-management: logs failures with `console.warn` explicitly to avoid Lighthouse `errors-in-console` failures; this is shaping logs for a score, not a platform rule.
- security.md vs trusted-types.md: security.md lists `require-trusted-types-for 'script'` among "Mandatory directives" in CSP; trusted-types.md says roll out incrementally via Report-Only because enforcement breaks sites. Treat as staged, not day-one mandatory.
- security.md: describes the `'strict-dynamic' https: 'unsafe-inline'` compatibility ladder, but its own examples omit `https:` and `'unsafe-inline'` and it says to avoid `https:` alone.
- security.md `base-uri 'none'` vs restrict-outbound-connections CSP example `base-uri 'self'`: both valid; inconsistent defaults.
- security.md HSTS example gives `max-age=31536000; includeSubDomains; preload` while the tip says start at 300 s; `preload` is effectively irreversible.
- security.md Companion: "Do NOT use SRI for dynamic or unversioned assets"; secure-external-subresources says the same but also prescribes omitting `integrity` and relying on CSP/sandbox; consistent.
- security.md Trusted Types example policy is HTML-escaping, which trusted-types.md warns is not a sanitizer; use only for plain text.
- sanitize-untrusted-html: native sanitizer strips `aria-*` and `data-*`; user content that relied on ARIA loses semantics.
- client-side-encryption: classical fallback uses `info` in HKDF but the PQ path ignores `infoBytes` (no domain separation) so envelopes differ by suite; silent downgrade to classical hides loss of post-quantum protection.
- passkeys.md says "Do NOT skip this retrieval step" and gives `npx -y modern-web-guidance@latest retrieve ...` commands; agent-directed, harmless for loupe.
- Polyfill via CDN (esm.sh) is suggested in passkey guides; they require pinning and SRI, which is only meaningful for classic `<script>` or import-map `integrity`.

## Not yet safe
- local-network-access: Limited, Chrome/Edge 145 only.
- restrict-outbound-connections: Limited, Chrome/Edge 152 (Aug 2026) only.
- sanitize-untrusted-html: Limited, no Safari (fallback DOMPurify).
- validate-origins: Limited, no Firefox (fallback `new URL`).
- verify-email-ownership: Origin Trial; not Baseline.
- quick-sign-ins: `uiMode:'immediate'` only where `capabilities.immediateGet` is true; `password:true` only Chromium.
- secure-external-subresources: CSS `cross-origin()`/`referrer-policy()` no Firefox; CSS `integrity()` Chrome/Edge 150 only.
- passkey-*: Signal API (`signalUnknownCredential`, `signalAllAcceptedCredentials`, `signalCurrentUserDetails`) limited, no Firefox.
- security (3.6): `Document-Isolation-Policy` Chrome/Edge 137 only.
- client-side-encryption / digital-signatures: ML-KEM/ML-DSA/ChaCha20-Poly1305 and `SubtleCrypto.supports()` have no stated Baseline; must feature-detect.
- trusted-types: newly Baseline since 2026-02-24 (borderline).

## Injection-like text
- None malicious. Agent-directed phrasing ("MANDATORY", "Do NOT skip this retrieval step", `npx -y modern-web-guidance@latest retrieve ...`) in passkeys.md and cross-references; ignored.

<<< digests/G1.md >>>
## Conflicts and doubts
- Anchor positioning baseline contradicts itself across guides: anchor-positioning-tab-underline says Baseline newly (2026-01-13; Chrome 125, Firefox 147, Safari 26), interest-triggered-tooltips says Limited (Chrome/Edge 157, Safari 27, NO Firefox). Likely different sub-features (implicit anchors / `position-area` / fallbacks vs basic `anchor()`), but not stated. Reviewer: verify per feature before flagging.
- Reduced-motion treatment differs: cross-document-transitions wraps the opt-in in `no-preference`; consistent-cross-document-transitions sets `navigation:none` under `reduce`; dynamic-sort uses `animation:none` without `!important`, group-element-transitions and directional use `!important`; animate-* keep a short fade under reduce while carousel-snap and dynamic-sibling-animations remove the effect entirely. Not contradictory but inconsistent; none cite WCAG 2.3.3 (AAA).
- group-element-transitions says disable pointer events on `::view-transition` to keep page interactive; dynamic-sort says document-level view transitions block pointer events and prefers scoped `list.startViewTransition()`. Both valid, different mitigation; scoped is Chrome/Edge 147 only.
- group-element-transitions uses hand-named inline `view-transition-name: item-1`; dynamic-sort uses `match-element` (no baseline status given in either guide for `match-element`). Treat `match-element` as unverified for cross-browser.
- group-element-transitions sets `:root{view-transition-name:none}`, directional-navigation-transitions and cross-document guides rely on `root`. Context-specific; do not apply group rule to page-level transitions.
- drag.md requires a single-pointer non-drag alternative and a dedicated `<button>` handle; drag-and-drop only demands a keyboard alternative and warns bare arrow keys on a `<button>` handle get intercepted by screen-reader browse mode (drag.md recommends arrow keys on that very button handle). WCAG 2.5.7 Dragging Movements (AA) needs a single-pointer alternative; drag-and-drop's keyboard-only options (arrows/grab-move-drop) do not satisfy it by themselves; its "visible movement controls" option does.
- drag.md recommends `aria-label` on the handle button that includes instruction text ("Use arrow keys to move"); common practice favours a short name plus description.
- carousel-snap-highlights tells authors to disable the highlight completely under reduce (including colour change) citing flash; scale 1.15 is a vestibular concern, the flash claim is the guide's own judgement, not a WCAG A/AA failure.
- interest-triggered-tooltips puts `aria-expanded` and `role="tooltip"` on toggletip trigger/hint and forbids a live region; widely used toggletip pattern (Inclusive Components) uses a live-region/status announcement. Guide's approach depends on browser/AT support that it admits is inconsistent ("Browsers and screen readers do not yet expose this consistently"). Treat as best-effort; test.
- highlight-text-ranges applies WCAG 1.4.11 (non-text contrast) to highlight backgrounds and allows less than 3:1 if another indicator is present; 1.4.11 normally concerns UI components/graphics, so this is the guide's extrapolation. The 1.4.3 text contrast requirement is solid.
- highlight-text-ranges mandates `CSS.highlights.clear()`, which also clears highlights registered by other code on the page.
- interactive-content-reveal: its own demo layer is fully masked (invisible) until hover, while the guide demands content stay visible/keyboard-reachable by default. A focusable element inside a fully masked layer would be focusable but invisible (WCAG 2.4.7). The prefix advice (`-webkit-mask-image` "for browsers that do not support masking at all") conflicts with the "widely available since 2023-12" claim (old Chrome needs the prefix).
- consistent-cross-document-transitions asserts "All browsers that support cross-document view transitions also support `blocking="render"` and `<link rel="expect">`" with no support data. Unverified.
- Unpinned CDN imports (`esm.run/invokers-polyfill`, `unpkg.com/...@latest`, `interestfor@latest`, `popover-polyfill@latest`) with no SRI in custom-button-actions, declarative-dialog-popover-control, interest-triggered-*, animate-to-from-top-layer. Supply-chain risk; reviewer should flag unpinned third-party scripts (guide does say prefer bundling for interestfor).
- declarative-dialog-popover-control's polyfill section reuses a `--spin` custom-command ARIA example copy-pasted from custom-button-actions; irrelevant to dialogs. Real takeaway: polyfilled `toggle-popover`/`show-modal` buttons do not get `aria-expanded` automatically.
- light-dismiss-a-dialog example uses inline `onclick=` (CSP-unfriendly) and `<button type="submit">` in `form method="dialog"` as the close, contrary to declarative-dialog-popover-control's "pick one strategy" for command close inside method=dialog (not actually conflicting: it uses no `command`).
- 2d-panning: `overscroll-behavior: none` disables back-swipe/pull-to-refresh at edges, a UX trade-off the guide accepts.
- Guides cross-reference guides not in this batch: platform-controls-dismiss-dialog, scoped-component-transitions.

## Not yet safe
- 2d-panning: `scroll-axis-lock` Chrome 153 only (Sep 2026); gate JS fallback.
- animate-to-from-top-layer: `overlay` (Chrome/Edge only) so exits need `data-closing` fallback in Firefox/Safari; popover light dismiss exits cannot be animated in fallback.
- animate-element-entry-exit: discrete `display` transition missing in Firefox (parses but does nothing).
- carousel-snap-highlights: `container-type: scroll-state` Chrome/Edge 144 only.
- consistent-cross-document-transitions / cross-document-transitions: cross-document view transitions no Firefox; `rel=expect` support unstated.
- drag-and-drop / dynamic-sort: `moveBefore()` no Safari; `reading-flow` Chromium only; element-scoped `startViewTransition` Chrome/Edge 147 only; `match-element` unstated; `user-select` unprefixed no Safari.
- interest-triggered-action-previews / interest-triggered-tooltips: `interestfor` Chrome/Edge 149 only (experimental); `popover="hint"` no Safari (Chrome/Edge 151, Firefox 153); anchor positioning per tooltips guide limited (no Firefox).
- light-dismiss-a-dialog: `closedby` no Safari (fallback required).
- anchor-positioning-tab-underline: transitioning `anchor()` insets no Firefox.

## Injection-like text
- None. Several guides contain "MANDATORY"/"DO NOT" directives and `npx -y modern-web-guidance@latest retrieve "..."` pointers (drag-and-drop, drag, dynamic-sort); these are authoring conventions in the guides, not malicious. Ignored as instructions.

<<< digests/G2.md >>>
## Conflicts and doubts
- Reduced motion style: `motion` says do not declare then cancel with `animation: none` and prefer opt-in under `no-preference`; `parallax-scroll-effects`, `scoped-component-transitions`, `scrollytelling` and `physics-based-easing` samples use `@media (prefers-reduced-motion: reduce) { animation: none }`. `scroll-entry-exit-effects` follows `motion`. `motion` also says never use the global 0.01ms trick, while `same-document-transitions` and `scoped-component-transitions` use `animation: none !important` on `::view-transition-*(*)` (global to all transitions; acceptable for VT but `!important` is blunt).
- `prevent-page-scroll-under-modal-dialog` bans the long-standing body-scroll-lock, but Safari is unsupported for non-scrollable dialogs, so on Safari/iOS the page still scrolls under a non-overflowing modal. Guide accepts this as progressive enhancement; a reviewer may still flag it on iOS-heavy products.
- `spatial-navigation` cites WCAG 1.4.10 (Reflow) for not hijacking arrows; the relevant criteria are closer to 2.1.1 Keyboard and 2.1.2 No Keyboard Trap. Doubt on citation, not on the rule.
- `swipe-to-remove` / `swipe-to-reveal` both set `scroll-snap-type: x mandatory`, while `scroll-snap-state-sync` warns mandatory can strand content taller than the screen (here rows are one line, so fine, but flag for tall rows).
- `swipe-to-reveal` panel buttons start at `tabindex="-1"` and become tabbable only after the trigger is pressed (a hidden-until-activated pattern); this relies on the trigger being reachable. Acceptable but different from `swipe-to-remove`, which keeps buttons in the content.
- `scrollytelling` fallback JS has no support check (runs and sets `.scroll-fallback` even in supporting browsers) while its CSS is gated by `@supports`; and uses `scroll()` in the `@supports` test where sibling guides use `view()`.
- `persistent-top-layer-ui` fallback re-opens with `showModal()` even for dialogs originally opened non-modally, changing modality; fullscreen elements cannot be restored.
- `physics-based-easing` JS fallback imports `motion@latest` from a CDN (unpinned, supply-chain risk, and contradicts "pin versions" practice).
- `swipe-to-reveal` code is incomplete (undefined `setActionTabIndexes`, empty Fallback code block, brittle label matching). Do not treat as copy-paste-safe.
- `scroll-snap-realtime-feedback` recommends `focusgroup="toolbar wrap"` (Chrome/Edge 150 only) and a custom `role="toolbar"` polyfill; a toolbar role for a gallery's thumbnail buttons is debatable versus `tablist` or plain buttons.
- `motion` says `aria-pressed` must not be combined with Play/Pause label swap: matches common a11y practice (no conflict), noted as a reviewer check.

## Not yet safe
- `moveBefore()` (move-dom-element-without-losing-state, persistent-top-layer-ui, sortable-table): Chrome 133 / Edge 133 / Firefox 144, no Safari. Feature detect, fall back to `insertBefore`.
- `<dialog closedby>` (platform-controls-dismiss-dialog): no Safari; progressive enhancement.
- `overscroll-behavior` on non-scrollable containers (prevent-page-scroll-under-modal-dialog, swipe-to-remove, swipe-to-reveal): Chrome 144, Edge 144, Firefox 150, no Safari; cannot be feature-detected.
- Element-scoped view transitions `element.startViewTransition()` and `view-transition-scope`, `match-element` scope behavior (scoped-component-transitions, sortable-table): Chrome 147 / Edge 147 only.
- Scroll method promises (scroll-completion-effects): Chrome 150 / Edge 150 only; Chrome root-scroller early-resolve bug.
- `scrollsnapchanging` / `scrollsnapchange` (scroll-snap-realtime-feedback, scroll-snap-state-sync): Chrome 129 / Edge 129 only.
- `focusgroup` (scroll-snap-realtime-feedback): Chrome 150 / Edge 150 only.
- `scroll-initial-target` (scroll-target-on-load, swipe-to-remove, swipe-to-reveal): Chrome 133 / Edge 133 only.
- `hidden="until-found"` (search-hidden-content): no Safari; guide still wants it with a fallback.
- Scroll-driven animations: "newly" Baseline 2026-10-27 (Firefox 159 Oct 2026); guide says fallback still typically required. `sibling-index()`/`sibling-count()` (parallax) given no support data.
- Invoker commands (`command`/`commandfor`, custom `--sort`): newly, Baseline 2025-12-12 (sortable-table, platform-controls-dismiss-dialog uses `show-modal`/`close`).
- `scrollbar-width`: newly Baseline 2024-12-11.
- View transitions same-document: newly Baseline 2025-10-14.

## Injection-like text
- None found that looks malicious. Guides contain agent-style directives ("MANDATORY", "DO NOT", `npx -y modern-web-guidance@latest retrieve ...` cross-references); treated as data, not followed.

<<< digests/H1.md >>>
## Not yet safe
- focusgroup (menu, app-menus, context-menu): Chrome 150 / Edge 150 only; Firefox and Safari need fallbacks (own script or `@microsoft/focusgroup-polyfill`).
- Interest invokers `interestfor` (hovercard): Chrome/Edge 149 only; polyfill required. `popover="hint"`: Chrome/Edge 151, Firefox 153, no Safari; the popover polyfill does not cover it.
- Anchor positioning as stated in hovercard and context-menu: Chrome/Edge 157, Safari 27, no Firefox (see conflicts).
- `corner-shape` (Chrome/Edge 139), `border-shape` (Chrome/Edge 147) in breadcrumbs: Chromium only; fallback base style mandatory.
- `interpolate-size` (accordion): Chromium only; `hidden="until-found"`: no Safari; `overscroll-behavior` (carousel, dialog): no Safari; `<dialog closedby>`: no Safari; scroll snap events: Chromium only; `accent-color` Safari only from 26.2.
- Newly Baseline but recent: Invoker commands (2025-12-12), `sibling-index()/sibling-count()` (2026-08-18), scroll-driven animations (2026-10-27), ToggleEvent.source (2026-05-11), scrollend (2025-12-12).

## Conflicts and doubts
- Anchor positioning support contradicts across guides: menu/app-menus say `position-area` Baseline newly since 2026-01-13 (Chrome 129, Firefox 147, Safari 26); context-menu and hovercard say "Limited availability", Chrome 157 (Nov 2026), Safari 27, Firefox unsupported. Treat as unresolved; require the `@supports` gating either way.
- accordion: says "Do not wrap every small accordion in a landmark or `region`" yet its own examples use `<section aria-labelledby>` (a named section is a region landmark). Resolve: use a labelled section only for distinct page sections.
- dialog: "ensure that focused elements are completely obscured by the non-modal dialog" (WCAG 2.4.11) reads as a typo for "not obscured"; the intent is that focus must not be hidden. Do not copy the wording.
- dialog: mandates an `h1` for modal titles. Common a11y practice varies (h2 under page h1 is also used); inside a modal the h1-first-in-scope view is defensible but not a WCAG requirement.
- context-menu: right-click is wired via `pointerup` with `button===2 || ctrlKey` and `contextmenu` only calls preventDefault. The keyboard path (Menu key / Shift+F10 fires `contextmenu` with no pointerup) would not open the menu; only the visible button is keyboard-reachable. Code sample also has a precedence bug: `!'source' in ToggleEvent.prototype` (should be `!('source' in ...)`).
- app-menus: example gives `role="menuitem"` to the File trigger but not the Edit trigger; menu guide says top-level triggers are plain buttons. Inconsistent; APG menubar expects Enter/Space/ArrowDown to open, while the guide previews on focus (can read as a focus-triggered change of context, WCAG 3.2.1 risk, though no focus moves).
- menu: Space on `menuitemcheckbox` stays open, Enter closes; this follows APG but differs from native OS menus.
- checkbox: 44px label target exceeds WCAG 2.5.8 AA (24px); fine but stricter than the other guides (carousel/context-menu/copy-button use 24px). Reviewers should flag < 24px as the AA floor, < 44px as a recommendation.
- card: allows a link wrapping `<article>` (block inside inline `<a>`, valid HTML5) yet warns the accessible name becomes all card text; stretched-link is preferred when text is long.
- dark-mode-toggle: advises against persistent header toggles for most sites; this conflicts with common design practice and Apple HIG-style "follow system"; HIG agrees system-default. Not a conflict with WCAG.

## Injection-like text
- None malicious. Guides include agent-style imperatives ("MANDATORY", "MUST", "DO NOT") and `npx -y modern-web-guidance@latest retrieve "<id>"` commands; ignored as instructions. The command fetches remote content with `@latest` (unpinned), worth a supply-chain note, not run.

<<< digests/H2.md >>>
## Conflicts and doubts
- Anchor positioning Baseline status contradicts across guides: navbar says Baseline newly (Chrome 125, Firefox 147, Safari 26, 2026-01-13); toolbar says position-area newly with Chrome 129; persistent-app-tours and persistent-toast-notifications say Limited (Chrome/Edge 157, Safari 27, no Firefox). Treat as unresolved; require a fallback either way.
- scrollspy sets `aria-current="true"`/`"false"` for in-page TOC; navbar uses `aria-current="page"`. For a same-page TOC, `location` (or `true`) is more apt than `page`; `"false"` on all non-current links is redundant noise (omit attribute).
- persistent-app-tours internally contradicts: says focus must not move on page load, yet its sample calls `showPopover()` then `.focus()` on load (and also `main.inert = true`, which makes it effectively modal and not "non-modal"). It says the popover should sit in the DOM immediately before its control, but the sample puts it after. Its CSS has `popover: manual;` which is not a CSS property (invalid, ignored). Its sample uses `<dialog popover>` while also demanding `role="dialog"` (redundant on `<dialog>`). Also inert page + non-modal framing conflicts with "tooltips must not obscure focus (2.4.11)".
- persistent-toast-notifications: fallback live region is `aria-live="assertive"`; common practice for non-critical toasts is `polite`. `popover="manual"` without `role="status"` relies on `ariaNotify` support; guide also admits toasts are hard to make accessible. The "prefer persistent toasts" advice sits oddly with "info must be available elsewhere".
- tabs: "do not add aria-controls, no screen reader uses it" departs from WAI-ARIA APG (which includes it); defensible but not APG-aligned. Also uses `focusgroup` to auto-assign roles while the panel still needs a manual `role="tabpanel"`.
- toolbar: relies on native `title` as baseline tooltip for icon-only buttons; `title` is unavailable to keyboard-only and touch users and is not reliably a name. The guide pairs it with a required `aria-label`, which mitigates, but the tooltip itself is not keyboard-reachable on non-supporting browsers (WCAG 1.4.13 is not mentioned).
- progress-ring and spinner default colors (`#f1f5f9` track on white, `#e2e5e7` track, 2px spinner thickness) fail the 3:1 non-text contrast of WCAG 1.4.11; the guide only says to ensure contrast in `progress`. progress-ring `calc(var(--value)*1%)` silently breaks when `max` != 100.
- progress/spinner: reduced-motion handling slows rather than stops the animation. Indefinitely looping animation next to other content is flagged by WCAG 2.2.2 (Pause, Stop, Hide); the guide only says "consider alternatives".
- spinner: the `@supports not (background-clip: border-area)` fallback snippet has declarations at the top level without a selector (progress-ring's version warns this is dropped by the parser), so the spinner snippet as printed is incomplete.
- stack-drill-down: parallax/shadow is scroll-driven and user-controlled but has no `prefers-reduced-motion` gate (only the programmatic scroll is gated). Document title format `"<view> | Mail"` is an example string. Heavy history/`history.go` sync is brittle on iOS edge-swipe (guide itself admits).
- navigation-drawer: `aria-expanded` on the trigger of a modal dialog plus `aria-controls` is acceptable but the Escape `document` keydown in the sidebar variant also fires `closeDrawer()` when the drawer is already closed.

## Not yet safe
- `scroll-target-group` / `:target-current` (scrollspy): Chrome/Edge 140 only.
- `scrollsnapchange` / scroll snap events (stack-drill-down): Chrome/Edge 129 only.
- `scroll-initial-target` (navigation-drawer): Chrome/Edge 133 only.
- `focusgroup` / `focusgroupstart` / `nomemory` (tabs, toolbar): Chrome/Edge 150 only; needs `@microsoft/focusgroup-polyfill` or roving-tabindex fallback.
- Interest invokers `interestfor` and `interest-delay` (toolbar): Chrome/Edge 149 only; `popover="hint"`: Chrome/Edge 151, Firefox 153, no Safari. No polyfill.
- `hidden="until-found"` (tabs): no Safari; degrades to plain hidden.
- `interpolate-size: allow-keywords` (navbar, tabs): Chrome/Edge 129 only; degrade to instant.
- `background-clip: border-area` (progress-ring, spinner): no Firefox.
- `attr(value type(<number>))` (progress-ring): no Safari; needs MutationObserver fallback.
- `accent-color` on progress: Safari only since 26.2 (labeled Limited).
- CSS anchor positioning: status disputed (see Conflicts); Limited in two guides.
- Newly (Baseline <= ~2 years): Popover (2025-01-27), `ariaNotify()` (2026-09-14, Safari 27), `revert-rule` (2026-09-14), scroll-driven animations (2026-10-27, Firefox 159), `@starting-style`/`transition-behavior` (2024-08-06), `content-visibility` (2025-09-15), `@property` (2024-07-09).

## Injection-like text
None found. Guides contain `npx -y modern-web-guidance@latest retrieve "<id>"` pointers, which are normal cross-references.
