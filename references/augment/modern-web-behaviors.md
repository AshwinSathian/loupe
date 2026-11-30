# Modern web platform: interaction behaviours and user experience

<!-- contents -->
Contents: Entry, exit and top-layer animation · View transitions · Scroll-driven effects and scroll snap · Dialogs, popovers, invokers and tooltips · Drag, reorder and sort · Swipe, reveal and hidden content · User experience: interruption, form factor and natural interaction · Where loupe overrides these guides
<!-- /contents -->

Covers: native-platform replacements for scripted motion, transitions, scroll behaviour, dialogs and popovers, tooltips, drag and reorder, swipe actions, hidden-content search and highlighting, plus three user-experience hubs (interruption, form factor, natural interaction).
Loaded by: passes 2 Structure, 4 Interaction and motion, 6 Accessibility, 9 Red team
Snapshot: 2026-11-30 (Modern Web Guidance skill version 2026_11_16-268fb9ea)
Source: Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material. Summarised and modified by loupe; the source guides hold the authoritative text and code.
Tags: [MUST] only where breaking the rule is a WCAG A/AA failure or a security hole the guide states; [SHOULD] the guide's preferred or required modern practice; [CONSIDER] optional or progressive enhancement; [Taste] never used here. In reports a check labelled "Apple silent" shows Research, except WCAG-backed ones, which show Web. Test tags: (DOM) rendered DOM or computed style, (source) grep-able in source, (screenshot), (manual). A legacy pattern that works and breaks no rule is Minor at most; MWG alone never makes a Blocker.

Shared rule for every entry below: reduced motion, 24 px targets, native controls first and dark mode are already in references/web-mapping.md (Targets, Color, contrast, preferences, Forms and interaction); entries say "adds to Web" instead of repeating them. For any feature not Baseline widely available, the defect is the feature present without its fallback; absence of the feature is never a finding.

## Entry, exit and top-layer animation

### animate-element-entry-exit
Pass: 4 · Baseline: newly (`@starting-style`, `transition-behavior` since 2024-08-06); discrete `display` transition limited (Firefox ignores it) · Guide: ui-behaviors/animate-element-entry-exit
Legacy: show/hide by `display:none` toggles with no animation, `setTimeout` plus class dance, `requestAnimationFrame` double-tick to force a first frame, `animationend` listeners, or JS removing nodes right after adding a "leaving" class.
Modern: base state visible; `@starting-style { opacity:0; translate:0 -20px }` for entry; `.x[hidden]{display:none; opacity:0; ...}` for exit; `transition: display, opacity, translate` then a SEPARATE `transition-behavior: allow-discrete`. For `remove()`: set `hidden`, await `getAnimations()` (race with a ~2s timeout), then `remove()`.
- [SHOULD] Declarative entry and exit replaces timeout and class choreography. (source) `setTimeout.*(hidden|remove|display)`, `classList.add('fade-out')` then timeout then `display='none'`, `transition: all`. — Apple silent
- [SHOULD] `allow-discrete` goes in its own `transition-behavior` declaration, never in the `transition` shorthand (older browsers drop the whole declaration). (source) `transition:.*allow-discrete`. — Apple silent
- [SHOULD] Top-layer elements add `overlay` to the transition list. (source) — Apple silent
- [SHOULD] Under reduced motion drop `translate`, shorten duration to ~0.1s, keep the fade, and override the `@starting-style` and `[hidden]` translate too. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. WCAG 2.3.3 is AAA, so [SHOULD]. — Apple silent
- [SHOULD] Firefox 129+ parses `allow-discrete` but does not transition `display` (bug 1882408), so the exit vanishes. Fallback: separate `[data-closing]` (visual exit state) from `[hidden]` (display none), set hidden after animations finish, let a show call cancel a pending close. Detect with a probe element, not `CSS.supports`. (manual) — Apple silent
Gotchas: `@starting-style` defines entry only; exit is the transition to the hidden state.

### animate-to-from-top-layer
Pass: 4 · Baseline: newly (`@starting-style`, `transition-behavior`; Popover 2025-01-27); `overlay` limited (Chrome and Edge only) · Guide: ui-behaviors/animate-to-from-top-layer
Legacy: dialogs, popovers and tooltips that appear and vanish instantly, are animated by a JS class on a wrapper outside the top layer, or are faked with a z-index overlay div instead of `<dialog>`.
Modern: `dialog[open], [popover]:popover-open` holds the final state with nested `@starting-style`; closed base state sets start values; `transition-property: opacity, transform, display, overlay; transition-behavior: allow-discrete`. Animate `::backdrop` the same way (`background-color, display, overlay`) with its own `@starting-style` in `[open]::backdrop`.
- [SHOULD] `overlay` must be in the transition list or the element leaves the top layer immediately and the exit clips. (DOM) `dialog`/`[popover]` whose `transition-property` lacks `overlay`. — Apple silent
- [SHOULD] Apply `transform: scale` only under `prefers-reduced-motion: no-preference`; under `reduce` shorten to ~0.1s so users still get a fade. (source) `scale(` outside a no-preference block. — Apple silent
- [SHOULD] Do not use `allow-discrete` in the shorthand. (source) `transition:.*allow-discrete`. — Apple silent
- [CONSIDER] Firefox and Safari lack `overlay`. Fallback: gate the open rule with `:is(dialog[open],[popover]:popover-open):where(:not([data-closing]))`; a JS `closeTopLayer()` sets `data-closing`, awaits `getAnimations({subtree:true})` (2s race), then `close()`/`hidePopover()`. Feature test `CSS.supports('overlay','auto')` plus a display-transition probe, evaluated lazily (needs `document.body`). Present without fallback is the defect. (source) — Apple silent
- [SHOULD] Route `cancel` (Esc, `closedby`) through the helper with `preventDefault()`; popover light dismiss and `popovertarget` toggles cannot be intercepted (`beforetoggle` is cancelable only on open), so fallback exits are instant: add an explicit close control. (manual) — Apple silent
- [SHOULD] Popover polyfill `@oddbird/popover-polyfill`: load only if `!Object.hasOwn(HTMLElement.prototype,'popover')`; use `setAttribute`, not the `popover` IDL property, before it loads; write `:is(:popover-open, .\:popover-open)`; hide pre-load with `@supports not selector(:popover-open)`. (source) — Apple silent
Gotchas: `@starting-style` must sit inside or after the open rule; popover is newly available (2025-01-27).

### dynamic-sibling-animations
Pass: 4 · Baseline: newly (`sibling-index()`/`sibling-count()`, 2026-08-18) · Guide: ui-behaviors/dynamic-sibling-animations
Legacy: stagger animations built with `:nth-child(1..n){animation-delay:...}` ladders, inline `style="--i:3"`, or JS setting per-item delays.
Modern: `animation-delay: calc(sibling-index() * var(--stagger-time))` with `animation: fade-in .4s both`.
- [CONSIDER] Replace delay ladders and `--i` inline props with `sibling-index()`. (source) `:nth-child\(\d+\).*animation-delay`, `--i:`, `animation-delay:\s*calc\(var\(--i`. — Apple silent
- [SHOULD] `sibling-index()` is 1-based; use `both` fill so the first keyframe holds during the delay. (source) — Apple silent
- [SHOULD] Under `prefers-reduced-motion: reduce` set `animation:none` (the guide calls it mandatory). (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [SHOULD] Support tests use a literal: `@supports (animation-delay: calc(sibling-index() * 0.1s))`. Never put `var()` inside `@supports` or `CSS.supports` (always parses true). (source) — Apple silent
- [CONSIDER] Fallback A: JS sets `--sibling-index` only when unsupported, base delay uses `var(--sibling-index)`, override with `sibling-index()` inside `@supports` (else invalid-at-computed-value resets the delay to 0s). Fallback B for small fixed lists: keep `:nth-child()` delays inside `@supports not (...)`. (source) — Apple silent

### physics-based-easing
Pass: 4, 8 · Baseline: widely (`linear()` since 2023-12-11; Chrome 113, Firefox 112, Safari 17.2) · Guide: ui-behaviors/physics-based-easing
Legacy: JS spring or bounce libraries (GSAP, Motion, rAF loops) for simple hover or enter effects; stacked multi-keyframe fake bounces; only `ease`/`cubic-bezier` where a spring is intended.
Modern: `transition: scale 0.8s var(--spring-easing)` where `--spring-easing: linear(0, 0.016 0.5%, ... 1)` is generated from a tool, JS easing or SVG path and stored in custom properties.
- [CONSIDER] A visible spring built with a JS library or `cubic-bezier\(.*,\s*(1\.\d|-\d)` fake overshoots can become `linear()`. (source) — Apple silent
- [SHOULD] Always set a duration; `linear()` derives none. (source) — Apple silent
- [SHOULD] Never apply bounce or overshoot easing to `opacity` (values outside 0-1 flicker); prefer `scale`/`translate`. (DOM) computed `transitionTimingFunction` starting `linear(` on opacity. — Apple silent
- [SHOULD] Fallback: declare a normal easing first and `linear()` later in the same rule (invalid value dropped), or `@supports not (animation-timing-function: linear(0, 1))`. (source) — Apple silent
- [SHOULD] Under `reduce` set `transition: none` on the element. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
Gotchas: more stops are smoother but bigger CSS; the sample lazy-imports `motion@latest` from an unpinned CDN (see overrides).

### motion
Pass: 4, 6 · Baseline: mixed (overview; individual features dated only in their own guides) · Guide: ui-behaviors/motion
Legacy: JS scroll listeners for scroll-bound effects; animating left, top, width, height; JS-timed show/hide of dialogs and popovers; global `* { animation-duration: 0.01ms !important }`; `animation: x` then `animation: none` under `reduce`; auto-playing carousels or banners with no pause button; `getAnimations().find(name)` to find the Animation behind an event.
Modern: `clip-path`/`mask-image` for geometric reveals; Scroll-Driven Animations (`animation-timeline: scroll()`) for non-essential scroll-bound effects; View Transitions for layout-state changes; animate `opacity` and `transform` (incl. `translate`/`scale`/`rotate`); discrete enter/exit with `allow-discrete`, `@starting-style`, `overlay`, `transition-behavior` AFTER the `transition` shorthand; use `event.animation` (detect `'animation' in AnimationEvent.prototype`).
- [MUST] Auto-starting motion lasting over 5s beside other content has a keyboard-operable visible pause/stop button (WCAG 2.2.2). `prefers-reduced-motion` does not replace it. (manual) Tab to the button. — Apple silent
- [MUST] No more than 3 flashes per second, even inside `no-preference` (WCAG 2.3.1). (manual) — Apple silent
- [SHOULD] When animation is disabled the element still ends at its final state: no stuck `opacity: 0`, focus and selection indicators still show. (DOM) — Apple silent
- [SHOULD] Reduced motion is handled case by case, never `animation-duration: 0.01ms` globally. Keep colour and background-color transitions; dampen only movement, scale, rotation and persistent loops. If reduced means none, default static and enable inside `@media (prefers-reduced-motion: no-preference)`; if it means gentler, override parameters inside `reduce` (e.g. `animation-duration: 20s`). (source) `animation-duration:\s*0\.01ms`, `animation:\s*none` inside `prefers-reduced-motion`. adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [SHOULD] Animate compositor properties, not layout ones. (source) `transition:.*(left|top|width|height)`, `addEventListener\(['"]scroll`. — Apple silent
- [SHOULD] If the pause control's label toggles Pause/Play, do not also set `aria-pressed`. (DOM) — Apple silent
- [SHOULD] `clip-path` and `mask-image` clip the element's own focus outline; draw the focus ring on an unclipped parent when the clipped element is focusable. (manual) — Apple silent
- [SHOULD] When reduced motion means animations never run, code waiting on `animationend`/`transitionend` must proceed when `element.getAnimations()` is empty. (source) — Apple silent
Gotchas: `getAnimations().find(...)` fails for WAAPI animations, duplicate names and pseudo-elements (`event.animation.effect.pseudoElement` exposes the target); consider defaulting to static and letting users opt in.

### anchor-positioning-tab-underline
Pass: 3, 4, 6 · Baseline: newly (`anchor()`, since 2026-01-13); animating anchor position limited (no Firefox) · Guide: ui-behaviors/anchor-positioning-tab-underline
Legacy: animated active-tab underline done with JS reading `offsetLeft/offsetWidth` and writing `left/width/transform`, an extra indicator `<span>`, or a per-tab `::after` that cannot animate between tabs.
Modern: `li.active { anchor-name: --active }`; `ul::before { content:''; position:absolute; position-anchor:--active; inset-block-start: calc(anchor(self-end) + .1lh); inset-inline-start: anchor(self-start); inset-inline-end: anchor(self-end); border-block-end:.25lh solid }` with `transition: inset .2s` inside `@media (prefers-reduced-motion: no-preference)`.
- [SHOULD] Draw the underline with a border, not background or box-shadow: forced-colors mode removes both and leaves no indicator. (source) indicator via `background`/`box-shadow`. (manual) Windows high contrast. — Apple silent
- [SHOULD] Use `anchor(self-start|self-end)`, not `start|end`, so RTL sections in LTR pages stay right. (source) — Apple silent
- [SHOULD] Keep `aria-current="page"` or `aria-selected`; the underline is decorative. (DOM) — Apple silent
- [SHOULD] Do not use `position-area` (cannot be transitioned). (source) — Apple silent
- [SHOULD] Fallback: `@supports not (position-anchor: --active) { ul::before{content:none} li.active{border-block-end:.25lh solid currentColor} }`. Where anchor transitions are unsupported (Firefox) the underline jumps; keep it. (source) — Apple silent
Gotchas: does not work when switching tab loads a new page. Legacy JS measuring `.tab.active` is a [CONSIDER] cleanup; the animation itself is [CONSIDER].

## View transitions

### same-document-transitions
Pass: 4, 6 · Baseline: newly (view transitions since 2025-10-14; Chrome 111, Safari 18, Firefox 144) · Guide: ui-behaviors/same-document-transitions
Legacy: instant list-to-detail swap in an SPA with no continuity; hand-rolled FLIP or clone-and-fly elements; JS-driven hero morphs.
Modern: `document.startViewTransition(() => updateDOM())`; pair elements by a unique `view-transition-name` (per-item names on the list, matching name set on the detail hero, or set on the clicked item through a `.selected` class).
- [MUST] Transitions do not manage focus: move focus to the new heading or view container (`tabindex="-1"`) after update or `finished`. Lost focus is a WCAG 2.4.3 failure. (manual) — Apple silent
- [SHOULD] Feature-detect `if (!document.startViewTransition)` and update the DOM directly. (source) — Apple silent
- [SHOULD] At most ONE element per name in old and new state; duplicates mean no transition. Remove temporary names after `transition.finished`. (DOM) duplicate computed `view-transition-name`. — Apple silent
- [SHOULD] Under reduced motion set `animation: none !important` on `::view-transition-group(*)`, `::view-transition-old(*)`, `::view-transition-new(*)`. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [CONSIDER] Stretched text: `width: fit-content` on old and new text elements; aspect-ratio changes get `::view-transition-old/new(name) { height: 100% }`; `object-fit` works on snapshots. Limit shared elements to primary content; do not transition elements with running animations (snapshots look paused). (source) — Apple silent
Gotchas: the transition renders in the top layer above any z-index.

### scoped-component-transitions
Pass: 4 · Baseline: limited (element-scoped view transitions: Chrome 147, Edge 147 only; same-document VT newly) · Guide: ui-behaviors/scoped-component-transitions
Legacy: `document.startViewTransition` for a component-level change (reorder a list, remove a card item), which overlays root, blocks pointer events, hides `position: fixed` headers and open popovers, and prevents concurrent transitions.
Modern: `componentEl.startViewTransition(() => update())`; child names via `view-transition-name: match-element` or explicit names unique within the scope. The scope element self-participates via UA `view-transition-name: root` and `view-transition-group: contain`.
- [CONSIDER] Prefer the scoped call for component updates; fall back to no animation when `'startViewTransition' in Element.prototype` is false. Falling back to `document.startViewTransition` is not recommended. Present without that detection is the defect. (source) — Apple silent
- [SHOULD] `match-element` needs the SAME DOM nodes moved, never recreated through `innerHTML`. (source) — Apple silent
- [SHOULD] On removal, move focus to an adjacent control inside the update callback. (manual) — Apple silent
- [SHOULD] Reduced motion: `animation: none !important` on group, old, new `(*)`. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [CONSIDER] Re-calling on the same scope skips the active transition and rejects `ready`; attach `transition.ready.catch(() => {})`. Nested scopes collide unless the child scope sets `view-transition-scope: all`; idle repeated components should too. Do not set `view-transition-name: none` on a clipping or geometry-changing scope. (source) — Apple silent
Gotchas: clipping scopes (`overflow: hidden|scroll|clip`) auto-apply `overflow: clip` on `::view-transition-group-children(root)`; clipped inner captured elements need `view-transition-group: contain`, a `view-transition-class` and `::view-transition-group-children(.cls) { overflow: clip }`; wrap an inner scope in a named wrapper to let an outer transition move it.

### cross-document-transitions
Pass: 4, 7 · Baseline: view transitions newly (2025-10-14); cross-document limited (no Firefox); Navigation API newly (2026-01-13) · Guide: ui-behaviors/cross-document-transitions
Legacy: MPA page changes with hard cuts, or SPA-ified sites using client routers only to get animated transitions.
Modern: `@view-transition{navigation:auto}` on both pages inside `@media (prefers-reduced-motion: no-preference)`; customise `::view-transition-old(root)` and `::view-transition-new(root)` keyframes. Directional: `types: previous` in `@view-transition`, or a `pagereveal` listener adding `e.viewTransition.types.add(type)` from `navigation.activation.from/entry`, styled with `:active-view-transition-type(next|previous)`.
- [CONSIDER] A JS-only router adopted purely for page animation is a [CONSIDER] cleanup toward the opt-in. (source) `@view-transition`. — Apple silent
- [SHOULD] Both source and destination opt in; same-origin only. (source) — Apple silent
- [SHOULD] The reduced-motion guard wraps the opt-in itself. (manual) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [CONSIDER] Detect with `'onpagereveal' in window` and `window.navigation?.activation`; without the Navigation API choose another way to pick the type or accept the default. Unsupported browsers navigate instantly, so core function is unaffected. (source) — Apple silent
Gotchas: the example slide keyframes (`translateX(100%)`) are decorative motion.

### consistent-cross-document-transitions
Pass: 4, 7 · Baseline: limited (cross-document view transitions: Chrome/Edge 126, Safari 18.2; no Firefox) · Guide: ui-behaviors/consistent-cross-document-transitions
Legacy: MPA page transitions that flash blank or unstyled mid-animation, SPA routers faked in for animation, or JS fade-in on load.
Modern: both pages `@view-transition{navigation:auto}` (switched to `navigation:none` under `prefers-reduced-motion: reduce`); critical CSS in `<head>`; layout and theme scripts `blocking="render"`; `<link rel="expect" href="#id" blocking="render">` on above-the-fold elements.
- [SHOULD] Under `reduce` set `navigation:none`. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [SHOULD] `rel=expect` href is a fragment id and waits only for the element to be parsed, not image pixels: preload the image (`<link rel=preload as=image fetchpriority=high>`) and give `width/height` or `aspect-ratio` plus a placeholder colour. (source) — Apple silent
- [SHOULD] Do not block on below-fold content, analytics, ads or tag managers; multiple blocking items wait for all; `media` on `rel=expect` handles responsive above-the-fold. (source) — Apple silent
- [SHOULD] Duplicate `view-transition-name` on a page skips the whole transition. Assign names in CSS where possible; JS names via `pagereveal` (listener registered early by an inline or async `blocking="render"` script) and clear them after `finished` or bfcache is blocked. (DOM) — Apple silent
- [CONSIDER] `blocking="render"` delays first paint and may delay assistive-technology initialisation; keep scripts tiny. Head stylesheets block by default; dynamically injected ones need `blocking="render"`. Transition is skipped after ~4s (`ready` rejects with InvalidStateError). (manual) throttle network. — Apple silent
Gotchas: progressive enhancement; limited support is not a reason to avoid adoption; the guide's claim that every supporting browser also supports `blocking="render"` and `rel=expect` has no data behind it.

### directional-navigation-transitions
Pass: 4 · Baseline: newly (view transitions 2025-10-14; active view transition 2026-01-13) · Guide: ui-behaviors/directional-navigation-transitions
Legacy: SPA view, step or slide changes that swap content instantly, or hand-built slide animations via class toggles and timeouts.
Modern: `document.startViewTransition({update, types:[direction]})`; `html:active-view-transition-type(forward)::view-transition-old(root){animation-name:slide-to-left}`; keyframes animate `transform` and individual transform properties only.
- [SHOULD] Use a non-linear timing function on `::view-transition-group(root)` (`animation: .4s ease-in-out both`); `linear` feels mechanical. (source) — Apple silent
- [SHOULD] Animate `transform` and `opacity` only, not layout or paint properties. (source) `left|margin|width` in transition keyframes. — Apple silent
- [SHOULD] `@media (prefers-reduced-motion: reduce){::view-transition-group(root){animation:none !important}}`. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [SHOULD] Feature-detect `document.startViewTransition`; if absent call `updateDOM()` immediately. (source) `document.startViewTransition(` called without an `if (!document.startViewTransition)` guard. — Apple silent
Gotchas: forward is right-to-left motion, back reverses, slideshows go up/down.

### group-element-transitions
Pass: 4 · Baseline: newly (view transitions, `view-transition-class` 2025-10-14) · Guide: ui-behaviors/group-element-transitions
Legacy: list or card add, remove and reorder animations via JS FLIP libraries or height-collapse hacks; lists that jump on add or remove.
Modern: unique `view-transition-name` per item (inline) plus shared `view-transition-class: list-item`; style `::view-transition-group(.list-item)` (duration, non-linear easing); entry and exit via `::view-transition-new(.list-item):only-child` and `::view-transition-old(.list-item):only-child`; wrap the update in `document.startViewTransition()`.
- [CONSIDER] Replace JS height-collapse and timeout removals with class-grouped view transitions. (source) JS animating height or opacity on removed items. — Apple silent
- [SHOULD] Names are unique, classes are shared; `:only-child` on old/new means an added or removed element. Ease-out for entry, ease-in for exit. (source) — Apple silent
- [SHOULD] Snapshots are not interactive: `::view-transition{pointer-events:none}` keeps other elements clickable, and `:root{view-transition-name:none}` drops the default root snapshot. Do not apply this root rule to page-level transitions. (source) `startViewTransition` on partial-page updates without it. — Apple silent
- [SHOULD] Reduced motion: `animation:none !important` on group, old, new `(*)`. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [SHOULD] Without `startViewTransition` run `updateDOM()` directly; unsupported `view-transition-class` rules are ignored. (source) — Apple silent

## Scroll-driven effects and scroll snap

### parallax-scroll-effects
Pass: 4 · Baseline: newly (scroll-driven animations, since 2026-10-27; Chrome 115, Edge 115, Firefox 159, Safari 26) · Guide: ui-behaviors/parallax-scroll-effects
Legacy: scroll event listeners plus `getBoundingClientRect` and inline `transform` for parallax; `background-attachment: fixed` hacks; scroll-timeline-polyfill.
Modern: `.wrapper { overflow: clip; height: 100vh; view-timeline: --wrapper }`, `.layer { animation: parallax linear both; animation-timeline: --wrapper }` with `@keyframes parallax { from { transform: translateY(...) } }`. Stagger via per-layer `--offset`, `calc(100px * sibling-index())`, or `animation-range: entry 25% exit calc(100% / sibling-count() * sibling-index())`.
- [SHOULD] Native CSS over scroll handlers. (source) `addEventListener\('scroll'` writing `style.transform`, `translateY\(` set from `scrollY`, `background-attachment:\s*fixed`, scroll-timeline polyfill import. — Apple silent
- [SHOULD] Declare `animation-timeline` and `animation-range` AFTER the `animation` shorthand or the shorthand resets them. (source) — Apple silent
- [SHOULD] Gate with `@supports ((animation-timeline: view()) and (animation-range: entry))`; the `animation-range` half excludes partial-support browsers. No `scroll-timeline-polyfill`; decorative parallax needs no fallback. (source) — Apple silent
- [SHOULD] A JS fallback must itself check `matchMedia('(prefers-reduced-motion: reduce)')` because CSS media queries do not gate inline styles. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [SHOULD] Animate only transform and opacity. (manual) — Apple silent
Gotchas: the wrapper is not the scroller; it clips and needs a height equal to one layer; the sample cancels with `animation: none` under reduce, which `motion` discourages (see overrides); `sibling-index()` has no support note in this guide.

### scroll-entry-exit-effects
Pass: 4 · Baseline: newly (scroll-driven animations since 2026-10-27) · Guide: ui-behaviors/scroll-entry-exit-effects
Legacy: IntersectionObserver or scroll handlers toggling `.in-view` classes to fade or scale items; AOS-style libraries; polyfills.
Modern: `.item { animation: grow auto linear backwards, shrink auto linear forwards; animation-timeline: view(inline); animation-range: entry, exit }`, or a named `view-timeline: --tl inline` with `animation-timeline: --tl`, or a single `@keyframes` using `entry 0%`/`entry 100%, exit 0%`/`exit 100%` with `animation: x auto linear both`.
- [SHOULD] Native timelines replace reveal observers and libraries. (source) `data-aos`, ScrollTrigger, IntersectionObserver adding reveal classes. (DOM) elements stuck at `opacity: 0` pre-reveal. — Apple silent
- [SHOULD] Entry uses `backwards` fill, exit uses `forwards`; in the single-keyframes form set the resting state explicitly (`entry 100%, exit 0% { scale: 1 }`). `animation-timeline` and `animation-range` come after the shorthand. (source) — Apple silent
- [SHOULD] Wrap in `@media (prefers-reduced-motion: no-preference)` AND `@supports ((animation-timeline: view()) and (animation-range: entry))`. No polyfill; decorative effects need no fallback. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [SHOULD] A fallback script (IntersectionObserver with 101 thresholds setting `style.scale`) must check `matchMedia('(prefers-reduced-motion: no-preference)')`. (source) — Apple silent
- [SHOULD] `view()` defaults to the block axis; use `view(inline)` for horizontal scrollers. A named `view-timeline` is a `<dashed-ident>`; add `timeline-scope` on a shared ancestor when the animated element is not a flat-tree descendant. Only transform and opacity-class properties. (source) — Apple silent

### scrollytelling
Pass: 4, 8 · Baseline: newly (scroll-driven animations since 2026-10-27) · Guide: ui-behaviors/scrollytelling
Legacy: GSAP ScrollTrigger or scroll-listener storytelling; `position: sticky` plus JS section toggles; Lottie-on-scroll libraries; custom IntersectionObserver choreography.
Modern: named `view-timeline: --tl-N block` on tracked sections, `timeline-scope: --tl-1, ...` on `html`, animated sections `animation: animate-in auto linear both, animate-out auto linear forwards; animation-range: entry 25% cover 50%, exit 50% exit 75%; animation-timeline: --tl-N`.
- [CONSIDER] Replace ScrollTrigger-style choreography with named view timelines. (source) `gsap.registerPlugin`, `position: sticky` plus scroll listeners. — Apple silent
- [SHOULD] Content stays visible without motion: under reduce use `animation: none !important; opacity: 1 !important; transform: none !important`. (DOM) sections at `opacity: 0` with no animation timeline. (manual) content hidden when JS or scroll fails. — Apple silent
- [SHOULD] `timeline-scope` on a common ancestor is required, else the animated element cannot see timelines named on non-ancestors. `animation-timeline`/`animation-range` after the shorthand. (source) — Apple silent
- [SHOULD] Gate with `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))`; the range check is required; no polyfill; decorative means no fallback. (source) — Apple silent
- [SHOULD] The fallback class `.scroll-fallback` hides sections ONLY when script runs; wrap that script in the same `CSS.supports` test, since the sample has no check of its own. (source) — Apple silent
Gotchas: `backface-visibility: hidden` accompanies rotateY; only transform and opacity.

### carousel-snap-highlights
Pass: 3, 4, 6 · Baseline: limited (scroll-state queries: Chrome/Edge 144 only) · Guide: ui-behaviors/carousel-snap-highlights
Legacy: carousels or galleries that highlight the centred item with IntersectionObserver plus a class toggle, or scroll-event math.
Modern: `.carousel{display:flex; overflow-x:auto; scroll-snap-type:x mandatory}`; `.carousel-item{scroll-snap-align:center; container-type:scroll-state}`; style a DESCENDANT with `@container scroll-state(snapped: x){ .card{...} }` (axes: x, y, inline, block, both).
- [CONSIDER] Snap highlight via scroll-state queries; the container query styles descendants only, so the highlight goes on an element inside the snap target. Present without the `@supports (container-type: scroll-state)` fallback is the defect. (source) IntersectionObserver plus `.active` on scroll-snap lists. — Apple silent
- [SHOULD] Wrap the highlight in `@media (prefers-reduced-motion: no-preference)` and disable it entirely under `reduce`; declare `transition` outside the query. (source) — Apple silent
- [SHOULD] Snapped state is not in the accessibility tree: never use it to select content, and the highlight must not look like active or focused. The keyboard focus ring (3:1) must differ from the snap highlight. (screenshot) — Apple silent
- [SHOULD] Non-snapped items keep sufficient contrast; no grey or low-opacity until snapped. (DOM) low-opacity or greyscale siblings. — Apple silent
- [SHOULD] The scroller has `tabindex="0"`, `role="region"` and an `aria-label`; avoid interactive elements inside (focus moves scroll and change the snapped item). (DOM) — Apple silent
- [CONSIDER] JS fallback: IntersectionObserver with `root: carousel, rootMargin: "0px -49%"` toggling `.is-snapped`. (source) — Apple silent
Gotchas: not a real single-slide carousel; those need the tab-like pattern, pause/stop and name/role/state.

### scroll-snap-realtime-feedback
Pass: 4, 6 · Baseline: limited (`scrollsnapchanging`: Chrome 129, Edge 129; no Firefox/Safari). Scroll snap itself widely (2020-01-15). `focusgroup` limited (Chrome 150, Edge 150) · Guide: ui-behaviors/scroll-snap-realtime-feedback
Legacy: gallery or carousel with thumbnail strip or dots that update only after settle or via scroll-handler geometry math; controls out of sync with content; hand-built roving-tabindex toolbars.
Modern: on the scroll container, `scrollsnapchanging` adds `.pending` from `event.snapTargetInline` (or `snapTargetBlock`); `scrollsnapchange` sets `.active` plus `aria-current="true"` on the settled item's control and removes it from others. Sync initial state with a one-off geometry check on `load`. Wrap in a `<section>` with an accessible name and `focusgroup="toolbar wrap"`.
- [SHOULD] `aria-current` is set only on the settled item, never on pending (WCAG 4.1.2 state). (DOM) `[aria-current]` not tracking the visible slide. — Apple silent
- [SHOULD] The fallback is mandatory or the UI desyncs: when `'onscrollsnapchanging' in HTMLElement.prototype` is false use `scroll` plus rAF-throttled closest-item calculation, 100ms debounce promote, `scrollend` where supported, and clear stale `.pending`. (source) — Apple silent
- [SHOULD] Initial or restored scroll position fires no snap event: run a closest-item check (container is the `offsetParent`, so `position: relative`; centre distance assumes `scroll-snap-align: center`). (source) — Apple silent
- [SHOULD] Button names match the content they control; the scroller has `tabindex="0"`, a name and `role="region"`. (DOM) — Apple silent
- [CONSIDER] `focusgroup`: if `!('focusGroup' in HTMLElement.prototype)` add `role="toolbar"` and roving tabindex (ArrowLeft/Right, `focus({preventScroll:true})`); never install when native is present. (source) — Apple silent
Gotchas: not an auto-advancing carousel pattern; auto-rotating single-slide carousels need pause/stop, keyboard and name-role-state.

### scroll-snap-state-sync
Pass: 4, 6 · Baseline: limited (`scrollsnapchange`: Chrome 129, Edge 129) · Guide: ui-behaviors/scroll-snap-state-sync
Legacy: scroll-spy tables of contents using scroll listeners and offset math, or IntersectionObserver libraries, to highlight the active section.
Modern: `main { overflow-y: auto; scroll-snap-type: y proximity } h2 { scroll-snap-align: start }`; `main.addEventListener('scrollsnapchange', e => setActiveLink(e.snapTargetBlock.id))` sets `aria-current="location"` (or `true`) on the active ToC link inside `<nav aria-label="Table of contents">`.
- [SHOULD] `aria-current` is required; visual sync alone exposes no state. (DOM) ToC links without it. — Apple silent
- [SHOULD] Anchor targets get `tabindex="-1"` so focus lands there; the scroller has `tabindex="0"`, a name, and `role="region"` unless it has an implicit role like `<main>`. (DOM) — Apple silent
- [SHOULD] `scroll-snap-type: ... mandatory` can strand content taller than the screen; prefer `proximity` here. (DOM) `mandatory` on long sections. — Apple silent
- [CONSIDER] Fallback when `'onscrollsnapchange' in HTMLElement.prototype` is false: IntersectionObserver (root `main`, rootMargin `-1px 0 0 0`, thresholds `[0, 0.9]`, pick the header with the smallest bottom greater than the scrollport top); behaviour differs, firing during scroll rather than on settle. (source) scroll listeners plus `offsetTop` loops. — Apple silent

### scroll-target-on-load
Pass: 4 · Baseline: limited (`scroll-initial-target`: Chrome 133, Edge 133; no Firefox/Safari) · Guide: ui-behaviors/scroll-target-on-load
Legacy: `DOMContentLoaded` or `load` handlers calling `scrollIntoView()` or setting `scrollLeft` to start a feed, calendar or gallery mid-list.
Modern: `.item.target { scroll-initial-target: nearest }` on a descendant of a scroll container (can be the root).
- [CONSIDER] Use it instead of load-time scroll jumps; present without the `CSS.supports("scroll-initial-target","nearest")` fallback (`DOMContentLoaded` plus `scrollIntoView({behavior:"instant", block:"center"})`) is the defect. (source) `scrollIntoView`/`scrollLeft =` in load handlers. — Apple silent
- [SHOULD] It moves the visual viewport, not keyboard focus; call `focus()` yourself if needed. (manual) — Apple silent
- [SHOULD] Media get `aspect-ratio` or a fixed size, since position is computed in initial layout. (manual) layout shift moves the start item off-screen. — Apple silent
Gotchas: instant, no smooth animation; one element per scroll container (first in tree order wins); URL fragment and container-level `scroll-start` win over it.

### scroll-completion-effects
Pass: 4, 6 · Baseline: limited (scroll method promises: Chrome 150, Edge 150; no Firefox/Safari) · Guide: ui-behaviors/scroll-completion-effects
Legacy: `setTimeout(..., 500)` guessing smooth-scroll duration; a manual `new Promise` around `scrollend` with a timer fallback; highlight or focus fired at scroll start.
Modern: `await el.scrollIntoView({behavior:'smooth', block:'center'})` (also `scroll/scrollTo/scrollBy`); resolves when the scroll settles, immediately if already in place.
- [CONSIDER] Await the scroll promise instead of timers; the faithful fallback is `result instanceof Promise`, else `scrollend` plus a 100ms scroll-idle timer. Unsupported browsers return `undefined` and `await undefined` runs post-scroll code at once (fine for decorative highlight). (source) `setTimeout` near `scrollIntoView|scrollTo`. — Apple silent
- [SHOULD] A new scroll on the same container aborts the old one and RESOLVES the pending promise; guard with an incrementing id and return after await if stale. (manual) — Apple silent
- [SHOULD] After awaiting, `focus({ preventScroll: true })` to avoid a second competing scroll. (manual) — Apple silent
- [SHOULD] Trigger is an `<a href>` for in-page redirects; move focus to the destination; do not convey information only through the visual highlight; use a live region for important results. (DOM) — Apple silent
Gotchas: Chrome bug resolves early when the root scroller scrolls; do not wrap content in an `overflow-y: auto` div as a workaround.

### 2d-panning
Pass: 4, 6 · Baseline: limited (`scroll-axis-lock`: Chrome 153 only, Sep 2026) · Guide: ui-behaviors/2d-panning
Legacy: map, canvas, zoomed-image or data-grid panning built with JS drag plus CSS `transform: translate`, or a 2D `overflow:auto` viewport that rails to one axis on diagonal gestures.
Modern: on the 2D scroll container set `overflow: auto; scroll-axis-lock: none; overscroll-behavior: none` (or `contain`). Keep native scrolling (compositor, momentum, scrollbars, Arrow keys).
- [CONSIDER] Add `scroll-axis-lock: none` on the 2D scroller; unsupported browsers ignore it, so absence is not a finding. It is not inherited (setting it on a wrapper does nothing); keep `auto` on feeds, articles and 1D lists. (DOM) computed `scroll-axis-lock` on a two-axis scroller. — Apple silent
- [SHOULD] Pan with `scrollLeft/scrollTop`, never `transform`: transform breaks native scrollbars, boundary clamping, Arrow-key scrolling, scroll events, IntersectionObserver and scroll-driven animations. (source) `translate\(|transform` on a pan surface plus pointermove handlers. — Apple silent
- [SHOULD] The viewport has `tabindex="0"`, `role="region"`, an accessible label and a visible `:focus-visible` outline (no focusable children on a map or image). (manual) Tab to it. — Apple silent
- [SHOULD] Do not set `touch-action` unconditionally (kills compositor touch scroll); only inside `@supports not (scroll-axis-lock: none)` and with `pinch-zoom`, not `none` (WCAG 1.4.4). (source) — Apple silent
- [CONSIDER] JS fallback gated by `CSS.supports('scroll-axis-lock','none')`: non-passive `wheel` listener (skip when `e.ctrlKey`), pointer-capture drag, ignoring non-primary buttons and scrollbar clicks; it loses native inertial fling and moves scrolling to the main thread. (source) — Apple silent
Gotchas: `overscroll-behavior` also blocks back/forward swipe and pull-to-refresh at edges.

### prevent-page-scroll-under-modal-dialog
Pass: 4, 7 · Baseline: limited (`overscroll-behavior` on non-scrollable containers: Chrome 144, Edge 144, Firefox 150; no Safari) · Guide: ui-behaviors/prevent-page-scroll-under-modal-dialog
Legacy: `html/body { overflow: hidden }` or `position: fixed` scroll locks on modal open; JS wheel/touchmove `preventDefault`; a `body.modal-open` class.
Modern: `dialog:modal { overscroll-behavior: contain }` and `dialog::backdrop { overflow: hidden; overscroll-behavior: contain }`.
- [SHOULD] Replace root scroll locks with the two rules; locking the root removes the scrollbar (layout shift), can reset scroll position and breaks `position: sticky`. (source) `overflow:\s*hidden` on `body|html` toggled by a modal, `position:\s*fixed` on body, `no-scroll|modal-open`. (DOM) `document.documentElement` overflow while a dialog is open. — Apple silent
- [SHOULD] `::backdrop` defaults to `overflow: visible` (not a scroll container), so `overscroll-behavior` is ignored: set `overflow: hidden` or `auto`, never `clip` or `visible`. (DOM) computed `overscrollBehavior` on `dialog:modal` and `::backdrop`. — Apple silent
- [CONSIDER] It cannot be feature-detected (`@supports (overscroll-behavior: contain)` is true everywhere); treat as progressive enhancement. Safari does not support it on non-scrollable containers, so the page can still scroll under a non-overflowing dialog; that is accepted, not a defect. (manual) wheel over the backdrop. — Apple silent
Gotchas: `showModal()` makes the rest inert but does not stop scroll over `::backdrop` or chaining out of the dialog.

## Dialogs, popovers, invokers and tooltips

### custom-button-actions
Pass: 2, 6 · Baseline: newly (Invoker Commands, 2025-12-12) · Guide: ui-behaviors/custom-button-actions
Legacy: buttons wired with `onclick` or `addEventListener('click')` plus `getElementById` to drive another element; data-attribute click delegation for show, toggle or custom actions.
Modern: `<button commandfor="target-id" command="--my-action">`; listen for the `command` event on the target (`event.command`, `event.source`, `event.target`). Custom commands MUST start with `--`.
- [SHOULD] Prefer `commandfor`/`command` over click wiring for buttons whose only job is acting on another element. (source) `onclick=|addEventListener\('click'`. — Apple silent
- [MUST] Custom commands carry no semantics: set `aria-pressed` (toggles), `aria-expanded` (reveals content), `aria-haspopup` (menu, listbox, tree, grid, dialog), or AT loses state (WCAG 4.1.2). (DOM) toggling buttons lacking them. — Apple silent
- [SHOULD] Use `aria-disabled="true"` instead of `disabled` when the button disables itself on activation (avoids focus loss). (DOM) — Apple silent
- [SHOULD] The `command` event does not bubble: listen on the target, or an ancestor with `{capture:true}`. `commandfor` resolves within the same tree; in shadow DOM use `event.composedPath()[0]`, not `event.target`. (source) — Apple silent
- [CONSIDER] Polyfill `invokers-polyfill` only if `!('commandForElement' in HTMLButtonElement.prototype)`; it does not manage ARIA. Manual fallback: shim `CommandEvent`, delegate `click` on `button[commandfor]`, honour `defaultPrevented`, resolve the target via `button.getRootNode().getElementById`. (source) — Apple silent

### declarative-dialog-popover-control
Pass: 2, 6, 7 · Baseline: newly (Invoker Commands 2025-12-12; Popover 2025-01-27) · Guide: ui-behaviors/declarative-dialog-popover-control
Legacy: `onclick="dlg.showModal()"`, `classList.toggle('open')` modals, custom JS toggling popovers, menus and dialogs, hand-synced `aria-expanded`.
Modern: `<button commandfor="id" command="toggle-popover|show-popover|hide-popover|show-modal|close">` targeting a `[popover]` or `<dialog>`; the browser handles state, focus and `aria-expanded`. Use `show-modal` for modal behaviour (focus trap, inert page).
- [SHOULD] Replace JS toggles with commands. (source) `showModal\(|\.show\(|classList.toggle\(.*(open|modal)`. (DOM) `div.modal` or `role=dialog` not `<dialog>`; custom popups without `[popover]`. — Apple silent
- [SHOULD] A hand-rolled modal without focus management or Esc handling risks a keyboard trap (WCAG 2.1.2 only if focus cannot leave; SC mapping is loupe inference, unverified; the guide cites none). (manual) — Apple silent
- [SHOULD] Do not put `popovertarget` and `commandfor` on one button for the same popover (double toggle). (source) — Apple silent
- [SHOULD] Buttons inside a `<form>` (including `method="dialog"`) need explicit `type="button"` or the command does nothing; do not put `command="close"` in `form method="dialog"`; pick one strategy. (source) — Apple silent
- [SHOULD] Hiding a popover from a button inside it loses focus: return focus to the trigger by script. (manual) — Apple silent
- [CONSIDER] Polyfills: `invokers-polyfill` gated on `'commandForElement' in HTMLButtonElement.prototype` (dynamic import, never unconditional); `@oddbird/popover-polyfill` gated on `Object.hasOwn(HTMLElement.prototype,'popover')`; `setAttribute` not `.popover`; `:is(:popover-open, .\:popover-open)`; hide pre-load with `@supports not selector(:popover-open)`. The polyfill does not set `aria-expanded` on the command button: handle it yourself. Listen for `command` directly on the target (non-bubbling). (source) — Apple silent

### light-dismiss-a-dialog
Pass: 2, 4, 6 · Baseline: limited (`closedby`: Chrome/Edge 134, Firefox 141; no Safari) · Guide: ui-behaviors/light-dismiss-a-dialog
Legacy: modal dialogs closed by backdrop click via JS click-outside handlers or an overlay `<div onclick=close>`; `<div class=modal>` instead of `<dialog>`.
Modern: `<dialog closedby="any" aria-labelledby="...">` opened with `showModal()`. Values: `any` (backdrop, Esc and developer), `closerequest` (default for modal: Esc and developer), `none` (developer only). Style `dialog::backdrop`.
- [SHOULD] Replace click-outside handlers with `closedby="any"`. (source) `overlay.*click|click.*outside|e.target === (overlay|backdrop)`. (DOM) `[role=dialog]` divs. — Apple silent
- [MUST] Always open modals with `showModal()` (top layer, focus trap, Esc), keep a visible close button, and give the dialog an accessible name (WCAG 2.1.1, 4.1.2). (DOM) — Apple silent
- [SHOULD] `closedby` is useless on non-modal (`show()`) dialogs (no backdrop). Do critical pre-close logic in `close`/`cancel`, not click. Components inside that use Esc (menu, combobox) must capture it so the dialog does not close. (source) — Apple silent
- [SHOULD] Safari fallback is mandatory: `if (!('closedBy' in HTMLDialogElement.prototype))` add a click listener that ignores unless `event.target === dialog`, compares click coordinates to `getBoundingClientRect()`, and calls `dialog.close()` if outside. Present without it is the defect. (source) — Apple silent

### platform-controls-dismiss-dialog
Pass: 4, 6, 7 · Baseline: limited (`closedby`: Chrome 134, Edge 134, Firefox 141; no Safari) · Guide: ui-behaviors/platform-controls-dismiss-dialog
Legacy: custom Esc `keydown` handlers, back-button or `popstate` hacks, click-outside listeners to close a dialog; `<div role="dialog">` modals; `<dialog>` opened with `.show()` or the `open` attribute expecting Esc to work.
Modern: open with `showModal()` or `command="show-modal"`; modal dialogs respond to close requests (Esc, mobile back, assistive-technology dismiss). `closedby="closerequest"` is the modal default (redundant). Close button: `<button command="close" commandfor="id">`.
- [SHOULD] Delete hand-built Esc and back handlers on modals. (source) `keydown.*Escape` on dialogs, `popstate` hacks, `role="dialog"` on a div, `<dialog` without `showModal`/`show-modal`. (DOM) `dialog:modal` count against `[role=dialog]`. — Apple silent
- [SHOULD] Close-request behaviour applies only to dialogs in modal state. Keep a visible close button. (manual) — Apple silent
- [SHOULD] Components inside that use Esc (menu, combobox) must capture Esc when focused. (manual) press Esc, try the back gesture. — Apple silent
- [CONSIDER] No fallback needed for Esc; back gesture and light dismiss are progressive enhancement (no good polyfill for the back button). (manual) — Apple silent

### persistent-top-layer-ui
Pass: 2, 4 · Baseline: limited (`moveBefore`: Chrome 133, Edge 133, Firefox 144; no Safari) · Guide: ui-behaviors/persistent-top-layer-ui
Legacy: reparenting an open `<dialog>`, `[popover]` or fullscreen element with `appendChild`/`insertBefore`, which closes it.
Modern: `newParent.moveBefore(dialogOrPopover, null)` keeps a modal, popover or fullscreen element open.
- [CONSIDER] Feature-detect `'moveBefore' in Element.prototype`. Fallback: record `hasAttribute('open') || matches(':popover-open')`, move, then re-call `showModal()` or `showPopover()`; fullscreen cannot be restored. (source) reparent calls on dialog and popover nodes. (manual) overlay disappears on reflow. — Apple silent
- [SHOULD] Re-opening a non-modal dialog (opened with `show()`) via `showModal()` changes its modality; restore with the same method that opened it. (source) — Apple silent

### interest-triggered-tooltips
Pass: 2, 4, 6 · Baseline: limited (interest invokers Chrome/Edge 149; `popover="hint"` Chrome/Edge 151, Firefox 153, no Safari; Popover newly 2025-01-27) · Guide: ui-behaviors/interest-triggered-tooltips
Legacy: tooltips via `title=`, CSS `:hover` plus `::after attr(data-tip)`, JS mouseenter-positioned divs, Popper or Tippy-style libraries, hover-only help, `role="tooltip"` divs with no keyboard or dismiss, "?" icons that only work on hover.
Modern: tooltip `<div popover="hint" id="t">` with trigger `<button|a interestfor="t">`, positioned by CSS anchor positioning (`position-area: block-start; position-try-fallbacks: flip-block; inset:auto; margin:0`). Toggletip: `<button type="button" interestfor="h" popovertarget="h" popovertargetaction="show" aria-label="More about X">?</button>` followed immediately by `<div id="h" popover="hint">`.
- [MUST] WCAG 1.4.13: hover or focus content is dismissible (Esc), hoverable and persistent. (manual) Tab to the trigger, press Esc, hover onto the tooltip. — Apple silent
- [MUST] Do not move focus into the target on interest (WCAG 3.2.1); keep the hint right after its trigger in the DOM. (manual) — Apple silent
- [SHOULD] Choose by need: tooltip (short, missable), toggletip (visible "i" or "?" button, longer or on-demand, works on touch and screen reader), or inline (needed to act, e.g. password rules). The trigger shows a visual indicator of extra info. NVDA skips descriptions in browse mode, so hints must be missable. (manual) — Apple silent
- [SHOULD] ARIA: hint equal to trigger name adds nothing; unnamed trigger uses `aria-labelledby`; an activation-opened trigger (toggletip) gets `role="tooltip"` on the hint plus `aria-expanded` synced from the `toggle` event; other triggers (link or action) get `role="tooltip"` plus `aria-describedby`, never `aria-expanded`. No `aria-haspopup`, no live region. Existing author ARIA wins. Never attach an activation-opened hint to a control already using `aria-expanded` (menu button). (DOM) — Apple silent
- [SHOULD] `popovertargetaction="show"`, not toggle (hover already opened it); keep `hint`, not `auto`, so open menus stay open. Sync `aria-expanded` with a CAPTURING `toggle` listener on `document` (toggle does not bubble); the popover is the source of truth, not `interest` events. (source) — Apple silent
- [SHOULD] Replace `title=` and CSS-only hover tips on icon buttons. (source) `title=|data-tooltip|data-tip|role="tooltip"|mouseenter`. (DOM) `[title]` on icon buttons, `:hover` pseudo content, no focus trigger. — Apple silent
- [CONSIDER] Where `hint` is unsupported it degrades to `manual`: switch toggletips to `popover="auto"` in a capturing `beforetoggle` listener (detect via `probe.popover = "hint"`). Anchor fallback: `@oddbird/css-anchor-positioning` gated on `CSS.supports("anchor-name: --a")`, with explicit `anchor-name`/`position-anchor`, `anchor()` insets, no `@supports` around polyfilled rules; without it put `inset:auto; margin:0` inside `@supports (position-area: block-end)` only, else the popover strands at 0,0. (source) — Apple silent
- [SHOULD] Interest invokers are limited: feature-detect `'interestForElement' in HTMLButtonElement.prototype` and load the `interestfor` polyfill only when missing (bundle it; never an unpinned `@latest` CDN); write `:is(:interest-source, .interest-source)`; set delays through `--interest-delay-*` variables. (source) — Apple silent
Gotchas: popover polyfill caveats as in declarative-dialog-popover-control; a startup script that sets those ARIA attributes by comparing normalised hint text to the accessible name must run before the polyfill and be rerunnable for new content; a hidden popover is a valid describedby or labelledby target.

### interest-triggered-action-previews
Pass: 4, 6, 7 · Baseline: limited, experimental (interest invokers: Chrome/Edge 149 only) · Guide: ui-behaviors/interest-triggered-action-previews
Legacy: hover-only previews via `mouseenter/mouseleave` (often without `focus/blur`) that show an effect before commit.
Modern: `<button interestfor="target-id">`; listen for `interest` and `loseinterest` (`InterestEvent.source`) on the target; style with `:interest-source`/`:interest-target`; delays `interest-delay-start`, `interest-delay-end` or `interest-delay`.
- [SHOULD] Previews must not be the only way to reach information; use them only for secondary info available elsewhere (assistive technology may not get them). (manual) keyboard focus gives the same preview. — Apple silent
- [SHOULD] Do not announce previews through a live region (hover and tab noise). (DOM) — Apple silent
- [CONSIDER] Invoker is a `<button>` or `<a>`, one target per invoker, many invokers per target. Polyfill `interestfor` (prefer bundling over a CDN) gated on `'interestForElement' in HTMLButtonElement.prototype`. Polyfill CSS uses classes, so write `:is(:interest-source, .interest-source)`; pass delays through variables (`--interest-delay-start` then `interest-delay-start: var(...)`). (source) `mouseenter|mouseover` preview handlers. — Apple silent
- [CONSIDER] Set the start delay to 0s when a preview is already open so users can scrub across triggers. (manual) — Apple silent

## Drag, reorder and sort

### drag
Pass: 2, 4, 6 · Baseline: mixed (`user-select` limited, no unprefixed Safari) · Guide: ui-behaviors/drag
Legacy: draggable floating panels, dialogs or toolbars whose whole body or header is the drag area; mouse-only (`mousedown/mousemove`) dragging; no clamping to the viewport; no keyboard path.
Modern: a separate focusable `button` handle; Pointer Events with `setPointerCapture`; `position: fixed` with `left/top` clamped through one helper; arrow keys (~15px steps, `preventDefault`) through the same helper.
- [MUST] Provide a keyboard path and a single-pointer non-drag alternative (move-to menu, dock buttons, directional pan buttons, click a grid cell) (WCAG 2.1.1, 2.5.7). (manual) — adds to Web: see references/web-mapping.md Forms and interaction; Apple silent
- [SHOULD] The handle is `<button type="button" aria-label="X handle. Use arrow keys to move.">`, not a scripted header. (DOM) draggable panel without a button handle. (source) `header.addEventListener('mousedown'`. — Apple silent
- [SHOULD] Handle CSS on the handle only: `cursor:grab/grabbing`, `touch-action:none`, `-webkit-user-select:none` then `user-select:none`. (source) — Apple silent
- [SHOULD] Primary button only; skip when the target is another control; record the pointer offset on `pointerdown`; clear state on `lostpointercapture`; document-level listeners if the handle can re-render mid-drag; optional 4px threshold; re-clamp after viewport or element resize; `margin:0` on dialog or popover before assigning `left/top`. (manual) drag off-screen, resize. — Apple silent
- [SHOULD] A visibly hidden `aria-live="polite"` region exists on load; messages describe position ("docked left"), never raw coordinates; clear after ~1s; add a help button explaining keys. (DOM) — Apple silent
- [SHOULD] With no JS the element stays visible and usable at a default position; hide the handle until JS initialises. (manual) — Apple silent
Gotchas: for layout-heavy elements translate during drag and commit on release.

### drag-and-drop
Pass: 2, 4, 6 · Baseline: mixed (`moveBefore` limited, no Safari; `reading-flow` limited, Chromium only; `user-select` limited, no unprefixed Safari) · Guide: ui-behaviors/drag-and-drop
Legacy: HTML5 `draggable`/`dragstart` reordering (no touch or keyboard), whole-item drag, clone-based ghost element, reordering via CSS `order` or `row-reverse`, a jittery live-shifting list while dragging, no keyboard path.
Modern: dedicated drag handle; Pointer Events with `setPointerCapture`; move the REAL DOM node once on release with `container.moveBefore(item, ref)`; show a drop marker (not live shift); FLIP-animate with `translate`; keyboard reorder plus a polite live-region announcement.
- [MUST] A keyboard alternative exists (WCAG 2.1.1), and WCAG 2.5.7 needs a non-drag single-pointer alternative; keyboard-only options alone do not satisfy 2.5.7, visible move buttons do. If order is user data (priority, playlist) reordering is essential. (manual) tab and operate, VoiceOver. — Apple silent
- [SHOULD] Reorder the real DOM; visual, keyboard and reading order match. (source) `order:` or `flex-direction:*-reverse` for sort, `cloneNode` in drag code, `draggable="true"`, `ondragstart`, `dragover`. — Apple silent
- [SHOULD] Handle: `cursor: grab/grabbing`, `touch-action:none` ONLY on the handle, `user-select:none` (with the `-webkit-` prefix first). Follow one `pointerId`, primary button only; `Escape` cancels (restore, animate back, announce). (DOM) draggable items with no handle or move controls. — Apple silent
- [SHOULD] Find the destination from layout midpoints (`offsetTop+offsetHeight/2`, accounting for `clientTop/scrollTop`; RTL rows use `offsetLeft+scrollLeft` with reversed comparison), not `event.target`/`elementFromPoint` (except multi-container). (source) — Apple silent
- [SHOULD] Drop marker via `data-drop` plus `::before/::after` with custom props `--drop-x/y/w/h`; no CSS anchor positioning (drifts on autoscroll); no `transform/filter/contain` on the list or ancestors; use `Highlight` under forced-colors. Autoscroll rAF loop scaled to edge distance; no `scroll-behavior:smooth`; ~1rem padding for focus ring and scale; end space on the last item's margin. (source) — Apple silent
- [SHOULD] Keyboard options: visible move buttons or an actions menu (best default), arrow or modifier+arrow on the handle (bare arrows get intercepted by screen-reader browse mode), grab-move-drop with `aria-pressed`; announce state and keys; drop on handle blur; arrow keys follow visual direction in RTL. (source) — Apple silent
- [SHOULD] After a move: `scrollIntoView({block:'nearest',inline:'nearest'})` before animating, `focus({preventScroll:true})`, `scroll-margin`; focus ring on the item via `.item:has(.handle:focus-visible)`; hint text in DOM, not CSS `content`; avoid rotation on lift; `minmax(0,1fr)` columns. (source) — Apple silent
- [CONSIDER] `reading-flow: grid-rows` for complex layouts (Chromium only; elsewhere keep DOM order logical). `moveBefore` fallback: `before()`/`append()` drops pointer capture (re-capture, keep listeners on `document`) and blurs focus (refocus, delay the live-region message ~500ms). (source) — Apple silent

### dynamic-sort
Pass: 2, 4, 6 · Baseline: view transitions newly (2025-10-14); `moveBefore` limited (no Safari); element-scoped view transitions limited (Chrome/Edge 147) · Guide: ui-behaviors/dynamic-sort
Legacy: sort or filter via `innerHTML = ...` re-render, recreating nodes, or faking order with CSS `order`/`row-reverse`; table sort that rebuilds `<tbody>`; `aria-live` on the list.
Modern: reorder existing nodes with `container.moveBefore(node, null)` per node (fallback `append`); optionally wrap in `list.startViewTransition(update)` (fallback `document.startViewTransition`, then plain); each item `view-transition-name: match-element`.
- [MUST] Reorder, never recreate (recreation loses focus, scroll and image state and breaks view-transition identity), and DOM order equals visual order (WCAG 1.3.2). (source) `innerHTML =` in sort handlers, `order:` for sorting. (manual) sort and check focus. — Apple silent
- [MUST] Announce once in a visually hidden `<p role="status">` already in the DOM, setting `textContent` once ("Sorted by price, low to high, 24 items") (WCAG 4.1.3); no `aria-live` on the list; focus stays on the control; the current sort is readable from the control (`aria-pressed`, select or radios, label state not action). Hide with the clip technique, not `display:none`. (DOM) `aria-live` on the list. — Apple silent
- [SHOULD] Tables: move `<tr>` inside `<tbody>`; never reorder `<thead>` or recreate `<tbody>`. (source) — Apple silent
- [SHOULD] Reduced motion: `animation:none` on `::view-transition-group/old/new(*)`. A new transition skips the in-flight one, so always apply the final state in the update callback. (source) — Apple silent
- [SHOULD] Large lists: every named element is captured and `match-element` is no cheaper; skip the transition above a few hundred items, virtualise above ~1000 (skip the transition then), use `content-visibility:auto` plus `contain-intrinsic-size`, no layout reads in the loop, apply on confirm for expensive sorts. (source) — Apple silent
- [CONSIDER] A document-level transition blocks pointer events on the page; prefer the scoped call. `match-element` has no support data in the guide. (source) — Apple silent

### sortable-table
Pass: 2, 4, 6 · Baseline: mixed (invoker commands newly, 2025-12-12; `moveBefore` limited; element-scoped view transitions limited) · Guide: ui-behaviors/sortable-table
Legacy: clickable `<th onclick>` or `<th role=button>`/`<a>` headers; sort state shown only as an arrow icon or class; `aria-sort="none"`; `<tbody>` re-rendered with `innerHTML`; CSS `order` reordering; `aria-live` on the table; button label "Sort ascending"; string sort of formatted numbers; per-button click listeners.
Modern: `<th scope="col"><button type="button" commandfor="tableId" command="--sort">Name</button></th>`; one `table.addEventListener('command', e => e.command === '--sort' && sortBy(e.source))`; `aria-sort="ascending|descending"` on the active `<th>` only; `Intl.Collator(undefined, {numeric:true, sensitivity:'base'})`, values from `data-value` or `<time datetime>`, `data-type` per column; `tbody.moveBefore(row, null)`; optional `tbody tr { view-transition-name: match-element }` plus `table.startViewTransition(...)`; announce `Sorted by X, ascending, N rows` once in a `role="status"` element already in the DOM.
- [MUST] The sort control is a `<button>` inside the `<th>` (WCAG 2.1.1), and `aria-sort` sits on one header only (4.1.2); no `aria-sort` on the button; remove it from other headers. (DOM) `th[aria-sort]` count above 1, `th` with role=button, sortable header without `<button>`. (source) `th.*onclick`, `aria-sort="none"`. — Apple silent
- [SHOULD] First activation ascending, repeat toggles, a new column resets to ascending; keep the label as the column name (`aria-sort` conveys state); focus stays on the activated button. (source) — Apple silent
- [SHOULD] Keep `<caption>` as the table name; sort only `<tbody>` rows; DOM order equals visual order. (source) `innerHTML` on tbody, `localeCompare` loops, `aria-live` on table. — Apple silent
- [SHOULD] Button is at least 24px, has a `:focus-visible` outline and fills the cell; non-sortable headers keep matching padding and weight (`th:has(> button)` drops padding). The sort icon is `aria-hidden`, `currentColor`, styled from `th[aria-sort]`. (source) adds to Web: see references/web-mapping.md Targets. — Apple silent
- [SHOULD] Hide the status element with `clip-path: inset(50%)` plus 1px size, not `display: none`. Narrow screens: wrapper `overflow-x: auto; role="region"; aria-labelledby=caption; tabindex="0"`, table `min-inline-size`. (source) — Apple silent
- [SHOULD] Fallback if `!('commandForElement' in HTMLButtonElement.prototype)`: a per-button click listener ONLY then (else a double sort cancels itself); never `pointer-events: none`. Buttons do nothing without JS; add them from script if the table must stay readable. Missing `moveBefore` or scoped transitions fall back as in dynamic-sort. (source) — Apple silent
Gotchas: `sortRows` reads the DOM per comparison; cache for large tables.

### move-dom-element-without-losing-state
Pass: 4, 6 · Baseline: limited (`moveBefore`: Chrome 133, Edge 133, Firefox 144; no Safari) · Guide: ui-behaviors/move-dom-element-without-losing-state
Legacy: `appendChild`/`insertBefore` to reparent or reorder elements that hold state (iframes, focused inputs, playing media, running CSS animations), causing reload, restart or focus loss.
Modern: `newParent.moveBefore(node, referenceOrNull)`; same arguments as `insertBefore`, `null` appends; an atomic move with no remove and insert.
- [CONSIDER] Use it for stateful nodes; feature-detect `'moveBefore' in Element.prototype` and fall back to `insertBefore`/`appendChild`, which WILL reset iframes, animations and focus. (source) `appendChild|insertBefore` on nodes with iframe, video, input or animations. (manual) reload or focus loss after reorder. — Apple silent
- [SHOULD] Custom elements: `connectedCallback`/`disconnectedCallback` do NOT fire on `moveBefore`; implement `connectedMoveCallback()`. (source) — Apple silent
- [SHOULD] Do not drop focus to `<body>`; prefer user-triggered moves; keep a meaningful reading order for panels read in sequence; announce important moves (e.g. to "Favorites") through a live region. (manual) — Apple silent

### spatial-navigation
Pass: 4, 6 · Baseline: n/a (no new API; a JS pattern over roving tabindex and geometry) · Guide: ui-behaviors/spatial-navigation
Legacy: arrow-key handlers that index into DOM order or assume fixed grids (`index +/- columns`); `preventDefault()` on every arrow key; WASD or hjkl shortcuts; D-pad navigation on ordinary page text or lists; multiple tab stops per rail.
Modern: only inside composite widgets with the matching role (`grid`, `tablist`, `combobox`, `listbox`, `tree`, `treegrid`); the container is ONE tab stop with roving `tabindex` (`0` active, `-1` rest) plus `focus()`; candidates are focusable descendants passing `checkVisibility()`; read `getBoundingClientRect()` live per keypress; filter direction by edges (`candidate.left >= current.right - tolerance` for right), prefer perpendicular overlap with the smallest gap, else score `gap + w * perpendicularCentreOffset` with `w >= 2`.
- [SHOULD] Role plus a single tab stop; tabindex alone is not enough for screen readers. (DOM) many `tabindex="0"` items in a rail; widget with no role. — Apple silent
- [SHOULD] Do not override arrows unconditionally: with no candidate return without `preventDefault()` so native scrolling continues. The guide cites WCAG 1.4.10; 2.1.1 and 2.1.2 are the better citations. (source) `keydown` with `ArrowUp|ArrowDown` plus unconditional `preventDefault`, `key === 'w'`. (manual) arrow keys at the edge still scroll. — Apple silent
- [SHOULD] Skip when a modifier is held, `e.defaultPrevented`, or the target consumes arrows (use `e.composedPath()[0]`; check `:read-write, select, input[type="range"], [role="slider"]`; closed shadow roots cannot be inspected). Scope the listener to the widget; act only if the focused element is itself a candidate. (source) — Apple silent
- [CONSIDER] On move: `preventDefault()`, update roving tabindex, `focus()`, `scrollIntoView({block:'nearest', inline:'nearest'})`; no global rect cache. (source) — Apple silent

## Swipe, reveal and hidden content

### swipe-to-remove
Pass: 4, 6, 7 · Baseline: mixed (scroll snap, IntersectionObserver, MutationObserver, WAAPI widely; `scrollbar-width` newly 2024-12-11; `overscroll-behavior` limited; `scroll-initial-target` limited) · Guide: ui-behaviors/swipe-to-remove
Legacy: touch-only swipe-to-delete built with `pointerdown/move/up` transforms or gesture libraries; swipe actions with no button alternative; deleting with no undo or announcement.
Modern: `li > .track > .content` where `.track` (once `.is-initialized`) is `display: grid; grid-template-columns: 100% 100% 100%; overflow: scroll clip; overscroll-behavior-x: none; scrollbar-width: none; scroll-snap-type: x mandatory`, with `::before/::after` spacers `scroll-snap-align: start` carrying the action colour, and `.content { scroll-snap-align: start; scroll-initial-target: nearest }` (also gated on `.is-initialized`). Commit via an IntersectionObserver rooted at the track (thresholds: activate 0.8, commit 0.2, committing before the snap settles); an outer viewport observer lazily sets up items; a MutationObserver picks up new rows.
- [MUST] Every swipe action has a button alternative (WCAG 2.5.1 Pointer Gestures); buttons are 24x24 CSS px (2.5.8); button names include the item name (visually hidden span); with a button present do NOT add `tabindex` to the track (arrow keys on a focused track commit with no confirmation); buttons shown only on hover or focus must also show on tap. (DOM) rows without per-row buttons. (manual) keyboard and voice. adds to Web: see references/web-mapping.md Targets. — Apple silent
- [SHOULD] Do not drive transforms from pointer events. (source) `touchstart|pointerdown` plus `translateX`, hammer.js. — Apple silent
- [SHOULD] On remove, move focus first to the next or previous row or the list heading (`tabindex="-1"`); announce `"{label} removed"` in a `role="status"` element already in the DOM; guard double commit (`is-removing`); confirm or offer undo (toast) for destructive actions; reduced motion shortens the collapse and skips the slide. (manual) — Apple silent
- [SHOULD] Use `mandatory`, not `proximity`; commit at ratio about 0.2. The swipe CSS applies only after `.is-initialized`, else page scroll can shift. Dual actions: direction picks the handler, split `linear-gradient(to right, left 50%, right 50%)` with `background-attachment: local`. (source) — Apple silent
- [SHOULD] Track focus ring: `.track:focus-visible .content { outline: auto; outline-offset: -2px }` (the track is clipped). Under `forced-colors: active` replace the white icon with `CanvasText` via `mask` and `forced-color-adjust: none`. (source) — Apple silent
- [CONSIDER] Safari: `role="list"` on the `ul` with `list-style: none`; if `globalThis.GestureEvent`, set `item.inert = true` and delay `remove()` 5000ms (scroll-latching bug). Without `scroll-initial-target`: set `track.scrollLeft = track.clientWidth` AFTER adding `.is-initialized` and BEFORE attaching the inner observer (else it reads as a swipe and commits), plus a ResizeObserver to re-apply on resize; unobserve the track before the height animation. `overscroll-behavior-x: none` stops the browser back gesture and needs no fallback. (source) — Apple silent

### swipe-to-reveal
Pass: 4, 6, 7 · Baseline: mixed (scroll snap widely; `scrollbar-width` newly; `overscroll-behavior` limited; `scroll-initial-target` limited) · Guide: ui-behaviors/swipe-to-reveal
Legacy: touch swipe menus built with pointer, touch or wheel handlers translating content; swipe-only actions (mail rows, side menus) with no visible buttons; panels hidden with `display: none` or off-screen but still tabbable.
Modern: `.SwipeReveal { display: grid; grid-template-columns: 100% max-content; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior: chain }`, `.content { scroll-snap-align: start; scroll-initial-target: nearest }`, `.panel { scroll-snap-align: end; display: flex; &:first-child { scroll-snap-align: start } }`. A visible trigger button (`aria-expanded`, name `"<item> actions"`) scrolls the panel into view with `scrollTo({left, behavior:'smooth'})` and flips panel buttons from `tabindex="-1"` to `0`.
- [MUST] Swipe cannot be the only path (WCAG 2.5.1). An alternative elsewhere (a detail-page button) is costly for repeated actions; a long-press menu is weak (not discoverable). Panel buttons are real `<button>`/`<a>`, name includes the item, 24x24 px (2.5.8), with a keyboard path to them. (manual) keyboard and voice reach every revealed action. adds to Web: see references/web-mapping.md Targets. — Apple silent
- [SHOULD] Swipe-opened state must update `aria-expanded` and tabindex (use the scroll-snap-realtime-feedback events). Pair `focusin` and `:focus-visible` with `scrollIntoView({block:'nearest', inline:'start'})` so tabbing back to content closes the panel. (DOM) panel actions at `tabindex=-1` with no trigger. — Apple silent
- [SHOULD] `mandatory`, not `proximity`; no JS interception of `wheel`/`touchmove`/`pointermove`. (source) `touchmove`/`pointermove` plus `translateX`. — Apple silent
- [SHOULD] `scroll-behavior: smooth` only inside `prefers-reduced-motion: no-preference`. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [CONSIDER] `overscroll-behavior: chain` allows chaining but no local bounce (`contain` traps, `none` blocks both); older browsers ignore `chain`, so if a base style set `contain` or `none`, declare `overscroll-behavior: auto` right before it. A leading-panel layout needs `scroll-initial-target` or `scrollTo({behavior:'instant'})` on `load` gated by `CSS.supports('scroll-initial-target','nearest')`. (source) — Apple silent
Gotchas: `scrollbar-width: none` is cosmetic; the guide's code is incomplete (see overrides).

### search-hidden-content
Pass: 4, 5, 6 · Baseline: `<details>` widely (2020-01-15); `hidden="until-found"` limited (Chrome 102, Edge 102, Firefox 148; no Safari) · Guide: ui-behaviors/search-hidden-content
Legacy: accordions, tabs or "read more" that hide text with `display: none`, `visibility: hidden`, `height: 0` or by not rendering, so Ctrl+F and text-fragment links cannot find it; JS-only accordions; radio-group exclusive accordions.
Modern: prefer `<details><summary>`; mutually exclusive groups use a shared `name` (`<details name="my-accordion">`). For custom controls use `hidden="until-found"` with a `beforematch` listener (on the element or delegated; it bubbles) to sync `aria-expanded`, close siblings and set classes.
- [SHOULD] Collapsed content stays findable. (source) `display:\s*none` on collapsed panels, `max-height: 0` collapses, `v-show` accordions, `hidden` on collapsed content. (manual) Ctrl+F for text inside a collapsed section. — Apple silent
- [SHOULD] Never set `display` or `visibility` on a `hidden="until-found"` element; put borders, padding and background on a nested wrapper. (source) — Apple silent
- [SHOULD] `beforematch` must update ARIA (`aria-expanded="true"` on the controlling button). (DOM) — Apple silent
- [SHOULD] Do not avoid it for lack of Safari support. Mandatory fallback: `if (!('onbeforematch' in HTMLElement.prototype))` remove `hidden` from all `[hidden="until-found"]` and update aria references; exclusive panels fall back to all content shown linearly with anchor navigation. Present without it is the defect. (source) — Apple silent
Gotchas: not for sensitive or internal data; not a replacement for `.sr-only`; prefer `<details>`; use `hidden="until-found"` only when you need full control of the show/hide styling, the controls sit elsewhere in the DOM, or content must not re-hide.

### interactive-content-reveal
Pass: 3, 4, 6 · Baseline: registered custom properties newly (2024-07-09); masks widely (2023-12-07) · Guide: ui-behaviors/interactive-content-reveal
Legacy: spotlight, flashlight or cursor-reveal effects built with canvas, per-frame JS writes of full gradient strings, or JS-animated `clip-path`; jumpy on/off reveal.
Modern: `@property --inner-size/--outer-size { syntax:"<length-percentage>"; inherits:true; initial-value:0px }`; `mask-image: radial-gradient(circle at var(--mouse-x) var(--mouse-y), black var(--inner-size,0%), transparent var(--outer-size,0%))`; `mask-repeat:no-repeat`; transition only the size props; JS updates only `--mouse-x/--mouse-y` in `pointermove` using a cached, ResizeObserver-refreshed rect.
- [MUST] Underlying content stays fully visible, legible and keyboard-reachable by default; never gate essential content from keyboard or assistive-technology users (WCAG 2.1.1). (DOM) hover-only reveal of essential content. (manual) keyboard-only pass. — Apple silent
- [SHOULD] `transition:none !important` under reduced motion. Content survives 200% zoom and reflows at 400% (1280x1024 start) without 2D scroll; no flashing above 3 per second. (source) adds to Web: see references/web-mapping.md Color, contrast, preferences. — Apple silent
- [CONSIDER] Replace per-frame gradient writes. (source) `mousemove` handlers writing `style.background = radial-gradient(...)`, `mask-image|radial-gradient.*var(--mouse`. — Apple silent
- [SHOULD] `.reveal-layer{pointer-events:none}`; size changes trigger from `.container:hover`; position props need not be registered and must not transition; always give `var()` fallbacks. Use `-webkit-mask-image` for browsers without masking and keep a functional base state. (source) — Apple silent
Gotchas: without `@property` the mask works but jumps.

### highlight-text-ranges
Pass: 2, 3, 6 · Baseline: newly (Custom Highlight API, 2026-03-24) · Guide: ui-behaviors/highlight-text-ranges
Legacy: search-result, syntax or spellcheck highlighting by wrapping matches in `<span>`/`<mark>` via `innerHTML` regex replace, which breaks DOM, listeners and the accessibility tree.
Modern: `TreeWalker` (SHOW_TEXT) collects text nodes; a `Range` on text nodes; `new Highlight(...ranges)`; `CSS.highlights.set(name, h)`; style with `::highlight(name)`; `priority` for overlap.
- [SHOULD] Highlight transient visual effects (search hits) with the API instead of `innerHTML` wrapping. (source) `innerHTML.replace(.*<mark|<span class="highlight`. (DOM) `span.hl` runs inside prose. — Apple silent
- [SHOULD] Highlights are not in the accessibility tree: use `<mark>` when the highlighted text is semantically relevant (user-selected passage, tutorial emphasis). (source) — Apple silent
- [MUST] Contrast: text on highlight 4.5:1 (3:1 large) (WCAG 1.4.3); never colour alone (e.g. errors need wavy underline, label or icon) (1.4.1). (screenshot) low-contrast yellow on white. — Apple silent
- [SHOULD] Highlight background against adjacent colours 3:1 unless another indicator (underline, text-shadow) is present (the guide cites 1.4.11; see overrides). (screenshot) — Apple silent
- [SHOULD] Ranges are set on text nodes, not elements; cache the text-node list and rebuild only on DOM change; `CSS.highlights.clear()` before re-registering. (source) — Apple silent
- [SHOULD] `::highlight()` allows only `color`, `background-color`, `text-decoration` (and longhands), `text-shadow`, `-webkit-text-stroke-color`, `-webkit-text-fill-color`, `-webkit-text-stroke-width`; `background-image`, `font-size` and `padding` are ignored. (source) — Apple silent
- [CONSIDER] Fallback `if (!CSS.highlights)`: wrap matches in `<mark>` via DocumentFragment and `textContent` (no HTML injection). (source) — Apple silent

## User experience: interruption, form factor and natural interaction

### content-first-noise-reduction
Pass: 2, 3, 4, 5 · Baseline: mixed (popover newly, 2025-01-27; invoker commands newly, 2025-12-12; container scroll-state queries limited: Chrome/Edge 144 only) · Guide: user-experience/content-first-noise-reduction
Legacy: load-time newsletter modals and interstitials; big cookie walls; stacked sticky bars (announcement, header, sub-nav) eating the viewport; an always-visible top bar on scroll; JS custom overlays and menus for secondary UI; permanent toolbars of rarely used actions; layout shift from late images and ads; auto-opened popovers; long FAQ or specs always expanded.
Modern: required notices (cookie consent) as a small non-modal bar well under 15% of the viewport with a text-labelled dismiss ("Accept"/"Close"); blocking dialogs only for consequential actions (delete account, pay, edit personal data); fixed or sticky bars under 12% of viewport height, single row, never stacked; hide the top bar on scroll-down and show on scroll-up with `html{container-type:scroll-state}` plus `@container scroll-state((scrolled: bottom) and (scrollable: top)) { .top-bar{transform:translateY(-100%)} }` (bottom bars slide down; alternative: shrink the header to under 80% of its height); secondary UI via `popover` plus `popovertarget` (or `commandfor`/`command="toggle-popover"`), `details/summary` for specs and FAQs, horizontal carousels instead of long stacked lists, drawers as a side-pinned popover.
- [SHOULD] No interruption on load: no newsletter modal or interstitial; a cookie notice is a small non-modal bar. (DOM) `dialog[open]` or an overlay present within the first seconds of load. — Apple silent
- [SHOULD] Fixed and sticky bars sum to under 12% of `innerHeight`, single row, not stacked (guide heuristic, not a standard; a cookie bar over 12% that is sticky breaches its own limit). (DOM) sum heights of `position:fixed|sticky` elements; count stacked. (source) `z-index` wars. — Apple silent
- [SHOULD] Hide-on-scroll uses `transform`, not layout properties, and `.top-bar:focus-within { transform:none }` so a focused element is never hidden. `(scrollable: top)` makes the bar reappear at the very top after a Home-key jump. `:target { scroll-margin-top }` is at least the bar height. (manual) — Apple silent
- [SHOULD] Reserve space for images, ads and embeds (`width`/`height` attributes); never insert content above the viewport. (DOM) `img:not([width]):not([height])`, CLS. — Apple silent
- [CONSIDER] Without scroll-state support (Firefox, Safari) the bar simply never hides, which is acceptable; or a JS fallback gated by `!CSS.supports('container-type','scroll-state')`, passive scroll listener, clamp `y` to avoid rubber-band flips, hide only after scrolling past `bar.offsetHeight`, `.top-bar.is-hidden:not(:focus-within)`. (source) scroll listeners toggling header classes. — Apple silent
- [CONSIDER] Swap JS menus for `[popover]` and long FAQs for `details`. Popover defaults to centred; place by the button with anchor positioning. Default `popover="auto"` closes on Esc or outside click. (DOM) JS menus lacking `[popover]`. (screenshot) — Apple silent
- [SHOULD] Popover polyfill `@oddbird/popover-polyfill`: feature-detect (`Object.hasOwn(HTMLElement.prototype,"popover")`), load only when missing, use `setAttribute` before it loads, write `[popover]:is(:popover-open, .\:popover-open)` (a bare `:popover-open` in a list drops the rule), hide pre-load via `@supports not selector(:popover-open) { [popover]:not(.\:popover-open){display:none} }`. Without `commandfor` support the button does nothing: prefer `popovertarget`, else import `invokers-polyfill` only when `'commandForElement' in HTMLButtonElement.prototype` is false. (source) — Apple silent
Gotchas: hide-on-scroll can conflict with WCAG 2.4.11 and 2.4.12; on iOS Safari the toolbar already collapses, so double-hiding is possible.

### form-factor-adaptation
Pass: 2, 3, 6, 7 · Baseline: mixed (`text-wrap: balance` newly 2024-05-13; `text-wrap: pretty` limited, no Firefox; container queries and safe-area assumed widely) · Guide: user-experience/form-factor-adaptation
Legacy: tiny hit targets; viewport media queries for component layout; fixed bottom bars colliding with notches and the home indicator; focused fields hidden behind fixed bars; icon buttons with no name; fixed `height` on text boxes; ellipsis-truncated headings; `overflow-x:hidden` on html or body to hide horizontal scroll; orphans in headings.
Modern: targets `--target-size: 24px`, `44px` under `@media (pointer: coarse)`, via `min-block-size`/`min-inline-size` on button, select, textarea, inputs, `[role=button]`, `nav a`, label-wrapped checkbox and radio, icon hit area extended with `::after{inset:-10px}` (inline links in sentences exempt); containers `container: name / inline-size` with `@container name (inline-size > 40rem)`, media queries only for input device (`pointer: coarse`) and user settings (`prefers-color-scheme`); safe areas via `viewport-fit=cover` and `padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px))` (and left, right, top), with `scroll-padding-bottom` at least the bar height plus safe area; `text-wrap: balance` on `h1,h2,h3`, `text-wrap: pretty` on `p, li`; `img,video{max-inline-size:100%;block-size:auto}`, `body{overflow-wrap:break-word}`, `:where(a,code){overflow-wrap:anywhere}`, toolbars `flex-wrap:wrap`, `min-inline-size:0` on non-control flex items.
- [MUST] Targets reach 24px (WCAG 2.5.8), 320 px reflow without 2D scroll (1.4.10), focus not obscured by fixed bars (2.4.11). adds to Web: see references/web-mapping.md Targets, Safe areas and viewport (WebKit). (DOM) interactive `getBoundingClientRect` under 24px, `scrollWidth > innerWidth` at 320 px. — Apple silent
- [SHOULD] 44px under `pointer: coarse`: the guide cites 2.5.5 (AAA); treat 44 as practice, not an AA failure. Extended hit areas must not overlap each other or pass the screen edge. (DOM) under 44px with `pointer:coarse`. — Apple silent
- [SHOULD] Components respond to their container, not the viewport. A container query styles descendants, never the container itself; do not query `height` or `block-size` on an `inline-size` container; `container-type:size` only with definite height. (source) `@media (max-width` used for component layout. — Apple silent
- [SHOULD] With `viewport-fit=cover`, fixed-position elements carry safe-area padding. (DOM) fixed elements with zero safe-area padding. (screenshot) bottom bar under the home indicator. — Apple silent
- [MUST] WCAG 1.4.10: Never set `overflow-x:hidden` or `clip` on html or body: content is cut off and unreachable; fix the too-wide element. Horizontally scrolling table, map or diagram containers: `tabindex="0"`, `role="region"`, accessible name. (DOM) computed `overflow-x:hidden` on html/body. — Apple silent
- [SHOULD] Icon buttons are named (`aria-label`, `img alt` or hidden text); decorative icons `aria-hidden="true"`. (DOM) empty accessible name. — Apple silent
- [SHOULD] Use `min-block-size`, not `height`, on text containers; no `text-overflow:ellipsis` on headings; do not clip controls with a parent `overflow:hidden`. (source) `height:\s*\d+px` on text boxes. (DOM) heading with ellipsis. — Apple silent
- [CONSIDER] `text-wrap: balance`/`pretty` only on headings and paragraphs, never `*` (layout cost; balance only helps short text); unsupported browsers ignore both, no fallback needed. `anywhere` breaks ordinary words in flex items and table cells: restrict to links and code. (screenshot) widows and orphans in headings. — Apple silent

### natural-interactions
Pass: 4, 6, 8 · Baseline: mixed (popover newly 2025-01-27; `popovertarget` implicit anchor newly 2026-01-13; `linear()` widely 2023-12-11; `position-area` with caveat) · Guide: user-experience/natural-interactions
Legacy: controls with no hover or press feedback; `outline:none` focus; menus and dropdowns that open only on hover; hover-only revealed card actions (invisible on touch and keyboard); dropdowns that animate from the centre or just appear; JS touch-listener carousels; scroll-jacking carousels without snap; popovers not tied to their trigger.
Modern: each control has distinct hover, `:active` (e.g. `scale: 0.97`) and `:focus-visible` states, focus ring `outline: 2px solid CanvasText; outline-offset: 3px`; disclosures open from the trigger (`position-area: bottom span-right; inset:auto; margin:0; transform-origin: top left`) animated with `scale`/`opacity`, spring via inline `linear(0, 0.45 15%, 1.08 35%, ...)` inside `@media (prefers-reduced-motion: no-preference)`; swipeable scrollers `overflow-x:auto; scroll-snap-type:x mandatory` with `scroll-snap-align:start` and no touch listeners; optional `filter: blur(6px)` motion blur only for large, fast, brief movement, inside a reduced-motion guard; `<button>` for actions, `<a href>` for navigation.
- [MUST] Hover menus and hover-revealed content must also open by click, tap and keyboard, stay open as the pointer moves in, close on `Esc` (WCAG 2.1.1, 1.4.13), show on `:focus-within`, and show by default under `@media (hover: none)`. (DOM) elements toggled `opacity:0|visibility:hidden` by `:hover` with no `:focus-within`/`(hover:none)` rule. (source) `mouseenter|mouseover` opening menus without click or keydown. (manual) — Apple silent
- [MUST] Focus ring contrast 3:1 (WCAG 1.4.11); `CanvasText` works in light, dark (`color-scheme: light dark`) and forced colours, while `currentColor` fails when button text matches the page background; with a custom page background pick the ring for 3:1. (source) `outline:\s*(none|0)`, `outline-style:none` without replacement. — Apple silent
- [SHOULD] Hover, `:active` and `:focus-visible` computed styles differ from default and from each other. (DOM) identical computed styles across states. — Apple silent
- [SHOULD] Animate only compositor properties (`transform`, individual `scale`/`translate`, `opacity`); `filter` is not compositor-only. Change `transform-origin` whenever placement changes. (DOM) centred `transform-origin` on an anchored popover. (screenshot) menus appear without motion. — Apple silent
- [SHOULD] Write `linear()` inline, not through a custom property, and precede it with a keyword-easing declaration, else old browsers drop both; use `.dropdown:is(:popover-open, .\:popover-open)` for the polyfill. (source) — Apple silent
- [SHOULD] Native snap scrollers over touch listeners. (source) `touchstart|touchmove` carousel listeners. (DOM) `overflow-x:auto` scrollers lacking `scroll-snap-type`. A scroller with no focusable items gets `role="region" aria-label="..." tabindex="0"`; if items are focusable, tabbing already scrolls them in. — Apple silent
- [CONSIDER] Without anchor positioning (`CSS.supports('position-area: bottom')` false) `inset:auto` puts the popover top-left of the viewport; set `top/left` from the trigger's `getBoundingClientRect()` in `beforetoggle`. Popover polyfill rules as in content-first-noise-reduction. (source) — Apple silent
Gotchas: menus and hovercards have their own guides (`menu`, `hovercard`); exit transitions need animate-to-from-top-layer.

## Where loupe overrides these guides

- animate-element-entry-exit, animate-to-from-top-layer, scoped-component-transitions: the guides call reduced-motion handling mandatory. WCAG 2.3.3 is AAA, so loupe tags it [SHOULD], never [MUST]; the MUST cases are 2.2.2 pause control and 2.3.1 flash limit.
- motion vs parallax-scroll-effects, scoped-component-transitions, scrollytelling, physics-based-easing: `motion` says do not declare an animation then cancel it with `animation: none` under `reduce`; those samples do exactly that. loupe asserts the `motion` rule (opt in under `no-preference`) as the preferred form and treats the cancel form as working, so Minor at most. `animation: none !important` on `::view-transition-*(*)` in view-transition guides is accepted as blunt but fine.
- interactive-content-reveal: its demo layer is fully masked until hover, yet the guide requires content visible by default; a focusable element inside a fully masked layer is focusable but invisible (WCAG 2.4.7). loupe asserts visible-by-default content and a visible focus indicator. The `-webkit-mask-image` advice conflicts with the "widely since 2023-12" claim: a missing prefix is not a defect.
- drag vs drag-and-drop: drag-and-drop demands only a keyboard alternative; WCAG 2.5.7 (AA) needs a single-pointer non-drag alternative, which keyboard-only options do not satisfy. loupe asserts both. drag also puts a long instruction in `aria-label`; prefer a short name plus a description (Minor).
- carousel-snap-highlights: it disables the colour change entirely under `reduce`, citing flashing. loupe treats scale as the vestibular concern and the flash claim as the guide's judgement, not an A or AA failure.
- interest-triggered-tooltips: the toggletip pattern forbids a live region and relies on `aria-expanded` plus `role="tooltip"` that assistive technology does not expose consistently. loupe treats it as best-effort and requires manual testing, not a hard fail either way. Separately, the unpinned polyfill CDN imports (`@latest` in interest-triggered-*, declarative-dialog-popover-control's popover polyfill and animate-to-from-top-layer; version-less `esm.run/invokers-polyfill` in custom-button-actions and declarative-dialog-popover-control) are not copy-safe; loupe flags any unpinned third-party script or CDN import without integrity as a supply-chain finding.
- highlight-text-ranges: applying WCAG 1.4.11 to highlight backgrounds is the guide's extrapolation; loupe asserts only the solid 1.4.3 text contrast and 1.4.1 not-colour-alone. `CSS.highlights.clear()` also clears highlights registered by other code on the page.
- physics-based-easing: the JS fallback imports `motion@latest` from a CDN, unpinned; loupe asserts pin and self-host, and prefers the pure-CSS `linear()` fallback.
- prevent-page-scroll-under-modal-dialog: the guide bans root scroll locks, but Safari does not support it on a non-overflowing dialog; loupe accepts that as progressive enhancement and does not flag an iOS product for it above Minor.
- spatial-navigation: cites WCAG 1.4.10 (Reflow) for not hijacking arrow keys; loupe cites 2.1.1 and 2.1.2 instead.
- swipe-to-reveal: the code is incomplete (`setActionTabIndexes()` never defined, trigger matching by brittle `aria-label$="actions"`, an empty fallback block); loupe does not treat it as copy-paste safe. scrollytelling: the fallback script has no support check and its `@supports` uses `scroll()` where sibling guides use `view()`; wrap the script in the same test.
- swipe-to-remove and swipe-to-reveal use `scroll-snap-type: x mandatory`, while scroll-snap-state-sync warns mandatory can strand content taller than the screen; fine for one-line rows, flag for tall rows.
- persistent-top-layer-ui: the fallback re-opens with `showModal()` even for dialogs opened non-modally, changing modality; loupe asserts restoring with the original method.
- dynamic-sort vs group-element-transitions: the first says document-level transitions block pointer events and prefers scoped (Chrome/Edge 147 only); the second sets `::view-transition{pointer-events:none}`. Both are valid; neither is a defect. Do not apply the `:root{view-transition-name:none}` rule to page-level transitions.
- sortable-table and dynamic-sort: `match-element` carries no support data in the guides; treat it as unverified cross-browser and never flag its absence.
- consistent-cross-document-transitions: the claim that every browser with cross-document view transitions also supports `blocking="render"` and `rel=expect` has no data behind it; loupe asserts feature detection or progressive enhancement, not that claim.
- Anchor positioning support figures disagree across guides (anchor-positioning-tab-underline newly since 2026-01-13; interest-triggered-tooltips limited, Chrome/Edge 157, Safari 27, no Firefox). Unresolved: verify per feature (`anchor()` against `position-area` with fallbacks) and require an `@supports` gate either way.
- content-first-noise-reduction: the 15% and 12% viewport limits are guide heuristics, not standards, so they rate [SHOULD] and Minor at most; hide-on-scroll bars can conflict with WCAG 2.4.11 and 2.4.12, which the `:focus-within` and `scrollable: top` rules mitigate.
- form-factor-adaptation: it cites WCAG 2.5.5 (AAA) for the 44px touch rule; loupe asserts 24px as the AA floor (2.5.8) and 44px as a practice goal, never a Blocker.
- natural-interactions: the `:active` scale and `transition` carry no reduced-motion guard in the guide, only the spring does; loupe expects reduced-motion handling on all motion. Its `outline: 2px` focus ring against a `3px` ring in other guides is no conflict (2.4.13 AAA wants at least 2px).
- sortable-table: the guide's 24px button minimum is the WCAG AA floor; its fallback caveat that buttons do nothing without JS means loupe expects the table content still readable.

