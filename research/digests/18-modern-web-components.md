# 18 · Modern Web Guidance: components and atoms

Sources: guides under ui-components and ui-atoms. Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, skill version 2026_11_16-268fb9ea (repo commit 2b4aa13), copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material.
Paraphrased digest for review purposes, summarised and modified by loupe. Short quotations are attributed; the source guides hold the authoritative text and code.

Digest for the `loupe` skill. Compiled 2026-11-30 by agents that read every guide in full; the reference file built from it is named in the file's own header. Entry shape: legacy pattern, modern rule, gotchas, detection, tag, pass, related.


[[category: ui-atoms]]
### carousel-slide-effects | ui-atoms | Baseline: newly (scroll-driven animations, since 2026-10-27; Chrome 115, Firefox 159, Safari 26)
- Legacy to flag: carousel slide scale/fade/rotate driven by `scroll` listeners plus `getBoundingClientRect()` per slide, or by IntersectionObserver class toggles; `scroll-timeline-polyfill`.
- Modern rule: `animation: name auto linear both; animation-timeline: view(inline);` on each slide (anonymous), or `view-timeline: --item inline; animation-timeline: --item;` (named). Optional `scroll-snap-type: x mandatory` on scroller and `scroll-snap-align: center` on slides.
- Gotchas:
  - Declare `animation-timeline` and `animation-range` AFTER the `animation` shorthand or the shorthand resets them.
  - Gate with `@supports ((animation-timeline: view()) and (animation-range: entry))`; "The `(animation-range: entry)` check MUST be included" to exclude partial-support browsers.
  - Wrap in `@media (prefers-reduced-motion: no-preference)`. The JS fallback (WAAPI paused animation, `currentTime` set on scroll) ignores the CSS media query, so it must test `matchMedia('(prefers-reduced-motion: no-preference)')` itself.
  - Animate only `transform`/`scale`/`opacity`, not width/height.
  - Scroller with no focusable slides needs `tabindex="0"` plus an accessible name; `<ul>` has a role that takes a name, a `<div>` needs `role="region"`.
  - `view()` defaults to block axis; horizontal needs `view(inline)`. Named timelines need a `<dashed-ident>`; use `timeline-scope` on a shared ancestor if the declaring element is not an ancestor of the animated one.
  - Do not use `scroll-timeline-polyfill`. Decorative-only effect: skip the fallback (progressive enhancement). Not every effect can be recreated in the fallback; always prefer native where present.
  - Fallback progress formula uses the item centre vs scroller width.
- Detect: (source) `addEventListener('scroll'` plus `getBoundingClientRect` inside carousel code; `scroll-timeline-polyfill`; slide transforms set from JS. (DOM) `getComputedStyle(slide).animationTimeline` is `view(...)`/named for modern; absent for legacy. (DOM) horizontal `overflow-x:scroll|auto` element with no `tabindex` and no focusable children.
- Tag: [CONSIDER] decorative motion enhancement. The a11y parts (keyboard-focusable scroller with name, reduced-motion respect) are [MUST]-adjacent (WCAG 2.1.1, 2.3.3 AAA only) so tag those [SHOULD].
- Pass: 4 (interaction/motion), 6 (scroller focus, reduced motion).
- Related: scroll-progress-indicator, shrinking-header-on-scroll, scrollability-affordance-hints (same scroll-driven-animations family and fallback text).


[[category: ui-atoms]]
### component-specific-light-dark-theme | ui-atoms | Baseline: widely (`color-scheme`, 2022-02-03); newly (`light-dark()`, 2024-05-13)
- Legacy to flag: dark code blocks/media players/embeds built with hard-coded colours or per-component `@media (prefers-color-scheme)` blocks; separate dark-class variable sets; `light-dark()` tokens registered as `<color>`.
- Modern rule: page-wide `color-scheme: light dark` on `:root`, tokens via `light-dark()`, and `color-scheme: dark` (or `light`) on the component subtree to override. `color-scheme: only dark` forces it where browsers would auto-adapt.
- Gotchas:
  - MANDATORY: never set `color-scheme` on an element without a background (mixes bg/text pairs, unreadable text).
  - Do not use it for simple shallow containers (e.g. a blue primary button). Test: should native UI (form controls, scrollbars), `light-dark()` colours and descendants follow the override? If not all three, do not use it.
  - `light-dark()` resolves at computed-value time, so inherited `<color>` properties (`color`, `accent-color`, `fill`, `stroke`, `text-shadow`, `caret-color`, registered inherits:true `<color>` props, anything set to `inherit`) pass down only one resolved colour. On the override element, re-declare each inherited colour property (`color: var(--text-color)`, `accent-color: ...`) even if the token is the same.
  - Do NOT register design-token custom properties (e.g. `--surface-color`) as `<color>`; they must stay live expressions. Do use a registered `<color>` property when you deliberately want to snapshot the ancestor's resolved colour. Animating a colour needs its own `@property` `<color>` property, a per-element target, not a token.
  - Do not use `inherit` on `<color>` properties on an element that has the override.
  - `light-dark()` is colours only, not lengths or images.
  - Chrome and Firefox propagate `color-scheme` to iframes and adjust the iframe's `prefers-color-scheme`; Safari does not (resolves to system). If you control both, pass theme by `?theme=dark` or `postMessage` and set a class/`color-scheme` on the iframe's `:root`; if you only control the embed, expose a theme parameter.
  - Fallback: `color-scheme` is progressive enhancement (ignored by old browsers). MANDATORY fallback for no `light-dark()`: define light/dark tokens on `:root`, switch via `@media (prefers-color-scheme: dark)` on `:root` only (not per component), optionally upgrade with `@supports (color: light-dark(white, black))`.
- Detect: (source) `@media (prefers-color-scheme: dark)` repeated inside component rules; dark-only components with literal hex colours; `@property` with `syntax: "<color>"` and `inherits: true` used for tokens. (DOM) element with `color-scheme` differing from `:root` and a transparent background (`getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)'`). (screenshot) code block/media area in wrong theme, scrollbars/form controls mismatched inside it.
- Tag: [SHOULD] preferred modern practice; the "background required" rule is a readability/contrast risk, tag as [SHOULD] (a failing result becomes WCAG 1.4.3 AA).
- Pass: 3 (visual), 6 (contrast), 7 (platform fit: native UI theming).
- Related: dark-mode and color (referenced, not in this list), icons (3:1 contrast in both schemes).


[[category: ui-atoms]]
### icons | ui-atoms | Baseline: mixed (registered custom props newly 2024-07-09; container style queries newly 2026-05-19; CSS `d` property limited, no Safari)
- Legacy to flag: icon fonts, `<img>` + CSS `filter` to recolour, one `<span>`/`<i>` per icon with state-swapped classes or show/hide duplicate elements, per-icon JS libraries, sprites referenced cross-origin, hard-coded stroke colours that ignore `currentColor`.
- Modern rule: pick by need. CSS icon system (icons as custom properties holding `url()`/data-URI, rendered through `mask` + `background-color: currentColor` in `::before`/`::after`, selected via `@container style(--icon-start)`) when CSS must choose/swap icons; SVG `<use>` when inheritance/custom-property hooks suffice; inline SVG when arbitrary styling/animation is needed; avoid `<img>` + filters for recolouring.
- Gotchas:
  - Register `--icon-start`/`--icon-end` with `@property { syntax: "*"; inherits: false }`, else the icon renders on every descendant. Forward with `--icon-start: inherit` inside the query block.
  - Pseudo-element needs: `content: "" / var(--icon-style-alt, "")` (empty alt = decorative), `flex: none` (else it shrinks to zero in a flex button), `pointer-events: none`, `forced-color-adjust: none` (else masked icon vanishes in forced-colors mode), `vertical-align` centred on `0.5cap` with a small negative offset (not `middle`).
  - Icon-only controls: need `aria-label` or `--icon-style-alt`, otherwise the CSS icon is decorative and the button has no name. Standalone informative icon: `role="img"` plus `aria-label`. Decorative inline SVG: `aria-hidden="true"` and name on the control.
  - All icons need >= 3:1 contrast against background in light and dark.
  - Relative `url()` in a custom property resolves against the stylesheet where it is used, not defined. Use root-relative URLs or data URIs. Do NOT rely on `@property` `<image>` with `initial-value` (Chrome/Safari resolve against the document; only Firefox right). Workaround: syntax starting with `<url>` and value declared on `:root`. Registered properties are global, do not work in shadow roots.
  - `<use>`: `viewBox` must be on `<symbol>`/referenced `<svg>`; styles do not cross the boundary (only inherited and custom properties); external refs are same-origin only and fail silently cross-origin; inline sprite ids share the page namespace. CSS `d:` customisation unsupported in Safari.
  - Sprite vs embed trade-offs: sprite downloads every icon; embedding bloats CSS/HTML. Thousands of icons: benchmark (inline SVG slightly faster in one stress test).
  - Fallbacks: no `@property` -> reset `--icon-start: initial` on children inside the query; no style queries -> class hooks (`.icon-start`, `.icon:empty`) with `content: image-set(linear-gradient(transparent 0 100%), var(--icon-start)) / alt`.
  - Safari bugs WebKit #301609 (icons absent until interaction), #320220, #325900 (direct override of `--icon-start` e.g. hover ignored): guide supplies `@supports` Safari-targeting workaround (`animation: webkit-301609 0s` in a layer; register `--icon-start` as inheriting and reset on `*`).
- Detect: (source) `class="fa-` / `icon-font` / `@font-face` icon fonts; `filter: invert(` or `hue-rotate` on `img` icons; `<img src=*.svg>` in buttons. (DOM) icon-only `button`/`a` with no accessible name and no text; SVG with hard-coded `fill="#..."`; `<use href="https://...">` cross-origin. (screenshot) icons vanish in forced-colors, misaligned vertical centre, shrunk icons in long-label buttons.
- Tag: [MUST] for icon-only controls lacking an accessible name (WCAG 4.1.2 / 1.1.1). [SHOULD] for the rest of the technique choice.
- Pass: 3 (visual), 6 (accessibility), 1 (slop: icon-font/`<img>`+filter).
- Related: component-specific-light-dark-theme (contrast per scheme), color (referenced).


[[category: ui-atoms]]
### position-aware-tooltips | ui-atoms | Baseline: limited (anchored container queries: Chrome/Edge 143 only); popover newly 2025-01-27
- Legacy to flag: JS tooltip positioning (Popper/Floating UI) plus JS-toggled "arrow flipped" classes; tooltips whose arrow points the wrong way after flipping.
- Modern rule: Popover API (`popover role="tooltip"` opened by `popovertarget`, implicit anchor, no `anchor-name` needed), `position-area: block-start; position-try-fallbacks: flip-block;` and `container-type: anchored` on the positioned element; restyle descendants with `@container anchored(fallback: flip-block)`.
- Gotchas:
  - `@container` styles only DESCENDANTS: arrows via `::before`/`::after` of an inner `.tooltip-content`; to restyle the "container" itself (margin, background, radius) use an inner wrapper.
  - Reset `[popover] { inset: auto; margin: unset }` only inside `@supports (anchor-name: --my-anchor)`.
  - Prefer logical fallbacks `flip-block`/`flip-inline` (RTL/writing modes).
  - Long text: inner element `max-block-size: calc(50dvb - var(--trigger-height)); overflow-block: auto` so it fits between trigger and viewport edge. Guide never defines `--trigger-height`.
  - Arrow is decorative: use `content: "▼" / ""` (empty alt).
  - A11y: tooltip can obscure the focused control, a WCAG 2.4.11 Focus Not Obscured (AA) fail. "Keyboard navigation does not close a `popover=auto` tooltip": reposition it or dismiss it when no longer relevant.
  - Arrow restyle is progressive enhancement only; gate with `@supports (container-type: anchored)`.
  - Popover polyfill (`@oddbird/popover-polyfill`): MANDATORY feature-detect via `Object.hasOwn(HTMLElement.prototype, "popover")`, load only when missing; do not use the `popover` IDL property before load (use `setAttribute`); combine `:popover-open` with `.\:popover-open` through `:is()`/`:where()` or the whole rule is discarded; hide unpolyfilled popovers with `@supports not selector(:popover-open)`. Without popover support, anchoring is also absent: tooltip appears centred.
- Detect: (source) `@floating-ui`, `popper`, `createPopper`, `data-popper-placement`, `.tooltip-top/.tooltip-bottom` classes toggled in JS; `title=` only tooltips. (DOM) `[role=tooltip]` without `popover`; tooltip shown only on `:hover`. (manual) tab through triggers to check obscured focus.
- Tag: [CONSIDER] for the arrow flip (Chrome-only enhancement). [MUST] for not obscuring focused controls (WCAG 2.4.11 AA).
- Pass: 4, 6, 7.
- Related: viewport-aware-dropdowns (base anchoring), single-line-overflow (tooltip name/description rules), interest-triggered-tooltips (referenced elsewhere).


[[category: ui-atoms]]
### pull-to-reveal | ui-atoms | Baseline: limited (`scroll-initial-target`: Chrome/Edge 133 only)
- Legacy to flag: search bar/filter hidden above the fold via `window.scrollTo`/`scrollIntoView()` on load, `#fragment` hacks, or JS-set `scrollTop`.
- Modern rule: scroll container with hidden element first, main content next; `scroll-initial-target: nearest` on the main content; `scroll-snap-type: y mandatory` on the container and `scroll-snap-align: start` on both children so the hidden element is fully shown or fully hidden.
- Gotchas:
  - MANDATORY: give every pull-to-reveal action a visible button/menu item doing the same thing with a single click or Enter (WCAG 2.5.1 Pointer Gestures); target >= 24x24 CSS px (2.5.8) and named after the item. The guide shows no markup for this button.
  - Moves only the visual viewport, not keyboard focus; call `focus()` manually if the target should start keyboard users.
  - Instant, not animated. Multiple `scroll-initial-target` in one container: first in DOM order wins. URL fragment and container `scroll-start` take precedence.
  - Fallback: `CSS.supports("scroll-initial-target","nearest")` else `targetContent.scrollIntoView({behavior:'instant', block:'start'})` on `DOMContentLoaded`; `block` must match the snap alignment.
- Detect: (source) `scrollIntoView(`/`scrollTo(0, <n>)` on load for hiding a header bar; `scroll-snap-type: y mandatory` plus a hidden top section. (DOM) search/filter region positioned above scroll start with no visible control to open it. (manual) try to reach the hidden element with keyboard only.
- Tag: [MUST] for the visible-button alternative (WCAG 2.5.1 A / 2.5.8 AA). The property itself [CONSIDER].
- Pass: 4, 6, 7 (mobile-app idiom).
- Related: scroll-position-aware-elements, shrinking-header-on-scroll (scroll-padding guidance).


[[category: ui-atoms]]
### responsive-table | ui-atoms | Baseline: mixed (container queries widely 2023; sticky widely; no specific Baseline statement for table pattern)
- Legacy to flag: tables that overflow or crush columns on mobile; `@media`-based table collapsing; JS-built card layouts; `<div>` grids pretending to be tables; non-sticky headers in long tables; truncated cells with no recovery.
- Modern rule: semantic `<table>` with `<caption>`, `<thead>`, `<tbody>`, `<th>` row headers inside a wrapper (`overflow:auto; container-type: inline-size; max-block-size`), `position: sticky` on `thead` (`inset-block-start:0; z-index:1`) and `tbody th` (`inset-inline-start:0`, with a background), plus `@container (width < 600px)` to stack cells as blocks with labels injected via `td::before { content: var(--label-n) ": " }`.
- Gotchas:
  - Wrapper needs `tabindex="0"`, `role="region"` and an accessible name (`aria-labelledby` the caption, or `aria-label`) so keyboard users can scroll it.
  - Use `@container`, not `@media`, so the table adapts to its own width. `border-collapse: separate; border-spacing: 0` needed for sticky to render properly.
  - Sticky cells need a solid background to cover scrolled content (example uses literal `white`/`#eee`, which breaks dark mode).
  - Stacked mode: MANDATORY hide the `<thead>` (`display:none`, removes from layout and screen readers). MANDATORY map a label for every column. Injected pseudo-content: give alt text (after `/`) only for non-text content, otherwise text is announced twice.
  - Labels are CSS variables "often set via JS"; label order must match column order (`nth-child`).
  - Long cell text: keep on one line and truncate (see single-line-overflow).
  - Stacking order: thead z-index 1 above sticky row headers; in card mode `tbody th` z-index 2.
- Detect: (DOM) `table` wider than viewport at 375px causing page-level horizontal scroll (`document.documentElement.scrollWidth > innerWidth`); `table` inside `div` with `overflow-x:auto` lacking `tabindex`/`role`/name; stacked layout where `td` lack labels; `th`/`thead` with `position: sticky` absent in tall tables. (source) `@media (max-width` blocks that set `table, tr, td {display:block}`; `display:block` on `td` (note it can strip table semantics in some AT). (screenshot) mobile 375px.
- Tag: [SHOULD] preferred practice; keyboard-focusable scroll region and labelled cells are [MUST] (WCAG 2.1.1, 1.3.1).
- Pass: 2 (structure), 6, 3 (mobile).
- Related: single-line-overflow, state-aware-sticky-headers, scrollability-affordance-hints.


[[category: ui-atoms]]
### scroll-position-aware-elements | ui-atoms | Baseline: limited (container scroll-state queries: Chrome/Edge 144)
- Legacy to flag: "Back to top" button shown via `window.onscroll` with `scrollY > N`, scroll listeners toggling classes.
- Modern rule: `container-type: scroll-state` on the scroller; floating control `position: sticky; bottom: 20px; visibility:hidden; opacity:0; translate: 0 20px` with transitions; show via `@container scroll-state(scrollable: top)` (user has scrolled down).
- Gotchas:
  - Floating/sticky control covers content: add bottom padding/margin so the last items are never permanently covered.
  - Focus loss: if focus is on the control and the user hits Page Up/Home, the control becomes `visibility:hidden` and focus resets to `<body>`; listen for `focusout` and move focus to the scroll region (guide's step 4 is truncated: it names the fix but ends with a colon and gives no code).
  - Unsupported browsers: default `visibility:hidden` leaves the control permanently invisible. Basic fallback: make it visible by default and hide only inside `@supports (container-type: scroll-state)`. Advanced: IntersectionObserver on a zero-size sentinel at the top of the scroller toggling `.scrolled`; guard with `CSS.supports('container-type','scroll-state')`.
  - `@container` inside the scroller can only affect descendants; the button must be a descendant of the container.
- Detect: (source) `addEventListener('scroll'` that toggles a back-to-top/FAB class; `window.pageYOffset > `. (DOM) fixed/sticky button with `visibility:hidden` and no supported-condition fallback; button overlapping last content row at scroll end (screenshot at bottom).
- Tag: [CONSIDER] (Chromium-only enhancement). The focus-management note is [SHOULD] (WCAG 2.4.3 flavour).
- Pass: 4, 6.
- Related: state-aware-sticky-headers, scrollability-affordance-hints.


[[category: ui-atoms]]
### scroll-progress-indicator | ui-atoms | Baseline: newly (scroll-driven animations, 2026-10-27)
- Legacy to flag: reading-progress bar updated by a `scroll` listener computing `scrollY/(scrollHeight-innerHeight)` and setting `style.width`/`transform`; width animation per scroll event.
- Modern rule: `@keyframes` scaleX(0)->scaleX(1) on a fixed bar with `transform-origin: 0 50%; animation: grow-progress auto linear; animation-timeline: scroll();` (anonymous, nearest ancestor scroller block axis) or a named `scroll-timeline: --tl block` on `:root` and `animation-timeline: --tl`.
- Gotchas:
  - Declare `animation-timeline` after the `animation` shorthand.
  - Gate with `@supports (animation-timeline: scroll())` and `@media (prefers-reduced-motion: no-preference)`. Animate `transform`, not `width`.
  - Purely decorative: an empty CSS-styled element needs nothing; if it contains text/images add `aria-hidden="true"`.
  - Be explicit with `scroll(root)`/`scroll(self)` and axis when not nearest/block; named timelines need `<dashed-ident>` and `timeline-scope` on a shared ancestor when the declaring element is not an ancestor.
  - Fallback is a plain `scroll` listener setting `transform: scaleX(p)` (guarded by `CSS.supports('animation-timeline','scroll()')`); no polyfill; decorative -> no fallback needed.
  - The `scroll()` anonymous form picks the nearest ancestor scroller; as a child of `body` that is the root.
- Detect: (source) `window.addEventListener('scroll'` + `scrollHeight` math + `.style.width`; progress bars animating `width`. (DOM) `getComputedStyle(bar).animationTimeline`.
- Tag: [CONSIDER] decorative; the reduced-motion and aria-hidden rules [SHOULD].
- Pass: 4.
- Related: carousel-slide-effects, shrinking-header-on-scroll.


[[category: ui-atoms]]
### scrollability-affordance-hints | ui-atoms | Baseline: limited (scroll-state queries Chrome/Edge 144); scroll-driven animations newly; masks widely (2023-12-07)
- Legacy to flag: hand-rolled scroll-shadow/fade overlays (extra absolutely positioned divs, scroll listeners, scrollbars hidden with no cue), horizontal tab/chip rows with hidden scrollbar and no hint.
- Modern rule: Shadows: scroller `container-type: scroll-state`, `::before`/`::after` as sticky zero-net-height strips with radial gradients, shown by `@container scroll-state(scrollable: block-start | block-end)`. Fades: `mask` on the scroller (opaque `linear-gradient(black,black) no-clip subtract` plus two end bands), band sizes `--fade-start/--fade-end` animated by `animation-timeline: scroll(self inline)` with `animation-range: 0 var(--fade-size), calc(100% - var(--fade-size)) 100%`.
- Gotchas:
  - Choose fade for horizontal rows, non-solid backgrounds or boundary-less scrollers; shadow for text, tables, forms and scrollers bounded by chrome. Default: shadow vertical, fade horizontal.
  - MANDATORY `@property` registration (`<length>`, `inherits:false`, `initial-value: 0px`) for `--fade-start/--fade-end`, else no interpolation (fades jump).
  - Do not add indicator elements to markup. Pseudo-elements take part in layout even when hidden: best with block, single-column grid or flex column layout.
  - Mask must be two bands, not one gradient clipped to the border box, or the focus outline is hidden (`no-clip`, `subtract`).
  - Gradient directions/positions are physical: flip for RTL with `:dir(rtl)`; vertical: `to bottom`, `scroll(self block)`, `overflow-y`.
  - Set `scroll-padding-inline/block` = fade size when scroller snaps or has focusable items, so focused/snapped items never rest inside a fade.
  - A11y: hints are supplementary and need no contrast threshold while a visible scrollbar exists; if the scrollbar is hidden, hint must have 3:1 against adjacent colours (WCAG 1.4.11) and "you MUST use a fallback" where the primary feature is unsupported.
  - Fallbacks: no scroll-state -> `@supports not (container-type: scroll-state)` use `animation-timeline: scroll()` with `animation-range: 0 2rem` (before) and reversed `calc(100% - 2rem) 100%` (after) animating opacity. No scroll-driven at all: shadows on solid background via `background-attachment: local` cover gradients plus `scroll` shadow gradients (breaks if children have opaque backgrounds), or IntersectionObserver on first/last child (`threshold:1`, `rootMargin:'1px'`, toggling `.more-start/.more-end`); for children larger than the scroller observe added sentinel elements (`min-inline-size/min-block-size: 1px`, valid children, `aria-hidden="true"`).
- Detect: (DOM) `overflow:auto|scroll` element wider/taller than its box with hidden scrollbar (`scrollbar-width: none`, `::-webkit-scrollbar{display:none}`) and no overlay hint; (source) those scrollbar-hiding rules; `scrollLeft` listeners toggling fade classes. (screenshot) row of tabs/chips clipped without cue.
- Tag: [SHOULD] when the scrollbar is hidden (WCAG 1.4.11 applies if the hint is the only cue); otherwise [CONSIDER].
- Pass: 3, 4, 6.
- Related: scroll-position-aware-elements, single-line-overflow (shares mask/fade technique), responsive-table.


[[category: ui-atoms]]
### shrinking-header-on-scroll | ui-atoms | Baseline: newly (scroll-driven animations, 2026-10-27)
- Legacy to flag: header shrink via `scroll` listener setting `style.height`/adding `.scrolled` class; layout-shifting header size changes.
- Modern rule: fixed header with `animation: shrink auto linear both; animation-timeline: scroll(block root); animation-range: 0px 150px;` where keyframes set `height: 50px`.
- Gotchas:
  - Declare `animation-timeline` and `animation-range` after the shorthand. Feature test `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))`; the `animation-range` half MUST be included.
  - Respect reduced-motion (example code does not include the media query).
  - Guide says to animate only transform/opacity, but its own example animates `height` (non-compositor, causes layout). Treat as a smell.
  - Percentages in `animation-range` require the animated element not be `position: static|relative` (in-flow shrinking changes total scroll distance); `fixed`/`sticky`/`absolute` fine.
  - Sticky/fixed headers: set `scroll-padding-top` (can be animated on the same timeline) to the header height so focus is not obscured (WCAG 2.4.11); add `padding-top` on body/main equal to initial height; set `animation-range` end to start-size minus end-size (200px -> 50px = 150px) so the scroll and shrink stay in sync.
  - JS fallback: scroll listener computing height from `scrollY / 150`; no polyfill.
- Detect: (source) `window.addEventListener('scroll'` that edits header height/class; `.header-shrink`/`.scrolled` toggles. (DOM) fixed/sticky header covering anchor/focus targets (tab through page to see focused elements hidden beneath it); no `scroll-padding-top` on `html`. (screenshot) header overlaps first content.
- Tag: [SHOULD] for `scroll-padding-top` (WCAG 2.4.11 AA); animation itself [CONSIDER].
- Pass: 4, 6, 2.
- Related: state-aware-sticky-headers, scroll-progress-indicator, carousel-slide-effects.


[[category: ui-atoms]]
### single-line-overflow | ui-atoms | Baseline: mixed (scroll-driven animations newly; style queries newly 2026-05-19; container queries widely; masks widely; `interpolate-size` limited, Chrome/Edge 129)
- Legacy to flag: truncating text in script (`substring` + "..."), hiding labels with no way to read them, `title` attribute as the only reveal, `text-overflow` clipped cells in auto-layout tables that still grow, hover-only reveal.
- Modern rule: keep full text in the DOM; truncate visually with `white-space: nowrap; overflow: hidden; text-overflow: ellipsis`, a mask fade, or a CSS container-query swap to a short version; reveal on demand by scrolling text inside its box, expanding the element (`interpolate-size: allow-keywords`), or a tooltip. Detect truncation in CSS with `animation: truncated linear both; animation-timeline: scroll(self inline)` setting a registered `--truncated: 1` read by `@container style(--truncated: 1)`.
- Gotchas:
  - Never cut the string in script: full text stays the accessible name and what find-in-page and copy see.
  - Use `overflow: hidden`, not `clip` (needs scroll container for fade, reveal, detection).
  - Flex/grid: set `min-inline-size: 0` on the item when the truncated element is a descendant. Tables: `table-layout: fixed` plus a table inline size.
  - Focus outline: element's own `overflow:hidden` does not clip its own outline; an ancestor that clips does, so give those items `outline-offset: -2px`.
  - Keep-the-end pattern: wrap the truncating part in a span, leave the extension as plain text in a `display:flex` parent; no whitespace before the extension.
  - Fade: mask must be a no-clip opaque layer minus a band (a single gradient clips to border box and hides focus outline); band width = `calc(var(--truncated) * var(--fade-size))`; keep keyframes to the flag only, derive the band, so the reveal transition works. `--truncated` and `--fade-size` registered with `@property` (non-inheriting). Flip `--fade-dir`/`--fade-pos` for `:dir(rtl)`.
  - Short-version swap: container is a wrapper div (size containment has no effect on table cells); short text `aria-hidden="true"` and `user-select:none`; long text hidden with a visually-hidden pattern, NOT `display:none`, so it stays the accessible name.
  - Reveal on `:hover` AND `:focus-visible`, never hover alone; move text only under `prefers-reduced-motion: no-preference`. Touch has no hover: provide another route (selected item untruncated, detail view, full text elsewhere).
  - Scroll reveal: style query container cannot query itself (keep `text-overflow: clip` rule outside the query); translate `calc(1px - 100%)` (1px short keeps timeline active); RTL needs `translate: calc(100% - 1px)`; transition set only in the hover state so it snaps back; use `ease-in`; fixed duration means long text scrolls faster, optional JS `--scroll-width` for constant speed. Shrink `--fade-size` in step with scroll.
  - Expand: do not use in grids/tables (breaks alignment). `interpolate-size` unsupported in Firefox/Safari -> transition to a fixed length just wider than the longest text (`--expanded-max-inline-size: 20rem`) via `@supports not`.
  - Tooltip rules: tooltip is the description, label stays the name; if it only repeats the label, `aria-hidden="true"` on it; if it adds info, keep exposed and hide repeated part. Do NOT rely on `title` alone (unreachable by keyboard and touch).
  - Do NOT use a `scrollable` scroll-state query for detection (spec excludes `overflow:hidden` containers). Script alternative: `ResizeObserver` comparing `scrollWidth > clientWidth`, re-run when text changes (ResizeObserver only fires on size changes).
  - Declaring `animation` again replaces the detection animation; add others to the same list.
  - Fallbacks: no scroll-driven animations -> ResizeObserver toggles `.truncated` setting `--truncated: 1`; no style queries -> gate hint/reveal on the class (set the class without the `CSS.supports` guard because at-rules cannot be feature-detected).
- Detect: (source) `.substring(`/`slice(` + `'...'` on labels; `text-overflow: ellipsis` with no reveal path; `title=` on truncated labels; `white-space: nowrap` with `overflow:hidden` in flex children without `min-width:0`. (DOM) `el.scrollWidth > el.clientWidth` with computed `text-overflow: ellipsis` and no tooltip/expand/detail route; table with long cells and `table-layout:auto`.
- Tag: [SHOULD] (keep full text accessible; hover+focus reveal). `title`-only or hover-only reveal is a keyboard/touch gap (WCAG 2.1.1 / 1.4.13 context).
- Pass: 5 (content), 6, 4.
- Related: responsive-table, scrollability-affordance-hints, interest-triggered-tooltips (referenced), position-aware-tooltips.


[[category: ui-atoms]]
### state-aware-sticky-headers | ui-atoms | Baseline: limited (scroll-state queries Chrome/Edge 144; `stuck`)
- Legacy to flag: sticky header restyled via scroll listeners or `IntersectionObserver` sentinels toggling `.is-stuck`; headers that look identical stuck/unstuck and become unreadable over content.
- Modern rule: `container-type: scroll-state` plus a MANDATORY `container-name` on the `position: sticky` element itself (not its scrollable ancestor); style stuck state with `@container section-header scroll-state(stuck: top)` (or `block-start`/`inline-start` for RTL/i18n).
- Gotchas:
  - Queries apply to DESCENDANTS of the container only, not the sticky element itself; wrap with an inner `.sticky-header`.
  - Always name the container (nesting collisions). Can combine `scroll-state inline-size`.
  - Add `scroll-padding-top` on the scrollport (e.g. `html`) >= sticky height so focused items are not hidden (WCAG 2.4.11).
  - Changing box-model properties (height, padding, font-size) when stuck can cause an oscillation through scroll anchoring: set `overflow-anchor: none` on the direct parent of the sticky element (not `:root`/`body`). Does NOT help bottom-stuck elements (anchoring only compensates above the viewport), so avoid box-model changes in bottom-stuck state.
  - Recommended fallback for non-supporting browsers: leave it stuck without restyling. If plain sticky would be worse than none, wrap the sticky declarations in `@supports (container-type: scroll-state)`. If the stuck styling is critical (e.g. a needed background), duplicate styles under `.is-stuck` and use the IntersectionObserver polyfill (finds the scroll parent via `getComputedStyle().overflow`, `threshold:[1]`, `rootMargin: -${top+1}px 0 0 0`). Same pattern can polyfill `scrollable`.
  - Design tip: choose a default look that works stuck or unstuck (progressive enhancement).
- Detect: (source) IntersectionObserver or scroll handler toggling `.is-stuck/.scrolled/.sticky` classes; (DOM) `position:sticky` header with translucent/transparent background over content; no `scroll-padding-top`; (screenshot) stuck header unreadable over content.
- Tag: [CONSIDER] for restyle; [SHOULD] for `scroll-padding-top` (WCAG 2.4.11 AA).
- Pass: 3, 4, 6.
- Related: shrinking-header-on-scroll, scroll-position-aware-elements, responsive-table (sticky thead).


[[category: ui-atoms]]
### viewport-aware-dropdowns | ui-atoms | Baseline: mixed (popover newly 2025-01-27; anchor positioning limited: Chrome/Edge 157, Safari 27, not Firefox)
- Legacy to flag: dropdown/flyout/menu panels positioned with Popper.js/Floating UI or manual `getBoundingClientRect` math, absolutely positioned inside `overflow:hidden` ancestors, JS collision flipping, open state kept in JS with outside-click handlers.
- Modern rule: `<button popovertarget="id">` plus `<div id popover="auto">` (top layer, light-dismiss, implicit anchor), `position-area: block-end span-inline-end; inset: auto;`, `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;`.
- Gotchas:
  - MANDATORY a11y distinction: this is a button group in a popover, NOT an ARIA menu. Do not add `role="menu"`/`menuitem` unless the full arrow-key contract is implemented; do not add `aria-haspopup` to the trigger (its value promises a matching role).
  - Prefer logical `position-area` keywords; MANDATORY: do not mix physical and logical keywords.
  - Popover polyfill: same rules as position-aware-tooltips (feature detect, IDL caveat, `:is(:popover-open, .\:popover-open)`, hide-until-loaded).
  - Anchor positioning fallback Option 1 (`@oddbird/css-anchor-positioning`): feature detect `CSS.supports("anchor-name: --a")`, load only when missing; polyfill does NOT support implicit anchors (`popovertarget`, `commandfor`, `interestfor`, `showPopover({source})`), so set unique explicit `anchor-name` on each trigger and `position-anchor` on the panel; does NOT support `position-area` with `position-try-fallbacks`, so use `anchor()` on insets with `inset: auto`; do not wrap polyfilled rules in `@supports` (unsupported browsers evaluate it false and discard the block before the polyfill sees it).
  - Option 2 (no polyfill): never set `inset: auto`/`margin: 0` unconditionally on a popover using `position-area`/`anchor()` (it overrides UA centring and strands the popover at 0,0 or over the trigger). Gate inside `@supports (position-area: block-end)` and optionally provide `@supports not` fixed bottom-sheet layout. Default unsupported behaviour: popover centred in viewport.
  - No usable fallback for popover in older browsers without the polyfill.
- Detect: (source) `@floating-ui`, `popper`, `tippy`, `position: absolute` panels with JS-computed `top/left`, outside-click listeners, `aria-haspopup="menu"` on non-menu patterns, `role="menu"` without arrow-key handling. (DOM) panel not in top layer (`:popover-open` absent) and clipped by an `overflow:hidden` ancestor; (manual) open near viewport edges to test flipping.
- Tag: [SHOULD] (preferred modern practice). The `role=menu`/`aria-haspopup` rule is [MUST] where it creates a false ARIA contract (WCAG 4.1.2).
- Pass: 2, 4, 6.
- Related: position-aware-tooltips, declarative-dialog-popover-control (referenced).


[[category: ui-components]]
### accordion | ui-components | Baseline: newly (details[name], ::details-content, invokers); limited (interpolate-size, hidden=until-found)
- Legacy to flag: div/button accordions with JS toggling, `aria-expanded` + `max-height` hacks, jQuery slideToggle, roving tabindex / arrow-key handlers on triggers, headings inside `<summary>`.
- Modern rule: adjacent `<details>`/`<summary>` items inside a named `<section aria-labelledby>`. Exclusive = same `name` on each `details`. Animate `details::details-content` with `block-size` 0 to auto via `interpolate-size: allow-keywords`, `transition: block-size, content-visibility, display` + `transition-behavior: allow-discrete`, `overflow: clip`, `contain: layout`, all inside `prefers-reduced-motion: no-preference`.
- Gotchas:
  - "Do not put headings inside `summary`": JAWS/TalkBack expose summary as a button and drop the heading. If each item needs a heading, use a custom accordion (h3 > button, content div after it, `hidden="until-found"`).
  - Do not add arrow-key nav, roving tabindex or Home/End: arrows scroll long content.
  - Do not wrap every small accordion in a landmark/region. No visible group heading: `aria-label` on container.
  - Avoid exclusive accordions: users cannot compare items; content shifts away from screen magnifier view.
  - Always-open variant: `aria-disabled="true"` on open summary + preventDefault on click, keep it focusable, exclude from hover/cursor styles via `summary:where(:not([aria-disabled="true"]))`. `toggle` does not bubble: capture.
  - Expand/Collapse all: button with `command="--toggle-all"`, `aria-expanded` kept in sync (true only when every item open; VoiceOver ignores label-only change). `command` event does not bubble: capture. Without invokers, feature-detect `commandForElement` and use click.
  - Marker: `list-style:none`, own `::before` mask icon, rotate not swap (-90deg closed, 90deg for `:dir(rtl)`), marker next to label (before text preferred) not far right.
  - Find-in-page: closed content is findable (content-visibility:hidden); to exclude set `::details-content{display:none}` and `@starting-style{block-size:0}`.
  - Without `interpolate-size` (Firefox/Safari) it opens instantly: acceptable. Without `transition-behavior` content hides at collapse start.
  - `hidden="until-found"` unsupported in Safari: acts as plain hidden (not findable). `beforematch` must update aria-expanded.
  - Exclusive fallback if `name` unsupported: `Object.hasOwn(HTMLDetailsElement.prototype,"name")`.
- Detect: (source) `grep -E "aria-expanded|max-height.*transition|slideToggle|role=\"tab"` near FAQ; `summary h[1-6]`, `summary > h` (DOM `summary h1,summary h2,summary h3,summary h4`); (DOM) JS toggles on non-details; keydown ArrowDown/Home/End on accordion buttons; (DOM) `details[name]` used where comparison matters.
- Tag: [SHOULD] details-based; [MUST] not heading-in-summary only if headings are needed for nav (a11y regression, not a WCAG letter); animation [CONSIDER].
- Pass: 2, 4, 6
- Related: icons, animate-to-intrinsic-sizes, animate-element-entry-exit, custom-button-actions, search-hidden-content


[[category: ui-components]]
### app-menus | ui-components | Baseline: mixed (focusgroup limited; popover/invokers/:has newly-widely; anchor positioning newly)
- Legacy to flag: nav bars built as `<ul role=menubar>` with per-item JS, hover-only dropdowns, a row of menu buttons each its own Tab stop that claims menubar semantics, site-navigation links given `role=menu`.
- Modern rule: `role="menubar"` + `aria-label` on container of top-level triggers (direct children, each trigger immediately followed by its `popover="auto"` menu from the `menu` guide). Roving tabindex (0 on first, -1 others), preview on focus via `menu.showPopover({source: trigger})`, ArrowLeft/Right between triggers, hover switching only when a menu is open.
- Gotchas:
  - Only for application command bars (File/Edit/View); not for site nav or a few unrelated menu buttons.
  - Do not put top-level triggers in a focusgroup (needs preview-on-focus and menu switching).
  - Style bar as one continuous strip, no gaps/borders; active trigger (`aria-expanded=true`) needs visible style.
  - Enter/Space on a previewed trigger must be left to native `toggle-popover` (script must not intercept).
  - Ignore focus from the trigger's own menu and from window refocus (flag on window blur) or app-switch reopens menu. Hide preview on blur unless focus moved in.
  - ArrowLeft/Right never land inside a menu; ArrowDown enters. ArrowRight on submenu item without child closes hierarchy and previews next top menu.
  - Hover: `focus({focusVisible:false})`. `focusin` closer must treat menubar as inside.
  - Instant switching: `[role=menubar]:has(> [popover]:popover-open) > [popover]{transition:none}` in no-preference block.
  - Shift+Tab returns to last arrowed trigger (guide says either behaviour OK; stay consistent).
  - Fallbacks: no anchor positioning -> position from script, gate with `@supports (position-area: block-end)`; no `sign()` -> clamp trick; polyfill cannot fully emulate top layer so wrap `translate/filter/transform` (containing-block creators) in `@supports selector(:popover-open)`.
  - Verify list: one Tab stop, arrows, hover, window focus, leaving.
- Detect: (DOM) `[role=menubar]`; (source) `onmouseover` dropdowns; (manual) Tab count across triggers, hover-only open.
- Tag: [SHOULD] when the widget claims menubar; [CONSIDER] otherwise (rare pattern).
- Pass: 4, 6, 7
- Related: menu, context-menu, navbar


[[category: ui-components]]
### breadcrumbs | ui-components | Baseline: mixed (corner-shape, border-shape limited Chromium-only; sibling-index newly 2026-08-18)
- Legacy to flag: `<div>`/`<ul>` trails with literal "/" or ">" text separators, current page as plain text, no `nav` label, pill/chip trails without separators, chevron `<img>`.
- Modern rule: `<nav aria-label="Breadcrumbs"><ol><li><a>` ; last item `<a aria-current="page">`; separator via CSS `li + li::before{content:"/" / ""}` (empty alt hides from AT). Flex wrap + gap on the `ol`.
- Gotchas:
  - Use `ol`, not `ul` (order = hierarchy). Unique label per nav landmark.
  - "DO NOT drop the separator in chip-like styles": pills/tags/segmented bars without one read as tabs or filters. Plain text without a divider is weak.
  - Underline links at rest or on hover+focus (not color alone); AA 4.5:1 on link/hover/current; non-color cue on current (weight); focus outline 3:1; lift focused link `position:relative;z-index:1`; negative `outline-offset` on shaped/clipped segments.
  - Forced colors: restore border + underline on `[aria-current=page]`; masked icon dividers need `forced-color-adjust:none` and `CanvasText`.
  - Bar variant must not wrap: container query stack to column just above natural width, 1px `border-block-start`, chevron rotated, fixed radius (999px becomes oval when tall), round the container not the links, end links same end radius.
  - Shapes: prefer `corner-shape: bevel` + asymmetric `border-radius` (logical corners flip for RTL) over `border-shape` (needs explicit `:dir(rtl)` polygon mirror). Overlap via negative inline margin; stacking with `sibling-count()/sibling-index()` z-index; focused li lifted via `:has(> a:focus-visible)`.
  - Fallback: rounded corners are NOT an acceptable fallback for slants/arrows. Base = plain bordered rectangles + separator; put shape, radii, padding, overlap margins and `content:none` separator inside `@supports (corner-shape: bevel)` (and `z-index: sibling-index()` for arrows). `border-shape` fallback = `clip-path: var(--shape)`, and under `forced-colors` drop clip, use `2px solid LinkText` border + "›" separator.
  - Optional: sibling menu via separate button (never inside `<a>`); long trails (>3) collapse middle, keep first + last two, full trail without JS; never truncate current page.
- Detect: (source) `grep -E "breadcrumb"` then check markup; (DOM) `nav` without `aria-label`, `ul` breadcrumb, separator text nodes in `li` / `<span>/</span>`, last item lacking `aria-current`; (DOM) computed `::before` content on `li+li`; (screenshot) chip trail with no separator.
- Tag: [SHOULD] nav/ol/aria-current; [MUST] contrast 4.5:1 and non-color cue (WCAG AA 1.4.3/1.4.1); shapes [CONSIDER].
- Pass: 2, 3, 6
- Related: menu, icons, single-line-overflow


[[category: ui-components]]
### card | ui-components | Baseline: widely/newly (subgrid, container queries, :has)
- Legacy to flag: `<div class="card">` with `onclick` navigation, whole-card `<a>` wrapping buttons/links (nested interactives), `.card__body/.card__header` wrapper soup, CSS `order` re-sequencing, viewport media-query card layout, duplicate "Read more" links, `div` cards faking radio choices, border-width/padding changes on selection.
- Modern rule: `<article>` root; regions as direct children in order media (img/picture/video/svg first child), header (heading, `hgroup` only with subtitle, `header` if byline/badge), content (single p/ul/dl bare; several elements in one `div`), `footer` for independent actions. Whole-card single destination: one `<a>` wrapping the `<article>` only if no other interactive inside. Otherwise stretched link: `a.card-link::after{content:"";position:absolute;inset:0}` on `.card:has(a.card-link){position:relative}`. Choice cards: `<label class="card">` with direct-child checkbox/radio, `:has(> :checked)`.
- Gotchas:
  - `.card-link` on exactly one link (heading link); other links/buttons get `position:relative; z-index:1`, never z-index on whole containers.
  - Put hover/focus ring on the card (`:has(a.card-link:focus-visible)`), remove outline from the stretched link.
  - A "read more" may share the heading URL only with visually hidden descriptive suffix that starts with visible text (`Read more<span> about poached eggs</span>`); no other duplicate-URL footer links.
  - Wrapping `<a>` makes the accessible name all card text: keep short, else stretched-link.
  - Media: `aspect-ratio` + `object-fit: cover` on the img itself; `alt=""` decorative; no `.media` wrapper around plain img.
  - `container-type: inline-size` on card, `@container` rules; media side column only via `.card:has(> img)`; no empty media column.
  - Aligned grids: `subgrid` over four row tracks (media, header, content, footer).
  - Choice cards: never change border-width/padding/font-weight on select; use transparent border changing color/outline/box-shadow. Hidden radio: keep focusable, never `display:none`, add non-color indicator.
  - Dropdown of card options: native `<select>` `appearance: base-select` + `::picker(select)`.
  - Use `<button>` if click triggers an action, not link.
- Detect: (DOM) `[onclick]` on `.card`, `a` containing `button/a/input`, `div.card` with role=link, `label.card` radios with display:none/visibility; (source) `.card__` wrappers, `order:` in card CSS, `@media (min-width` for cards, `border-width` in `:checked`; (DOM) multiple links to same href in a card.
- Tag: [MUST] no nested interactive content inside `<a>` (invalid, breaks AT); hidden-radio focusability [MUST] (WCAG 2.1.1/2.4.7); rest [SHOULD].
- Pass: 2, 4, 6
- Related: css-layout, custom-select-picker-layouts


[[category: ui-components]]
### carousel | ui-components | Baseline: widely (scroll snap, scroll-behavior); newly (scrollend, sibling-index, scroll-driven animations); limited (overscroll-behavior: no Safari; snap events: Chromium)
- Legacy to flag: Swiper/Slick/Owl-style JS carousels, transform-translate sliders, autoplay without controls, dots as unlabeled divs, tiny dots, color-only active dot, cloned slides for looping.
- Modern rule: native scroller `overflow-x:auto; scroll-snap-type:x mandatory; overscroll-behavior-x:contain`, slides `flex:0 0 100%; scroll-snap-align:center`. HTML `<button>` Previous/Next (placed before track in DOM) + one named marker button per slide. Use `scrollBy()` to adjacent slide, not fixed width. Loop via CSS `order` parking on first/last slide with `--current`, not cloning.
- Gotchas:
  - Named `region`/section with `aria-roledescription="carousel"`; each slide `role=group` `aria-roledescription=slide` `aria-label="2 of 4"` (original index; localized; do not renumber on parking).
  - Polite visually hidden `role=status` announces "Slide N of M" only after scroll settles and only when settled slide changed; silent on load.
  - Track gets `tabindex=0`, `role=group`, label.
  - "Do not use `::scroll-button()` or `::scroll-marker` for now."
  - Targets >= 24x24 CSS px (WCAG 2.5.8) via padding/pseudo/transparent border with `background-clip: padding-box`, not wide gaps; non-text contrast 3:1 (1.4.11); active marker not by color alone (1.4.1): outline or bigger size; `aria-current="true"` on active marker.
  - If prev/next becomes disabled while focused, move focus to the opposite control. Loop by default when >= 3 slides; disable at ends only if finite.
  - Use `overscroll-behavior-x/-y` never the shorthand (blocks page scroll in other axis).
  - `touch-action: manipulation` on track and buttons; `scroll-behavior: smooth` only inside `prefers-reduced-motion: no-preference`; scroll-driven effects optional, same media query.
  - Do not intercept keys from links/fields/buttons; keep `:focus-visible`.
  - Scripting: update marker live via rAF-throttled scroll listener; skip while a click has a pending target (Safari stutter); settle on `scrollend` (debounced scroll fallback), single handler, never reorder/re-scroll while a scroll is in flight; ignore stale scrollend; rapid clicks build on pending target.
  - Looping details: do not clone/move DOM; `--current` has no CSS default; park last before first (`order:-1`) when current is 0/1, first after last (`order:1`) when current is last/second-last; set only on `:first-child/:last-child`; on park change, `scroll-snap-type:none` + measure offset + compensating instant scroll in same task, lock `overflow-x:hidden` and restore two rAFs later (iOS Safari flicker); marker clicks set `--current: initial` first (no overflow lock, Safari won't scroll on locked track) then replay held prev/next clicks. Without `sibling-count()` set `--children-count` only when `!CSS.supports("order: sibling-count()")`; do not wrap parking rules in @supports.
  - Peek layouts: smaller flex-basis.
- Detect: (source) `swiper|slick|owl-carousel|flickity|glide`; `transform: translateX(-` in slider JS; `setInterval` autoplay; (DOM) dots with `div`/`span` and no `button`, no `aria-roledescription`, dots < 24px (`getBoundingClientRect`), active dot differs only in color; missing `prefers-reduced-motion` guard on smooth scroll; (manual) autoplay with no pause (WCAG 2.2.2).
- Tag: [MUST] target size 24px, 1.4.11, 1.4.1, keyboard operability (WCAG AA); native scroll+snap [SHOULD]; looping/scroll effects [CONSIDER].
- Pass: 2, 4, 6
- Related: carousel-snap-highlights, scroll-progress-indicator, carousel-slide-effects, scroll-snap-state-sync


[[category: ui-components]]
### checkbox | ui-components | Baseline: limited for accent-color (Safari only 26.2); widely for masks
- Legacy to flag: hidden native checkbox + sibling `label::before` fake box, `display:none`/`opacity:0` inputs losing focus, `outline:none` on checkbox, JS-toggled `.checked` classes, image-sprite checks, 14px checkboxes, indeterminate faked with a class.
- Modern rule: keep the real `<input type="checkbox">` with associated `<label>` (nest or `for`). Light touch: `accent-color` + relative `inline-size:1.25em; aspect-ratio:1`. Fully custom: `appearance:none; display:inline-grid; place-content:center;` border, `::before` check drawn with `mask` (SVG data URI) on `currentColor`, `scale 0 -> 1`, `:checked` and `:indeterminate` swap `--checkbox-icon`. Indeterminate only via `el.indeterminate = true` in JS (no attribute).
- Gotchas:
  - `appearance:none` removes default size: set explicit `--checkbox-size` / icon size in em; icon smaller than box.
  - Focus: `:focus-visible` outline 2px, offset 2px; never `outline:none`; focus ring >= 3:1; checked/indeterminate color >= 3:1.
  - Hit target >= 44x44 via label (`min-block-size:44px`, inline-flex, gap) while visual box in relative units.
  - `:disabled`: opacity .5 + `cursor:not-allowed`.
  - Transition in `prefers-reduced-motion: no-preference`; mask icon needs `@media (forced-colors: active)` `background-color: CanvasText`.
  - Safari accent-color may keep white/black indicator and alter background: test light and dark in Safari; do not assume auto-contrast. Unsupported browsers ignore accent-color (progressive enhancement).
- Detect: (DOM) input checkbox with `display:none` / `visibility:hidden` / `opacity:0;width:0`, no associated label (`input:not(:has(+label))` check `labels.length`), computed `outline-style:none` on `:focus-visible`, box < 24px / label hit area < 44px, `appearance:none` boxes without `:focus-visible` rule; (source) `.indeterminate` class, `:focus {outline:0}`.
- Tag: [MUST] visible focus + label association + 3:1 (WCAG A/AA 2.4.7, 1.3.1, 1.4.11); 44px target [SHOULD] (exceeds 2.5.8's 24px AA); rest [SHOULD].
- Pass: 3, 6
- Related: icons, card (choice cards)


[[category: ui-components]]
### context-menu | ui-components | Baseline: mixed (popover newly; anchor positioning stated limited; focusgroup limited)
- Legacy to flag: `contextmenu` handlers building absolutely-positioned div menus with manual x/y math, right-click-only menus, a single shared menu element reused across items, hover-revealed "..." buttons, jQuery contextMenu plugins.
- Modern rule: menu content from the `menu` guide in a `popover`. Right-click path: zero-size `position:fixed` `.menu-anchor` moved to `clientX/Y`, `popover.showPopover({source: menuAnchor})`. Visible-button path: `<button command="toggle-popover" commandfor="context-menu" aria-haspopup="menu" aria-expanded aria-label="Actions for item 1">`. Position `position-area: block-end span-inline-end` + `position-try: flip-inline, flip-block, flip-start`. Recommended: right-click + always-visible button.
- Gotchas:
  - Right-click-only is acceptable only when item selection exposes same actions elsewhere (e.g. toolbar).
  - Menu not reused across items; unique id each. Include item name in each trigger's `aria-label`.
  - Button must be >= 24x24 CSS px if over interactive content; else no interactive element within 12px radius and no overlap with other undersized targets' 24px circles (WCAG 2.5.8). Keep button always visible (voice control, cognitive): avoid hover/focus-only reveal.
  - `showPopover({source})` is MANDATORY to establish implicit anchor; `command` also sets anchor, no `anchor-name` needed. Differentiate triggers via `event.source` in `beforetoggle`, set attribute e.g. `[popover][source="button" i]`.
  - Long-press open is not universal (not iOS Safari). Handler opens on `pointerup` with `button===2 || ctrlKey` and `contextmenu` only preventDefaults.
  - Fallbacks: no anchor positioning -> manual left/top (does not handle overflow); no ToggleEvent source -> set `position-area` per trigger; focusgroup polyfill `@microsoft/focusgroup-polyfill` only when `!Object.hasOwn(HTMLElement.prototype,'focusGroup')`, use attributes not the property, add `focusgroup="none"` to hidden items.
- Detect: (source) `addEventListener('contextmenu'` + `style.left/top` math; `oncontextmenu`; (DOM) triggers with `opacity:0` until hover, `aria-label` identical across rows, one menu id used by many items.
- Tag: [SHOULD] visible trigger alternative to right-click; 24px target [MUST] (WCAG 2.5.8 AA).
- Pass: 4, 6, 7
- Related: menu, app-menus


[[category: ui-components]]
### copy-button | ui-components | Baseline: newly (invokers); widely (Clipboard.writeText); popover newly
- Legacy to flag: per-button `onclick` wiring with `ClipboardJS`/`document.execCommand('copy')` only, bare "Copy" buttons repeated, tooltip-only feedback, disabling the button while "Copied!" shows, `display:none` until hover.
- Modern rule: `<button type="button" command="--copy" commandfor="snippet" aria-label="Copy CSS code">` + sibling `<span role="status">` bubble; one `copy()` using `navigator.clipboard.writeText` (input/textarea via `.value`, else `innerText.trim()`); listen to `command` event in capture on document, `event.source`=button, `event.target`=commandfor element.
- Gotchas:
  - Custom commands MUST start with `--`. `command` events do not bubble: capture.
  - Live region (the bubble) must be outside the button (button children are presentational) and empty until copy. Show/hide with `opacity`, not `display:none/visibility:hidden`. Clear text after ~2s so no stale "Copied" in browse mode.
  - Report failure as well as success ("Copy failed"); not color alone (swap icon copy -> check).
  - Never disable the button for feedback (drops focus, announces unavailable, blocks retry); clear timeout, restart animation on repeat.
  - Min size 24x24 via `min-inline-size/min-block-size`. Icon-only needs `aria-label`; visible text button: no differing aria-label (label in name).
  - Reduced motion: replace animations with opacity fade.
  - Repeated copyables: hide with `opacity` only, reveal on `:hover`, `:focus-within`, `:focus-visible`, `[data-copied]/[data-failed]` inside `@media (hover:hover)`; keep visible in-flow on `(hover:none)`; never `aria-hidden`/`inert`/`hidden`/`display:none`/`visibility:hidden` to hide. Give button opaque bg + border; `padding-inline-end` on `<pre>`.
  - Selection copy (optional, prose only, `(pointer: fine)` only): `popover="manual"`, `command="--copy-selection"`, save selected text first, `preventDefault()` on popover pointerdown, do not hide on feedback timeout (drops focus), temporary `tabindex=-1` on container when Escape hides while focus inside.
  - VoiceOver skips identical consecutive messages: append ` ` when message repeats. "Do not use `ariaNotify()` for this."
  - Fallback: no invokers -> click listener using `'CommandEvent' in window`; register only one path. `navigator.clipboard` needs secure context; last-resort `execCommand('copy')` via offscreen readonly textarea, synchronous inside click, restore focus.
- Detect: (source) `clipboard.js|ClipboardJS|execCommand\('copy'\)`, `onclick="copy`; (DOM) copy buttons with identical accessible name, `[disabled]` toggled after copy, `:hover`-only reveal using `display:none/visibility:hidden`, aria-live inside button.
- Tag: [SHOULD] invokers + status region; failure feedback and keyboard reachability [MUST] (WCAG 2.1.1, 4.1.3 status messages AA).
- Pass: 4, 5, 6
- Related: icons, custom-button-actions


[[category: ui-components]]
### dark-mode-toggle | ui-components | Baseline: newly/widely (`light-dark()`, `:has()`, color-scheme meta)
- Legacy to flag: always-visible header sun/moon toggle on non-developer sites, `.dark` class on html as only source of truth, `prefers-color-scheme` ignored by default, theme flash on load, `matchMedia` listener that deletes the stored value, hardcoded `color-scheme: light|dark` on root.
- Modern rule: three-state model (system = no stored value, `light`, `dark`) stored in `localStorage`, reflected in `<meta name="color-scheme" content="light dark|light|dark">`; CSS maps meta back: `:root{color-scheme:light dark; &:has(> head > meta[name=color-scheme][content=dark]){color-scheme:dark} ...[content=light]{color-scheme:light}}`. Colors via `light-dark()`.
- Gotchas:
  - Meta is only a presentational hint: author `color-scheme: light dark` overrides it, so updating meta alone is a no-op without the mapping above.
  - Base declaration MUST stay `light dark`; CSS must not depend on JS (no JS => follows system).
  - FOUC: tiny inline script (not module, not defer) right after the meta: `meta.content = localStorage.getItem("color-scheme") ?? "light dark"`; wrap in try/catch if storage may throw but still apply theme. Handle `storage` event for other tabs.
  - Do NOT use `matchMedia` to remove stored value when system matches (OS auto-switches by time; would make pinning impossible). Check divergence only at store time.
  - Two-state toggle: target = opposite of currently rendered scheme; store literally only if it differs from system; if equal to system, remove stored value. UI MUST support reverting to system. Icon shows resolved value when system.
  - Three-state (Light/Dark/System) only in a settings surface or with context-aware schemes; "System" shows current ("System (Currently light)").
  - Most sites need no persistent toggle: default to system, put override in settings; do not add "just because dev sites have it".
  - Non-color branching: `:root:has(> head > meta[content=dark])` combined with `(prefers-color-scheme)` (see `selector-atrule-combinations`); do not rely solely on JS `.dark` class; `<source>` with `display:none` does not work, use two elements; toggle options in markup (icon + visually hidden "Switch to dark theme"), hide inactive via selectors (`display:none` also removes it from AT).
- Detect: (source) `classList.toggle('dark')`, `localStorage.setItem('theme'`, `color-scheme: dark` hardcoded on `:root`, `matchMedia('(prefers-color-scheme` removing storage; (DOM) `meta[name=color-scheme]` absent; header toggle with icon-only no label; (screenshot) flash on reload.
- Tag: [SHOULD] follow system by default; [CONSIDER] toggle; WCAG: icon-only toggle without name is A fail (4.1.2) [MUST].
- Pass: 3, 5, 7
- Related: dark-mode, selector-atrule-combinations, icons


[[category: ui-components]]
### dialog | ui-components | Baseline: widely (modal dialog); newly (invokers, popover); limited (`closedby` no Safari, overscroll-behavior no Safari)
- Legacy to flag: `div role="dialog" aria-modal` overlays with JS focus traps, `inert` toggling, custom Esc handlers, `body{overflow:hidden}` / `position:fixed` scroll locks, bare `show()` or `open` attribute for modals, `<dialog>` used for menus/tooltips, jQuery UI/Bootstrap modals.
- Modern rule: `<dialog>` + `showModal()` or `<button command="show-modal" commandfor="id">`; close via `<form method="dialog">` or `command="close"`; `closedby`: `closerequest` (default for modal), `any` (click-outside), `none`. Non-modal panels: `<dialog popover="auto|manual">` or `dialog.show()`. Menus/tooltips/toasts: plain `popover` element, not dialog.
- Gotchas:
  - MANDATORY: no `role=dialog`, `aria-modal`, focus trap, `inert`, Esc handler; no `show()`/`open` attr for modals.
  - MANDATORY scroll containment: `dialog:modal{overscroll-behavior:contain}` and `dialog::backdrop{overflow:hidden;overscroll-behavior:contain}`; never `overflow:hidden`/`position:fixed` on html/body. Do not feature-detect overscroll-behavior with @supports (reports true on non-scrollable). Safari: progressive enhancement only.
  - Name with `aria-labelledby` (heading) or `aria-label`; `autofocus` on primary control, or on safe action (Cancel/Keep) in destructive confirm; do not write focus-return code (browser returns to invoker).
  - Modal title uses level-1 heading; one consistent level.
  - `returnValue`: read in `close`, then reset to `''` (Esc sets none; browsers differ). `cancel` for Esc/`request-close`; do not rely on preventDefault for repeated Esc without user activation. `command="request-close"`/`requestClose()` fires cancel first and ignores `closedby`.
  - Unsaved changes: `closedby="none"` + explicit confirm; keep guard in `cancel` handler too (closedby unsupported in Safari: Esc fires cancel then closes). Explain stayed-open via visible message referenced by `aria-describedby` on focused control; reserve its space with `visibility`, place destructive button where nothing moves so a double click cannot discard.
  - Never set `display` on `dialog` unconditionally (breaks closed state): scope `dialog[open]`.
  - Non-modal dialogs: visible close button; place where minimal content is covered; guide text says "ensure that focused elements are completely obscured" (see doubts).
  - Close-on-outside fallback: use pointer coordinates vs `getBoundingClientRect`, require pointerdown and pointerup outside (target check closes on padding/gaps).
  - Invoker fallback: `'commandForElement' in HTMLButtonElement.prototype` else `import('invokers-polyfill')`.
  - Rule order: pick Rule 1 (modal) if unsure; Rule 2 non-blocking; Rule 3 not a dialog.
- Detect: (DOM) `[role=dialog][aria-modal]` on non-dialog; `dialog[open]` set by attribute; `body{overflow:hidden}` while a modal is open (computed on html/body); `dialog` used as dropdown; focus-trap libs (source `focus-trap|a11y-dialog|react-modal|tabindex trap`); (source) `keydown` Escape handlers; `dialog` missing accessible name (`dialog:not([aria-label]):not([aria-labelledby])`); `dialog{display:flex}` unscoped.
- Tag: [SHOULD] native modal (a custom trap is allowed but error-prone); [MUST] accessible name and focus return/containment outcomes (WCAG 4.1.2, 2.4.3).
- Pass: 2, 4, 6
- Related: declarative-dialog-popover-control, prevent-page-scroll-under-modal-dialog, animate-to-from-top-layer, drag, persistent-top-layer-ui


[[category: ui-components]]
### hovercard | ui-components | Baseline: limited (Interest invokers Chromium 149+ only; `popover="hint"` Chrome/Edge 151, Firefox 153, no Safari; anchor positioning stated limited here)
- Legacy to flag: `mouseenter`-driven div previews, Tippy/Popper hovercards with `title` tooltips, previews with no keyboard/focus path, hover-only essential content, cards with a redundant link to the same destination, JS-timed delays.
- Modern rule: trigger `<a href interestfor="id">`; card `<div id popover="hint">`. Delays via `interest-delay: 0.2s 0.1s` (default 0.5s). Position with `position-area: block-end span-inline-end` + `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline`. Entry/exit with `@starting-style` and `transition: opacity, transform, display, overlay` + separate `transition-behavior: allow-discrete`, inside `prefers-reduced-motion: no-preference`.
- Gotchas:
  - Supplemental only: "Only use hovercards to provide supplemental information ... never information that is not available in any other way." NVDA browse mode skips descriptions.
  - A11y wiring script required (run before polyfill, on DOM ready, re-callable): if hint text equals trigger accessible name do nothing; else `role=tooltip` on hint; no-name trigger -> `aria-labelledby`; trigger that also opens hint on activation (`popovertarget`/`commandfor`, toggletip) -> `aria-expanded` synced from `toggle` event (capture on document; `toggle` does not bubble; trigger owned by script only); else `aria-describedby`, never `aria-expanded` on links/action buttons. Do not override author ARIA; no `aria-haspopup`, no live region; do not force hidden hint open.
  - Do not attach activation-opened hint to a control already using `aria-expanded` (menu button).
  - Never move focus on interest (WCAG 3.2.1 On Focus): no autofocus/focus().
  - Do not add a duplicate link inside card.
  - Zero start delay when another card already open: `.container:has(> li > a:interest-source) [interestfor]{interest-delay-start:0s}`; keep `:has()` scoped small.
  - Polyfill `interestfor` (feature-detect `interestForElement` on `HTMLButtonElement.prototype`; bundle rather than CDN). Polyfill CSS: classes `.interest-source/.interest-target` -> `:is(:interest-source,.interest-source)`; delays need CSS variables `--interest-delay-start` assigned to the property. Popover polyfill does not polyfill `hint`: unknown value becomes `manual`, so cards may stay open unless dismissed on loseinterest.
  - Anchor polyfill `@oddbird/css-anchor-positioning`: needs explicit unique `anchor-name`/`position-anchor` (no implicit anchors), `anchor()` insets instead of `position-area`+fallbacks, never wrap polyfilled rules in `@supports`. Without polyfill: gate `inset:auto;margin:0` inside `@supports (position-area: block-end)` or popover strands at (0,0); optional bottom-bar fallback.
  - Optional cross-document morph: `@view-transition{navigation:auto}`, assign `view-transition-name` only on `:popover-open`, destination `<link rel="expect" href="#main-content" blocking="render">`; MANDATORY when used. Not in Firefox.
- Detect: (source) `mouseenter|onmouseover` + `getBoundingClientRect` card positioning, `tippy(`, `data-tooltip`, `title=` on links used as previews; (DOM) hover-only previews with no `:focus` path, `[popover=hint]` without `interestfor`.
- Tag: [MUST] keyboard/focus parity and no focus-steal (WCAG 2.1.1, 1.4.13 hover/focus content, 3.2.1); hint/interest API [CONSIDER] (limited support).
- Pass: 4, 5, 6
- Related: interest-triggered-tooltips, consistent-cross-document-transitions, menu


[[category: ui-components]]
### menu | ui-components | Baseline: mixed (focusgroup limited Chromium 150; popover/invokers/:has newly-widely; anchor positioning newly; ToggleEvent.source newly)
- Legacy to flag: `div role=menu` with hand-written roving tabindex/arrow code, `aria-haspopup` on nav link dropdowns, hover-only submenus, JS-computed popup coordinates, hover menus with fragile `mouseleave` timers, `<menu>` element misuse, `role=menuitem` pasted onto navigation links.
- Modern rule: trigger `<button commandfor command="toggle-popover" aria-haspopup="menu" aria-expanded>` immediately followed by `<div popover="auto">` containing a nested `<div focusgroup="menu nomemory" aria-labelledby="trigger">` of `<button type=button>` / `<a href>` items; submenus are `popover="auto"` placed after their trigger inside the parent focusgroup. Anchor via implicit anchor (command/`showPopover({source})`), `position-area: block-end span-inline-end`, submenu `inline-end span-block-end`, fallbacks `flip-*` then `@position-try --below`.
- Gotchas:
  - Menu pattern only for composite widget with one tab stop and arrow keys. Short link list users Tab through = navigation: no focusgroup, no `role=menu/menuitem`, no `aria-haspopup=menu` (see `navbar`). Content does not decide roles.
  - Do NOT put `role=menu/menuitem` in shared markup (explicit roles block focusgroup inference); only in unsupported-browser fallback. Exceptions: `role=menuitemcheckbox` / `menuitemradio` (+`aria-checked`, radios in `role=group` with `aria-label`), `<hr>` separators (never styled div). Do not use `<menu>` element.
  - focusgroup goes on a nested div, not the popover (Chromium drops behavior otherwise). `nomemory` = reopen at first item.
  - Do not use `popovertarget`/`popovertargetaction` (use `commandfor`); popover placed directly after trigger so no implicit `aria-details`. Name menu via `aria-labelledby` -> trigger (`aria-label` when no trigger).
  - Keyboard: Enter/Space/click toggle natively (script must not intercept); keyboard open enters first enabled item, pointer open leaves focus on trigger; ArrowDown opens+enters; Esc closes one level and restores focus; submenu: ArrowRight enters, ArrowLeft/Esc closes only that level (`stopPropagation`); Tab leaves and closes all, no trap; Home/End first/last.
  - Move focus in `toggle`, not `command` (fires before open). HTML restores focus only for first popover in a stack: restore to submenu trigger yourself before `hidePopover()`. Do not override `focusVisible`. `aria-expanded` set only in `toggle`.
  - Pointer: hover focuses items without ring (`pointermove` -> `focus()`), `:hover` and `:focus-visible` styled separately; submenu preview after delay; safe-triangle bridge (`::before` with `clip-path: polygon`, `--pointer-x/-y`, `data-bridge`, 300ms stop, only `(hover:hover)`, skip `--below`). Known difference: click on submenu trigger toggles (accepted).
  - A submenu trigger never also runs a command.
  - Checkable: Enter toggles and closes, Space toggles and stays open (APG); radios close on either; wait ~300ms before closing for check visibility.
  - Narrow screens: `--below` fallback with `min-inline-size:0`, `max-inline-size: calc(100% - 1rem)`; submenu wider than area silently covers trigger. Verify at 375px.
  - Animation optional: < 150ms, opacity + small translate, `prefers-reduced-motion: no-preference`, `@starting-style`, `transition-behavior: allow-discrete` after `transition`. Polyfill: `translate/transform` on popover makes containing block for submenus: wrap in `@supports selector(:popover-open)`.
  - Items: fixed-size leading icon/check slot (`::before`), `.hint` span `aria-hidden` margin-inline-start:auto; `[aria-checked=true]::before` specificity must be >= base. No subgrid for rows. Typeahead not provided.
  - Fallbacks: focusgroup missing -> `'focusGroup' in HTMLElement.prototype` false -> script sets `role=menu`, `menuitem`, arrow/Home/End handling (never when native exists); anchor missing -> script `left/top` inside `@supports not (position-area: block-end)`; no `source` in ToggleEvent -> unique `anchor-name`/`position-anchor` from script; no `:has()` -> class on popover; no `sign()` -> clamp trick.
  - Verify list: Tab/Esc/pointer/command focus ring/submenu diagonal/375px/check marks/no `popovertarget` or `aria-details`.
- Detect: (DOM) `[role=menu]` w/o `focusgroup`; `[role=menuitem]` on nav links; `aria-haspopup` on link lists; popover menu with `popovertarget`; submenu `popover=manual`; (source) `tabindex="-1"` roving code, `mouseenter` + `setTimeout` to close submenu, `top/left` computed in `getBoundingClientRect` for menus; (DOM) `<menu>` element; trigger lacking `aria-expanded`.
- Tag: [SHOULD] (a11y outcomes Esc/focus return/aria-expanded are WCAG 2.1.1/4.1.2 [MUST] when role=menu is claimed); focusgroup/anchor [CONSIDER] (limited support).
- Pass: 2, 4, 6, 7
- Related: app-menus, context-menu, navbar, viewport-aware-dropdowns


[[category: ui-components]]
### navbar | ui-components | Baseline: Popover newly (2025-01-27); anchor positioning newly (2026-01-13); @starting-style/transition-behavior newly; interpolate-size limited (Chrome/Edge only); content-visibility newly
- Legacy to flag: hamburger menus driven by a hard-coded breakpoint + JS class toggle; `role="menubar"/"menu"/"menuitem"` or `aria-haspopup="menu"` on site nav; arrow-key roving in site nav; `<details>/<summary>` for nested nav; custom click-outside/Escape/focus-restore handlers; current page marked by color only or by a `.active` class with no `aria-current`.
- Modern rule: one `<nav aria-label>` for all widths. Collapsed layout is the default: `<button popovertarget="site-menu" popovertargetaction="toggle" aria-controls>` opens `<ul popover="auto">` anchored with `anchor-name` / `anchor()`. Script adds `is-wide` to the header when the inline row fits (measure `scrollWidth <= clientWidth`), resets popover styling, and removes the `popover` attribute in wide mode. Current page: `aria-current="page"` as the CSS hook.
- Gotchas:
  - Links stay in normal Tab order: no `focusgroup`, no menu roles, no arrow handling (it is navigation, not an app menu).
  - Nested nav trigger is a `<button aria-expanded aria-controls>`; do NOT use `<details>/<summary>` ("summary" announced inconsistently by screen readers).
  - Submenu is an inline disclosure when narrow (script toggles `hidden` + `aria-expanded`), a `popover="auto"` floating list when wide. Set/remove `popover` via `setAttribute/removeAttribute`, not the JS property (polyfill race).
  - Resize logic: ResizeObserver on header and list; remeasure while inline always, while collapsed only when header width grew; add temporary `is-measuring` (`transition:none`) removed in rAF; removing `popover` closes it, so re-`showPopover()` if still collapsed. Do not infer layout from a hidden trigger.
  - Hover preview: `showPopover({source: trigger})` on `pointerenter` only if `(hover: hover)` and not touch; never open on keyboard focus; close on `focusout` to outside the `<li>`; `::before` bridge across margin gap; `height:auto` to stop Safari stretching the popover.
  - Place each popover immediately after its trigger so no implicit `aria-details`.
  - Current page not by color alone (WCAG 1.4.1); indicator contrast >= 3:1; adapt under `forced-colors: active`; visible `:focus-visible`.
  - Animation optional: `@starting-style`, `display` + `overlay` in `transition`, `transition-behavior: allow-discrete` as a SEPARATE declaration after `transition` (in shorthand, old browsers drop the whole rule); animate only opacity/translate; honor `prefers-reduced-motion`. Narrow slide-down: `interpolate-size: allow-keywords` behind `@supports`, `clip-path: inset(-6px)` not `overflow: clip` (clips focus ring).
  - Popover polyfill `@oddbird/popover-polyfill` only when `popover` missing on `HTMLElement.prototype`; combine `:is(:popover-open, .\:popover-open)`; no-JS must still work (no `no-js` class).
  - Anchor fallback: put an absolute `inset-block-start` BEFORE the `anchor()` declaration, no `@supports` needed.
  - Use logical properties, `dvw/dvh`.
- Detect: (source) `role="menubar"`, `role="menu"` inside `<nav>`, `<details>` inside `nav`, `@media (max-width` toggling a nav class; (DOM) nav list lacking `popover` when collapsed, no `[aria-current="page"]` link, `nav a` with current style but no aria-current; (screenshot) current page shown by color only; (manual) keyboard walk: arrow keys should NOT be needed.
- Tag: [SHOULD] preferred pattern; [MUST] only the color-alone current-page failure (WCAG 1.4.1) and unnamed/unreachable nav.
- Pass: 2, 4, 6, 7
- Related: menu, app-menus, icons, declarative-dialog-popover-control, viewport-aware-dropdowns, animate-element-entry-exit, animate-to-intrinsic-sizes, size-aware-styling, fluid-scaling


[[category: ui-components]]
### navigation-drawer | ui-components | Baseline: scroll snap widely; IntersectionObserver widely; popover API/inert widely; scroll-driven animations newly (2026-10-27); scroll-initial-target limited (Chrome/Edge 133); @property newly
- Legacy to flag: off-canvas menus moved with JS `transform` tweens, hand-written touch/pointer swipe code, `z-index` wars with a fake backdrop div, `display:none` toggles with no focus handling, no Escape or Close button.
- Modern rule: modal `<dialog>` + `showModal()` (drawer only) or `role="dialog" popover="manual"` element (when it is also a sidebar). Swipe surface is a horizontal `scroll-snap-type: x mandatory` scroller with two stops; backdrop opacity driven by a scroll-driven animation of a registered `@property --drawer-backdrop`; an `IntersectionObserver` on the sheet decides open/closed and then calls `close()`.
- Gotchas:
  - MANDATORY accessible name on the dialog (`aria-label`/`aria-labelledby`); trigger has `aria-expanded` + `aria-controls`; close button has `autofocus`; icon buttons need `aria-label`.
  - Explicit Close button, backdrop tap, Escape and swipe all required; swipe is not enough.
  - Wrap the scroll-driven block in `@supports (animation-timeline: scroll())` or unsupported browsers keep the backdrop permanently opaque; `@property` with `<number>` is REQUIRED or no fade.
  - Do not call `close()` in `closeDrawer()` (kills the slide-out); the observer calls it. Do not use `closedby="any"` (taps land on the full-viewport dialog and skip the animation).
  - `cancel` on Escape may be non-cancelable on repeated presses without user activation; handle `event.cancelable`.
  - Sheet height `100svh` not `dvh` (address bar jump). `overscroll-behavior: none`. `scroll-behavior: smooth` only under `prefers-reduced-motion: no-preference`; use `behavior:'auto'` in JS.
  - Without `scroll-initial-target`, jump-scroll to the closed stop then wait TWO rAFs before scrolling open.
  - Sidebar variant: `popover="manual"` REQUIRED (auto/hint light-dismiss fires mid-swipe); manual modality: `inert` on rest of page (include sibling header/footer), `aria-modal="true"` only while open, restore focus to trigger, Escape via `document` keydown (popovers fire no `cancel`), remove `role` while acting as sidebar, toggle with matchMedia.
  - No-popover fallback: `position:fixed` + z-index, sibling backdrop, `closeBtn.focus({preventScroll:true})`.
  - No-animation-timeline fallback: write `--drawer-backdrop` from a `scroll` listener.
- Detect: (source) `transform: translateX(-100%)` toggled by class, `touchstart/touchmove` handlers, `.overlay` divs; (DOM) side panel not `dialog[open]`/`[popover]`, no `inert` on page behind, no Close button; (manual) Escape, focus return, swipe, reduced-motion.
- Tag: [MUST] focus containment/inert and accessible name (WCAG 2.1.1/4.1.2 class failures if absent); [SHOULD] scroll-snap approach itself.
- Pass: 4, 6, 7
- Related: icons, persistent-app-tours (inert use), stack-drill-down


[[category: ui-components]]
### persistent-app-tours | ui-components | Baseline: Popover newly (2025-01-27); anchor positioning LIMITED here (Chrome/Edge 157, Safari 27, no Firefox)
- Legacy to flag: coach-mark/tour libraries drawing absolutely positioned divs with JS coordinates and a dimming overlay; tours auto-opened on load that steal focus; tooltips that rely on "click here" wording.
- Modern rule: `popover="manual"` element (guide uses `<dialog popover="manual" aria-labelledby>`) tethered with `anchor-name` / `position-anchor` / `position-area`, with a "Got it/Next" button using `popovertargetaction="hide"`.
- Gotchas:
  - MANDATORY: `popover="manual"`, `role="dialog"` + `aria-labelledby` heading, programmatic focus into the popover after opening.
  - Content must stand alone (no "New feature. Click here"); begin with a heading.
  - Do NOT move focus on page load: treat tours as supplemental (conflicts with the sample that focuses the button immediately, see Conflicts).
  - Place popover in DOM immediately before the control it describes; on dismiss, return focus to the related control.
  - WCAG: 1.4.4 resize 200%, 1.4.12 text spacing, 1.4.10 reflow at 320x256; 2.4.11 Focus Not Obscured: reposition or dismiss if the popover covers a focused control.
  - Initial tour sets `main.inert = true` and removes it when done; popover must not be inside the inerted element.
  - Anchor fallbacks: polyfill `@oddbird/css-anchor-positioning` (feature-detect `CSS.supports("anchor-name: --a")`; needs explicit unique `anchor-name`/`position-anchor`, no implicit anchors from `popovertarget`, no `position-area`+`position-try-fallbacks`, never wrap in `@supports`), or no-polyfill: gate `inset:auto; margin:0` inside `@supports (position-area: block-end)` else the popover is stranded at (0,0).
  - Popover polyfill caveats as in navbar.
- Detect: (source) tour libs (`intro.js`, `shepherd`, `driver.js`, `react-joyride`), `.tooltip-overlay`; (DOM) tour step not `[popover]`, focus not routed, `aria-labelledby` missing; (manual) load page: focus must stay put.
- Tag: [SHOULD] platform-native tour; [MUST] WCAG 2.4.11/1.4.10/1.4.12 compliance.
- Pass: 4, 5, 6
- Related: persistent-toast-notifications, navigation-drawer


[[category: ui-components]]
### persistent-toast-notifications | ui-components | Baseline: Popover newly; ariaNotify() newly (2026-09-14; Chrome 141, Firefox 150, Safari 27); anchor positioning limited; transition-behavior newly
- Legacy to flag: auto-dismissing toasts (setTimeout) with no pause, toasts in a `z-index` container with no region/name, announced via nothing or via assertive live regions, toasts that hold actions not available elsewhere, toasts used for critical errors.
- Modern rule: `popover="manual"` toasts in one consistent container `<div role="region" aria-label="Notifications">`, announced with `ariaNotify()`, dismissed by a keyboard-focusable close button with `popovertargetaction="hide"`. Prefer persistent toasts.
- Gotchas:
  - Use toasts only for non-critical supplemental info; critical info belongs in inline banners or dialogs. Use sparingly.
  - MANDATORY: info must also be available by other means (not only in a vanishing toast).
  - If auto-dismiss: pause while focus is on a control inside the toast.
  - Announce only the toast's visible text, not control names; if actions exist (besides close) append "Actions available".
  - Close button focusable without stealing focus on appear; after manual dismiss move focus to next toast, else prior location.
  - Top-layer popovers ignore parent z-index: stack within a layout group; `sibling-index()` fallback is `popover + popover { margin-top }`.
  - `transition-behavior: allow-discrete` as separate declaration; non-animated version under `prefers-reduced-motion`; no JS-class fallback guidance if unsupported.
  - DON'T: show toasts when focus redirection occurs at the same time (cancels the announcement); use toasts inside modal dialogs; show them behind an open modal (suppress until it closes); put actions in toasts that are not permanently available elsewhere.
  - WCAG 1.4.4, 1.4.12, 1.4.10 apply.
  - Optional: history of past toasts, per-type customization, non-visual cue (sound) for magnifier users.
  - ariaNotify fallback: pre-existing `aria-live="assertive"` container on load, plus preceding context text (hidden class `inclusively-hidden`, not defined in guide).
- Detect: (source) `setTimeout(() => toast.remove(), n)`, `aria-live` toast divs, snackbar libs; (DOM) toast container without `role=region` + name, toast without a close control, `role="alert"` for trivial confirmations; (manual) trigger a toast while focus is in a form, and while a modal is open.
- Tag: [SHOULD] platform pattern; [MUST] for info only in a disappearing toast and for resize/reflow/spacing.
- Pass: 4, 5, 6
- Related: persistent-app-tours, animate-element-entry-exit (via transition note)


[[category: ui-components]]
### progress | ui-components | Baseline: accent-color LIMITED here (Safari 26.2); revert-rule newly (2026-09-14); native `<progress>` styling otherwise
- Legacy to flag: `<div class="bar"><div style="width:40%">` bars with `role="progressbar"`; a spinner used where a determinate value is known; `aria-busy` + `aria-describedby` on unnamed div; `border-radius`/`background` applied to `<progress>` without `appearance:none` (silently kills default look).
- Modern rule: native `<progress value max>` with a label (`<label for>`, `aria-labelledby`, or `aria-label`). Light styling: `accent-color`, `inline-size`, `writing-mode: vertical-lr`, post-paint effects. Anything else needs `appearance: none` plus per-engine pseudo-elements.
- Gotchas:
  - `border-radius`, `background`, `border` silently disable default styling; don't add them "just in case".
  - Do NOT group `::-webkit-progress-value` and `::-moz-progress-bar` in one rule (whole rule invalid; `:is()` does not help). Each appears once; route state via custom properties.
  - `height`/`block-size` apply inconsistently across browsers; test.
  - Clip with `overflow: clip` or same `border-radius` on the bar, not `border-radius: inherit`.
  - Indeterminate: style the fill pseudo, animate real `inline-size` + `translate` (not `scale`, not margins; margins break RTL in Firefox/Chromium); use container `cqi` units, `margin-right:auto` in keyframes, reverse under `:dir(rtl)`.
  - Never `animation: none` on indeterminate (zero-width fill in Chromium); for reduced motion slow it (10s).
  - Do not set `tabindex` or `.focus()` on `<progress>`; announce completion with `role="status"`/`aria-live="polite"`.
  - Ensure contrast of fill vs track; indeterminate animation beside other content can distract.
  - Prefer spinners for most indeterminate waits; indeterminate bar only when about to become determinate. Use ring when space is constrained.
- Detect: (DOM) `[role=progressbar]` on non-`<progress>`; (source) `aria-busy` on div, `::-webkit-progress-value, ::-moz-progress-bar {` grouped; (screenshot) low track/fill contrast.
- Tag: [SHOULD] native element; [CONSIDER] custom animation.
- Pass: 3, 4, 6
- Related: spinner, progress-ring


[[category: ui-components]]
### progress-ring | ui-components | Baseline: @property newly (2024-07-09); background-clip: border-area LIMITED (Chrome 150, Edge 150, Safari 18.2; no Firefox); attr() with type() LIMITED (Chrome 133, Firefox 155; no Safari)
- Legacy to flag: SVG `<circle stroke-dasharray>` rings with `role="progressbar"` + hand-made aria-valuenow; canvas rings; divs with percent text and no progress semantics.
- Modern rule: native `<progress value max aria-label>` styled as a ring: `conic-gradient(fill calc(var(--value)*1%), track 0)` with `background-clip: border-area` and a transparent border for thickness, `--value: attr(value type(<number>))`, `@property --value` for smooth transition.
- Gotchas:
  - Center text `aria-hidden="true"`; if it shows another form ("3 of 5 files") set the same text in `aria-valuetext` on `<progress>` each update.
  - Hide native bars via `::-webkit-progress-bar`, `::-webkit-progress-value`, `::-moz-progress-bar`, `::slider-fill`.
  - MANDATORY `background-clip: border-area` (else gradient fills the box); fallback `@supports not` with `mask-image: radial-gradient` and `border: 0`; the `@supports` block needs a selector.
  - Forced colors strips the gradient: `forced-color-adjust: none` and `CanvasText`/`Canvas`.
  - Transition `--value` 0s by default, 0.4s only under `prefers-reduced-motion: no-preference`.
  - No `attr()` support: MutationObserver copies `value` into `--value`. No `@property`: ring just jumps (acceptable).
  - Do not put fallback text inside `<progress>`. `attr(value)` formula assumes `max=100`.
  - Optional success state `progress[value="100"]`.
- Detect: (source) `stroke-dasharray`/`stroke-dashoffset` rings, `role="progressbar"` on divs; (DOM) circular indicator that is not a `<progress>`; (DOM) `forced-color-adjust` absent on gradient rings.
- Tag: [SHOULD] native semantics over ARIA; [CONSIDER] the conic-gradient technique (support gaps).
- Pass: 3, 6
- Related: spinner, progress


[[category: ui-components]]
### scrollspy | ui-components | Baseline: scroll-target-group / :target-current LIMITED (Chrome/Edge 140; no Firefox/Safari)
- Legacy to flag: scroll listeners or IntersectionObserver toggling an `.active` class on TOC/section nav, with no semantic state.
- Modern rule: `scroll-target-group: auto` on the nav container, style `a:target-current`, mirror state with `aria-current` from script on `scrollend`.
- Gotchas:
  - Links must be same-page fragments matching unique section `id`s; each section needs `tabindex="-1"` (MANDATORY) so keyboard focus can follow the jump.
  - `:target-current` is visual only: MANDATORY mirror with `aria-current="true"` (set others `"false"`), initial call plus on `document` `scrollend`.
  - If the scroll container is not `<body>`: give it `tabindex="0"`, an accessible name and a role (`region`).
  - Active state not by color alone (weight, underline, dot) or enough contrast.
  - Works best when only one or two sections are visible at a time.
  - Fallback: IntersectionObserver `rootMargin: '-50% 0px -50% 0px'`, toggle class `target-current`; style with `nav a:is(:target-current, .target-current)`; do NOT comma-list the unknown pseudo-class (invalidates the rule).
- Detect: (source) `window.addEventListener('scroll'` + `.active`, `getBoundingClientRect` in scroll handlers; (DOM) in-page TOC without aria-current; sections lacking `tabindex=-1`.
- Tag: [CONSIDER] native technique is progressive enhancement; aria-current mirroring [SHOULD].
- Pass: 2, 6
- Related: navbar (uses `aria-current="page"` instead)


[[category: ui-components]]
### spinner | ui-components | Baseline: @property newly; background-clip: border-area LIMITED (Chrome 150, Safari 18.2; no Firefox)
- Legacy to flag: GIF/SVG/CSS-border spinners in a bare `<div>` with no role or name; spinners that keep spinning fast under reduced motion; spinner used for a known-duration task.
- Modern rule: `<progress aria-label="Loading" class="loading-spinner">` with no `value` (indeterminate), drawn with `conic-gradient` trail, `background-clip: border-area`, `rotate: 1turn` keyframes.
- Gotchas:
  - Hide native indeterminate UI: `:indeterminate::-webkit-progress-bar/-value`, `::-moz-progress-bar`, `::slider-fill` (`display:none; background:none`).
  - Forced colors removes gradients: `forced-color-adjust: none` with `CanvasText`/`Canvas`.
  - Reduced motion: slow the spin (6s) and drop the dash animation, do not stop it ("so the user still knows that the process is active"); override with the same selector specificity.
  - Dash animation toggled via registered `--progress-dash-animation` (syntax `*`); without `@property` it degrades to plain rotation.
  - Fallback for no `border-area`: `mask-image: radial-gradient(farthest-side, ...)` and `border: 0`.
  - Use progress-ring for determinate.
- Detect: (source) `@keyframes spin` on a div with `border-top-color`, `.loader`/`.spinner` classes; (DOM) animated indicator with no `role=progressbar`/accessible name; (manual) reduced-motion emulation.
- Tag: [SHOULD] semantic loading indicator; [CONSIDER] the conic-gradient look.
- Pass: 3, 4, 6
- Related: progress, progress-ring


[[category: ui-components]]
### stack-drill-down | ui-components | Baseline: scroll snap widely; IntersectionObserver widely; inert widely; scroll snap events (`scrollsnapchange`) LIMITED (Chrome/Edge 129); scroll-driven animations newly (2026-10-27)
- Legacy to flag: mobile-style push navigation implemented with JS transform tweens and touch code; SPA drill-downs that do not push history, break OS Back, or leave hidden prior screens focusable.
- Modern rule: horizontal `scroll-snap-type: x mandatory` grid where each view is one snap stop (`scroll-snap-stop: always`); `scrollsnapchange` is the single source of truth (updates `inert`, focus, pruning, history); `pushState`/`popstate` sync; optional `view(inline)` parallax on an inner wrapper.
- Gotchas:
  - MANDATORY: `inert` on every non-current view (else focus/AT reach views behind the parallax).
  - MANDATORY: explicit back button in every drill-down view, named "Back to <previous title>"; swipe is not discoverable.
  - MANDATORY deep-link handling: Back at a deep-link entry must synthesize a root entry, not leave the app.
  - Transform on `.Stack-viewContent`, never on the snap target.
  - Wrap parallax `@keyframes` in `@supports (animation-timeline: view())` or views stay transformed.
  - `scroll-behavior: smooth` only under `no-preference`; JS uses `behavior:'auto'`; never hard-code `'smooth'`.
  - Use `focus({preventScroll:true})` when restoring focus; if no link/back button, focus `.Stack-viewContent` (`tabindex=-1`); update `document.title` per view.
  - Real `<a href>` triggers; preserve cmd/ctrl/shift/middle-click.
  - `popstate`: multi-step and forward jumps use `'instant'` (iOS Safari edge-swipe spuriously fires forward); never `pushState` inside `popstate`; do not drive parallax with `scroll` listeners where SDA exists.
  - Fallback without `onscrollsnapchange` in `HTMLElement.prototype`: IntersectionObserver `threshold:1` + MutationObserver to observe added views; parallax fallback via `scroll` listener.
  - `overscroll-behavior-x: none`, `100dvh` height; text/background pair `Canvas`/`CanvasText`.
  - Remove swiped-past views; rebuild from cached URL path.
- Detect: (source) touch handlers + translateX page transitions, `pushState` absent, `history.back()` hidden behind a link; (DOM) hidden/offscreen views without `[inert]`; no `.back` button; (manual) Back from a deep link; keyboard Tab reaching offscreen screens.
- Tag: [SHOULD] pattern; the `inert` and back-button rules [MUST] (keyboard/AT access to hidden content).
- Pass: 2, 4, 6, 7
- Related: navigation-drawer, tabs (do not use tabs for page navigation)


[[category: ui-components]]
### tabs | ui-components | Baseline: focusgroup LIMITED (Chrome 150, Edge 150); hidden="until-found" LIMITED (no Safari); interpolate-size LIMITED; scroll-driven animations newly
- Legacy to flag: hand-rolled roving tabindex/`aria-activedescendant` for tabs; `aria-controls` on every tab; `display:none` panels (not findable); wrapped multi-row tabs; selected tab shown by color only or by padding/font-weight shifts; tabs used for page navigation.
- Modern rule: `<div focusgroup="tablist" aria-label>` of `<button type="button" aria-selected>` (roles assigned automatically); `role="tabpanel"` with `aria-labelledby` the tab; inactive panels `hidden="until-found"`, `tabindex=0` on the visible panel if it has no focusable content; sync with `beforematch`.
- Gotchas:
  - DO NOT use for page navigation.
  - Initial state MANDATORY in HTML: `hidden` on all but the selected panel, `aria-selected="true"` on the selected tab.
  - Do not add `aria-controls` ("no screen reader uses it").
  - Default selection-follows-focus; use selection-by-activation if panel load is slow/fetched, has side effects (URL, analytics, media) or large layout shift. Use `focusgroup="tablist nomemory"` and move `focusgroupstart` to the selected tab so focus enters on the selected one.
  - Style from `aria-selected`; do not change tab dimensions; MANDATORY not color alone (WCAG 1.4.1): underline via `::after` border, NOT box-shadow/background (stripped in forced colors).
  - No padding/border/margin/background on the panel itself (until-found leaves an empty strip); `gap` adds space for hidden panels.
  - Overflow: single row only, never wrap. Strategy 1 scroll (default; `scrollIntoView({block,inline,container:'nearest'})`, edge fade mask with registered `@property --fade-start/--fade-end`, `scroll-padding-inline`, flip for RTL); Strategy 2 overflow "More" icon button OUTSIDE the tablist (IntersectionObserver `threshold:1`, hide with `visibility:hidden`, keep selected tab by `display:none` on earlier tabs, never reorder); Strategy 3 shrink inactive tabs (`flex: 0 1 auto`, `min-inline-size: max-content` on selected, ellipsis label, transition `min-inline-size` with `interpolate-size`, only under no-preference).
  - Fallbacks: `@microsoft/focusgroup-polyfill` only when `focusGroup` missing from `HTMLElement.prototype`; use attributes not the property; add `focusgroup="none"` to hidden items. `until-found`: do not polyfill; unsupported browsers just hide the panel. No fade/shadow without SDA: `background-attachment: local` shadows or IntersectionObserver sentinels.
- Detect: (DOM) `[role=tablist]` with `tabindex` juggling, `aria-controls`, panels `display:none`/`hidden` plain; tabs wrapping to multiple rows; (source) `keydown` ArrowLeft/Right handlers on tabs; (screenshot) selected tab differs only by hue.
- Tag: [MUST] non-color selected indicator and correct roles; [SHOULD] focusgroup (but see Not yet safe).
- Pass: 2, 3, 4, 6
- Related: scrollability-affordance-hints, menu, anchor-positioning-tab-underline, search-hidden-content, single-line-overflow


[[category: ui-components]]
### toolbar | ui-components | Baseline: focusgroup LIMITED (Chrome 150, Edge 150); Interest invokers LIMITED (Chrome/Edge 149); popover="hint" LIMITED (Chrome/Edge 151, Firefox 153, no Safari); Popover newly; position-area newly (2026-01-13 here); Clipboard writeText widely
- Legacy to flag: rows of icon buttons in a `<div>` with every button in the tab order; hand-rolled roving tabindex; unlabeled icon-only buttons; `disabled` buttons dropping out of arrow nav; toggle buttons whose label changes; custom JS tooltips.
- Modern rule: `role="toolbar"` + `aria-label` (+ `focusgroup="toolbar wrap"`) with one tab stop; `role="group"` + label per cluster; `role="separator" aria-orientation="vertical"`; `<button type="button">`; `aria-pressed` toggles; tooltips via `title` upgraded to `interestfor` + `popover="hint"` only where supported.
- Gotchas:
  - MANDATORY: container role + name; one item in tab order; no second roving-tabindex system alongside focusgroup. Fallback roving tabindex only when `'focusGroup' in HTMLElement.prototype` is false; `preventDefault` only for handled keys; flip arrows in RTL (horizontal only); vertical: `aria-orientation="vertical"` + `focusgroup="toolbar wrap block"`, horizontal separators.
  - Icon-only buttons need `aria-label` (tooltip does not replace it); decorative icons `aria-hidden` / `currentColor` or CSS mask with `forced-color-adjust: none`.
  - `aria-pressed` only on true toggles, not action buttons; do not change label on toggle; radio-like sets keep exactly one pressed.
  - Disable with `aria-disabled="true"` (stays focusable), ignore clicks.
  - Action feedback: `role="status"` live region outside the toolbar, always in the DOM; report failure too (clipboard).
  - Target size >= 24x24 via `min-inline-size/min-block-size`, larger under `pointer: coarse`; keep `:focus-visible`; style from `[aria-pressed="true"]`; toggled background needs 3:1 against neighbor else add outline/inset cue; hover under `(hover: hover)`; transitions under no-preference; separators/tooltips drawn with borders (forced colors).
  - Hide wrapped separator with `opacity:0`, not `display:none`/`visibility:hidden`.
  - Tooltip position must be on the axis the toolbar does NOT stack along (block-end for horizontal, inline-end for vertical) or it covers the next control and swallows clicks.
  - Interest-invoker ARIA rules: identical text to name -> add nothing; nameless trigger -> `aria-labelledby` to hint; hint opened also by activation -> `role="tooltip"` + `aria-expanded` synced from `toggle` (capturing listener, `toggle` does not bubble); trigger doing another action -> `role="tooltip"` + `aria-describedby`, never `aria-expanded`; never on a trigger that already uses `aria-expanded` (e.g. menu button); never move focus on interest (WCAG 3.2.1); no `aria-haspopup`/live region on hints; do not override author ARIA; scan upfront before polyfill/browse mode; descriptions may be skipped (NVDA browse mode) so hints must be skippable.
  - `interest-delay` default 0.5s; set 0s for follow-up triggers via `:has(> li > a:interest-source)` (perf-scope the selector).
  - Overflow: menu popover (`popovertarget`, `aria-haspopup="menu"`, last toolbar item, open only on activation) or horizontally scrollable toolbar (`scrollbar-width:none`, `scroll-snap-type: x proximity`, mask fades); announce each menu result in the live region; delay write ~500ms when focus returns to trigger.
  - No polyfill for `interestfor`; without anchor positioning the title tooltip stays; position the menu from script with `getBoundingClientRect` inside `@supports not (position-area: block-end)`.
- Detect: (DOM) row of buttons without `[role=toolbar]`/not a single tab stop; icon button lacking accessible name; `[aria-pressed]` on actions; `button[disabled]` in toolbars; button boxes < 24px; (source) `tabindex` roving code duplicate of focusgroup; (screenshot) tooltip covering neighbors.
- Tag: [MUST] accessible names, 24px target size (WCAG 2.5.8), non-color toggled cue where contrast < 3:1; [SHOULD] toolbar semantics and single tab stop.
- Pass: 2, 3, 4, 6
- Related: navbar, menu, icons, color, popover/interest guides

