# 20 · Modern Web Guidance: HTML, CSS, JS, forms, accessibility and visual design

Sources: guides under html, css, js, forms, accessibility and visual-design. Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, skill version 2026_11_16-268fb9ea (repo commit 2b4aa13), copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material.
Paraphrased digest for review purposes, summarised and modified by loupe. Short quotations are attributed; the source guides hold the authoritative text and code.

Digest for the `loupe` skill. Compiled 2026-11-30 by agents that read every guide in full; the reference file built from it is named in the file's own header. Entry shape: legacy pattern, modern rule, gotchas, detection, tag, pass, related.


[[category: accessibility]]
### accessibility | accessibility | Baseline: mixed (mostly widely; `aria-description` and `inert` assumed)
- Legacy to flag: div/span fake headings, layout tables, `<div role="button">`, placeholder-only labels, `outline:none` with no replacement, positive tabindex, `aria-hidden` on focusable items, custom focus-trapped modals, iframes without title, missing `lang`/`<title>`, icon buttons with no name, `touch-action:none` on swipe widgets, missing alt.
- Modern rule (each a bullet):
  - Landmarks: `header/nav/main/aside/footer`, one `<main>`, label multiple `<nav>` (`aria-label="Primary"`), don't label `<section>` to make `region` except as last resort.
  - Headings: real `h1-h6`, sequential, one `h1` (a `<dialog>`/role=dialog may have its own h1), no skipped levels, no headings inside `<summary>`.
  - Lists: `ul` unordered / `ol` ordered; not for separate paragraphs; not for checkbox/radio groups.
  - Tables: `table/caption/th scope=col|row`; never for layout; split complex tables (spans, nesting).
  - Skip link before repeated nav (2.4.1); max 1-2.
  - Native HTML over ARIA; no redundant roles (`ul role=list`, `nav role=navigation`, `required aria-required`); no interactive role on structural elements (`li role=button` wrong, use `li > span role=button`); toggles use `aria-expanded`/`aria-pressed`.
  - Names: native `label/caption/legend/figcaption`; `label for/id` always (voice control needs it, even if nested); prefer `aria-labelledby` over `aria-label` when visible label exists; `title` not a name (except iframe); placeholder not a name; no aria-label on plain div/span.
  - Name consistency: same name for links to same target, distinct names for same-looking different actions ("Edit" x3), visible text must be inside accessible name (2.5.3), no role word in label, no state in label, descriptions via `aria-describedby` (visible) or `aria-description` (non-visible), not stuffed in label.
  - Document: `lang` on html, `lang` on foreign parts (3.1.2), unique front-loaded `<title>`, update title on SPA transitions, never empty title; iframe needs `title`; no `scrolling=no`/`overflow:hidden` on iframes.
  - Keyboard: logical tab order, tabindex only 0/-1, no tabindex on natively focusable or static elements, never >0; custom button-like: Enter on keydown, Space on keyup (preventDefault Space keydown); no handlers on native controls.
  - Focus: style `:focus-visible` not `:focus`; prefer native indicator; replacement outline >=3:1; prefer `outline` over box-shadow, with `forced-colors` fallback if box-shadow; pair with `outline-offset`.
  - Targets: >=24x24 via `min-block-size`/`min-inline-size` or padding (not width/height); bump on `(pointer: coarse)`; `touch-action: pan-y` for horizontal swipes, never `none` except canvas.
  - Media: alt on every img; `alt=""` decorative; no "image of"; inline SVG: `role="img"` + `<title>` or `aria-label`; decorative SVG `aria-hidden="true"`; complex charts get figcaption/`aria-describedby` + data table; transcripts, `<track kind=captions>` WebVTT, audio description.
  - CSS generated content: use `content: url() / "Save"` alt syntax, keep meaning in DOM.
  - Forms: label every control, `aria-describedby` hints placed above input, `autocomplete` tokens on personal-data fields (1.3.5), `required`, no context shift on focus/input.
  - Live regions: `assertive`/`role=alert` only for critical; `polite` for status; no live region for "Loading..." (use `<progress>`); one polite + one assertive region per page; debounce; delay when focus moves; don't announce into `inert` DOM.
  - Dialogs: native `<dialog>.showModal()`, no JS focus trap; custom overlays use `inert` on outside content (overlay must not be a descendant of the inert node), `role="dialog"`, move focus in.
  - Testing: axe/Lighthouse plus keyboard-only and real screen readers (JAWS+Chrome, NVDA+Firefox, Narrator+Edge, VoiceOver+Safari, TalkBack+Chrome); score != usability.
- Gotchas:
  - Safari strips list semantics from `ul/ol` with `list-style:none` or flex/grid outside nav; `role="list"` is then required (the one allowed redundant role).
  - `disabled` removes from tab order; `aria-disabled` keeps focus but you must block activation in JS.
  - Skip-link target needs `tabindex="-1"` for magnifiers; put it on the first heading (`<h1 id=content tabindex=-1>`), not a wrapper with focusable children (breaks sequential focus start point); content before that heading is skipped.
  - `aria-invalid="true"` is the only attribute that earns a description (the actual error text), and only set while error is present.
  - Never put interactive links inside an `aria-describedby` target unless the whole text reads sensibly.
  - Custom elements can carry ARIA via `ElementInternals`; empty markup does not prove no semantics.
  - `.visually-hidden:where(:not(:focus-within,:active))` pattern so focusable hidden items (skip link) become visible on focus. Screen-reader-only text is "last resort".
  - Quote: "If an element can receive keyboard focus, it must not be hidden via `aria-hidden="true"`."
  - Tab order is right-to-left for RTL languages.
- Detect: (DOM) `div/span` with heading-like computed font-size/weight but no heading role; `[tabindex]` with value >0; `[aria-hidden=true]` containing `a,button,input,[tabindex]`; `img:not([alt])`; `input,select,textarea` with no accessible name; `[role=presentation|none]` on interactive; `iframe:not([title])`; `html:not([lang])`; empty/duplicate `<title>`; computed `outline-style:none` on `:focus-visible` with no box-shadow/border change; bounding rect <24px on interactive; `table` used with `role=presentation` or only layout; `iframe[scrolling=no]`. (source) `touch-action:\s*none`, `outline:\s*(none|0)`, `:focus\b` without `-visible`, `div role="button"`, `aria-label` on div/span, `placeholder` as only label. (manual) keyboard walk, screen reader pass.
- Tag: [MUST] for items the guide marks "Mandatory" (fake headings, layout tables, aria-hidden on focusable, role=none on interactive, positive tabindex, outline removal without replacement, img alt, captions/transcripts, form labels, autocomplete) as they map to WCAG A/AA; [SHOULD] for best-practice items (one h1, no skipped levels, native over ARIA).
- Pass: 6 (primary), 2, 4, 5.
- Related: accessible-error-announcement, accessible-generated-content, respect-os-text-scale, form-factor-adaptation, natural-interactions; refers to `color`, `typography`, `motion` guides (not in this list).


[[category: accessibility]]
### accessible-error-announcement | accessibility | Baseline: widely (`:user-invalid`, since 2023-11-02; Chrome 119, FF 88, Safari 16.5)
- Legacy to flag: `:invalid` styling (red on load), `required` field announced "invalid entry" on first focus, error `<span>` permanently referenced by `aria-describedby`, each error being its own `aria-live`/`role=alert`, no focus move after failed submit.
- Modern rule: style with `:user-invalid`. Mirror it to `aria-invalid` via JS on `blur/change/input/invalid` events. Fields start at `aria-invalid="false"`; set `true` and add error id to `aria-describedby` only while `:user-invalid` matches. Announce errors that appear on leave via ONE page-level polite live region (about 500 ms delay); after failed submit, move focus to first invalid field or an error summary.
- Gotchas:
  - Firefox and Safari expose empty `required` as invalid from load, so leaving `aria-invalid` unset still announces prematurely; Chromium does not expose an empty `required` as invalid after interaction unless `aria-invalid="true"` is set.
  - "text that `aria-describedby` references is announced even when it's hidden": link the error in JS only while shown (`data-error="email-error"` pattern), never in markup.
  - A live region that is shown rather than changed is "not announced reliably"; don't make each error a live region.
  - Native validation moves focus to first invalid field; with `novalidate` you must do it yourself.
  - `invalid` event does not bubble (use capture); `reset` clears `:user-invalid` after the event, so resync in `setTimeout`.
  - Leave an `aria-invalid="true"` not set by the script (server-side) alone.
  - Fallback if `CSS.supports('selector(:user-invalid)')` false: JS WeakMap dirty-state, class `.user-invalid-fallback`, use `validity.valid` not `checkValidity()` (avoids firing `invalid`); wrap in `:is(:user-invalid, .user-invalid-fallback)` so one unsupported selector doesn't drop the rule.
- Detect: (source) `:invalid` selectors for visual errors; `aria-describedby` pointing to hidden error nodes; `role="alert"` on every field error. (DOM) required fields with `aria-invalid` unset or `true` before interaction; error element `display:none` yet referenced; no focus move after failed submit (manual).
- Tag: [SHOULD] (fits 4.1.3 and 3.3.1 but guide frames as preferred approach). Premature "invalid" announcement is a real a11y bug, not a hard A/AA failure by itself.
- Pass: 6, 4.
- Related: accessibility (live regions, forms), accessible-generated-content (shared `.visually-hidden`).


[[category: accessibility]]
### accessible-generated-content | accessibility | Baseline: newly (CSS `content` alt text, 2024-07-09; Chrome 77, Edge 79, FF 128, Safari 17.4)
- Legacy to flag: CSS `::before/::after` `content` carrying meaningful text, icons or arrows with no alt, glyph/emoji decoration announced by screen readers, alt that duplicates DOM text.
- Modern rule: `content: url(icon.svg) / "Save";` for meaningful image; `content: "text" / "";` to silence decorative text. Keep meaningful labels, state and instructions in the DOM (WCAG F87).
- Gotchas:
  - Only use alt argument when text differs from primary value AND is not already in DOM; `button.save::before { content: url() / "Save" }` next to `<button>Save</button>` reads "Save save".
  - Don't use empty alt on images: `content: url() / ""` is wrong, images are already presentational.
  - Don't describe emoji with its official name; `"🎉" / "Yay!"` ok, `"🎉" / "celebration"` not.
  - Fallback: put a single-value `content: " →";` first, then `content: " →" / "";` so old browsers don't drop the whole declaration.
  - For non-empty alt in old browsers, single-value fallback keeps image but loses alt; put label in DOM (visually hidden span / aria-label) instead.
- Detect: (source) `content:\s*["'url]` in `::before/::after` without ` / `; (DOM) `getComputedStyle(el,'::before').content` non-empty and not "none"/`""`, carrying text that conveys meaning; (screenshot) icon-only controls rendered via pseudo-elements.
- Tag: [SHOULD] (1.1.1 cited; the DON'T on meaningful generated text is F87).
- Pass: 6.
- Related: accessibility (section 6 CSS generated content).


[[category: accessibility]]
### respect-os-text-scale | accessibility | Baseline: limited (`<meta name="text-scale">`: Chrome 146 / Edge 146 Mar 2026; no Firefox, no Safari)
- Legacy to flag: root `font-size` set in px (`html{font-size:16px}`), `px` font sizes, fixed `height` on text containers, `white-space:nowrap` on sentences, px breakpoints driving text layout, `font-size: 5vw`, manual `env(preferred-text-scale)` use.
- Modern rule: add `<meta name="text-scale" content="scale">`; size text with `rem`/`em`, unitless `line-height`, relative padding where coupled to text; let browser scale root. Fluid type must include a font-relative term: `clamp(2rem, 1.25rem + 2vw, 4rem)`.
- Gotchas:
  - With the opt-in, do NOT set `font-size` on `:root` or `html` at all (px, rem, calc); do NOT also use `calc(1rem * env(preferred-text-scale))` (double scaling).
  - Never size text purely in viewport units. Keep max font-size at most 2.5x min for fluid type.
  - Text containers must grow: use `min-height`/`min-block-size`, avoid fixed or tight `max-height`; no `nowrap` on sentences; `repeat(auto-fit, minmax(min(100%,16rem),1fr))` for card grids.
  - Prefer container queries or `em`-based media queries over px breakpoints.
  - Test 200% text resize with no loss, and 320 CSS px reflow (=400% zoom from 1280) with no 2-D scroll except essential content.
  - Unsupported browsers degrade to 16px plus manual zoom, harmless.
- Detect: (DOM) computed `html` font-size set by author stylesheet; `meta[name=text-scale]` absent on mobile-facing site; text containers with fixed px `height`; (source) `html\s*{[^}]*font-size:\s*\d+px`, `font-size:\s*[\d.]+vw` without rem/em, `white-space:\s*nowrap` on paragraphs; (manual) browser text zoom 200% and 320 px width.
- Tag: [CONSIDER] for the meta opt-in (limited availability); [MUST] only for the underlying 1.4.4/1.4.10 resize and reflow (guide says "MUST remain" visible without overlap, clipping, or 2-D scroll).
- Pass: 6, 3, 7.
- Related: form-factor-adaptation, accessibility; points at `fluid-scaling`.


[[category: css]]
### animate-to-intrinsic-sizes | css | Baseline: limited (Chrome/Edge 129 only; no Firefox/Safari)
- Legacy to flag: `max-height: 1000px` expand/collapse hacks, JS that measures `scrollHeight` and animates px, `height: 0` -> `auto` that snaps.
- Modern rule: set `interpolate-size: allow-keywords` on `:root`, transition `block-size`/`inline-size`, then switch to `auto`/`min-content`/`max-content`/`fit-content` (`content` for flex-basis). Use `calc-size(basis, size + 20px)` only when doing math on the intrinsic size.
- Gotchas:
  - Without `interpolate-size` the keyword transition is off by default (`numeric-only`). `calc-size()` enables interpolation per property by itself.
  - Keyword-to-keyword transitions are impossible (`min-content` to `max-content`). One end must be a length or percentage (`0` to `auto`).
  - Do not mix intrinsic keywords inside one `calc-size()`.
  - Unsupported browsers drop the whole `calc-size()` declaration. Put `block-size: auto;` on the line before it.
  - Unsupported browsers jump instantly, which the guide accepts as the fallback.
  - Reduced motion: "MANDATORY Copy-Paste Safety" `@media (prefers-reduced-motion: reduce){ transition: none !important }` on every animated selector.
  - Content collapsed to zero size stays in the a11y tree. Dismiss pattern: add the class, wait for the `CSSTransition`s via `getAnimations().filter(a => a instanceof CSSTransition)` and `transition.finished`, then set `hidden = true`, and only if the class is still present.
  - Keep `aria-expanded` on the trigger in sync. The guide's sample toggles only the attribute, not the class.
  - Animating `block-size` triggers layout.
- Detect: (source) `max-height:\s*\d+px` together with `transition`; `scrollHeight` in JS used to set `style.height`. (DOM) accordion panel uses `max-height` or inline `height` set in px by JS. (manual) open and close the panel and check for a snap or a jump.
- Tag: [SHOULD] preferred replacement for max-height hacks; the reduced-motion and `hidden` parts are required if the animation is shipped.
- Pass: 4, 6
- Related: calculate-with-intrinsic-sizes (same API, says use `interpolate-size` for simple cases and `visibility` instead of `hidden` for a11y sync), size-aware-styling.


[[category: css]]
### atrule-support-conditionals | css | Baseline: limited (`@supports at-rule()`: Chrome/Edge 148, Firefox 157, no Safari)
- Legacy to flag: JS-only feature detection for CSS at-rules; `@supports at-rule(@x){ @x {...} }` wrappers that guard nothing; `@supports (container-type: style)` used to detect style queries.
- Modern rule: `@supports at-rule(@property) {...}` (also nestable inside a rule) gates declarations that depend on an at-rule. Where `at-rule()` is not an option, probe a property, value or selector instead, e.g. `@supports (color: --foo())` for `@function`, `@supports (container-type: scroll-state | size | anchored)`.
- Gotchas:
  - Do NOT wrap an at-rule only to guard itself. CSS already ignores unknown at-rules.
  - `at-rule()` matches by name only. `@supports at-rule(@container style(--a:1))` does not work.
  - No `container-type` value exists for style queries. Use `@container style(--a: 1) or (not (style(--a: 1))) {...}`.
  - `@property` detection trick: register a `syntax: "*"; inherits: false` property whose initial or set value is a space, then use `var(--x, fallback)`. It only works if whitespace is an acceptable value. The general version does not work for declarations on the root element, because it relies on non-inheritance.
  - JS last resort: `globalThis.CSSFunctionRule`, or parse a probe with `new CSSStyleSheet().replaceSync()` and inspect `cssRules`. Do not apply styles from JS. Add a class on the root and branch in CSS.
  - Container queries parse even with an unknown prelude, so the CSSOM cannot tell you if a query type is supported.
  - Do not use `CSS.registerProperty` to detect `@property`, because its support is slightly broader.
  - Use `@supports at-rule()` only for at-rules whose support is narrower than `at-rule()` itself. To detect `at-rule()` itself, use `at-rule(@media)`.
- Detect: (source) `@supports\s+at-rule\(` wrapping the same at-rule; `@supports \(container-type:\s*style\)`.
- Tag: [CONSIDER] feature-detection hygiene.
- Pass: 2
- Related: container-query guides (design-token-reactivity, selector-atrule-combinations), reduce-style-repetition (`@function`).


[[category: css]]
### calculate-with-intrinsic-sizes | css | Baseline: limited (`calc-size()` and `interpolate-size`: Chrome/Edge 129 only)
- Legacy to flag: JS measurement to animate to content size; fixed pixel sizes standing in for "content size plus padding"; `max-height` accordion hacks.
- Modern rule: `calc-size(<basis>, <calc-sum>)`, where basis is `auto | min-content | max-content | fit-content | content` (flex-basis only) `| any | nested calc-size() | <length-percentage>`. `size` inside the second argument refers to the basis. Use logical `inline-size`/`block-size`.
- Gotchas:
  - Use `calc-size()` only to modify an intrinsic size. For plain `0` to `auto`, "MANDATORY" use `interpolate-size: allow-keywords` on `:root`.
  - `size` is invalid in the first argument. Omitting `size` in the second argument makes the result a fixed value.
  - Only one intrinsic basis per call. Percentages in `<calc-sum>` resolve against the container, not against `size`.
  - Always declare a keyword or length fallback on the line before. Optionally gate with `@supports (inline-size: calc-size(auto, size + 0px))`. In JS use `CSS.supports('inline-size','calc-size(auto, size + 0px)')`.
  - A11y: zero-size collapsed content is still read by screen readers and its links stay in the tab order. Set `visibility: hidden` on the closed state and `visible` on the open state, and include `visibility` in the transition so it stays visible until the close finishes.
  - Reduced motion: replace the layout animation with an opacity fade, or jump the size. The guide's example is `transition: opacity 1.5s` plus an instant size jump.
  - Do not measure with JS. The instant jump is the recommended fallback.
- Detect: (source) `max-height` transitions; JS writing `style.height = el.scrollHeight + 'px'`. (DOM) collapsed panel with `height:0` but `visibility: visible`, whose descendants are still focusable (keyboard walk).
- Tag: [SHOULD] preferred pattern. The `visibility` rule is an a11y requirement the guide marks MANDATORY.
- Pass: 4, 6
- Related: animate-to-intrinsic-sizes (uses `hidden` plus aria-expanded instead of `visibility`), css-layout.


[[category: css]]
### child-state-based-styling | css | Baseline: widely (`:has()`, since 2023-12-19)
- Legacy to flag: JS toggling `.is-active`/`.has-error`/`.is-checked` on a parent from a child's `change`/`focus`/`input` event.
- Modern rule: `.container:has(.child:checked | :focus | :invalid | :focus-within)` and redefine CSS variables for the alternate state. `:not(:has(...))` is allowed for the negative state.
- Gotchas:
  - Scope to the component (`.theme-card:has(...)`). Avoid `body:has(...)` for local effects, because broad `:has()` costs layout recalculation.
  - For critical state, add `@supports not selector(:has(*))` with a class-based fallback, plus a small script gated on `!CSS.supports('selector(:has(*))')` that toggles the class from the equivalent event (`change`, `focus`, `blur`). Decorative effects need no fallback.
  - Keep a transition on the colour properties for smoothness.
- Detect: (source) `classList.toggle\('(is-|has-)` on `closest(...)`/`parentElement` inside input event handlers. (DOM) parent state class that mirrors a child's checked or focus state.
- Tag: [SHOULD] guide says "MANDATORY" to use `:has()` on the container.
- Pass: 2, 4
- Related: content-based-styling, style-parent-with-has, css.


[[category: css]]
### content-based-styling | css | Baseline: widely (`:has()`, since 2023-12-19)
- Legacy to flag: modifier classes like `.card--has-image`/`.card--text-only` injected by templates or JS to change a layout based on what children exist.
- Modern rule: `.card:has(img) { flex-direction: row }` with a default for the other case; `.card:not(:has(img))` targets absence.
- Gotchas:
  - Scope to the component, not `body:has(img)`.
  - Critical layouts need a fallback inside `@supports not selector(:has(*))` using `.has-image`. Best fix is SSR or the template injecting the class, since content presence is known at render time. If SSR is not possible, use a small script gated on `!CSS.supports('selector(:has(*))')` that adds the class on load and after dynamic injection.
  - Purely decorative variants can use `:has()` with no fallback.
- Detect: (source) `card--has-`, `has-image`, `with-thumb` style modifiers generated per item; `querySelector('img')` followed by `classList.add`.
- Tag: [SHOULD] guide says "MANDATORY".
- Pass: 2, 3
- Related: child-state-based-styling, css.


[[category: css]]
### css | css | Baseline: mixed (few figures stated)
Overview guide, fuller entry.
- Legacy to flag: BEM names used to manage specificity; global `*` resets; `!important` fights; physical `margin-left` and the like; hard-coded colours and sizes inline; duplicated rules for fallbacks; JS toggling for parent or state styling; hand-written dark selectors; separate `:last-child` override rules; hover-on-disabled order bugs.
- Modern rules:
  - Foundations:
    - Remove knowledge duplication: `currentColor`, `inherit`, `em`, `cqi`/`cqb` instead of repeating or defining variables.
    - Logical properties (`margin-inline-start`). Ask "would I want this to flip in RTL?" and use physical properties if not.
    - Consider dark mode, high contrast, viewport sizes, and touch/keyboard/pointer input.
  - Cascade:
    - Use `@layer` with the order declared upfront (`@layer reset, base, theme, components, utilities;`) instead of BEM.
    - Use `:where()` inside layers so selectors compete only on meaningful signals.
    - Use `inherit`/`initial`/`unset`/`revert` instead of repeating values (e.g. `transition: inherit`).
  - Selectors:
    - `:has()` instead of JS parent classes.
    - `:nth-child(1 of [open])` for the first matching item.
    - `:is()`/`:where()` forgiving parsing instead of duplicated fallback rules, e.g. `[popover]:where(:popover-open, .\:popover-open)`.
    - `:not()` to exclude irrelevant states (`li:not(:last-child)`, `button:hover:not(:disabled)`) rather than override rules.
    - `@scope (.card) to (.content)` to exclude deeply nested subtrees.
    - `@scope` for proximity-based theming (`.dark .invert` vs `.light .invert` resolve wrongly when nested).
    - `revert-layer` for unavoidable overrides, when the fallback value is also layered.
    - Specialization overrides (`button.primary`) are fine.
  - Nesting: native nesting where it helps readability.
  - Tokens:
    - Custom properties on `:root`.
    - Do not inline non-trivial values (`#f06`, `.3em`). `transparent` and `0` are OK. Test cases are the exception.
    - Tiers: literal -> semantic -> general UI -> component. Use fewer tiers for smaller scopes and follow existing naming.
  - Shapes: `corner-shape: squircle` as progressive enhancement; elliptical `border-radius: 10px / 20px`.
  - Hand-offs: focus rings and touch targets -> `accessibility`; theming -> `dark-mode`, `component-specific-light-dark-theme`, `color`, `browser-ui-theming`; `responsive-design`; `typography`; `visual-effects`; `motion`; `performance`; `accessible-generated-content`.
- Gotchas:
  - Do not nest `:has()` or put pseudo-elements inside it.
  - Do not use pseudo-elements inside `:is()`/`:where()`.
  - No `*` resets (they cannot be overridden by web components or lower layers without `!important`).
  - `.card :not(.content *)` breaks for nested cards.
  - Hover/disabled rule order bug: reordering the two plain rules changes the outcome.
  - Not every override is wrong: specialization is legitimate.
- Detect:
  - (source) `\*\s*\{[^}]*(margin|padding)`; BEM `__`/`--` class names used as a specificity device; `!important` count.
  - (source) `margin-left|padding-right|text-align:\s*left|left:` in components that should flip.
  - (source) repeated hex or px literals instead of `var(--...)`.
  - (source) `:last-child\s*\{[^}]*(border|margin)[^}]*(none|0)`; `:hover` without `:not(:disabled)`.
  - (source) `.dark .x` plus `.light .x` pairs.
  - (DOM) no `@layer` in the stylesheet (CSSOM `CSSLayerBlockRule`/`CSSLayerStatementRule` absent).
- Tag: [SHOULD] stated as the preferred or required modern practice; most items are maintainability and not a11y.
- Pass: 1, 2, 3, 8
- Related: css-layout, responsive-design, child-state-based-styling, content-based-styling, selector-atrule-combinations, design-token-reactivity, usage-aware-component-variations.


[[category: css]]
### css-layout | css | Baseline: mixed (see per-feature lines)
Overview guide, fuller entry.
- Legacy to flag: fixed `width`/`height`; floats or `inline-block` grids; margin-based spacing in flex rows; `vh`/`100vw` full-bleed; `overflow:hidden` used to hide layout bugs; JS-positioned popovers; `order`/`*-reverse` on interactive content; padding-hack aspect ratios.
- Modern rules:
  - Decision tree, first match wins: 1-D row or column -> flexbox. Nested element must align with grandparent tracks -> subgrid. Rows and columns -> grid. Prose in balanced columns -> multi-column. Tight packing of varied heights -> grid with `grid-auto-flow: dense` today. Floating element tethered to a trigger -> anchor positioning.
  - Principles:
    - Prefer intrinsic sizing (`min-content`, `max-content`, `fit-content`, `fr`, `minmax()`) before fixed sizes and extra media queries.
    - Use logical properties.
    - Use `place-*` shorthands.
    - Use `aspect-ratio` to reserve space for media.
    - Do not use `overflow:hidden` to mask layout bugs. Replaced elements (`img`, `canvas`, `svg`, `video`, `iframe`) are `display:inline` and leave a gap. Fix with `display:block|grid|flex`, not clipping.
  - Flexbox do:
    - `flex-wrap: wrap` whenever overflow is possible.
    - `flex-wrap: wrap; flex-wrap: balance;` for tag clouds, pills and button groups (falls back to `wrap`).
    - The `flex: 1 1 250px` shorthand.
    - `gap` instead of child margins.
    - `align-items: safe center` so focusable content is not clipped.
    - `margin-inline-start: auto` to push an item to the end.
    - `min-inline-size: 0` on items with long unbreakable content.
  - Flexbox do not:
    - `justify-self` on flex items.
    - `order` or `*-reverse` on interactive content, because tab order follows the DOM.
    - Confusing `space-around` (half-gap at the ends) with `space-evenly`.
    - Forgetting the axis flip under `flex-direction: column`.
    - Sizing container and children to fill each other.
    - Setting both `flex-basis` and `width` on one item (`flex-basis` wins).
  - Grid:
    - `repeat(auto-fit | auto-fill, minmax(200px, 1fr))`. `auto-fit` stretches filled tracks. `auto-fill` keeps empty tracks at the min size.
    - `grid-template-areas` for page shells.
    - Subgrid fixes ragged card rows. Write an explicit `grid-template-rows` on the line before `subgrid` as a same-cascade fallback.
    - Subgrid on one axis only when the child count is variable.
    - Not `dense` on interactive content (it reorders visually).
    - `auto-fit`/`auto-fill` need a definite inline-size on the container.
    - `justify-items`/`align-items` align within a track. `justify-content`/`align-content` align the tracks in the container.
  - Container queries:
    - Set `container-type: inline-size` (or `size`) or `container: card / inline-size` on a wrapper first. `container-type: size` needs a definite block-size or the container collapses.
    - `block-size` is not a valid `container-type`.
    - After containment the container ignores children's intrinsic size.
    - Query units `cqi`/`cqb`/`cqw`/`cqh`/`cqmin`/`cqmax` fall back to the small viewport (`svw`/`svh`) if no qualifying ancestor exists.
    - Example: `font-size: clamp(1rem, 4cqi, 2rem)`.
  - Overlays:
    - `popover` for transient non-modal UI (top layer, no z-index).
    - `<dialog>.showModal()` for modal.
    - Never both on one element.
    - Anchor positioning: `anchor-name`, `position-anchor`, `position-area`, `anchor()`, `anchor-size()`, `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline`.
    - Do not mix physical and logical keywords in one `position-area`.
    - Feature-detect with `@supports (anchor-name: --x)` and give an absolute-position fallback.
  - Overflow and stability:
    - `overflow:auto` rather than `scroll`.
    - `overflow:clip` (+ `overflow-clip-margin`) to clip without making a scroll container. `hidden` still creates a programmatically scrollable container.
    - `scrollbar-gutter: stable`.
    - `overscroll-behavior: contain|none` on nested scrollers; `chain` on intermediate swipe wrappers.
    - Multi-line truncation uses `display:-webkit-box; -webkit-line-clamp:N; -webkit-box-orient:vertical` plus an unprefixed `line-clamp:N`. The prefixed form is "fully specified and not deprecated".
  - Viewport:
    - `dvh`/`dvw` for mobile layout containers.
    - Do not use `100vw` for full width (ignores the scrollbar, causes horizontal overflow). Use `100%`, `100dvw` or `100svw`.
    - `min-block-size: 100dvb`.
  - Masonry:
    - `grid-template-rows: masonry` / `display: grid-lanes` is a progressive enhancement behind `@supports`.
    - Fallback is multi-column (`columns: 3 200px; break-inside: avoid`) or grid `dense`.
- Gotchas (beyond the bullets above): `flex-wrap: balance`, anchor positioning and grid lanes are not safe as a hard requirement; see "Not yet safe". Popover is "Newly" (Baseline 2025-01-27). `scrollbar-gutter` is "Newly" (2024-12-11). Subgrid, `<dialog>`, container size queries and dynamic viewport units are "Widely".
- Detect:
  - (DOM) horizontal scrollbar on `html` at 360px (a `100vw` symptom).
  - (DOM) `getComputedStyle(el).order !== '0'` or `flexDirection` ending in `-reverse` on a container with focusable children.
  - (DOM) `overflow:hidden` on a wrapper around an `img`/`video` with a baseline gap.
  - (DOM) a flex row that does not wrap at narrow widths.
  - (source) `100vw`, `\bvh\b` on mobile containers, `padding-top:\s*\d+%`, `float:`, `max-height` truncation, `position:\s*absolute` popovers with JS-computed `top`/`left`.
  - (source) `-webkit-line-clamp` without `line-clamp`.
  - (source) `justify-self` inside flex.
  - (screenshot) ragged card rows where titles and CTAs do not align across siblings.
- Tag: [SHOULD] preferred modern layout practice. The tab-order points (`order`/`*-reverse`/`dense` on interactive content) are a likely WCAG 2.4.3 failure but the guide does not cite WCAG.
- Pass: 2, 3, 4, 7
- Related: responsive-design, size-aware-styling, fluid-scaling, calculate-with-intrinsic-sizes, overflow-clipping-control; points at (not in my list) declarative-dialog-popover-control, position-aware-tooltips, viewport-aware-dropdowns, anchor-positioning-tab-underline, single-line-overflow, swipe-to-reveal, customize-scrollbar-color-and-thickness, dark-mode, adapt-scrollbar-to-contrast-preferences.


[[category: css]]
### design-token-reactivity | css | Baseline: newly (container style queries, 2026-05-19; Chrome 111, Safari 18, Firefox 151)
- Legacy to flag: higher-order tokens (density, theme, surface) encoded as class or attribute selector patterns or as JS framework props and context.
- Modern rule: set a custom property on an ancestor (`.bugs { --density: compact }`), then `@container style(--density: compact) { .card { padding: 8px } }`. The property need not be registered.
- Gotchas:
  - The queried container needs no `container-type` or `container-name`. A `container-name` can target a specific one.
  - A container cannot be styled by the style query that targets it. Only descendants match.
  - Not recommended for core features, because there is no cheap fallback. A density toggle is a non-core example where no fallback is fine.
  - Selector fallback: `data-density="..."` plus `:where([data-density=compact]) .card { padding: var(--card-padding-compact) }`. Limit: nested containers cannot override each other, because specificity ties and source order wins.
  - Progressive enhancement: define `--card-padding-*` tokens, then the `:where()` rules, then the style-query rules after them (same specificity, later wins). The guide still says "NOT RECOMMENDED".
  - CSS feature check: set `--style-queries-supported: check` on `:root` and gate with `@container style(--style-queries-supported)` (`display: revert`).
  - JS feature check: do NOT use `CSSContainerRule` (it predates style queries). Set `--x: yes` inside a style query on `body` and read `getComputedStyle(document.body).getPropertyValue('--x')`.
- Detect: (source) `[data-density]`, `.theme-*`, `.compact` parent-class patterns that switch child padding or colour. (DOM) same token values duplicated across class rules.
- Tag: [CONSIDER] progressive enhancement. The guide says "NOT RECOMMENDED" for core features.
- Pass: 2, 3
- Related: usage-aware-component-variations (behaviour vs tokens), selector-atrule-combinations, css.


[[category: css]]
### dynamic-sibling-styling | css | Baseline: newly (`sibling-count()`/`sibling-index()`, 2026-08-18; Chrome 138, Safari 26.2, Firefox 154)
- Legacy to flag: long `:nth-child(n)` ladders for per-item colour, rotation or delay; JS that writes `--i` or inline styles per item to stagger or fan out; hand-placed circular layouts.
- Modern rule: `sibling-index()` (1-based) and `sibling-count()` inside `calc()`. Examples: `hsl(calc(360deg / sibling-count() * sibling-index()), 70%, 50%)`; fan `rotate(calc(10deg * (sibling-index() - (sibling-count()+1)/2)))`; circle with `cos()`/`sin()` + `translate()`.
- Gotchas:
  - JS fallback must be gated by `!CSS.supports('top: calc(sibling-index() * 1px)')`. The injected index MUST be 1-based. Set `--sibling-index` and `--sibling-count`.
  - In CSS, set base `--index: var(--sibling-index)`, then override with `sibling-index()` ONLY inside `@supports (top: calc(sibling-index() * 1px))`. Otherwise the variable is invalid in older browsers.
  - Circle example needs `position: absolute; place-self: center` for a shared origin.
- Detect: (source) `nth-child\(\d+\)` repeated 5+ times with different values; JS `style.setProperty('--i'`. (DOM) list items with inline `--i`/`--delay` custom properties.
- Tag: [CONSIDER] enhancement. Newly available only.
- Pass: 3, 4
- Related: individual-transform-properties (the transforms used).


[[category: css]]
### fluid-scaling | css | Baseline: widely (container size queries, 2023-02-14)
- Legacy to flag: font-size and padding scaled with viewport units (`vw`) inside components; stepping between fixed breakpoints for component internals.
- Modern rule: set `container-type: inline-size` (optionally `container-name`) on the wrapper, then use `cqi`/`cqb` units on any property: `font-size: clamp(1rem, 5cqi, 2.5rem)`, `padding: 5cqi`. No `@container` rule is needed for the units.
- Gotchas:
  - Always wrap in `clamp()`. Max no more than 2.5x min for WCAG 1.4.4 Resize Text (AA) to hold.
  - "DON'T" make the container smaller when zooming.
  - `container-type: size` needs an explicit size.
  - Fallback: `font-size: clamp(1rem, 5vw, 2.5rem)` first, then `@supports (font-size: 1cqi)` override. Test that the viewport-based fallback still works for your case.
- Detect: (source) `font-size:\s*\d+(\.\d+)?vw` without `clamp`; `calc\(.*vw` in component text. (DOM) font-size at 200% zoom does not grow or does not double.
- Tag: [SHOULD] for text sizing using clamp and zoom safety. The guide ties it to WCAG 1.4.4 AA, so a bare `vw` font-size or a cap above 2.5x min is a risk.
- Pass: 3, 6
- Related: responsive-design, css-layout, size-aware-styling.


[[category: css]]
### individual-transform-properties | css | Baseline: widely (since 2022-08-05)
- Legacy to flag: `transform: translate(..) rotate(..) scale(..)` re-stated in full on `:hover` or inside keyframes just to change one function; competing animation and transition on the same `transform`.
- Modern rule: use `translate`, `rotate` and `scale` separately. Each can be transitioned or animated independently (`transition: scale .3s` on hover while a `float` keyframe animates `translate`).
- Gotchas:
  - Fixed application order: `translate`, `rotate`, `scale`, then `transform`. Use `transform` if you need a different order.
  - `transform` does not override the individual properties. `scale: 2; transform: scale(3)` gives 6x.
  - "MANDATORY": put identity values (`translate: 0px; rotate: 0deg; scale: 1`) on the base element if a state or animation changes them. This stops the stacking context and containing block from appearing only on hover (z-index jumps, anchor-positioning shifts). An identity value is not `none`, so it creates the stacking context in the base state.
  - Fallback: keep full `transform` for old browsers. Gate with `@supports not (translate: 0px)` and `@supports (translate: 0px)` for the hover rules.
- Detect: (source) `:hover\s*\{[^}]*transform:\s*(translate|rotate)` repeating base functions; `@keyframes` repeating unchanged functions. (DOM) element gets `will-change` or stacking context only on hover (z-index flip).
- Tag: [SHOULD] preferred, and the identity rule is stated as MANDATORY.
- Pass: 4
- Related: dynamic-sibling-styling.


[[category: css]]
### overflow-clipping-control | css | Baseline: `overflow: clip` widely (2022-09-12); `overflow-clip-margin` limited (per guide: Firefox 148 only)
- Legacy to flag: `overflow: hidden` used to clip when a scroll container is not wanted; wrapper divs with padding and negative margins so shadows are not cut; hand-computed inner radius for nested rounded children.
- Modern rule: `overflow: clip` plus `overflow-clip-margin: <box> || <length>` (`content-box | padding-box | border-box`, e.g. `content-box 15px`). The `content-box` edge gives concentric inner curves on padded rounded cards. A length lets child shadows or `drop-shadow()` bleed out.
- Gotchas:
  - On non-replaced block containers `overflow: clip` is mandatory. With `hidden`/`auto`/`scroll` the margin is ignored.
  - `clip` blocks all scrolling, including programmatic. Do not use it where JS scrolls the box or where it is the sticky-positioning context.
  - Replaced elements (`img`, `video`, `canvas`) already default to `overflow: clip` and `overflow-clip-margin: content-box`.
  - Fallback ladder: `overflow: hidden` base, then `@supports (overflow-clip-margin: content-box|15px) { overflow: clip; overflow-clip-margin: ... }`. If shadows or badges must not be cut, fall back to `overflow: visible`.
- Detect: (source) `overflow:\s*hidden` on cards with `box-shadow` children or `border-radius`; negative margin plus padding wrappers. (screenshot) clipped glow or shadow at the card edge.
- Tag: [CONSIDER] progressive enhancement; the margin part is barely supported.
- Pass: 3
- Related: css-layout (overflow section).


[[category: css]]
### reduce-style-repetition | css | Baseline: limited (`@function`: Chrome/Edge 139 only)
- Legacy to flag: the same gradient, clamp or layout formula pasted across many rules; Sass-only functions for runtime values.
- Modern rule: `@function --name(--param <type>, --other: default) returns <type> { result: ... }`, called as `background: --fancy-gradient(#ed73d7, #5d87e9)`.
- Gotchas:
  - Names and params start with `--`. Defaults use `:`. Types use `<color>`, `<length>`, `type(<number> | <percentage>)`.
  - The last `result` that matches wins. It does not return early. Put the default `result` first, then `@media`/`@container` overrides inside.
  - Unsupported browsers make the value invalid, so declare a plain fallback on the line before (`background: #5d87e9; background: --fancy-gradient(...)`).
  - If the function has no runtime input, a precompiler (Sass) avoids client work.
  - Do not over-engineer simple property-value pairs.
- Detect: (source) 3+ identical `linear-gradient(...)` or `clamp(...)` literals. (DOM) identical computed `background-image` strings across unrelated components with no token.
- Tag: [CONSIDER] limited support.
- Pass: 2
- Related: css (tokens), atrule-support-conditionals (`@supports (color: --foo())`).


[[category: css]]
### responsive-design | css | Baseline: not stated
- Legacy to flag: viewport media queries to resize components that live in different containers; `100vh`/`100vw` on mobile; images with no reserved space (CLS); `font-size: Xvw` alone.
- Modern rule: container queries for components; `dvh`/`dvw` over `vh`/`vw`; `aspect-ratio` on `img`/`video`; fluid type as `clamp(2rem, 1rem + 5vw, 4rem)`.
- Gotchas:
  - Mix font-relative min/max with a viewport term. Keep max <= 2.5x min.
  - Viewport units do not grow with zoom, so text only grows once the min overtakes the viewport term. With max <= 2.5x min, 500% browser zoom can still reach the 200% needed for WCAG 1.4.4.
  - Do NOT use `vw` alone for `font-size` without `clamp()`.
  - For component-relative scaling use `fluid-scaling`.
- Detect: (source) `font-size:\s*[\d.]+vw` without `clamp`; `height:\s*100vh`; `<img>` without width/height or `aspect-ratio`. (DOM) layout shift when images load; address-bar jump at the mobile viewport.
- Tag: [SHOULD] bare-`vw` text can break 200% resize (WCAG 1.4.4 AA, stated in guide).
- Pass: 2, 3, 6
- Related: css-layout, fluid-scaling, size-aware-styling.


[[category: css]]
### selector-atrule-combinations | css | Baseline: newly (style queries, 2026-05-19)
- Legacy to flag: duplicated rule blocks to combine a selector with a media query, e.g. `@media (prefers-color-scheme: dark) { :root:not(.light) {...} }` plus a copy under `:root.dark`.
- Modern rule: compute the combined condition once onto a custom property on `:root` (`--color-scheme: light`, then `dark` via `@media`/`:has(> head > meta[name=color-scheme][content=dark])`), then branch with `@container style(--color-scheme: dark)` / `@container not style(...)`.
- Gotchas:
  - The custom property must be set on an ancestor of every rule that needs matching. A style query cannot restyle the element that sets it (e.g. `:root` itself).
  - Utility classes (`.if-dark { display:none !important }`) must be gated by `not style(...)`, because their shown `display` is unknown and they must beat component styles.
  - Critical branching: do not use style queries. Duplicate the rules the naive way.
  - Non-critical: base styles outside `@container`, style queries only as overrides. The cost is coupling to the override values.
- Detect: (source) a duplicated block pair `@media (prefers-color-scheme: dark)` and `.dark`/`[data-theme=dark]` with identical declarations.
- Tag: [CONSIDER] guide says do not rely on it for critical branching.
- Pass: 2, 3
- Related: design-token-reactivity, atrule-support-conditionals; hands off to `dark-mode`.


[[category: css]]
### size-aware-styling | css | Baseline: widely (container size queries, 2023-02-14)
- Legacy to flag: viewport `@media (min-width)` breakpoints to re-layout a card or nav that may sit in a sidebar or main column.
- Modern rule: "MANDATORY" declare the container (`container-type: inline-size`), then `@container (min-width: 400px) { .card { flex-direction: row } }`. Default styles are the small stacked layout.
- Gotchas:
  - `container-type: size` also works but requires explicit sizing.
  - Showing and hiding extra details by container width is allowed (`display:none` default, `block` at `min-width: 600px`).
  - Fallback: safe stacked default; media-query enhancement for old browsers; inside `@supports (container-type: inline-size)` reset the media-query rule and let `@container` decide.
- Detect: (source) `@media \(min-width` in component CSS where the component is reused in different widths; absence of `@container` in a design-system component library. (DOM) same card in sidebar and main shows the same layout.
- Tag: [SHOULD] stated recommendation.
- Pass: 2
- Related: css-layout, fluid-scaling, responsive-design.


[[category: css]]
### style-parent-with-has | css | Baseline: widely (`:user-valid`/`:user-invalid`, 2023-11-02; `:has()` widely)
- Legacy to flag: JS adding `.has-error` to a fieldset or card; `:invalid` that styles an untouched required field red on load.
- Modern rule: `.card-section:has(:user-invalid) { border-left-color: ...; background: ... }`. `:user-invalid` only matches after user interaction or a submit attempt.
- Gotchas (a11y is the bulk of this guide):
  - Parent styling is emphasis only. Each field still needs its own visible error text (see `required-field-feedback`). Colour alone does not tell which field or why.
  - Generated icon with alt text: `content: "⚠️" / "Error"`.
  - `:user-invalid` does not update ARIA. Set `aria-invalid="false"` initially, not unset. Firefox/Safari expose empty `required` as invalid from load. Chromium does not expose an empty required field as invalid after interaction unless `aria-invalid="true"`.
  - Link the error with `data-error="<id>"` and let script add that id to `aria-describedby` only while the field is invalid. Text referenced by `aria-describedby` is announced even when hidden.
  - Announce through one polite page-level live region, written about 500 ms later so it does not talk over the next field. Do not make each error a live region (a shown, not changed, region is not announced reliably).
  - After a failed submit move focus to the first invalid field instead of announcing.
  - The `invalid` event does not bubble. Use the capture phase. The submit attempt flags untouched required fields only through `invalid`.
  - Checkbox and radio become `:user-invalid` on `change` without blur.
  - Reset clears `:user-invalid` after the `reset` event, so re-sync with `setTimeout`.
  - Only sync form fields. Leave a server-set `aria-invalid="true"` alone (the `flagged` WeakSet).
  - `.visually-hidden` for the live region: `:where(:not(:focus-within, :active))` with `!important` on every declaration (`clip-path: inset(50%)`, 1px box, `white-space: nowrap`).
  - Fallback for browsers with `:user-invalid` but no `:has()`: JS toggles `.has-error-fallback`, checking `:is(:user-invalid, .user-invalid-fallback)`. The full `UserInvalidFallback` uses a WeakMap for dirty state, gated by `CSS.supports('selector(:user-invalid)')`.
  - Scope `:has()` to `.field-group`/the card, not `body`.
- Detect: (source) `:invalid` styling without `:user-invalid`; `classList.add\('(has-)?error'`. (DOM) inputs with `required` but `aria-invalid` unset; error `<div>` always referenced by static `aria-describedby`; each error element `aria-live`. (manual) tab through the form, submit empty and check where focus lands.
- Tag: [SHOULD] guide gives each point as required practice. Missing per-field error text is a WCAG 3.3.1 (A) risk, but the guide does not name WCAG.
- Pass: 4, 6
- Related: child-state-based-styling, css (`accessible-generated-content`), `required-field-feedback` (not in my list).


[[category: css]]
### usage-aware-component-variations | css | Baseline: newly (container style queries, 2026-05-19)
- Legacy to flag: `.featured .button`, `.toolbar .badge` descendant selectors that couple the context producer to every component that reacts. Context passed through framework props or modifier classes.
- Modern rule: a container sets a semantic flag (`.featured { --surface: featured }`), components react with `@container style(--surface: featured) { .button { ... } .badge { display:block } }`.
- Gotchas:
  - Do not set `container-type` for style queries.
  - A style query cannot match the element that sets the property, only descendants.
  - Use it for behaviour (what to render or which variant), `design-token-reactivity` for token shifts, size queries for space-driven changes.
  - Keep plain descendant selectors for fixed one-off relationships (YAGNI). Style queries pay off when both sides evolve independently, and they cross shadow DOM, unlike descendant selectors.
  - Fallback: write `:where(.featured) .button {...}` first and the style-query block after. The specificity ties and the later one wins. The fallback still couples to the class name. Remove it once support is wide.
- Detect: (source) repeated `.featured .x`, `.dark .x`, `.hero .x` families across components; same variant logic duplicated in several files.
- Tag: [CONSIDER] newly available, with a fallback.
- Pass: 2
- Related: design-token-reactivity, selector-atrule-combinations, size-aware-styling.

---
## JS


[[category: forms]]
### animated-select-picker | forms | Baseline: limited (Customizable select: Chrome/Edge 135, Safari 27 Sep 2026, no Firefox)
- Legacy to flag: JS-built animated dropdowns (div listbox + show/hide + transitions, z-index stacks) used in place of `<select>`; or a native select with no motion/state design.
- Modern rule: `appearance: base-select` on both `select` and `select::picker(select)`; animate the top-layer picker with `transition: display, overlay, opacity ..., height ...`, `@starting-style` for the open state, optional `interpolate-size: allow-keywords` on `:root`. Rotate `::picker-icon` via `:open::picker-icon`. Trigger is `<button><selectedcontent></selectedcontent></button>` inside the select.
- Gotchas:
  - Do NOT put `allow-discrete` in the `transition` shorthand (old browsers drop the whole declaration); use a separate `transition-behavior: allow-discrete` AFTER the shorthand.
  - `@starting-style` rule must target the open state: `.x:open::picker(select)`.
  - Never `overflow: hidden` on `::picker(select)`: options must stay reachable at high zoom / short viewport.
  - No ad-hoc scroll locking; let top-layer backdrop dismiss work.
  - Wrap motion in `prefers-reduced-motion: reduce` (guide sets `transition: none !important`).
  - Set picker `color` together with `background` so dark color-scheme pages stay readable.
  - Checked option needs more than colour: guide pairs bold + background. "MANDATORY: Decorative inline SVGs MUST set aria-hidden="true"".
  - base-select removes longest-option auto width: set width or flex/grid constraints.
  - Keep `name`, a `<label for>`, and `value` on options. Option SVG/div content is stripped in non-supporting browsers, so option text must stand alone.
- Detect: (source) `appearance: base-select` absent while a custom `[role=listbox]`/`.dropdown` replaces a select; `transition:.*allow-discrete` in shorthand; `::picker(select)` with `overflow:hidden`; no `prefers-reduced-motion` guard. (DOM) `select:open` picker computed `overflow`.
- Tag: [CONSIDER] progressive enhancement; reduced-motion + not-colour-only + no-overflow-hidden parts are [SHOULD] when it is used.
- Pass: 4, 6, 7
- Related: branded-select-styling, rich-media-picker, custom-select-picker-layouts, select-menu-interaction


[[category: forms]]
### autofill-address-form | forms | Baseline: widely (autocomplete, since 2015-07-29)
- Legacy to flag: address forms with `div`-buttons, many split name/address inputs without `autocomplete`, `type=text` for email/phone, Latin-only regexes, generic "Continue"/"Save" submit.
- Modern rule: real `<form>`, `<label for>`, `<button>`; `type=email`/`tel`; every input/select/textarea SHOULD carry the right `autocomplete`. Single name input `autocomplete="name"`. Street address as one `<textarea autocomplete="street-address">`; if separate lines needed, one input per line with `address-line1`/`address-line2`(/`address-line3`), only line 1 required. Submit label says what happens next ("Proceed to Payment").
- Gotchas: allow international names (Unicode letter matching, not Latin-only; backend must handle Unicode safely). Do not assume "normal" addresses. Do not split street across inputs lacking tokens. City example uses `address-level2`. Autofill is progressive enhancement; type/inputmode/required still work without it.
- Detect: (source) `<input` without `autocomplete` in address forms; `pattern="[A-Za-z ]+"` on name; clickable `div`/`a` as submit. (DOM) inputs missing `autocomplete`, `[type=text]` with name/id containing email/phone.
- Tag: [SHOULD] guide says SHOULD for autocomplete; autocomplete on identity/address fields also supports WCAG 1.3.5 (AA) but the guide does not cite it.
- Pass: 5, 6, 7
- Related: autofill-payment-form, forms, autofill-sign-up-form


[[category: forms]]
### autofill-highlight-inputs | forms | Baseline: limited (`:autofill`: Chrome/Edge 110, Safari 15, Firefox only username/password fields)
- Legacy to flag: `input:-webkit-autofill { ... }` hacks, `transition: background-color 5000s`, or overriding autofill with `!important`/colour-only restyling; `outline:none` on autofilled fields.
- Modern rule: style `input:autofill` (matches until the user edits, even to an identical value). Add at least one non-colour cue, e.g. `box-shadow: inset 0 0 0 2px var(--ring)`. Prefer keeping the browser's background/text colour.
- Gotchas:
  - Never matches checkbox, radio, file, button, form-associated custom elements, contenteditable. Native control inside shadow DOM matches; style from inside or `::part(name):autofill`.
  - Do not remove focus outline; if outline is used for autofill style, `:autofill:focus-visible` must differ in more than colour (thickness/style/offset).
  - Do not change `border-width`/`padding` (state toggles, causes layout shift).
  - UA sets `background-color`, `background-image`, `color` with `!important`. Override recipe: inset `box-shadow` with `inset 0 0 0 100vmax <opaque bg>`, `-webkit-text-fill-color` for text, and `caret-color`. Fill must be opaque; UA text colour is `FieldText` (black/white by scheme) so keep fill legible via `light-dark()`; the rule REPLACES other `box-shadow` (repeat focus-ring shadows); `-webkit-text-fill-color` does not change `color`/`currentColor`.
  - Old Chrome/Safari only know `:-webkit-autofill`: wrap `input:is(:autofill, :-webkit-autofill)` so an unknown pseudo does not kill the rule. No JS fallback.
- Detect: (source) `:-webkit-autofill`, `-webkit-box-shadow: 0 0 0 1000px`, huge `transition-delay` on background. (DOM) computed `outline`/`box-shadow` on `input:autofill`.
- Tag: [CONSIDER] cosmetic; the non-colour-cue and keep-focus-ring rules are [SHOULD].
- Pass: 3, 6
- Related: brand-consistent-forms, forms


[[category: forms]]
### autofill-payment-form | forms | Baseline: widely (enterkeyhint 2021-11-02, email/tel/url types 2015, inputmode 2021-12-07)
- Legacy to flag: card number as `type=number` or four split boxes, CVC as `type=password`, no `autocomplete` on card fields, placeholders as labels/format hints, format hint below input, generic "Continue" submit.
- Modern rule: single `type=text inputmode=numeric autocomplete="cc-number"` (+ `cc-name`, `cc-exp`, `cc-csc`); `type=email`/`tel` for contact; labels via `for`; `<button>` submit; billing defaults to shipping with an edit link (or `details/summary`), `autocomplete="shipping address-line1"` / `"billing address-line1"` prefixes; `enterkeyhint` (`previous`/`next`/`done`/`search`) on inputs; `required`.
- Gotchas:
  - Do NOT use `type=number` (spinners, strips leading zeros). CSC: `type=text` + `inputmode=numeric`, NOT `type=password` (typos unseen, little protection).
  - Format hints go ABOVE the input, linked with `aria-describedby` ("MANDATORY"): keyboard/autofill popover hides hints below. Placeholder is never the label or the sole hint.
  - Allow spaces in card number; strip server-side. Pattern must allow 14 (or fewer) to 20+ digit cards; CSC is 3-4 digits.
  - Unicode `pattern="[\p{L} \-\.]+"` for cc-name.
  - Token is `address-line1` (no hyphen before the digit).
  - One input for card and phone numbers (also PIN, bank codes). Validate in real time AND before submit.
  - Reviewer note: example `maxlength="19" pattern="[\d ]{13,19}"` contradicts the guide's own 20+ digit advice.
- Detect: (DOM) `input[autocomplete^=cc-]` missing; `input[type=number]` near card/zip; `#cc-csc[type=password]`; multiple `maxlength=4/1` inputs in a card group. (source) hint element after the input; `placeholder="MM/YY"` with no hint.
- Tag: [SHOULD] guide-stated best practice; WCAG 1.3.5 applies to cc-name only.
- Pass: 2, 5, 6, 7
- Related: autofill-address-form, forms, sms-otp-form


[[category: forms]]
### autofill-sign-in-form | forms | Baseline: widely (types, inputmode); autocorrect "newly" (2026-09-11; Chrome/Edge 153, Firefox 136, Safari 14.1)
- Legacy to flag: sign-in as `div` + JS submit, "Submit"/"Continue" button, `autocomplete="off"` on credentials, paste blocked on password, double-entry fields, no show-password or forgot-password link, random generated ids/names, spell/auto-correct on username.
- Modern rule: its own `<form>` with a submit `<button>` labelled "Sign In"; email input `type=email autocomplete="username"` (+ `id/name=email`); password `type=password autocomplete="current-password"`; both `required`; `spellcheck="false"`; `enterkeyhint`; Show-password toggle and Forgot-password link; allow paste.
- Gotchas:
  - "MANDATORY: Use `autocomplete="current-password"`"; "MANDATORY: Add the `required` attribute to both email and password".
  - Browsers need a stable `name`/`id` (not regenerated per load/deploy) and a `<form>` with a submit button before they store credentials.
  - `autocorrect`/`autocapitalize` are always off for `type=email` but required (explicit) for non-email usernames.
  - Do not ask twice; do not disallow paste (NCSC: can reduce security).
  - Keep sign-in fields at top of the page so the mobile keyboard does not cover the button.
  - Use page headings + descriptive buttons per step; `enterkeyhint=next` between steps, `done` on last.
- Detect: (source) `autocomplete="off"` on `[type=password]`; `onpaste="return false"` / `paste` preventDefault; `confirm-password`/`email2` fields; `<div role=button>` submit; no `<form>`. (DOM) password input missing `current-password`; `id` matching `/[a-f0-9]{8,}|:r\d+:/`.
- Tag: [MUST] blocking paste/redundant entry hits WCAG 3.3.7/3.3.8 (A/AA); the guide itself frames it as security/UX. Rest [SHOULD].
- Pass: 2, 5, 6, 7
- Related: autofill-sign-up-form, forms, sms-otp-form


[[category: forms]]
### autofill-sign-up-form | forms | Baseline: widely (types, inputmode); autocorrect "newly" (2026-09-11)
- Legacy to flag: confirm-password/confirm-email fields, forced usernames, password rules shown only after failure, paste blocked, no federated login, `autocomplete="off"`, "Submit" button.
- Modern rule: own `<form>`; button "Create account"/"Sign up"; email `type=email autocomplete="username"`; password `type=password autocomplete="new-password"` with browser-suggested strong password; `required`; Show-password toggle; allow paste; offer third-party (federated) login; usernames only if truly needed.
- Gotchas:
  - "MANDATORY: For a sign-up form, use `autocomplete="new-password"`" (stops managers filling an existing password).
  - Strength rules via `pattern` with clear error messages.
  - Do not impose unreasonable username rules, let users change username; backend ID must not derive from personal data; use `autocomplete="username"` on usernames.
  - Same stable name/id + form + submit requirement as sign-in. `spellcheck=false` on identifier fields.
  - Same keyboard-obstruction advice: only email/phone, password, button at top of page.
  - Do not ask twice: confirm email via verification link, offer reset.
- Detect: (DOM) two `input[type=password]` in one form; `autocomplete="current-password"` on a sign-up; required `username` field. (source) no federated login buttons.
- Tag: [SHOULD] stated practice; redundant-entry overlaps WCAG 3.3.7 (A).
- Pass: 2, 5, 6
- Related: autofill-sign-in-form, validate-input-after-interaction, forms


[[category: forms]]
### brand-consistent-forms | forms | Baseline: limited (accent-color: Chrome/Edge 93, Firefox 92, Safari 26.2)
- Legacy to flag: rebuilt checkboxes/radios/range/progress (hidden input + styled span) only to recolour them; `-webkit-appearance:none` restyle for colour alone.
- Modern rule: `accent-color: var(--brand)` on `body`/`form`/control. Pair with `color-scheme: light dark`; lighten the brand in dark mode.
- Gotchas:
  - Only tints checkbox, radio, range, progress.
  - Do not trust automatic contrast: Safari (WebKit bug 244233) and Android Chrome (Chromium bug 343503163) can fail to invert the checkmark, leaving invisible controls; keep at least 3:1 base contrast with the background.
  - Guide says "you MUST implement a custom fallback" via `@supports not (accent-color: ...)`: visually-hidden input (canonical recipe, never `display:none`) + `span::before` box, `:focus-visible` outline on the pseudo box, `✓` via `::after`; range/progress via `::-webkit-*`/`::-moz-*` rules in separate blocks; optional JS sets `--progress` on `input` when `!CSS.supports('accent-color','auto')`.
  - Wrap label text in `<span>` for sibling selectors.
  - Reviewer note: fallback uses `#ccc` borders (low non-text contrast) and unscoped `label`/`input` rules.
- Detect: (source) custom `.checkbox`/`.radio` built on hidden inputs where `accent-color` would do; absence of `accent-color`. (DOM) computed `accent-color` is `auto` on branded pages.
- Tag: [CONSIDER] enhancement; the 3:1 contrast and focus visibility are WCAG 1.4.11/2.4.7 so [SHOULD] check.
- Pass: 3, 8
- Related: slider, switch, forms


[[category: forms]]
### branded-select-styling | forms | Baseline: limited (Customizable select: Chrome/Edge 135, Safari 27 Sep 2026, no Firefox)
- Legacy to flag: JS custom dropdown (Select2/Chosen-style, `div` listbox) built to match brand; heavy `-webkit-appearance:none` select + background-image arrow.
- Modern rule: `appearance: base-select` on `select` and `select::picker(select)`; optional `<button><selectedcontent></selectedcontent></button>`; style `::picker(select)`, `::picker-icon`, `option::checkmark`, option padding/hover. Picker is top layer: no `z-index` fights.
- Gotchas:
  - Do NOT use if you rely on the OS native picker (iOS wheel): base-select opts out of native mobile UI.
  - Text/background contrast must meet WCAG (guide quotes at least 3:1 with the background) because colours are ad hoc.
  - Sizing by longest option disappears: set width.
  - Keep `name`, `<label>`, `value`s. Non-supporting browsers strip tags inside `<option>` and may ignore `<button>`/`<selectedcontent>`; plain text must read well. `CSS.supports("appearance","base-select")` for detection only; no polyfill needed.
- Detect: (source) Select2/Choices/react-select imports; `select { appearance:none; background:url(arrow) }`; `<select>` replaced by `[role=combobox]`. (DOM) `getComputedStyle(select).appearance` and `::picker(select)` presence.
- Tag: [CONSIDER] progressive enhancement, not Baseline.
- Pass: 3, 7, 8
- Related: animated-select-picker, rich-media-picker, custom-select-picker-layouts


[[category: forms]]
### custom-select-picker-layouts | forms | Baseline: limited (Customizable select, as above)
- Legacy to flag: custom grid/swatch/emoji/variant pickers built from divs + JS roving tabindex where a select with grid-laid options would do.
- Modern rule: `appearance: base-select` on select and picker; lay the picker out with `select:open::picker(select) { display:grid; grid-template-columns: repeat(2,1fr); }`; options are flex/grid cards; selected state via `option:checked`; optional `::checkmark` restyle; rich selected value via `<button><selectedcontent>`.
- Gotchas:
  - "IMPORTANT: The `:open` is necessary." Styling `select::picker(select)` with `display` makes the picker visible while closed.
  - Selected state must use several cues (colour, border thickness, checkmark); at least one at 3:1 with the background. Focus indicator 3:1 too.
  - `::checkmark` behaves like a `::before` with `content:"✓" / ""`, placed first before author `::before`; hidden via `visibility:hidden` when unselected. Nudge optical centring with `padding-right`/`padding-left`, not logical padding props (glyph shape does not flip with writing mode).
  - `<selectedcontent>` without a wrapping `<button>` becomes just picker content.
  - Keyboard: native only does Up/Down; Left/Right need scripted `keydown` using `getBoundingClientRect()` (not parsing grid CSS). Roles (`menu`/`listbox`) cannot be overridden; `role="grid"` is not allowed in `::picker()`. Keep Up/Down sequential through ALL options (flow in columns or `<optgroup>`) so screen reader users reach every option; otherwise build a popover + anchor positioning + `role=grid` custom component.
  - Width constraint, `name`, `label`, `value` as other select guides.
- Detect: (DOM) swatch/emoji grids as `div[role=listbox|radiogroup]`; picker `display:grid` set on non-`:open` selector. (source) `select::picker(select){display:` without `:open`.
- Tag: [CONSIDER] enhancement; 3:1 selected/focus indicators [SHOULD] (WCAG 1.4.11 reading, guide-stated).
- Pass: 2, 4, 6
- Related: rich-media-picker, branded-select-styling, animated-select-picker


[[category: forms]]
### form-fields-automatically-fit-contents | forms | Baseline: newly (field-sizing, since 2026-06-16: Chrome/Edge 123, Firefox 152, Safari 26.2)
- Legacy to flag: JS autosize libs for textareas (`scrollHeight` resize on input), hidden-mirror-div hacks, `size`/`cols` recomputed by script.
- Modern rule: `field-sizing: content` on input/textarea/select, with `min-inline-size` + `max-inline-size` on inputs, `width` fixed + `min-block-size: 3lh` + `max-block-size: 10lh` on textareas, `max-inline-size` on selects.
- Gotchas:
  - Explicit `width`/`height` override `field-sizing: content`: reset `width: auto|fit-content` (and `height: auto` on textareas) if global CSS sets `width:100%`.
  - Grid/flex containers stretch children: use `align-self: start` / `justify-self: start`.
  - Without min size an empty input collapses and is unclickable; without max it grows unbounded.
  - Textarea: keep fixed width or it shrinks horizontally when a long placeholder is replaced.
  - Fallback is graceful (fixed size). Optional: `@supports not (field-sizing: content)` grid + `::after attr(data-replicated-value) " "` mirror and `CSS.supports` guard; guide says default fallback is recommended unless dynamic growth is critical.
  - Reviewer note: example selector `input` is too broad (hits checkbox/range); scope to text-like inputs.
- Detect: (source) `textarea.*scrollHeight`, `autosize` imports, `data-replicated-value`. (DOM) textarea with `overflow:hidden; resize:none` plus JS height inline style.
- Tag: [CONSIDER] progressive enhancement.
- Pass: 3, 7
- Related: forms


[[category: forms]]
### forms | forms | Baseline: mixed (discipline guide; points to :user-invalid, accent-color, enterkeyhint, autocomplete)
- Legacy to flag: div/span/a as form controls, nested forms, JS-only submission, placeholders as labels, `outline:none`, auto-submit on select change, split OTP/card/phone boxes, `type=number` for codes, blocked paste, `autocomplete=off` on auth fields, GET for sensitive data, inline `onclick`, disabled submit buttons to force validity.
- Modern rule (per section):
  - **Structure**: `<form>` with `action` and `method` (POST for sensitive/mutating; GET only idempotent); wrap search/filter forms in `<search>`; multiple forms get `aria-labelledby` to their heading; every control has `name`; `<button type="submit">` primary, `type="button"` on helper buttons; `<fieldset>` + first-child `<legend>` for groups (not for styling alone); actionable submit text ("Save changes").
  - **Don't**: nest forms; use GET for secrets; use generic elements as controls; `type=button` for primary submit; disable textarea resize without alternate layout; reorder visually away from DOM/Tab order; auto-submit on select/radio/checkbox change.
  - **Selection matrix**: 1 option = checkbox; 2-5 exclusive = radios; 6+ = `<select>`; 10+/dynamic = `<input list>`/`<datalist>`; multi = checkboxes.
  - **Labels/state**: `<label for>` always; label above text/textarea/select, inline after checkbox/radio; visible labels, format rules in label or persistent helper text, not placeholder alone; label-to-input gap smaller than group gap (Gestalt proximity); `aria-invalid="true"` on custom-invalid fields and clear it; `aria-describedby` for help/errors; `lang` on `<html>`; non-colour state cues; required shown visually AND via `required`; `aria-live` for dynamic errors; no `aria-label` where a visible label works or mismatching visible text.
  - **Autofill/hints**: `autocomplete`, `inputmode`, `enterkeyhint`; `autocorrect="off" autocapitalize="none" spellcheck="false"` on identifier fields (usernames, emails, URLs, codes, search); single-field card/phone; single `type=text inputmode=numeric autocomplete=one-time-code` + WebOTP for SMS OTP. No `type=number` for cards/ZIP/OTP; no multi-box auto-advance inputs (style one input; JS may set `--value-length`); no blocking paste/disabling autocomplete on auth.
  - **Validation**: native `required/minlength/maxlength/pattern`; style with `:user-invalid`, never raw `:invalid` alone; `setCustomValidity` with fix-it messages (clear on `input`); move focus to first invalid field or error summary on failed submit; do not disable submit to block validation (disable AFTER a valid submit to stop double-posts); no errors/live announcements per keystroke.
  - **Timing matrix**: `input` clears errors only; `blur`/`focusout` checks if edited; `submit` blocks and routes focus. Client validation is UX, server validation is security.
  - **Responsive/type**: single column; `font: inherit; font-size: max(1rem,1em)` (stay at least 16px to avoid iOS zoom); tap targets at least 48px (52px for `pointer: coarse`); padding/negative-margin trick to grow label hit area; `rem` + unitless `line-height`; logical properties for RTL.
  - **Styling**: `accent-color`; `appearance:none` for custom arrows; border contrast e.g. `#767676` on white; never remove `:focus-visible` without a high-contrast alternative; hide native inputs with the `.visually-hidden` clip-path recipe, NOT `display:none`.
  - **JS/AJAX**: check `KeyboardEvent.isComposing` before Enter-submits (see ime-safe-enter-submit); `preventDefault` on AJAX submit; announce results via `role=status`/`aria-live`; `aria-expanded` + `aria-controls` for reveals; keep server-side fallback.
  - **Identity/payments/security**: `new-password`/`current-password`; allow paste; password toggle is `<button type="button" aria-pressed>` with a visually-hidden warning; pay buttons state the amount ("Pay $100"); `cc-*` tokens; HTTPS; anti-CSRF tokens on mutations; sanitise before DOM injection (DOMPurify); spam protection via accessible CAPTCHA or honeypot hidden from AT (`tabindex="-1"` + `aria-hidden="true"`); no inline `onclick` (CSP); no GET for state changes.
  - **Address**: single name field; `street-address` in a `<textarea>` for international sites (else `address-line1/2`); postal code optional; "Same as shipping" checkbox and `shipping`/`billing` autocomplete scoping in `<fieldset>`; no rigid First/Last; no Latin-only.
  - **Testing**: multi-device, keyboard-only (Tab, Shift+Tab, Space, Enter, arrows), impairment emulation, completion analytics, discrete event tracking; Lighthouse alone is not enough; no sensitive data in event labels.
  - **Multi-page**: progress indicator (`aria-current="step"` or `<progress>`); back/forward without data loss; move focus to the new step heading (`tabindex=-1`) or first input; `enterkeyhint` previous/next; keep mobile keyboard from obscuring inputs/buttons (scroll-padding); inactive steps `hidden`/`display:none`/`inert`.
- Gotchas: see per-section "Don't" lists above. Reviewer notes in "Conflicts and doubts".
- Detect: (DOM) `div[onclick]`/`[role=button]` submit; `form form`; `input` with no label (`el.labels.length===0`); `input:not([name])`; `[type=password][autocomplete=off]`; inputs with `outline:none` and no `:focus-visible`; `input[maxlength="1"]` runs; `select[onchange*=submit]`; tap height under 48px; `font-size` under 16px on controls. (source) `onpaste`, `onclick=` attributes, GET forms with password, `:invalid` selectors, `disabled` toggled until valid.
- Tag: [MUST] for missing labels/focus indicator removal/keyboard breakage (WCAG 1.3.1, 2.4.7, 3.3.2, 4.1.2); other bullets [SHOULD].
- Pass: 2, 5, 6, 7
- Related: all other forms guides; ime-safe-enter-submit, sms-otp-form, required-field-feedback, validate-input-after-interaction, brand-consistent-forms


[[category: forms]]
### ime-safe-enter-submit | forms | Baseline: limited per guide data (isComposing: Chrome 56, Edge 79, Firefox 31; Safari listed unsupported)
- Legacy to flag: chat/search/rename/command-palette handlers that submit on `keydown` with `event.key === 'Enter'` (or migrated from `keyCode === 13`) without a composition check.
- Modern rule: in the Enter `keydown` handler call `event.preventDefault()` then `if (event.isComposing) return;` then `form.requestSubmit()`. Applies to any custom Enter handler, `<textarea>` and single-line `<input>` (drop the `!shiftKey` test for inputs).
- Gotchas:
  - Native implicit form submission needs no handling (browsers suppress it when IME consumes Enter).
  - `preventDefault` also stops the second implicit submission in an `<input>` inside a `<form>`.
  - Safari bug (WebKit 165004): `compositionend` runs before the confirming Enter `keydown`, so `isComposing` is already false. Fix 1 (recommended): also check `event.keyCode === 229` (safe because nested under the `key==='Enter'` gate); note legacy `keyCode===13` handlers were already IME-safe. Fix 2: record `compositionend` `event.timeStamp` (never `Date.now()`/`performance.now()`) and block if `Math.abs(keydown.timeStamp - last) < 50`.
  - `Cmd/Ctrl+Enter` shortcuts need no IME guard.
  - Keep an explicit `<button type="submit">`; label every input.
- Detect: (source) `addEventListener('keydown'` + `'Enter'` without `isComposing`/`229`; `keyCode === 13` migrated to `key`. (manual) test with a Japanese/Chinese/Korean IME.
- Tag: [SHOULD] correctness for CJK users; not a WCAG item.
- Pass: 4, 7
- Related: forms


[[category: forms]]
### required-field-feedback | forms | Baseline: widely (:user-valid/:user-invalid since 2023-11-02)
- Legacy to flag: red-on-load required fields via `:invalid`; `touched`/`dirty` class toggled by `onBlur` JS; colour-only error state; asterisk announced by screen readers; submit button disabled until valid.
- Modern rule: `required` + `input:user-invalid` (border + background shift) + a visible error element shown by `input:user-invalid + .error-msg`; JS bridge syncs `aria-invalid` and `aria-describedby`; keep submit enabled.
- Gotchas:
  - `:user-invalid` matches only after the user types-then-leaves empty, or after a submit attempt.
  - "MANDATORY: Include an icon or distinct non-color indicator alongside error text"; icon needs a text alternative (`role="img" aria-label="Error"`) or every message worded as an error, applied consistently.
  - "MANDATORY" JS: derive `aria-invalid="true"` from `:user-invalid`, NOT `checkValidity()` (already false when tabbing an untouched field). Start every field at `aria-invalid="false"` (Firefox/Safari expose empty required as invalid on load; Chromium does not expose it after interaction unless `aria-invalid=true`).
  - Put the error id in `aria-describedby` only while invalid (via `data-error="<id>"`): hidden text referenced by `aria-describedby` is still announced.
  - Announce via ONE polite `aria-live` region for the page, ~500ms delay, not per-message live regions (shown-not-changed regions are announced unreliably); after failed submit move focus to first invalid field instead.
  - Listeners: `blur` (capture), `input`, `change` (checkbox/radio), `invalid` (capture, does not bubble), `reset` (via `setTimeout`, UA clears state after the event). Leave a server-set `aria-invalid="true"` alone.
  - Asterisk: `<span aria-hidden="true">*</span>`, explain once ("Fields marked * are required"), since `required` already announces.
  - Fallback if `:user-invalid` unsupported: `:is(:user-invalid, .user-invalid-fallback)` (an unknown pseudo drops a plain selector list) + WeakMap-based JS using `validity.valid` (not `checkValidity()`, which fires `invalid`).
  - `.visually-hidden:where(:not(:focus-within,:active))` recipe for the live region.
- Detect: (source) `input:invalid` styling, `.touched`/`.dirty` classes, `disabled` on submit. (DOM) required inputs with no `aria-invalid` attribute; error `div`s with `aria-live` each; `aria-describedby` pointing at `display:none` error nodes on load.
- Tag: [MUST] colour-only errors are WCAG 1.4.1 (A) / 3.3.1 (A); guide labels these "MANDATORY". Fallback JS [CONSIDER].
- Pass: 2, 5, 6
- Related: validate-input-after-interaction, select-menu-interaction, forms


[[category: forms]]
### rich-media-picker | forms | Baseline: limited (Customizable select, as above)
- Legacy to flag: heavy JS rich dropdowns (avatar/icon/description rows) re-implemented with `role=listbox` divs.
- Modern rule: `appearance: base-select` on select and picker; `<button><selectedcontent></selectedcontent></button>` mirrors the chosen option (needed to show rich content in the trigger); put SVG/images/text blocks inside `<option>`; picker sized with `width: anchor-size(width)`; checked state via `option:checked`.
- Gotchas:
  - MUST opt both `select` and `::picker(select)` in, else normal rendering. Parser behaviour changes for select contents.
  - "MANDATORY": when open, selected option must be visibly identifiable (icon, contrasting outline different from focus/hover, or contrasting background); guide pairs bg + bold title and hides `::checkmark`.
  - Visible label required (WCAG 3.3.2); options need visible text, never image/colour only.
  - Fallback browsers flatten option to one string ("Frontend Developer React, Vue, CSS"): add visually-hidden text and full stops ("Frontend Developer. Responsibilities include: React, Vue, CSS").
  - "DON'T override the option's text, by applying an `aria-label`"; no interactive elements or semantics inside `<option>` (screen readers will not announce them).
  - Do not use `z-index` on the picker (top layer). Optionally hide `.option-desc` inside `selectedcontent`. Width/`name`/`label`/`value` as other select guides.
  - Decorative SVGs `aria-hidden="true"`.
- Detect: (DOM) `[role=listbox]` with `img`/`svg` rows used as a form input; `option` containing buttons/links. (source) `option` with `aria-label`; picker `z-index`.
- Tag: [CONSIDER] enhancement; the selected-state and visible-label points are [SHOULD] (labelled MANDATORY by guide; WCAG 3.3.2).
- Pass: 2, 6, 8
- Related: custom-select-picker-layouts, branded-select-styling, animated-select-picker


[[category: forms]]
### select-menu-interaction | forms | Baseline: widely (:user-valid/:user-invalid since 2023-11-02)
- Legacy to flag: required select showing error on load because the placeholder option has `value=""`; scripted `blur` handlers to toggle `.error` on selects.
- Modern rule: `<select required>` whose first option is `value="" disabled selected`; style `select:user-invalid` and reveal `.error-msg` by sibling selector; same aria-invalid/aria-describedby bridge as required-field-feedback.
- Gotchas:
  - Select counts as interacted if the value changes (even back to default) before blur, or on submit; some browsers also count open-then-close without choosing.
  - Mobile OS pickers fire blur differently: test on real devices.
  - Fallback `:is(:user-invalid, .user-invalid-fallback)` + same WeakMap JS; error text needs icon/non-colour cue; error id listed in `aria-describedby` only while invalid; single polite live region; focus first invalid on failed submit.
  - Script lives under "Other Considerations > Accessibility".
- Detect: (source) `select` + `onblur`/`.touched`; `select:invalid` styles. (DOM) required select with no `aria-invalid`.
- Tag: [SHOULD] guide-stated approach; colour-only error is WCAG 1.4.1.
- Pass: 2, 5, 6
- Related: required-field-feedback, validate-input-after-interaction


[[category: forms]]
### slider | forms | Baseline: mixed (accent-color limited; progress() newly 2026-09-01; typed attr() limited, Safari unsupported)
- Legacy to flag: slider rebuilt from `div`s + pointer handlers; `<input type=range>` with `::before/::after` hacks on pseudo-elements; one comma-joined `::-webkit-slider-thumb, ::-moz-range-thumb` rule.
- Modern rule: native labelled `<input type="range" min max step value>`. Simple recolour: `accent-color`. Full styling: `appearance:none; margin:0; border:0` + separate `::-webkit-slider-runnable-track`/`::-webkit-slider-thumb` and `::-moz-range-track`/`-progress`/`-thumb` blocks driven by custom properties (`--slider-track-size`, `--slider-thumb-size`, etc.).
- Gotchas:
  - `accent-color` is not a complete slider API; thumb/track/fill effect is UA-dependent.
  - Centre WebKit thumb with `margin-block-start: calc((track - thumb)/2)`; Firefox centres itself.
  - Fill in WebKit/Blink: no `-progress` pseudo, so JS sets `--control-value` on `input`; `--slider-progress: calc(progress(var(--control-value), var(--attr-min), var(--attr-max)) * 100%)`; if `progress()` unsupported use the `@supports not (opacity: progress(1,0,100))` calc; if typed `attr()` unsupported sync `--attr-min/--attr-max` from `slider.min/max` in JS.
  - RTL: `&:dir(rtl) { --slider-direction: to left }`.
  - Never combine vendor pseudo-selectors in one list (unknown pseudo drops the whole rule).
  - Contrast: track at least 3:1; visible `:focus-visible` outline (guide: 2px, 4px offset) at least 3:1 and not colour alone; keep a generous hit area (`block-size: 2.5rem`).
  - Formatted value/unit: expose in DOM text and update `aria-valuetext`. Tooltip following the thumb: CSS anchor positioning (guide `position-aware-tooltips`).
- Detect: (DOM) `[role=slider]` on a div; range inputs with `appearance:none` and `outline:none`; thumb < 24px. (source) `::-webkit-slider-thumb,` + `::-moz-range-thumb` in one selector list; `::before` on range.
- Tag: [SHOULD] use native range; focus-visible/3:1 are WCAG 2.4.7/1.4.11 so [MUST] if removed with no replacement.
- Pass: 3, 4, 6
- Related: brand-consistent-forms, switch


[[category: forms]]
### sms-otp-form | forms | Baseline: limited (WebOTP: Chrome/Edge 93, Safari 27 Sep 2026, no Firefox; Permissions-Policy otp-credentials: Chrome/Edge 108 only)
- Legacy to flag: six `maxlength=1` OTP boxes with auto-advance, `type=number`/`type=tel` OTP, copy-paste-from-SMS flows, WebOTP script that calls `form.submit()`, no origin-bound SMS format.
- Modern rule: one `<input type="text" inputmode="numeric" autocomplete="one-time-code" pattern="\d{6}" maxlength="6" required>` in a `<form method=POST>` with `<button type=submit>`; WebOTP via `navigator.credentials.get({otp:{transport:['sms']}, signal})` behind `'OTPCredential' in window`.
- Gotchas:
  - Do not use `type=number` (spinners, drops leading zeros, wheel changes) or `type=tel`. Do not split digits (breaks autofill, paste, screen readers); fake segmented look with `letter-spacing` + monospace on one input.
  - Hint ABOVE the input, linked with `aria-describedby`. Font-size at least 16px; `min-height:48px`.
  - SMS last line format: `@example.com #123456`; `@` first char of final line, host only (no scheme/port/path), exactly one space, human-readable code sentence first.
  - Needs Secure Context. Start listener when the OTP step is active; abort on submit, resend, and unmount via `AbortController`; on success set `input.value = otp.code` and `form.requestSubmit()`, NEVER `form.submit()` (skips submit handlers and validation). Ignore `AbortError`.
  - Cross-origin iframe (3DS): SMS line `@shop.example #123456 @bank.example`; parent header `Permissions-Policy: otp-credentials=(self "https://bank.example")`; `<iframe allow="otp-credentials" title="...">`.
  - Do not polyfill WebOTP. Fallback tiers: Safari `one-time-code` keyboard suggestion, then manual numeric entry.
  - SMS OTP is exposed to SIM swap/interception; prefer passkeys for primary auth (guide `passkeys`).
- Detect: (DOM) `input[maxlength="1"]` sequences in an OTP group; OTP input `type=number|tel`; missing `autocomplete=one-time-code`. (source) `form.submit()` in OTP code; `navigator.credentials.get` without `AbortController`.
- Tag: [SHOULD] stated practice; multi-box patterns hinder WCAG 3.3.7/2.1 usability but guide states no WCAG number.
- Pass: 2, 4, 6, 7
- Related: forms, autofill-sign-in-form


[[category: forms]]
### switch | forms | Baseline: limited (`<input type=checkbox switch>`: Safari 17.4 only; accent-color limited)
- Legacy to flag: `div role="switch"` toggles with JS, hidden-checkbox + CSS slider hacks, `button` toggles with manual `aria-checked`.
- Modern rule: `<input type="checkbox" switch>` with an associated `<label>` (wrapping or `for`/`id`); read `.checked` on `change`/`input` (not `.value`); colour with `accent-color`; keep native form submission.
- Gotchas:
  - Visible focus: `:focus-visible` outline at least 3:1 against adjacent colours (WCAG 1.4.11), guide example `outline: 3px`, `outline-offset: 4px`.
  - Not supported in Chrome, Edge, Firefox. Load `input-switch-polyfill` ONLY when `!('switch' in HTMLInputElement.prototype)` (adds `role="switch"`, `appearance:none`, syncs accent-color, drag support); never unconditionally.
  - Styling targets the input so it does not depend on label structure.
- Detect: (DOM) `[role=switch]` on non-input elements; `button[aria-checked]` toggles; checkbox with custom `appearance:none` track. (source) `input[type=checkbox][switch]` absent.
- Tag: [CONSIDER] feature is not Baseline; if a switch is built, labelled + keyboard + focus ring are [MUST] (WCAG 4.1.2, 2.4.7).
- Pass: 2, 6, 8
- Related: brand-consistent-forms, slider, forms (also guide `checkbox`, not in this list)


[[category: forms]]
### validate-input-after-interaction | forms | Baseline: widely (:user-valid/:user-invalid since 2023-11-02)
- Legacy to flag: `:invalid` styling that errors while typing "user@gm"; `keyup` validators; colour-only red borders; password rule lists that only turn red; hint text under the input.
- Modern rule: native attributes (`type=email`, `pattern`, `required`, `minlength`) + `input:user-invalid` for error, `:user-valid` for optional success, error text revealed via `input:user-invalid + .error-msg`.
- Gotchas:
  - "MANDATORY": place format hints and password rules ABOVE the input (autofill popovers/keyboards cover them).
  - Error text visible with icon (`role=img aria-label="Error"`) or every message worded as an error; say how to fix ("Enter an email address in the format you@example.com").
  - Error id added to `aria-describedby` AFTER any hint, only while invalid.
  - Password: lookahead `pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}"` + `minlength=8`; "MANDATORY" its own error text (red rules list alone does not say what is wrong); `.field:has(input:user-invalid) .rules-list` highlight; hide satisfied rules with `visibility:hidden` (NOT collapse: layout shift between mousedown/mouseup loses the submit click). Do NOT hide the rules entirely until valid.
  - `pattern` is a full match (implied `^...$`). `type=email` is permissive (`user@localserver` passes): add custom validation if stricter.
  - Failed submit auto-focuses first invalid field and counts as interaction.
  - Same aria-invalid/announcer script, `:is(:user-invalid, .user-invalid-fallback)` fallback, WeakMap JS fallback, `.visually-hidden` live region.
- Detect: (source) `:invalid` selectors, `keyup`/`input` validators that show errors. (DOM) `.hint` after `input`; password input with no `aria-describedby` rules; `[aria-live]` on every `.error-msg`.
- Tag: [MUST] non-colour error text (WCAG 1.4.1, 3.3.1); other bullets [SHOULD].
- Pass: 2, 5, 6
- Related: required-field-feedback, select-menu-interaction, autofill-sign-up-form, forms


[[category: html]]
### accessible-web-components | html | Baseline: ARIA attribute reflection widely (since 2023-10-24); `ariaLabelledByElements` newly (since 2025-04-04, Chrome/Edge 135, Firefox 136, Safari 16.4)
- Legacy to flag: ARIA `id` references across shadow boundaries (`aria-labelledby` pointing into or out of a shadow root); `role`/`aria-*` set as host attributes in the DOM; div-based custom controls; `delegatesFocus` combined with host role/state; roving focus without explicit targets.
- Modern rule: semantic markup inside the template first. Fill gaps by setting `internals.role` and `internals.ariaChecked` etc. via `attachInternals()`. Cross shadow boundaries with reflected element properties (`ariaLabelledByElements`, `ariaDescribedByElements`).
- Gotchas:
  - "MANDATORY: an `id` referenced by `aria-labelledby` ... resolves only within the referencing element's own tree"; cross-tree references are silently ignored.
  - Element-reference properties resolve outward only (shadow to light or ancestor tree, including slotted content), not inward. A host cannot be labeled by its own shadow content. Reference Target is the future direction, "not yet broadly available". Otherwise keep label and target in one tree or use `aria-label` text.
  - Host as the interactive control (e.g. switch): set `tabIndex = 0` in `connectedCallback` if absent (never in the constructor, it throws on `createElement`). Static non-interactive hosts (callout, card) get no `tabindex`.
  - `delegatesFocus: true` when the component wraps an inner focusable control, or on a form-associated element (label clicks forward focus). Do not combine with a host role/state, or focus skips the host's state.
  - Roving focus or newly revealed region: target `tabindex="-1"` plus `.focus()`.
  - Internals semantics act as defaults a consumer can override with light-DOM attributes. Fallback where internals ARIA is unavailable: `setAttribute('role', ...)`.
  - Example switch handles Space only (not Enter) on keydown.
- Detect: (source) `aria-labelledby=` on or inside hyphenated elements with `attachShadow`; `setAttribute('role'`; `delegatesFocus: true` plus `internals.role`; (DOM) reflected check via accessibility tree for hyphenated elements with no role/name.
- Tag: [MUST] the cross-shadow `id` reference rule (silent loss of name or relationship breaks WCAG 4.1.2 / 1.3.1 when it happens); the rest [SHOULD].
- Pass: 6, 2
- Related: custom-elements, shadow-dom, form-associated-custom-elements, web-components


[[category: html]]
### custom-elements | html | Baseline: widely for define/lifecycle (status line not in this guide); `connectedMoveCallback`/`Node.moveBefore()` newer, status not stated
- Legacy to flag: elements with `role`/`aria-*` attributes hard-coded on the host; hide-until-defined using `opacity:0` or `display:none` that never recovers; whole-`body` FOUC guard; `innerHTML` re-render of the shadow tree; synthetic reflected attributes used only for styling; shadowed globals.
- Modern rule: define with `customElements.define('kebab-name', Class)`; keep attribute and property in sync (strings in attributes, coerce); use `ElementInternals.states` plus `:state(name)` for runtime style-only state; expose meaning to AT through `ElementInternals` ARIA.
- Gotchas:
  - `connectedCallback` runs on every insertion; make setup idempotent. `connectedMoveCallback` fires instead of disconnect/connect on `moveBefore()`; define it when setup is expensive. Tear down in `disconnectedCallback` but allow re-insert.
  - `super()` first; the DOM may be incomplete in the constructor and even in `connectedCallback` (parser may yield before all children attach): use `slotchange` and `attributeChangedCallback`.
  - `observedAttributes` and hooks are snapshotted at `define()`; adding later is silently ignored. Observe only attributes that need a reaction.
  - Upgrade: elements may exist before `define()`; attributes and children may already be present.
  - FOUC guard: `my-el:not(:defined){visibility:hidden; opacity:0; animation: defined-fallback 0.2s 2s forwards}` with keyframes to `visible`/`1`. Must fail open (reveal after about 2s). `opacity:0` alone leaves focusables in the tab order (WCAG 2.4.7). Scope to specific elements or `:has(:not(:defined))`, not `body`.
  - Reflection: guard `oldVal !== newVal` against loops; boolean attribute is present/absent, never `"false"`; DOM-as-truth for a few simple attributes, JS field as truth for richer components.
  - Accessible state must update on every path (upgrade, attribute, setter, interaction) or shown and announced state diverge (WCAG 4.1.2). Update only changed nodes: replacing a focused node moves focus to `<body>` (2.4.3).
  - Custom states are invisible to AT: also set ARIA via `internals` (e.g. `ariaBusy`), show state in text not color alone (1.4.1), announce outcomes as status messages (4.1.3). Custom state is runtime-only (lost on reload, re-create, SSR); use an attribute when markup must set it.
  - Do not shadow global attributes (`style class id slot part title lang dir`, `role`, `ariaLabel`) with class fields. `disabled` is not global on non-form elements: implement ignoring activation and set `internals.ariaDisabled`. If `:host` sets `display`, add `:host([hidden]){display:none}`.
  - Names: `#private`, symbol keys, lowerCamelCase props, kebab-case tags. `#` fields are not inherited. A custom element has no role or keyboard behavior; purely decorative content gets `aria-hidden="true"`.
- Detect: (source) `observedAttributes` assigned after define, `innerHTML =` in `render`, `:not(:defined) { opacity: 0 }` or `display:none` with no timeout, `get role()`/`ariaLabel` fields, `:host {display:` without `[hidden]` rule; (DOM) hyphenated element with `tabindex` and no role.
- Tag: [SHOULD] guide states these as correct practice; a11y sub-items it ties to WCAG (2.4.7, 2.4.3, 4.1.2, 4.1.3, 1.4.1) are [MUST] when broken.
- Pass: 2, 4, 6
- Related: accessible-web-components, styling-web-components, form-associated-custom-elements, shadow-dom


[[category: html]]
### form-associated-custom-elements | html | Baseline: widely (since 2023-03-27; Chrome 77, Edge 79, Firefox 98, Safari 16.4)
- Legacy to flag: custom control that mirrors its value into a hidden `<input>` to submit.
- Modern rule: `static formAssociated = true`; `attachInternals()`; `internals.setFormValue(v)` (or a `FormData` for multi-value); `internals.setValidity(flags, message, anchor)`; implement `formResetCallback`, `formDisabledCallback(disabled)`, `formStateRestoreCallback(state)`.
- Gotchas:
  - `formAssociated` is "MANDATORY"; without it form APIs are unavailable.
  - `setValidity({})` clears. The anchor element receives focus on report. Validate in `connectedCallback` once attributes are present.
  - In `formDisabledCallback`, disable internal controls; do not set `disabled` on the host (it would stay stuck after a `<fieldset disabled>` toggles; host already matches `:disabled`).
  - `:user-valid`/`:user-invalid` are not consistently wired for form-associated elements across browsers; verify before relying.
  - Dispatch built-in `input` (per user change, `InputEvent`) and `change` (on commit, `Event`), not custom events.
  - Accessibility: set a role (e.g. `internals.role = 'group'`) and state when the element handles interaction or groups controls. Do not set an accessible name through `ElementInternals` unless the element has its own visible label; it would override an external `<label for>`.
  - Fallback where unsupported: feature-detect `'attachInternals' in HTMLElement.prototype && 'setFormValue' in ElementInternals.prototype`, then a visually hidden native `<input>` synced to the value (the one justified case).
  - Example uses `delegatesFocus: true` and `shadowRoot.querySelector('[tabindex]')` as anchor.
- Detect: (source) `<input type="hidden"` populated by a custom element's script; custom control with no `formAssociated`; (DOM) `form` containing hyphenated controls plus hidden inputs with matching names.
- Tag: [SHOULD] guide says do not fall back to hidden input; label/name override rule is a WCAG 4.1.2 / 3.3.2 concern if broken.
- Pass: 2, 5, 6
- Related: custom-elements, accessible-web-components, forms, shadow-dom


[[category: html]]
### html | html | Baseline: widely (guide states none per rule; individual features such as `closedby`, `details::details-content` and `<search>` carry no status in the guide)
Overview guide. Every distinct rule below.
- Legacy to flag: div/span buttons and headings, skipped heading levels, `role="search"` divs, `title` tooltips, positive `tabindex`, inline `onclick`, `autocomplete="off"` on personal fields, `loading="lazy"` on hero images, images without `width`/`height`, custom JS modal or accordion with no native element, hidden-by-`display:none` menus.
- Modern rule, semantics and validation:
  - `<!DOCTYPE html>`; `lang` on `<html>` and on foreign-language elements; `<meta name="viewport" content="width=device-width, initial-scale=1.0">`. Never disable zoom.
  - One `<h1>` per view (a modal dialog may have its own). No skipped heading levels.
  - Landmarks `<header> <nav> <main> <aside> <footer>`, at most one `banner`, `main`, `contentinfo`. `<search>` for search/filter, replacing `role="search"`.
  - `<button>` for actions (set `type="button"` inside forms), `<a>` strictly for navigation. Role must match behavior: button for same-view action, link for redirect.
  - Real lists (`ul ol dl`). All interactive elements have accessible names.
  - Decorative SVG gets `aria-hidden="true"`; decorative `<img>` gets `alt=""`. Informative SVGs (logos, charts, icon buttons) need a name and, for complex visuals, a text alternative.
  - No redundant boolean values (`disabled`, not `disabled="disabled"`). No ARIA roles on divs where a native element exists; do not override native semantics. No `role="presentation"`/`aria-hidden="true"` on focusable elements or their ancestors.
- Modern rule, grouping and attribution:
  - `<blockquote cite>`, `<figure>` + `<figcaption>` (first or last child) only for self-contained referenced units, not every image. `<cite>` is the title of a work, not the author. `<code>` inline; `<pre><code>` for blocks (never bare `<pre>`).
  - Scrollable `<pre>` needs `tabindex="0"`, `role="region"` and a name via `aria-labelledby` or `aria-label`.
- Modern rule, resources and performance:
  - `fetchpriority="high"` on the LCP element; `<link rel="preload" as="image">` plus `fetchpriority="high"` for CSS background LCP images. Do not overuse; demote with `fetchpriority="low"`.
  - `loading="lazy"` on off-screen images and iframes, never above the fold. `width` and `height` on every `<img>` (CLS). `srcset`/`sizes`; `<picture>` with a fallback `<img>` for art direction and format switching.
- Modern rule, overlays:
  - `<dialog>` + `showModal()` for modals (focus trap, backdrop, Esc). `closedby="any"` gives backdrop light-dismiss. `::backdrop` for styling. `<form method="dialog">` closes it and sets `returnValue`; the `close` event reads it. A visible close control is required for voice control users.
  - `popover` attribute and `popovertarget` for non-modal UI (menus, tooltips, toasts). Do not call `showModal()` on a `popover` element; `<dialog popover="auto">` is valid. Use `show()` only for non-modal. Fallback strategy lives in `declarative-dialog-popover-control` (not in my list).
  - Heuristic: dialog for interruptions needing action, popover for transient info, details for inline expansion.
- Modern rule, disclosure:
  - `<details>`/`<summary>`; `<summary>` is the first child. Exclusive accordion via same `name` on each `<details>`, wrapped in a `<section>` with `aria-label`/`aria-labelledby`. Style with `details[open]` and `details::details-content`.
  - Do not nest links or buttons in `<summary>`. Do not hide the marker (`list-style: none`) without another directional cue. Do not give state-indicator icons text alternatives (the summary conveys state). If a heading must be navigable, use `<h2><button aria-expanded aria-controls>` instead of a heading in `<summary>`.
  - Do not use `title` for tooltips (keyboard inaccessible).
- Modern rule, focus:
  - `inert` for hidden sections and the background of a custom modal; pair with a CSS dimming style. Natural DOM order for tabbing; no positive `tabindex` (use 0 or -1). No `flex-flow: row-reverse` or `order` that desyncs visual and DOM order.
  - Focused elements must not be obscured. Move focus to the start of content injected in response to a user action (not for live-region updates). Preserve or return focus when the focused element is removed. Do not use `focus({preventScroll:true})` without checking it.
- Modern rule, forms and APIs:
  - `form="id"` to attach inputs outside the form. `<datalist>` + `list` for light suggestions (unstylable, screen-reader quirks). Specific `autocomplete` tokens (`name`, `given-name`, `family-name`, `email`, `street-address`, `cc-number`, `address-level2`); `current-password` vs `new-password`; align `type`, `inputmode`, `autocomplete`.
  - No `autocomplete="off"` on credential, address, payment or contact fields (browsers ignore it).
- Modern rule, media:
  - `<video>` with `width`/`height`, `poster`, `<track kind="captions">`, native `controls`. Background video: `muted`, no `controls`, `role="none"` or `aria-hidden="true"`, but still give users playback control. No autoplay audio without a stop/pause/volume control (WCAG 1.4.2 A).
- Modern rule, dynamic style:
  - Pass JS state to CSS via custom properties on the `style` attribute. No inline styles for static design. No inline event handlers (`onclick`). Never convey state by color alone.
- Gotchas (non-obvious):
  - `[inert]` alone does not dim; guide adds the CSS. `<dialog>` is not "modal" without `showModal()`.
  - Background video omits `controls` so it is non-focusable; hiding a focusable element from the AT tree is a violation.
- Detect: (DOM) `div[onclick]`, `[role=button]:not(button)`, `[tabindex]:not([tabindex="0"]):not([tabindex="-1"])`, `img:not([width]):not([height])`, `img[loading=lazy]` in the first viewport, `[title]` on non-form controls, `input[autocomplete=off]`, heading level skips, multiple `main`; (source) `onclick=`, `<meta ... user-scalable=no|maximum-scale=1>`, `role="search"`; (screenshot) summary markers hidden with no cue; (manual) video autoplay audio.
- Tag: [MUST] for items the guide ties to WCAG A/AA: no zoom disabling, accessible names, no `aria-hidden` on focusables, no autoplay audio without control (1.4.2), color-only state, focus not obscured; [SHOULD] for the rest (native dialog/popover/details, fetchpriority, width/height, autocomplete tokens).
- Pass: 2, 4, 6, 7
- Related: accessible-web-components, forms, declarative-dialog-popover-control, motion

---

## web components


[[category: html]]
### prerendering-custom-elements | html | Baseline: widely (Declarative Shadow DOM, since 2024-02-20; Chrome 111, Firefox 123, Safari 16.4)
- Legacy to flag: components rendered only after JS (FOUC, empty tags until upgrade); client-side re-render that discards server markup on upgrade.
- Modern rule: SSR the shadow tree with `<template shadowrootmode="open">` as the first child of the host. On upgrade, reuse `this.shadowRoot` if it exists, otherwise `attachShadow`. Hydrate in place; do not re-render.
- Gotchas:
  - Constructor must not create a second root: `if (!this.shadowRoot) { attachShadow(...); append(template...) }`.
  - Attach listeners once against existing markup, not unguarded in `connectedCallback` (it re-runs on move).
  - Component CSS goes inside the `<template shadowrootmode>` (`<style>` or `<link>`), not a script-loaded sheet. Page-level `:not(:defined)` guards only for client-rendered instances that missed SSR; they live in the light-DOM stylesheet since `:host` does not apply from outside.
  - Use `open`, not `closed`, so tools can reach `shadowRoot`. Serialize with `getHTML({serializableShadowRoots:true})` and `serializable: true` on the root.
  - Fallback: engines without `shadowrootmode` leave the template inert. Detect `Object.hasOwn(HTMLTemplateElement.prototype, 'shadowRootMode')` and attach imperatively from the same markup.
- Detect: (source) `<template shadowrootmode`; custom element constructors calling `attachShadow` unconditionally; (DOM) `:not(:defined)` elements visible at first paint with no content (screenshot, no-JS load).
- Tag: [SHOULD] guide's stated approach for SSR/FOUC.
- Pass: 3, 7
- Related: custom-elements (`:defined` guard), shadow-dom, styling-web-components


[[category: html]]
### shadow-dom | html | Baseline: widely (guide gives no status line; `adoptedStyleSheets` limits noted)
- Legacy to flag: re-parsing `innerHTML` templates per instance; per-instance duplicated `<style>`; deep nested shadow roots and div soup; `closed` mode.
- Modern rule: `this.attachShadow({mode:'open', delegatesFocus:true})`; define one `<template>` at module scope and `template.content.cloneNode(true)` per instance; share a constructed `CSSStyleSheet` via `adoptedStyleSheets`.
- Gotchas:
  - "MANDATORY: deep-clone the template content" so each instance has its own nodes.
  - Slots: whitespace text nodes are assigned to the default slot, so it is rarely empty. Projected nodes keep Light DOM order, so `::slotted(*:first-child)` matches the first DOM child, not the first in that slot. `slotchange` (including initial assignment) is the reliable signal that light children arrived after upgrade.
  - Stylesheet options: `<style>` in template (encapsulated, works without JS, duplicated); `<link>` (cacheable, FOUC risk); `adoptedStyleSheets` (fastest at scale, needs JS, constructed sheets do not support `@import`).
  - Deep nesting and many shadow roots add style-resolution and layout cost. Prefer flat, semantic markup.
  - `delegatesFocus` forwards host focus to the first focusable child and routes `:focus` to the host.
- Detect: (source) `mode:\s*['"]closed`, `innerHTML` building shadow content in the constructor, `<style>` repeated per instance in a large list; (DOM) shadow depth greater than 2, empty default slot matched by whitespace.
- Tag: [SHOULD] performance and encapsulation guidance; open mode ties to audit tooling (see web-components).
- Pass: 2, 3
- Related: web-components, styling-web-components, prerendering-custom-elements, accessible-web-components


[[category: html]]
### styling-web-components | html | Baseline: Shadow parts widely (2020-07-28), cascade layers widely (2022-03-14), container queries widely (2023-02-14); `:host-context()` limited (Chrome/Edge only); `:state()` status not stated in guide
- Legacy to flag: `:host-context([theme=dark])`; consumers using `!important` or deep selectors to reach inside; reflected `data-*` attributes for internal style state; wrapped `<button>` rendering in system font; viewport media queries inside components.
- Modern rule: theme through inherited custom properties; expose a few high-level `part="..."` hooks and re-export with `exportparts="inner: outer"`; style state with `:host(:state(x))` and `tag:state(x)`; use `@container` for component responsiveness.
- Gotchas:
  - Avoid `:host-context()`: Firefox and Safari have declined; treat as Chromium-only.
  - Do not seed a public custom property on `:host` (only host-targeting rules could override it); rely on `var(--x, fallback)`. Or define a private alias `--_card-bg: var(--card-bg, white)` on `:host` and use the alias inside.
  - `::slotted()` matches only top-level assigned nodes, loses to any light-DOM rule, `!important` can override consumer styling (reserve for structural fixes).
  - Expose few, high-level parts, not every `<div>`. Choose custom properties for constrained design-system values and parts for unrestricted styling.
  - Wrapped native controls: `font: inherit` (and usually `color: inherit`) inside the shadow tree; `:host` styles do not reach the inner element; `display: contents` plus `all: inherit` is a tradeoff (`all: inherit` wipes UA defaults; `getBoundingClientRect()` and `getClientRects()` return zero so anchor positioning breaks).
  - `@layer` inside a shadow root is scoped to it; same-named page layers are independent.
  - Container queries: `:host {display:block; container-type:inline-size}`; size containment does not apply to `inline` or `contents`.
  - Custom states are read-only to the outside (consumers cannot forge them).
- Detect: (source) `:host-context`, `data-state`/`data-loading` synced from JS purely for CSS, `::slotted(...) !important`; (DOM) computed `font-family` of inner `button`/`input` differs from page; `getComputedStyle(host).display` is `inline` with container queries inside; `[part]` count high.
- Tag: [SHOULD] guide states `:host-context()` is a dead end and custom properties are the primary theming API; rest [CONSIDER].
- Pass: 3, 2
- Related: custom-elements (custom states), shadow-dom, web-components

---


[[category: html]]
### web-components | html | Baseline: n/a (orientation; custom elements, shadow DOM, templates are Baseline widely in sibling guides)
- Legacy to flag: custom `<my-button>` that reimplements focus, activation, ARIA; custom elements for things a styled `<button>`/`<details>` handles; a parallel component system inside a React/Vue/Svelte app; customized built-ins (`is="..."`).
- Modern rule: build a custom element only for encapsulated state, a scriptable API, or behavior a native element cannot express (a like toggle qualifies; a button that only changes color does not). Wrap the real `<button>` rather than re-implement it.
- Gotchas:
  - Decision order: existing framework component model first; static markup then plain HTML/CSS or server partials; SSG islands keep markup static and make only the interactive part an element; push a built-in element further before replacing it.
  - Cross-cutting MANDATORY: kebab-case tag with a hyphen; `super()` first; semantic elements inside shadow templates (a slot does not change the role of projected content); ARIA `id` references cannot cross a shadow boundary; shadow `mode: 'open'` (closed hides `shadowRoot` from scripts, tests and accessibility checkers).
  - Avoid customized built-ins: "Safari has permanently declined to ship them."
  - Routes to guides: custom-elements, shadow-dom, prerendering-custom-elements, styling-web-components, form-associated-custom-elements, accessible-web-components.
- Detect: (source) `extends HTMLButtonElement`, `is="`, `mode:\s*['"]closed`, `customElements.define` for a purely presentational element; (DOM) hyphenated tags with `role=button` and `tabindex` but no inner `<button>`.
- Tag: [SHOULD] guide states these as mandatory/cross-cutting; closed shadow root breaks audit tooling, not a WCAG fail.
- Pass: 2, 6, 7
- Related: custom-elements, shadow-dom, accessible-web-components, styling-web-components, form-associated-custom-elements, prerendering-custom-elements


[[category: js]]
### calculate-event-differentials | js | Baseline: Temporal limited (Chrome/Edge 144, Firefox 139, no Safari); `Intl.DurationFormat` newly (2025-03-04)
- Legacy to flag: `new Date() - start` millisecond math, `Math.floor(ms/86400000)`, hand-built "3d 4h" strings, `${d.years}y ${d.months}m` interpolation, trial or countdown logic that ignores DST and month length.
- Modern rule: `Temporal.Now.zonedDateTimeISO(tz)` with `.since(start, {largestUnit, smallestUnit})` / `.until(end, ...)`, then `duration.toLocaleString(locale, {style:'long'|'short'|'narrow'|'digital'})` (`Intl.DurationFormat`). `duration.toString()` is ISO 8601 for machines only (`<time datetime>`, APIs).
- Gotchas:
  - `ZonedDateTime` differences default to `largestUnit: 'hour'`. Pass `'day'|'month'|'year'` for a human breakdown, or you get `PT720H`.
  - Set `smallestUnit: 'minute'` to drop noise.
  - `Duration.compare(d1, d2, {relativeTo})` needs `relativeTo` (PlainDate or ZonedDateTime) when calendar units (years, months, weeks) or DST are involved. `round({largestUnit})` likewise.
  - Pass an explicit IANA zone when the event zone differs from the user's.
  - Combine date and time with `PlainDate.from(d).toPlainDateTime(t).toZonedDateTime(tz)` or `toZonedDateTime({timeZone, plainTime})`, not `` `${d}T${t}` ``.
  - `Temporal` objects are immutable. `.add/.subtract/.round/.with` return new ones.
  - Do not fall back to `Date`/`getTime()` arithmetic. Use `.sign < 0` for expired.
  - Render `HH:MM` for `<input type="time">` with `.toPlainTime().toString({smallestUnit:'minute'})`, not `.slice(0,5)`.
  - Polyfill: feature-detect `typeof Temporal === 'undefined'`, dynamically `import()` `temporal-polyfill` (~15 KB), assign `globalThis.Temporal = module.Temporal` yourself (import does not), optionally set `Date.prototype.toTemporalInstant`.
  - `'en-US'` in examples is only for deterministic output. Pass `undefined` to use the user's locale.
- Detect: (source) `86400000|1000 \* 60 \* 60`, `Math.floor\(.*\/ ?(1000|60)`, `getTime\(\) -`; template-literal durations like `` `${.*}d ${.*}h` ``. (screenshot) countdown or "x days left" text in English only or off by one across DST.
- Tag: [CONSIDER] limited support (no Safari) means it needs a polyfill; correctness benefit is real.
- Pass: 5, 7
- Related: capture-location-agnostic-data, coordinate-global-events, sort-high-precision-timestamps, support-global-calendar-systems, js.


[[category: js]]
### capture-location-agnostic-data | js | Baseline: Temporal limited (Chrome/Edge 144, Firefox 139, no Safari)
- Legacy to flag: storing a birthdate, card expiry or alarm as `new Date('1990-01-01')` (shows 1989-12-31 west of UTC); placeholder day for month-only data; `formatToParts()` to read y/m/d; `` new Date(`${d}T00:00:00Z`) ``.
- Modern rule: the narrowest Plain type: `PlainDate` (birthdate), `PlainTime` (daily alarm), `PlainDateTime` (floating local schedule), `PlainMonthDay` (annual events), `PlainYearMonth` (card expiry, billing period). Read `.year/.month/.day` directly. Compare with `.equals()` or `compare()`.
- Gotchas:
  - Give `calendar: 'iso8601'` explicitly when building `PlainMonthDay`/`PlainYearMonth` from objects, or when using non-ISO calendars.
  - Do arithmetic on a `PlainMonthDay` only after `.toPlainDate({year})`.
  - `PlainDate.add({months:1})` defaults to `overflow:'constrain'` (Jan 31 gives Feb 28/29). Use `{overflow:'reject'}` to throw `RangeError`.
  - Plain types are NOT for moments in time. Use `Instant` or `ZonedDateTime` for logs and cross-zone scheduling.
  - Date interop: `plainDate.toZonedDateTime('UTC').toInstant()` then `new Date(instant.epochMilliseconds)`. Document the zone choice. Reading back through a zone can drift the date.
  - Do not build `Date` from hand-made ISO strings.
  - Identify zones by IANA name, never a fixed offset such as "UTC-5".
  - Immutability makes the types safe in reactive UI state.
  - Same polyfill instructions as `calculate-event-differentials`.
- Detect: (source) `new Date\(['"`]\d{4}-\d{2}-\d{2}`, `toISOString\(\)\.(slice|split)`, `getTimezoneOffset`, `UTC[+-]\d`. (DOM) date field shows previous day in a western-timezone browser; card expiry stored with a day.
- Tag: [CONSIDER] limited support, but fixes a real date-shift bug.
- Pass: 5
- Related: calculate-event-differentials, coordinate-global-events, support-global-calendar-systems, js.


[[category: js]]
### coordinate-global-events | js | Baseline: Temporal limited (no Safari)
- Legacy to flag: scheduling a meeting with `new Date` plus manual UTC offsets; hand-padded hour/minute strings; ignoring DST gaps and overlaps.
- Modern rule: `Temporal.ZonedDateTime.from(str, {disambiguation})`, `.withTimeZone('Asia/Tokyo')`, display with `.toLocaleString('en-US', {hour:'numeric', minute:'2-digit'})`.
- Gotchas:
  - `disambiguation: 'reject'` throws `RangeError` on a skipped or repeated local time (e.g. 02:30 on 2025-03-09 in `America/New_York`). Use it to detect and warn.
  - `'compatible'` (default) resolves silently.
  - Not `PlainDateTime` for global events (no zone, no DST).
  - Temporal objects are immutable. `.withTimeZone()` returns a new one.
  - The guide's example builds the input with `` `${date}T${time}[${timeZone}]` `` (a template literal).
  - Same polyfill snippet.
- Detect: (source) `getTimezoneOffset`, hard-coded `-05:00`/`UTC-5` labels; manual `padStart(2,'0')` on hours. (screenshot) meeting time labelled with a fixed offset or no zone.
- Tag: [CONSIDER] limited support.
- Pass: 5
- Related: calculate-event-differentials (contradicts its template-literal ban), capture-location-agnostic-data.


[[category: js]]
### js | js | Baseline: not stated (platform builtins; no per-feature figures)
Overview guide, fuller entry.
- Legacy to flag: `JSON.parse(JSON.stringify(x))`, `_.cloneDeep`, `[...a].sort()`, `.reduce()` group-by buckets, `let resolve; new Promise(r => resolve = r)`, `AbortController` + `setTimeout`, `'Failed: ' + err.message` re-throws, manual `split('&')` query parsing, `String.fromCharCode(...bytes)`, `innerHTML = ''`, `document.createEvent()`.
- Modern rules and gotchas by topic:
  - `structuredClone(value)` instead of the JSON round trip.
    - Keeps cycles, shared refs, `Date`, `RegExp`, `Map`, `Set`, `ArrayBuffer`, typed arrays, `BigInt`, `Error`, `undefined`, `NaN`, `-0`, sparse holes. `{transfer:[buf]}` moves buffers.
    - Keep JSON when you rely on wire normalization: `Date` becomes an ISO string, `toJSON()`, `replacer`/`reviver`, dropped `undefined`/functions/symbols, `NaN` becoming `null`, broken aliasing.
    - Throws `DataCloneError` on functions, symbols, DOM nodes, `localStorage`, `dataset`, `getComputedStyle`, `Event`, `URLSearchParams`, `FormData`, `Headers`, `Promise`, `WeakMap`/`WeakSet` and any `Proxy` (Vue `reactive()`, MobX). `DOMRect` clones.
    - Class prototypes, methods, non-enumerables and `#private` are lost (same as JSON). Getters are evaluated once.
    - It is a host global, so it may be missing in bare Node `vm` contexts.
  - Copying array methods: `toSorted`, `toReversed`, `toSpliced`, `with` (negative index OK), `findLast`, `findLastIndex`.
    - `findLast*` pass the original forward index to the callback. Miss math `length-1-(-1)` differs from `-1`.
    - Strings, `Set`, `NodeList`, `Map.keys()` and generators have no `toSorted`. Convert first (`[...set].sort()`).
    - `Uint8Array.toSorted()` is numeric and returns a typed array. Plain arrays sort as UTF-16 strings by default. Typed arrays have no `toSpliced`.
    - Copying methods make sparse holes into `undefined`.
  - `Object.groupBy` / `Map.groupBy` replace `reduce` bucket builders.
    - `Object.groupBy` returns a null-prototype object (no `hasOwnProperty`, not `instanceof Object`). Read with `Object.hasOwn` or `?? []`.
    - `Map.groupBy` keeps non-string keys. `Object.groupBy` stringifies them.
    - Keep `reduce` when transforming elements, aggregating scalars or pre-seeding empty keys.
  - `Promise.withResolvers()` when resolve/reject are used outside the executor. Keep `new Promise` for self-contained work. Synchronous throws are not auto-rejected outside an executor, so wrap them in `try/catch` + `reject`.
  - `AbortSignal.timeout(ms)` and `AbortSignal.any([...])`.
    - Timeout reason is `TimeoutError`, not `AbortError`. Check both in `catch`.
    - `ms` is required (omitting it throws `TypeError`). Negative values throw too.
    - In Node the timer is unref'd.
    - Keep the manual controller + timer for sliding or idle timeouts or custom reasons.
  - `new Error(msg, {cause: err})`. Custom subclasses must forward `(message, options)` to `super`. Keep the interpolated message if callers assert on it. Do not set `.cause` afterwards, because that makes it enumerable. Do not leak raw `cause` chains (queries, paths, credentials) to clients.
  - `URLSearchParams` / `new URL(x, base).searchParams`.
    - `+` decodes to a space (encode a literal `+` as `%2B`).
    - `?debug` and `?debug=` both give `''`.
    - Duplicates: `get` returns the first, `Object.fromEntries` the last, `getAll` all.
    - `=` inside values is preserved. `%ZZ` stays literal, bad UTF-8 becomes U+FFFD. Bracket keys stay flat. Only one leading `?` is stripped.
    - Do not pass `location.hash` (strip `#`). For hash routes, take the part after `?`. Do not parse cookies with it (`;`-delimited).
    - Do not pass a full URL to `new URLSearchParams`.
  - `TextEncoder`/`TextDecoder` instead of `String.fromCharCode(...bytes)` (mojibake; stack overflow at about 65 KB).
    - Reuse one decoder with `{stream:true}` plus a final `decode()` flush.
    - `{fatal:true}` throws `TypeError`. `{ignoreBOM:true}` keeps the BOM.
    - `'latin1'` maps to `windows-1252`.
    - For `btoa()` raw binary strings keep chunked `String.fromCharCode` or `Buffer`. UTF-8 text through `btoa` throws `InvalidCharacterError`.
  - `el.replaceChildren(...)` instead of `innerHTML = ''` or removal loops.
    - It is atomic and a single `MutationObserver` record. It works under Trusted Types and removes text and comment nodes too.
    - Strings are inserted as text. `''` inserts an empty text node.
    - For `<template>` use `tpl.content.replaceChildren()`.
    - It returns `undefined` (no chained assignment). Do not pass a live `HTMLCollection` you need to keep.
  - `new Event` / `new CustomEvent` / `new MouseEvent` instead of `createEvent` / `initEvent`. State `bubbles`, `cancelable` and `composed` explicitly (all default `false`; `composed:true` crosses shadow DOM).
  - Hand-offs: Temporal guides; `sanitize-untrusted-html` for untrusted HTML strings (not in my list).
- Detect: (source) `JSON\.parse\(JSON\.stringify`, `_\.cloneDeep`, `\[\.\.\.\w+\]\.(sort|reverse)\(`, `\.slice\(\)\.(sort|reverse)`, `\.reduce\(.*\?\?= ?\[\]`, `new AbortController` near `setTimeout`, `innerHTML\s*=\s*['"]{2}`, `createEvent\(`, `initEvent`, `fromCharCode\.apply|fromCharCode\(\.\.\.`, `\.split\('&'\)`. (DOM/runtime) none.
- Tag: [CONSIDER] code hygiene. The one security-adjacent point is `innerHTML` under Trusted Types and not leaking `cause` chains; the guide states these as risks without calling them vulnerabilities.
- Pass: not a visual pass. Use 5 (timeouts, error messages), 7. Most items apply only when loupe reads source.
- Related: calculate-event-differentials, capture-location-agnostic-data, coordinate-global-events, sort-high-precision-timestamps, support-global-calendar-systems, sanitize-untrusted-html.


[[category: js]]
### sort-high-precision-timestamps | js | Baseline: Temporal limited (no Safari)
- Legacy to flag: `new Date(ts)` / `Date.parse()` on microsecond or nanosecond ISO strings in logs, audit timelines or traces. Equal-millisecond events collide and sort unstably.
- Modern rule: `Temporal.Instant.from(iso)`, sort with `Temporal.Instant.compare(a, b)`, intervals with `curr.since(prev)`, check equality with `a.equals(b)`, display with `gap.toLocaleString(locale, {style:'narrow'})`, serialize with `instant.toString()` (UTC, `Z`).
- Gotchas:
  - Browsers clamp `Temporal.Now.instant()` to ms/us resolution (Spectre mitigation). Parse the source's recorded timestamp. Use `performance.now()`/`performance.mark()` for local sub-ms measurement.
  - Do not collapse an interval to a `Number`: `total('nanoseconds')` exceeds `MAX_SAFE_INTEGER` for spans over about 104 days. Keep a `Duration`.
  - Compare with `equals()`, not `compare()===0` or string equality.
  - Show a wall-clock time with `instant.toZonedDateTimeISO(tz)`.
  - Same polyfill.
- Detect: (source) `new Date\(.*(ts|timestamp)`, `Date\.parse\(` in sort comparators; `.localeCompare` on timestamp strings. (screenshot) log rows out of order within the same millisecond.
- Tag: [CONSIDER] niche (log viewers, telemetry).
- Pass: 5
- Related: calculate-event-differentials, capture-location-agnostic-data, js.


[[category: js]]
### support-global-calendar-systems | js | Baseline: Temporal limited (no Safari)
- Legacy to flag: assuming 12 months and Gregorian-only date math; hand-rolled Hijri/Hebrew/Chinese conversions or heavy third-party libs; `month === 12` as year end; manual y/m/d string concatenation for display.
- Modern rule: `plainDate.withCalendar('hebrew'|'islamic-civil'|'japanese'|'chinese'|...)`; `targetDate.toLocaleString('en-u-ca-<id>', {day, month:'long', year, era:'long'})`.
- Gotchas:
  - "Mandatory": use `monthCode` (not numeric `month`) to identify months across years in leap-month calendars (Hebrew, Chinese).
  - Loop with `monthsInYear` and `daysInMonth`. Never use `date.month === 12` for the last month. Use `date.month === date.monthsInYear`.
  - `inLeapYear` can mean a whole extra month in lunisolar calendars.
  - Compare with `Temporal.PlainDate.compare()`, not manual fields.
  - Check `Intl.supportedValuesOf('calendar').includes(id)` before use, and fall back to ISO with a warning.
  - Include the era for era-based calendars (Japanese, Buddhist).
  - Some Islamic calendar variants depend on moon observation, but `Intl` uses calculated approximations. For critical religious or cultural dates, use domain experts or specialist libraries.
  - Same polyfill.
- Detect: (source) `getMonth\(\) === 11`, `month <= 12`, `toLocaleDateString\('en-US'` hard-coded for date display; date pickers with a fixed 12-month grid. (screenshot) a locale-specific product showing only Gregorian dates.
- Tag: [CONSIDER] relevant only to products that need non-Gregorian calendars.
- Pass: 5, 7
- Related: capture-location-agnostic-data, calculate-event-differentials, js.

---

[[category: visual-design]]
### adapt-scrollbar-to-contrast-preferences | visual-design | Baseline: newly (scrollbar-color, since 2025-12-12)
- Legacy to flag: scrollbar styled only for the default theme, low-contrast thumb/track with no high-contrast override; `::-webkit-scrollbar` styling as the only mechanism.
- Modern rule: keep thumb/track in custom properties (`--scrollbar-thumb`, `--scrollbar-track`), apply with `scrollbar-color: thumb track`, and override the variables inside `@media (prefers-contrast: more)` (e.g. solid black on white).
- Gotchas:
  - Default thumb still needs >=3:1 against track (WCAG 1.4.11) even without the media query.
  - Never animate or transition `scrollbar-color`: "A WebKit bug causes the scrollbar to flicker every time `scrollbar-color` changes."
  - Any computed `scrollbar-width` other than `auto`, or computed `scrollbar-color` other than `auto` (including inherited), disables `::-webkit-scrollbar` on that element.
  - Overlay scrollbars (macOS): track may stay transparent, so thumb needs contrast against both track and the container background.
  - Legacy fallback goes AFTER the base rule inside `@supports not (scrollbar-color: auto)`; reset `scrollbar-width: auto` there if `thin` was set; `::-webkit-scrollbar` needs explicit width/height (8px thin, 12px default) or colors do not render. Custom properties cascade to the webkit selectors, no duplication.
- Detect: (source) `scrollbar-color`/`::-webkit-scrollbar` without `prefers-contrast`; `transition` including `scrollbar-color` or `all` on a scroller; (DOM) computed `scrollbar-color` pair contrast <3:1.
- Tag: [SHOULD] guide gives it as the modern practice; the 3:1 thumb contrast is [MUST] (WCAG 1.4.11 stated by guide).
- Pass: 6, 3
- Related: customize-scrollbar-color-and-thickness, browser-ui-theming, dark-mode, color


[[category: visual-design]]
### apply-webgl-shaders | visual-design | Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026; no Firefox/Safari)
- Legacy to flag: WebGL scenes with a hand-built DOM overlay, raycasting for clicks, or text/buttons rasterized into a texture with no real DOM (inaccessible, unselectable).
- Modern rule: `<canvas content="drawable">` with children marked `drawable`; upload via `gl.texElementSubImage2D` in `canvas.onpaint`, texture pre-allocated by `texImage2D(..., null)`, sized from `canvas.captureElementImage(el)` (Math.ceil); sync with `canvas.updateElementGeometry(el, {canvasTransform})` using Viewport * MVP * Normalization DOMMatrix.
- Gotchas:
  - Feature test: `'content' in HTMLCanvasElement.prototype`.
  - `drawable` on every drawn element; a drawable captures its subtree except nested drawables.
  - `captureElementImage()` throws before first paint record: call `requestPaint()`, retry on next `paint`. Allocate level 0 only on first upload/size change (realloc clears); use mutable `texImage2D`, not `texStorage2D`; set `TEXTURE_MIN_FILTER` LINEAR.
  - Pass `{width,height}` to the copy; re-upload only when `event.changedElements` is non-empty; call `requestPaint()` in rAF loop.
  - Each `updateElementGeometry` moves element to top of hit-test order (`preserveHitTestOrder: true` to keep); `clearElementGeometry` removes; `canvasClip` limits hit area.
  - Geometry also drives accessibility bounds / focus rings.
  - Do not embed cross-origin content; do not create `ResizeObserver` inside `onpaint` (leak). Canvas size via ResizeObserver `device-pixel-content-box` with fallback `contentRect * devicePixelRatio`.
  - Fallback: put HTML over the canvas with CSS; polyfill `three-html-render` via unpinned jsDelivr script, call `installHtmlInCanvasPolyfill()`.
- Detect: (source) `<canvas>` with sibling absolutely-positioned HTML tracking a 3D mesh; `texImage2D` of html2canvas output; (DOM) canvas with `content` attr.
- Tag: [CONSIDER] limited availability, Chromium-only.
- Pass: 8, 6 (a11y of canvas UI), 7
- Related: expose-canvas-content-to-browser-features, export-html-media-from-canvas, interactive-content-in-3d-scenes


[[category: visual-design]]
### browser-ui-theming | visual-design | Baseline: mixed (per feature; guide gives none itself)
- Legacy to flag: custom-built select/checkbox/scrollbar/selection/validation UI where CSS hooks suffice; `<input type=button|submit|reset>`; `:invalid` styling that flags empty required fields on load; `resize: none` textareas; `user-select: none` on content.
- Modern rule (distinct rules):
  - Exhaust CSS hooks before re-creating native UI; re-creating loses accessible semantics, keyboard handling, IME and AT integration.
  - `::selection` for highlight colors; `accent-color` for brand on native controls; `color-scheme` for light/dark UA UI; `scrollbar-color` with thumb >=3:1 vs track.
  - Validity: `:user-invalid`/`:user-valid`, not `:invalid`/`:valid`; exclude range sliders: `input:not(input[type="range"]):user-valid`.
  - Text fields: style as normal text containers; `::placeholder`/`:placeholder-shown`; `field-sizing: content`; textarea `resize: vertical`.
  - Dropdown: `<select>` + `appearance: base-select` + `::picker(select)` (see branded-select-styling; comment says customizable listbox "currently buggy").
  - Inline choices: checkbox/radio inside `<label>`, style with `label:has(:checked)`; custom checkbox/radio/switch via `appearance: none` + `::before`/`::after`.
  - File input `::file-selector-button`; sliders `appearance: none` + `::-webkit-slider-thumb`/`::-moz-range-thumb` + `::-webkit-slider-runnable-track`/`::-moz-range-track`.
  - Use `<button>`, never input button types.
  - Contrast: 4.5:1 text, 3:1 large text (18pt / 14pt bold), 3:1 non-text adjacent colors.
- Gotchas: don't use `scrollbar-width` other than `auto` unless another way to scroll exists ("thumb target size will be too small for some users"). `user-select: none` only on chrome (drag handles, toolbars), never content (breaks copy, translation, AT "read from here"). `resize: none` only with an alternative (field-sizing: content or custom resize buttons).
- Detect: (source) `type="button|submit|reset"` on `<input>`; `:invalid` selectors; `resize: none`; `user-select: none` on body/p; `scrollbar-width: thin|none`; div-based fake selects/checkboxes with role handlers; (DOM) computed `user-select`.
- Tag: [SHOULD] stated preferred practice; losing native semantics is a WCAG risk but the guide does not cite a criterion.
- Pass: 6, 7, 2
- Related: dark-mode, customize-scrollbar-color-and-thickness, adapt-scrollbar-to-contrast-preferences, color


[[category: visual-design]]
### color | visual-design | Baseline: mixed (relative color syntax and color-mix named; no overall tag)
- Legacy to flag: color-only error/success/state cues; borderless low-contrast fields; no dark scheme; no forced-colors handling; lightness-tweaked tints via `oklch(from ...)`.
- Modern rule (distinct rules):
  - Never convey state by color alone (WCAG 1.4.1): add icon/text.
  - Contrast: 4.5:1 normal text; 3:1 large (>=24px, or >=18.66px bold) and icons (1.4.3, 1.4.11); 3:1 for UI component boundaries and active states (input borders, checkmarks, switch thumbs, custom focus indicators). Soft gradients or subtle inset/outset shadows can soften boundaries while still passing.
  - `@media (prefers-contrast: more)` only to reinforce low-contrast accents; it does not fix a failing default.
  - Honor `prefers-color-scheme: dark` plus `color-scheme`.
  - Forced Colors: UA overrides colors, removes `box-shadow`, `text-shadow`, gradients, maybe `border-image`; `url()` backgrounds unreliable. Provide `@media (forced-colors: active)` fallbacks with system colors (`CanvasText`, `LinkText`, `ButtonText`, `Highlight`, `GrayText`); use `outline`/`border` for borders and state.
  - `forced-color-adjust: none` only where color is the information (syntax highlighter, swatch); set BOTH text and background when you do.
  - Tints: check for a design token first; do NOT adjust lightness in oklch/oklab (no gamut mapping yet, unpredictable); `color-mix(in oklab, ...)` with white/black is safe but washes out; never `in oklch` with neutrals (Chromium bug 565837690: chroma <0.02 gets powerless hue = 0deg magenta-red); may combine, lightness adjustment <=30%.
- Detect: (DOM) computed contrast of text/borders/focus ring; (source) `color:red` + no icon in error styles, `oklch(from var(--x) 0.9 c h)` patterns, `in oklch` in `color-mix` with white/gray, absent `forced-colors` block when `box-shadow`/gradient carries a border; (screenshot) state shown by hue only.
- Tag: [MUST] for 1.4.1 / 1.4.3 / 1.4.11 (guide cites them); forced-colors and tint rules [SHOULD].
- Pass: 6, 3
- Related: dark-mode, contrast-color, visual-effects, adapt-scrollbar-to-contrast-preferences


[[category: visual-design]]
### complex-shapes | visual-design | Baseline: widely (masks, since 2023-12-07)
- Legacy to flag: PNG/SVG overlay images or stacked pseudo-elements faking brush-stroke/organic shapes; `clip-path` used where soft edges are wanted.
- Modern rule: `mask-image: url(shape.svg)` with `mask-size: cover; mask-repeat: no-repeat`, or `url(#id)` to an inline SVG `<mask>` with `maskContentUnits="objectBoundingBox"` (coordinates 0..1, scales with element).
- Gotchas:
  - Guide marks `-webkit-mask-*` duplicates as MANDATORY "for wider support in older browsers" (conflicts with teaser, see below).
  - Inline SVG `<mask>` is luminance by default (white reveals, black hides, gray partial); image-file masks are alpha. Override with `mask-type: alpha` (CSS or attribute).
  - `clip-path` is for geometric/vector shapes; mask allows semi-transparency.
  - Fallback: unmasked rectangle; keep content readable; optional `@supports (not (mask-image: url(x))) and (not (-webkit-mask-image: url(x)))` with `clip-path: inset(5% round 15px)`.
- Detect: (source) `mask-image`, `-webkit-mask-image`; (DOM) computed `mask-image`; (screenshot) organic edges built from image overlays.
- Tag: [CONSIDER] decorative technique.
- Pass: 3, 8
- Related: shaped-cutouts, visually-texture-content, teaser


[[category: visual-design]]
### contrast-color | visual-design | Baseline: newly (contrast-color(), since 2026-04-10; Chrome 147, Firefox 146, Safari 26)
- Legacy to flag: per-state hard-coded text colors on a dynamic/theme/user-chosen background; JS luminance computations; text-shadow/stroke hacks to rescue contrast.
- Modern rule: `color: contrast-color(var(--bg))` (resolves to black or white, targets >=4.5:1 AA) next to `background-color: var(--bg)`; reference the same theme variable so foreground follows the theme.
- Gotchas:
  - "DO NOT use `contrast-color()` for `background-color`": foreground only.
  - Do not hard-code a separate text color per interaction state when the background is dynamic.
  - Fallback required for non-supporting browsers. Known background: hard-code. Variable background: preferred is relative color syntax in `xyz-d65` (Baseline newly, 2024-09-16): `--y: max(0, sign(0.17913 - y)); color: color(from var(--color) xyz-d65 calc(var(--y)*0.9505) var(--y) calc(var(--y)*1.089))` (0.9505/1/1.089 is D65 white).
  - Other fallbacks, lower quality: `-webkit-text-stroke` (+ `paint-order: stroke fill` to keep letterforms), translucent `::before` overlay (needs separate text element, z-index), `text-shadow` ("can look dirty"), SVG feColorMatrix/feMorphology filter (needs separate span; inline the SVG in the document for Safari versions with WebKit bug 320118 that block external/data-URL filter refs).
- Detect: (source) repeated `color: #fff` on themed/badge classes with variable `--*-bg`; JS `getLuminance`/`isDark` helpers; (DOM) contrast ratio of text on theme-driven backgrounds.
- Tag: [SHOULD] preferred modern way to guarantee 1.4.3 on dynamic backgrounds; fallbacks must meet 1.4.3 [MUST] where the background is user-controlled.
- Pass: 6, 3
- Related: color, dark-mode, visual-effects


[[category: visual-design]]
### custom-text-decorations | visual-design | Baseline: mixed (skip-ink: all newly 2026-05-07; border-area limited; border-shape limited; inset/skip-spaces no data in guide)
- Legacy to flag: fake underlines via `border-bottom`, `background-image: linear-gradient` underline, or `::after` boxes; `href="javascript:void(0)"` links; hover underline animated by `width`/`background-size`.
- Modern rule (distinct rules):
  - Use `text-decoration: underline solid currentColor max(1px, 0.08em)` + `text-underline-offset: 0.2em`, wrapped in `:where()` so overrides win. Thickness ~0.06-0.1em body, 0.1-0.15em headings; offset 0.15-0.25em, more for dotted/wavy. Styles: solid links, dotted terms/abbr, wavy annotations/errors. Offset applies to underline only.
  - `text-decoration-skip-ink`: keep `auto` for Latin (do not declare); `all` for CJK/mixed; `none` for very thick/decorative.
  - `text-decoration-skip-spaces`: only declare for `none` (cover padding) or `all` (per-word); requires `white-space: pre` to matter.
  - `text-decoration-inset` (positive trims, negative extends; % of inline size) for hover reveal: `text-decoration-inset: 0 100%` -> `0 0` with transition, inside `@media (prefers-reduced-motion: no-preference)`, trigger `:is(:hover, :focus-visible)`.
  - Custom shape/draw-on: `::after` with `border-shape: shape(...)` and `clip-path: inset(-1em 100% -1em 0)` -> `inset(-1em 0 -1em 0)`, `pointer-events: none`, again only under no-preference motion.
  - Outline text: `border: ... solid transparent` + gradient `background ... border-box` + `background-clip: border-area`; `border-shape: polygon()` for tags/arrows; `corner-shape: bevel|scoop|notch|square|squircle|round` with `border-radius` for corners. `border-shape` replaces only the border, not the background.
  - Choose: text-decoration (default) > pseudo-element border-shape/clip-path (custom/draw-on) > border-area (gradient outline) > corner-shape > border-shape.
- Gotchas:
  - Underlined non-link text must not look like a link; real links use `<a href>` (middle-click, copy-link, SR), `target="_blank" rel="noopener"`.
  - `clip-path` also clips focus rings and `box-shadow`: do not rely on outline on the clipped element; style `:focus-visible` with color/background change.
  - border-area fallback: do not settle for plain solid border when gradient is the design. Opaque two-layer background (surface `padding-box` over gradient `border-box`) for flat backgrounds; masked `::before` (`mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude`) for transparent interiors; put `background-clip: border-area` only inside `@supports (background-clip: border-area)`.
  - border-shape fallback: `@supports not (border-shape: circle(50%))` with transparent border, `::before` and `clip-path: polygon(evenodd, outer..., inner inset by stroke)`; diagonal inner edges look slightly thinner. Rounded rectangle only acceptable if shape is purely decorative. Pseudo-element squiggle fallback: straight `border-block-end`, clip-path animation still works.
  - Missing `text-decoration-inset` degrades to a normal visible underline (no @supports needed); `corner-shape` unsupported falls back to rounded corners.
- Detect: (source) `border-bottom` on `a`, `background: linear-gradient(...) 0 100% / 0 2px` underline animations, `text-decoration: none` on content links, `javascript:void(0)`; (DOM) links with no computed `text-decoration-line` and no other cue; (screenshot) links distinguished only by color.
- Tag: [SHOULD] for native text-decoration over fakes; the rest [CONSIDER] (Chromium-only features).
- Pass: 3, 4, 6, 8
- Related: typography, visual-effects, shaped-cutouts, complex-shapes


[[category: visual-design]]
### customize-scrollbar-color-and-thickness | visual-design | Baseline: newly (scrollbar-width 2024-12-11; scrollbar-color 2025-12-12)
- Legacy to flag: `::-webkit-scrollbar` as the only styling (Chromium/Safari-only before 26.2), JS custom scrollbars.
- Modern rule: on the scrollable container, `scrollbar-color: thumb track` (variables `--scrollbar-thumb`/`--scrollbar-track`) and `scrollbar-width: auto | thin | none`.
- Gotchas:
  - Thumb >=3:1 vs track AND vs container background where the track may be transparent (macOS overlay) (WCAG 1.4.11).
  - `scrollbar-width: none` hides the scrollbar but keeps scrollability.
  - Same `@supports not (scrollbar-color: auto)` fallback block as adapt-scrollbar guide; reset `scrollbar-width: auto` inside it; webkit scrollbar needs explicit 12px/8px size.
  - Fallback optional ("progressive enhancement") unless target is Baseline Widely.
- Detect: (source) `::-webkit-scrollbar` without `scrollbar-color`; (DOM) computed `scrollbar-width`, `scrollbar-color`.
- Tag: [SHOULD] standard properties preferred; 3:1 thumb contrast [MUST] per guide's WCAG cite.
- Pass: 3, 6
- Related: adapt-scrollbar-to-contrast-preferences, browser-ui-theming, dark-mode


[[category: visual-design]]
### dark-mode | visual-design | Baseline: mixed (color-scheme widely 2022-02-03; light-dark() newly 2024-05-13; light-dark() images newly 2026-09-14; accent-color listed "limited")
- Legacy to flag: dark mode via only a JS class flip or per-component media queries; no `color-scheme` (white scrollbars/form controls/canvas flash in dark); duplicated dark stylesheets; `prefers-color-scheme` read in JS without a `change` handler.
- Modern rule (distinct rules):
  - `<meta name="color-scheme" content="light dark">` in `<head>` (reduces FOUC; may not eliminate flashes) AND `color-scheme: light dark` on `:root`/`html` (not only `body`, or viewport scrollbar and canvas stay light).
  - Tokens: keep raw light/dark values in custom properties, then `--x: light-dark(var(--x-light), var(--x-dark))`.
  - `accent-color: light-dark(...)` on `html`; `scrollbar-color` with `light-dark()`; style `::placeholder`, `::spelling-error`, `::grammar-error`, `::selection`, `::search-text`, `::target-text`, `::file-selector-button` with `light-dark()`.
  - Images: `light-dark()` accepts images; both args must be the same type; wrap a color in `image(<color>)`.
  - JS: any `matchMedia("(prefers-color-scheme: dark)").matches` MUST also handle its `change` event.
  - Optional: tune pairs to surrounding chrome (dimmer light theme under OS dark); system colors (`canvas`, `canvastext`, `accentcolor`) mostly too limited; toggle is rarely needed (see dark-mode-toggle); per-component `color-scheme` (see component-specific-light-dark-theme).
- Gotchas:
  - Do not reimplement native controls before using these hooks.
  - Safari's accent-color indicators (checkmark/dot) keep white (light) or black (dark) and adjust the accent behind it: test important combos in both schemes in Safari; Chromium/Firefox pick a contrasting indicator.
  - Do not animate `scrollbar-color` (WebKit flicker bug); computed `scrollbar-width`/`scrollbar-color` non-auto disables `::-webkit-scrollbar`; overlay thumb contrast.
  - Iframes: Chrome/Firefox propagate `color-scheme` to the embedded page's `prefers-color-scheme`; Safari does not (resolves to system). Pass the theme via URL param or `postMessage`, set class/`color-scheme` on the iframe's `<html>`.
  - Fallback without `light-dark()`: custom properties on `:root` plus `@media (prefers-color-scheme: dark)` nested in `:root` (marked MANDATORY), optional `@supports (color: light-dark(white, black))`; media queries on `:root`, not per component. An element that sets its own `color-scheme` (e.g. `pre, code {color-scheme: dark}`) must re-declare inherited color properties like `accent-color`.
  - Image fallback via `image-set()` switch: `--light-type: ;` and `--dark-type: type("image/do-not-use");` flipped in the media query, `image-set(url(a) var(--light-type), url(b) var(--dark-type))`, then `@supports (background-image: light-dark(url("a"), url("b")))`. Never `type("")` for the active option (drops every option). The switch does NOT follow subtree `color-scheme` or a manual toggle: flip both vars yourself. Alt: one `--hero-image` property per image. `image()` unsupported anywhere: use `linear-gradient(blue 0 100%)`.
  - Without `color-scheme` support browsers ignore it (light UI).
- Detect: (DOM) computed `color-scheme` on `html` = `normal`; (source) no `color-scheme`/meta; `body {color-scheme}` only; `prefers-color-scheme` repeated per component; `matchMedia(...prefers-color-scheme` with no `addEventListener('change'`; (screenshot) dark page with light scrollbars/inputs.
- Tag: [SHOULD] guide marks `color-scheme` meta + root property MANDATORY; matchMedia change handler stated MUST (functional, not WCAG).
- Pass: 7, 3, 2
- Related: color, browser-ui-theming, customize-scrollbar-color-and-thickness, adapt-scrollbar-to-contrast-preferences, contrast-color, dark-mode-toggle, component-specific-light-dark-theme (out of list)


[[category: visual-design]]
### equal-width-text-lines | visual-design | Baseline: limited (text-fit: Chrome/Edge 150 Jun 2026 only; text-box limited; text-wrap: balance newly 2024-05-13)
- Legacy to flag: poster headings hand-sized per line with fixed `font-size`s or `vw`, JS fitters (fitty, per-line scaling scripts), SVG `textLength` tricks.
- Modern rule: each forced line a `<span style="display:block; white-space:nowrap">`; heading gets `text-fit: grow per-line-all 300%` with base `font-size` as the minimum.
- Gotchas:
  - Use `per-line-all`, not `per-line` (skips last/forced-break lines, scales nothing with one block per line). `grow` cannot combine with `shrink`; prefer grow + minimum size. Always cap with a percentage.
  - Container needs definite inline size; `text-fit` does nothing on `fit-content`/`max-content` widths or content-sized flex/grid items.
  - Computed `font-size` is unchanged, so `em` spacing does not scale.
  - Spacing: all forced lines -> `text-box: trim-both cap alphabetic` per line + flex/grid `gap`; any free lines -> no `text-box` (trims only first/last), let `line-height` (<=1) govern. Use `text-wrap: balance|pretty` on free lines.
  - Design: needs big size variance between lines; works best uppercase for Western scripts; grown text looks bolder and cannot be compensated.
  - Fallback `@supports not (text-fit: grow)`: `width: fit-content; font-size: min(var(--text-fit-scale, 1) * 1em, 300%)` plus JS under `if (!CSS.supports('text-fit','grow per-line-all'))`: remove old scale, read all widths then write (MANDATORY batching to avoid reflow per line), ResizeObserver on lockup. Free lines have no faithful fallback: use `clamp(2rem, 1rem + 5cqi, 5rem)`; else load fitty conditionally.
- Detect: (source) JS font-fit libraries, `font-size: Nvw` per line; (screenshot) poster lockup heading; (DOM) `text-fit` computed.
- Tag: [CONSIDER] Chromium-only enhancement.
- Pass: 3, 8
- Related: precise-text-alignment, improve-text-layout-and-legibility, typography


[[category: visual-design]]
### export-html-media-from-canvas | visual-design | Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026 only)
- Legacy to flag: html2canvas / dom-to-image / snapdom-style DOM-to-canvas reimplementation for PNG/video export; slow, misses modern CSS.
- Modern rule: `<canvas content="drawable">` with `drawable` children; in `canvas.onpaint`, 2D: `ctx.reset(); ctx.drawElementImage(el, x, y)`; WebGL: `texElementSubImage2D`; WebGPU: `device.queue.drawElementImageToTexture({source}, {texture, size})`; then `toDataURL()`/`toBlob()`/`captureStream()`.
- Gotchas:
  - Same WebGL rules as apply-webgl-shaders (feature test, `captureElementImage` sizing, no realloc unless resize, LINEAR min filter, ResizeObserver outside `onpaint`).
  - WebGPU: texture usage `COPY_DST | RENDER_ATTACHMENT` (+ `TEXTURE_BINDING` to sample); wrong usage = validation error, not exception; pass `size` (without it larger elements are clipped, with it they are scaled); textures cannot resize, recreate and rebuild bind groups.
  - 2D `drawElementImage` draws the element's last snapshot from the border box before CSS transforms and auto-syncs hit-test bounds/focus rings (no `style.transform` needed); `preserveElementGeometry: true` + `updateElementGeometry` to manage manually (e.g. drawing the same element twice). Canvas only hit-tests elements drawn with `drawElementImage` or registered via `updateElementGeometry`.
  - No cross-origin content.
  - Fallbacks: html2canvas/dom-to-image/snapdom; `rrweb` for frame-by-frame interaction capture; or show an "export unsupported" warning.
- Detect: (source) `html2canvas`, `dom-to-image`, `toPng(` imports; (DOM) none.
- Tag: [CONSIDER] limited availability.
- Pass: 8 (rarely), 7
- Related: apply-webgl-shaders, expose-canvas-content-to-browser-features, interactive-content-in-3d-scenes


[[category: visual-design]]
### expose-canvas-content-to-browser-features | visual-design | Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026 only)
- Legacy to flag: text/UI drawn into `<canvas>` with `fillText` or raster images (invisible to screen readers, find-in-page, translation, indexing, print, selection); canvas UI duplicated by a hidden ARIA mirror.
- Modern rule: `<canvas content="drawable">` containing real DOM marked `drawable`; draw with `ctx.drawElementImage()` (2D), `texElementSubImage2D` (WebGL), `drawElementImageToTexture` (WebGPU); sync geometry (automatic in 2D, `updateElementGeometry` in 3D).
- Gotchas:
  - A `drawable` element whose geometry is not updated is still in the accessibility tree, but "without geometry information".
  - Same texture-allocation / `requestPaint` / `changedElements` / ResizeObserver rules as apply-webgl-shaders; WebGPU textures cannot resize.
  - Browser features (find, translate, a11y) work because descendants stay in the DOM.
  - Fallback: overlay real HTML above canvas with CSS; polyfill `three-html-render` (unpinned CDN script).
- Detect: (DOM) `<canvas>` with no child content and no `aria-label`/fallback content; (source) `fillText`/`strokeText` for UI copy.
- Tag: [CONSIDER] for the API (limited availability); the underlying principle (canvas text must be exposed to AT) is [MUST] under WCAG but the guide does not cite one.
- Pass: 6, 8
- Related: apply-webgl-shaders, export-html-media-from-canvas, interactive-content-in-3d-scenes


[[category: visual-design]]
### improve-text-layout-and-legibility | visual-design | Baseline: mixed (balance newly 2024-05-13; pretty limited: no Firefox)
- Legacy to flag: orphan/widow words and ragged headings fixed with `<br>`, `&nbsp;`, manual width tweaks, or JS balancers (Balance-Text).
- Modern rule: `text-wrap: balance` on short multi-line blocks (`h1`-`h6`, subheads, pull quotes, table headers); `text-wrap: pretty` on `p`, `blockquote`, `li` and long text.
- Gotchas:
  - Balance line limit: ~6 lines in Chromium, ~10 in Firefox, then reverts to normal wrap. Never apply globally (`*`); binary-search cost is high.
  - Balance does not shrink the container: leaves empty space at the end. Avoid on elements with visible boxes (border/background).
  - Pretty: extra cost (checks last ~4 lines in Chromium; other engines may check whole paragraph); benefits show at >=3 lines; "MANDATORY" avoid global application on very text-heavy pages.
  - Both degrade to normal wrapping; JS libraries are slow, last resort.
- Detect: (source) `<br>` inside headings/paragraphs, `&nbsp;` before last word, `text-wrap` absent on `h1-h6`; (DOM) computed `text-wrap-style` = `wrap` on headings; (screenshot) one-word last lines.
- Tag: [CONSIDER] progressive enhancement.
- Pass: 3, 5
- Related: typography, equal-width-text-lines


[[category: visual-design]]
### interactive-content-in-3d-scenes | visual-design | Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026 only)
- Legacy to flag: Three.js/WebGL scenes using CSS3DRenderer-style DOM overlays, raycasting + custom event plumbing for clickable in-scene UI.
- Modern rule: WebGL/WebGPU as in apply-webgl-shaders; Three.js: `material.map = new THREE.HTMLTexture(element)`, then `InteractionManager` (`three/addons/interaction/InteractionManager.js`): `interactions.connect(renderer, camera); interactions.add(mesh)`, and call `interactions.update()` in the animation loop BEFORE `renderer.render`.
- Gotchas:
  - Feature test `'content' in HTMLCanvasElement.prototype`; THREE.HTMLTexture adds the element to the renderer's canvas and sets the required attributes.
  - Same WebGL/WebGPU allocation, `requestPaint`, `changedElements`, geometry (`canvasTransform`, `preserveHitTestOrder`, `clearElementGeometry`), ResizeObserver rules; no cross-origin content; ResizeObserver not inside `onpaint`.
  - Fallback: overlay HTML with CSS; polyfill `three-html-render`.
- Detect: (source) `CSS3DRenderer`, manual `Raycaster` driving button clicks; (DOM) canvas with `content` attr.
- Tag: [CONSIDER] limited availability.
- Pass: 8, 6
- Related: apply-webgl-shaders, expose-canvas-content-to-browser-features, export-html-media-from-canvas


[[category: visual-design]]
### precise-text-alignment | visual-design | Baseline: limited (text-box: Chrome/Edge 133, Safari 18.2; no Firefox)
- Legacy to flag: magic-number negative margins/padding nudges so text appears vertically centered with icons, in badges/buttons, or flush with an image top; asymmetric padding to compensate font leading.
- Modern rule: `text-box: trim-both cap alphabetic` (shorthand of `text-box-trim` + `text-box-edge`) on the text element; `trim-start cap alphabetic` for flush top alignment.
- Gotchas:
  - `text-box` does NOT inherit: apply it on the text element itself (e.g. `.button-text`), not the flex container.
  - Always give both edges even when trimming one (`trim-start cap alphabetic`); default `text` edge excepted.
  - Trims only first and last line; `line-height` still spaces inner lines.
  - Not for long-form body text; only headings, buttons, UI labels; do not apply everywhere.
  - Some fonts want `ex` instead of `cap`.
  - Unsupported browsers just show default leading; no fallback code.
- Detect: (source) `margin-top: -Npx`/`padding-top` nudges on labels near icons; (screenshot) text visually off-center vs icon; (DOM) computed `text-box-trim`.
- Tag: [CONSIDER] progressive enhancement.
- Pass: 3
- Related: equal-width-text-lines, typography


[[category: visual-design]]
### shaped-cutouts | visual-design | Baseline: widely (masks, since 2023-12-07)
- Legacy to flag: notched/shaped cards built with absolutely-positioned background-colored circles or images that fake cutouts (breaks on non-flat backgrounds), `clip-path` on a text-bearing card that crops text.
- Modern rule: choose by content. Images/icons/decoration: apply SVG `<mask>` directly (`mask-image: url(#id)`, `maskContentUnits="objectBoundingBox"`). Cards with text: leave the text container unmasked and mask an adjacent empty decorative element with the same background color; shared `filter: drop-shadow()` on the parent. Simple geometry: `mask-image: radial-gradient(circle at 50% 0%, transparent 20px, black 21px)`.
- Gotchas:
  - Direct masking and pure gradients "can crop text"; give extra padding to clear the cut.
  - Inline SVG for masks: `width="0" height="0"`, `aria-hidden="true"`, `position:absolute`.
  - Extend cutout path past the edge (x=1.1) to avoid subpixel seam lines.
  - Luminance default for inline SVG masks; `mask-type: alpha` to use transparency.
  - Guide uses `-webkit-mask-image` duplicates; fallback is an unmasked rectangle with identical background so it still looks clean.
- Detect: (source) `mask-image`/`-webkit-mask-image` on a container with text; (screenshot) clipped text near notches.
- Tag: [CONSIDER] decorative technique; text-safety rule [SHOULD].
- Pass: 3, 8
- Related: complex-shapes, visually-texture-content, teaser


[[category: visual-design]]
### teaser | visual-design | Baseline: widely (masks 2023-12-07, lh unit 2023-11-21); newly (backdrop-filter 2024-09-16)
- Legacy to flag: semi-transparent white gradient overlay over truncated/paywalled text ("read more" fades); overlay hacks that assume a flat background; `-webkit-mask-image` duplicates.
- Modern rule: `mask-image: linear-gradient(to top, transparent, black 3lh)` sized in `lh`, not percent. Optional blur: wrapper with `::after` carrying `backdrop-filter: blur(var(--blur))` and its own `mask-image`.
- Gotchas:
  - Masks/blur only change paint: content remains in DOM, a11y tree, find-in-page, copy/paste. Do not leave links/controls in the faded part (still focusable); put the CTA after the masked element. (Also means paywalled text is not actually protected.)
  - Only for content truncated at source; for scroll hints use scrollability-affordance-hints; single-line overflow uses single-line-overflow; plain ellipsis uses `line-clamp`.
  - CSS-truncated excerpt: `max-block-size` + `overflow: clip` (not scroll container). Vertical writing modes: gradient to `left` (`vertical-rl`) / `right` (`vertical-lr`), via a direction variable.
  - Blur (MANDATORY rules): pseudo-element goes on a PARENT of the faded element (`backdrop-filter` inside a masked element does not blur its text); bleed past text on inline sides and end by >= blur radius (snippet uses 2x) or blurred text is cut in a straight line; fade must start before blur (9lh fade, 5lh blur); small radius (ghost of sharp text otherwise). Progressive blur: 4-6 stacked overlays with growing `backdrop-filter: blur()` and overlapping mask bands; no SVG `backdrop-filter: url()` (no blur in Safari/Firefox).
  - "No fallback is needed. DO NOT add `-webkit-mask-image` declarations."
- Detect: (source) `linear-gradient(transparent, #fff)` overlay `::after` on article/paywall; (DOM) focusable elements inside the faded region; (screenshot) fade over text.
- Tag: [SHOULD] mask over overlay; a11y note on focusable faded controls is [MUST]-adjacent (WCAG 2.4.7/1.4.x not cited by guide, so SHOULD).
- Pass: 3, 6, 5
- Related: complex-shapes, shaped-cutouts, visually-texture-content (prefix conflict), scrollability-affordance-hints, single-line-overflow (out of list)


[[category: visual-design]]
### typography | visual-design | Baseline: mixed (text-wrap balance newly; pretty limited)
- Legacy to flag: `px` font sizes, fixed heights on text containers, `vw`-only fluid type, full-width justified body, long measure, all-caps emphasis, pixel line-heights.
- Modern rule (distinct rules):
  - Unitless `line-height` (e.g. `1.5`); `overflow-wrap: break-word` or `anywhere` for long URLs; `text-align: start` (LTR/RTL).
  - Font-size in `rem` (honors user root size) or `em`/%; not `px`.
  - No fixed `height`/`block-size` on text containers (buttons, badges, tabs, cards); use `min-block-size`. Must survive WCAG 1.4.12 text spacing (line-height 1.5, paragraph spacing 2em, letter 0.12em, word 0.16em) with no loss.
  - Measure <= ~80 characters (`max-width: 60ch` as example, because `ch` is the width of "0").
  - Avoid `text-align: justify`; if used, add `hyphens: auto` (only works with a declared `lang`).
  - No ornate/cursive body fonts; no all-caps for emphasis (use bold, `<em>`/`<strong>` when semantic); limit emphasis overall.
  - Text resize to 200% and reflow at 320 CSS px width without horizontal scroll (1.4.10); avoid `white-space: nowrap` and fixed widths on running text.
  - `text-wrap: balance` for headlines/`<th>`; `pretty` for long-form; deliberately, never on `*`; balance not on boxed elements.
  - Responsive: `clamp(2rem, 1rem + 5vw, 4rem)`; font-relative min and max; max <= 2.5x min so browser zoom (up to 500%) can still reach 200% (WCAG 1.4.4); never bare `vw`.
- Gotchas: viewport units do not grow with zoom; the min must overtake the viewport term for zoom to enlarge text.
- Detect: (source) `font-size: \d+px`, `font-size: \d+vw` without `clamp`, `line-height: \d+px`, `height: \d+px` on buttons/tabs/badges, `text-align: justify` without `hyphens`; (DOM) computed line length >80ch, `height` fixed with text overflow under spacing override (apply 1.4.12 test CSS); (screenshot) 320px reflow check.
- Tag: [MUST] for 1.4.4 / 1.4.10 / 1.4.12 (guide cites them); `px` ban and measure [SHOULD].
- Pass: 3, 6, 5
- Related: improve-text-layout-and-legibility, equal-width-text-lines, precise-text-alignment, visually-stable-font-fallbacks


[[category: visual-design]]
### visual-effects | visual-design | Baseline: mixed (gradient interpolation space needs pre-2024 fallback)
- Legacy to flag: PNG/SVG pattern tiles for stripes/checkers/dots, image-based pie charts, flat single-layer shadows, `in srgb` gradient muddiness, gradients over text with unchecked contrast.
- Modern rule (distinct rules):
  - Layer multiple shadows; `filter: drop-shadow()` (not `box-shadow`) for non-rectangular shapes or transparent PNGs; `mix-blend-mode`/`background-blend-mode` for lighting, scoped with `isolation: isolate`.
  - Gradients and `color-mix()`: name the space; default `in oklab` (stays in gamut; can wash out between opposing hues); `in oklch` keeps chroma between distinct saturated hues but can leave gamut and must not be used for alpha fades or neutrals (Chromium bug 565837690, powerless hue -> 0deg reddish tint); do not use `in srgb` unless a specific reason (color picker).
  - Pre-2024 fallback: `--in-oklab:;` set to `in oklab` inside `@supports (background: linear-gradient(in oklab, white, black))`; ALWAYS keep a non-empty preamble when using the variable (`to bottom var(--in-oklab)`) or old browsers hit a syntax error. Not needed for `color-mix()`.
  - Patterns via hard-stop gradients (position `0` fixup): stripes `linear-gradient(to right, c1 50%, c2 0) 0 / 2em`; diagonal `repeating-linear-gradient(-45deg, c1 0 1em, c2 0 2em)`; checkerboard `repeating-conic-gradient(c1 0 25%, c2 0 50%) 0 / 2em 2em`; polka via `radial-gradient` layers; pie `conic-gradient(c1 var(--p), transparent 0%) c2` with `border-radius: 50%`.
- Gotchas:
  - CSS backgrounds are invisible to AT: pair gradient charts with visible percentage/label or semantic `<table>`/`<dl>`.
  - Text/icons on gradients or patterns, and gradient-filled text, need contrast against EVERY stop: 4.5:1 text, 3:1 large (>=24px or >=18.66px bold) and icons.
- Detect: (source) `background: url(stripe.png)`, `box-shadow` on PNG logos, `linear-gradient(` without space on color transitions through gray, `conic-gradient` pie with no text; (DOM) contrast against each stop; (screenshot) muddy gradient midpoints.
- Tag: [MUST] for stop-by-stop contrast and chart text alternative (guide cites 1.4.3/1.4.11); rest [CONSIDER].
- Pass: 3, 6, 8
- Related: color, contrast-color, visually-texture-content


[[category: visual-design]]
### visually-stable-font-fallbacks | visual-design | Baseline: newly (font-size-adjust, since 2024-07-25)
- Legacy to flag: web font swap that jumps size/CLS; fallback with mismatched x-height; manual per-fallback `font-size` hacks.
- Modern rule: `font-size-adjust: from-font` on the text container with the stack `"MyWebFont", "Arial", sans-serif`; `cap-height from-font` for all-caps headings, `ch-width` for monospace; or a literal number (e.g. 0.545).
- Gotchas:
  - Guide says verify by blocking the web font in DevTools.
  - Unsupported: render at natural size, shifts return; alternative is `@font-face` descriptors `size-adjust`, `ascent-override`, `descent-override` on a local fallback face (more work to compute).
- Detect: (source) `@font-face` web font with `font-display: swap` and no `font-size-adjust` or `size-adjust` fallback face; (screenshot/manual) CLS on font load.
- Tag: [SHOULD] guide marks `font-size-adjust` MANDATORY; CLS is a performance concern.
- Pass: 3, 7
- Related: visually-stable-mixed-fonts, typography


[[category: visual-design]]
### visually-stable-mixed-fonts | visual-design | Baseline: newly (font-size-adjust, since 2024-07-25)
- Legacy to flag: inline `<code>`/alternate-theme font looking too big or small next to body text; per-element `font-size: 0.9em` hacks.
- Modern rule: `font-size-adjust: from-font` on the container (matches nested fonts to the container's primary font x-height); when the font to adjust is not a child of the base font, give a numeric ratio (`font-size-adjust: 0.51`, x-height / font-size of the primary font).
- Gotchas:
  - Guide marks all three steps MANDATORY and a `@supports not (font-size-adjust: from-font)` fallback MANDATORY (example overrides `line-height: 1.6; font-size: 1.2rem`, which are arbitrary placeholders), or choose fonts with similar x-heights.
  - Unsupported browsers render natural sizes.
- Detect: (source) `code {font-size: .9em}` style compensation; mixed `font-family` blocks without `font-size-adjust`; (screenshot) mismatched x-heights.
- Tag: [CONSIDER] guide says MANDATORY, but it is polish; no a11y failure.
- Pass: 3
- Related: visually-stable-font-fallbacks, typography


[[category: visual-design]]
### visually-texture-content | visual-design | Baseline: widely (masks, since 2023-12-07)
- Legacy to flag: grunge/paper texture faked by a PNG overlay on top of the content (texture does not affect content transparency).
- Modern rule: `mask-image: url('grunge.png')` with `mask-repeat: repeat; mask-size: 300px`; or a gradient mask (checkerboard via four 45deg gradients with `mask-size` and `mask-position`).
- Gotchas:
  - Guide marks `-webkit-mask-*` duplicates MANDATORY (conflicts with teaser).
  - Default `mask-mode: match-source`: inline SVG `<mask>` -> luminance; image file (PNG/SVG) and CSS gradients -> alpha. Override with `mask-mode: luminance|alpha`.
  - Fallback: texture-less solid fill; `@supports (not (mask-image: url(x))) and (not (-webkit-mask-image: url(x)))` can add a background-image/overlay, but that will not affect content transparency.
  - Keep content readable without texture; masked text loses contrast where the mask is transparent: check contrast on the weakest region.
- Detect: (source) absolutely-positioned texture `<div>`/`::after` with `mix-blend-mode`; `mask-image: url(...)`; (screenshot) texture over text.
- Tag: [CONSIDER] decorative.
- Pass: 3, 8
- Related: complex-shapes, shaped-cutouts, visual-effects, teaser

