# 19 · Modern Web Guidance: interaction behaviours and user experience

Sources: guides under ui-behaviors and user-experience. Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, skill version 2026_11_16-268fb9ea (repo commit 2b4aa13), copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material.
Paraphrased digest for review purposes, summarised and modified by loupe. Short quotations are attributed; the source guides hold the authoritative text and code.

Digest for the `loupe` skill. Compiled 2026-11-30 by agents that read every guide in full; the reference file built from it is named in the file's own header. Entry shape: legacy pattern, modern rule, gotchas, detection, tag, pass, related.


[[category: ui-behaviors]]
### 2d-panning | ui-behaviors | Baseline: limited (scroll-axis-lock: Chrome 153 only, Sep 2026)
- Legacy to flag: map/canvas/zoomed-image/data-grid panning built with JS drag + CSS `transform: translate` on the surface, or a 2D `overflow:auto` viewport that "rails" to one axis on diagonal/curved gestures.
- Modern rule: on the element that is the 2D scroll container set `overflow: auto; scroll-axis-lock: none; overscroll-behavior: none` (or `contain`). Keep native scrolling (compositor, momentum, scrollbars, Arrow keys).
- Gotchas:
  - `scroll-axis-lock` is not inherited; setting it on a wrapper does nothing. Nested 1D panels keep `auto` (good).
  - Keep `auto` on feeds/articles/1D lists.
  - Viewport needs `tabindex="0"`, `role="region"`, accessible label, visible `:focus-visible` outline (no focusable children on a map/image).
  - Pan with `scrollLeft/scrollTop`, never `transform` ("breaks native scrollbars, boundary clamping, keyboard Arrow-key scrolling"); also breaks scroll events, IntersectionObserver, scroll-driven animations.
  - Do not set `touch-action` unconditionally (kills compositor touch scroll). Only inside `@supports not (scroll-axis-lock: none)` and use `pinch-zoom`, not `none` (WCAG 1.4.4).
  - JS fallback gated by `CSS.supports('scroll-axis-lock','none')`: `wheel` listener `{passive:false}` (skip when `e.ctrlKey`), pointer capture drag; loses native inertial fling, moves scrolling to main thread. Ignore non-primary buttons and scrollbar clicks.
  - Unsupported browsers just ignore the declaration (safe progressive enhancement).
  - `overscroll-behavior` also blocks back/forward swipe and pull-to-refresh at edges.
- Detect: (source) `grep -E "translate\(|transform" ` on a pan surface plus pointermove handlers; (DOM) computed `scroll-axis-lock`, overflow both axes without it; (manual) diagonal drag test; focus the viewport with Tab.
- Tag: [CONSIDER] enhancement only; the a11y bits (focusable, labelled region, no transform pan) are [SHOULD].
- Pass: 4, 6.
- Related: drag, drag-and-drop (pointer drag patterns).


[[category: ui-behaviors]]
### anchor-positioning-tab-underline | ui-behaviors | Baseline: newly (anchor, since 2026-01-13); anchor-position animation limited (no Firefox)
- Legacy to flag: animated active-tab underline done with JS measuring `offsetLeft/offsetWidth` and writing `left/width/transform`, an extra `<span class="indicator">`, or per-tab `::after` that cannot animate between tabs.
- Modern rule: `li.active { anchor-name: --active }`; `ul::before { content:''; position:absolute; position-anchor:--active; inset-block-start: calc(anchor(self-end) + .1lh); inset-inline-start: anchor(self-start); inset-inline-end: anchor(self-end); border-block-end:.25lh solid; }` with `transition: inset .2s` inside `@media (prefers-reduced-motion: no-preference)`.
- Gotchas:
  - Use `anchor(self-start|self-end)`, not `start|end`, so RTL sections inside LTR pages stay correct.
  - Do NOT use `position-area` (cannot be transitioned).
  - Draw with a border, NOT background or box-shadow: forced-colors mode removes both ("leaving no indicator").
  - Underline is decorative; must keep `aria-current="page"` or `aria-selected`.
  - Does not work when switching tab loads a new page.
  - Fallback: `@supports not (position-anchor: --active) { ul::before{content:none} li.active{border-block-end:.25lh solid currentColor} }`.
  - Where anchor() transitions are unsupported (Firefox) the underline simply jumps; keep it.
- Detect: (source) JS reading `offsetLeft`/`getBoundingClientRect` of `.tab.active` to set indicator style; (DOM) indicator element with `transition` on left/width/transform; underline via `background`/`box-shadow` (forced-colors fail); (manual) Windows high contrast check.
- Tag: [SHOULD] border-not-background and aria state (forced-colors invisibility is an a11y defect); animation itself [CONSIDER].
- Pass: 3, 4, 6.
- Related: animate-element-entry-exit (reduced-motion pattern).


[[category: ui-behaviors]]
### animate-element-entry-exit | ui-behaviors | Baseline: newly (@starting-style, transition-behavior; 2024-08-06); discrete `display` transition limited (Firefox ignores it)
- Legacy to flag: show/hide via `display:none` toggles with no animation, `setTimeout` + class dance, `requestAnimationFrame` double-tick to force a first-frame style, `animationend` listeners, or JS removing nodes right after adding a "leaving" class.
- Modern rule: base state visible; `@starting-style { opacity:0; translate:0 -20px }` for entry; `.x[hidden]{display:none; opacity:0; ...}` for exit; `transition: display, opacity, translate` then a SEPARATE `transition-behavior: allow-discrete`. For `remove()`: set `hidden`, await `getAnimations()` (race with ~2s timeout), then `remove()`.
- Gotchas:
  - Do NOT put `allow-discrete` in the `transition` shorthand (older browsers drop whole declaration).
  - `@starting-style` defines entry only; exit is the transition to the hidden state.
  - Top-layer elements also need `overlay` in the transition list.
  - Reduced motion: drop `translate`, shorten duration to ~0.1s (fade stays); also override `@starting-style` and `[hidden]` translate.
  - Firefox 129+ parses `allow-discrete` (CSS.supports true) but does not transition `display` (bug 1882408) so exit vanishes. Detect with a probe element (shorthand with `!important`, check computed display stays `block`), not CSS.supports.
  - Fallback: separate `[data-closing]` (visual exit state) from `[hidden]` (display none); remove `data-closing` and set hidden after animations finish; showElement cancels a pending close.
- Detect: (source) `grep -n "setTimeout.*(hidden|remove|display)"`, `classList.add('fade-out')` followed by timeout then `display='none'`; `transition: all`; (DOM) hidden/removed elements with no transition; (manual) toggle and watch for pop-in/pop-out.
- Tag: [SHOULD] declarative entry/exit is the stated modern practice; reduced-motion handling [MUST-adjacent] but guide states it as MANDATORY, WCAG 2.3.3 is AAA so [SHOULD].
- Pass: 4.
- Related: animate-to-from-top-layer, dynamic-sibling-animations.


[[category: ui-behaviors]]
### animate-to-from-top-layer | ui-behaviors | Baseline: newly (@starting-style, transition-behavior); `overlay` limited (Chrome/Edge only); Popover newly (2025-01-27)
- Legacy to flag: dialogs/popovers/tooltips that appear and vanish instantly, or are animated by a JS class on a wrapper outside the top layer, or fake modal with z-index overlay div instead of `<dialog>`.
- Modern rule: open selector `dialog[open], [popover]:popover-open` holds final state with nested `@starting-style`; closed base state sets start values; `transition-property: opacity, transform, display, overlay; transition-behavior: allow-discrete`. Animate `::backdrop` the same way (`background-color, display, overlay`).
- Gotchas:
  - `overlay` MANDATORY in transition list or the element drops out of the top layer immediately (clipping).
  - `@starting-style` must come inside/after the open rule for cascade.
  - Do not use `allow-discrete` in the shorthand.
  - Apply `transform: scale` only under `prefers-reduced-motion: no-preference`; under `reduce` shorten duration to ~0.1s so users get a short fade.
  - Backdrop needs its own `@starting-style` in `[open]::backdrop`.
  - Firefox/Safari lack `overlay`; exit fallback: open rule wrapped `:is(dialog[open],[popover]:popover-open):where(:not([data-closing]))`; JS `closeTopLayer()` sets `data-closing`, awaits `getAnimations({subtree:true})` (2s race), then `close()`/`hidePopover()`; feature test `CSS.supports('overlay','auto') && canTransitionDisplay()`, evaluated lazily (needs `document.body`).
  - Route `cancel` (Esc, closedby) through the helper with `preventDefault()`. Popover light dismiss and `popovertarget` toggles cannot be intercepted (`beforetoggle` only cancelable on open), so exits are instant in fallback browsers; add an explicit close control.
  - Popover polyfill (`@oddbird/popover-polyfill`): load only if `!Object.hasOwn(HTMLElement.prototype,'popover')`; never use the `popover` IDL property before it loads (use `setAttribute`); polyfill adds class `.\:popover-open` so write `:is(:popover-open, .\:popover-open)`; hide pre-load with `@supports not selector(:popover-open)`.
- Detect: (DOM) `dialog`/`[popover]` with no `transition` including `overlay`; (source) `grep -n "transition:.*allow-discrete"` (shorthand misuse), `scale(` outside a no-preference media block; (manual) open/close and watch for pop.
- Tag: [SHOULD] stated modern practice; reduced-motion rule is MANDATORY per guide [SHOULD].
- Pass: 4.
- Related: animate-element-entry-exit, declarative-dialog-popover-control, light-dismiss-a-dialog, interest-triggered-tooltips.


[[category: ui-behaviors]]
### carousel-snap-highlights | ui-behaviors | Baseline: limited (scroll-state queries: Chrome/Edge 144 only)
- Legacy to flag: carousels/galleries that highlight the centered item with `IntersectionObserver` + class toggle or scroll-event math.
- Modern rule: `.carousel{display:flex; overflow-x:auto; scroll-snap-type:x mandatory}`; `.carousel-item{scroll-snap-align:center; container-type:scroll-state}`; style a DESCENDANT with `@container scroll-state(snapped: x){ .card{...} }` (axes: x, y, inline, block, both).
- Gotchas:
  - Container queries style descendants only; highlight must go on an element inside the snap target.
  - Wrap the highlight in `@media (prefers-reduced-motion: no-preference)` and disable entirely under `reduce` (white-to-blue flash); `transition` declared outside the query.
  - Snapped state is not in the accessibility tree: never use it to select content, and the highlight must not look like "active/focused". Keyboard focus ring (3:1) must differ from the snap highlight.
  - Avoid interactive elements in the scroller (focus moving scrolls and changes snapped item).
  - Non-snapped items must keep sufficient contrast; no grey/low-opacity until snapped.
  - Scroller needs `tabindex="0"`, `role="region"`, `aria-label`.
  - Not a real single-slide carousel; those need tab-like pattern, pause/stop, name/role/state.
  - Fallback: `@supports (container-type: scroll-state)`; JS `IntersectionObserver` with `root: carousel, rootMargin: "0px -49%"` toggling `.is-snapped`.
- Detect: (source) `IntersectionObserver` + `.active` toggling on scroll-snap lists; (DOM) low-opacity/greyscale non-active cards; scroller without tabindex/name; (screenshot) dimmed siblings.
- Tag: [CONSIDER] enhancement; contrast/keyboard rules [SHOULD].
- Pass: 3, 4, 6.
- Related: none listed; see 2d-panning (focusable scroller).


[[category: ui-behaviors]]
### consistent-cross-document-transitions | ui-behaviors | Baseline: limited (cross-document view transitions: Chrome/Edge 126, Safari 18.2; no Firefox)
- Legacy to flag: MPA page transitions that flash blank/unstyled mid-animation, or are faked with JS page-swap/SPA routers purely for animation; fade-in on load via JS.
- Modern rule: both pages `@view-transition{navigation:auto}` (wrapped to `navigation:none` under `prefers-reduced-motion: reduce`); critical CSS in `<head>`; layout/theme scripts `blocking="render"`; `<link rel="expect" href="#id" blocking="render">` on above-the-fold elements.
- Gotchas:
  - Head stylesheets block by default; dynamically injected ones need `blocking="render"`; async/defer/module scripts may run after transition starts without it.
  - `rel=expect` href must be a fragment id; only waits for the element to be parsed, NOT image pixels; preload (`<link rel=preload as=image fetchpriority=high>`) and give `width/height` or `aspect-ratio` plus placeholder colour.
  - Multiple blocking items: waits for all. `media` attribute on `rel=expect` for responsive above-the-fold.
  - Do not block on below-fold, analytics, ads, tag managers.
  - ~4s timeout then transition is skipped (`ready` rejects InvalidStateError).
  - Duplicate `view-transition-name` on a page skips the entire transition.
  - Assign names in CSS where possible; JS names via `pagereveal` (listener registered early via inline/async `blocking="render"` script); MUST clear names after `finished` or bfcache is blocked.
  - `blocking="render"` delays first paint and may delay AT initialisation; keep scripts tiny.
  - Progressive enhancement; limited support is "not a reason to avoid adoption".
- Detect: (source) `grep -n "@view-transition"`, `rel="expect"`, `blocking="render"`; absence on MPA with view transitions; (DOM) duplicate `view-transition-name` (computed style scan); (manual) throttle network and navigate.
- Tag: [CONSIDER] enhancement; reduced-motion off-switch [SHOULD].
- Pass: 4, 7.
- Related: cross-document-transitions, directional-navigation-transitions, group-element-transitions.


[[category: ui-behaviors]]
### cross-document-transitions | ui-behaviors | Baseline: view transitions newly (2025-10-14); cross-document limited (no Firefox); Navigation API newly (2026-01-13)
- Legacy to flag: MPA page changes with hard cuts, or SPA-ified sites using client routers only to get animated transitions.
- Modern rule: `@view-transition{navigation:auto}` on both pages, inside `@media (prefers-reduced-motion: no-preference)`. Customise `::view-transition-old(root)` / `::view-transition-new(root)` keyframes. Directional: `types: previous` in `@view-transition`, or `pagereveal` listener adding `e.viewTransition.types.add(type)` from `navigation.activation.from/entry`, then `:active-view-transition-type(next|previous)`.
- Gotchas:
  - Both source and destination must opt in; same-origin only.
  - Detect: `'onpagereveal' in window` for cross-document support; `window.navigation?.activation` for Navigation API. Without Navigation API supply another way to pick the type or accept default.
  - Unsupported browsers navigate instantly; core function unaffected.
  - Example slide keyframes (`translateX(100%)` etc.) are decorative motion; reduced-motion guard wraps the opt-in itself.
- Detect: (source) `grep "@view-transition"`; transitions via JS-only routers; (manual) navigate between pages.
- Tag: [CONSIDER] progressive enhancement.
- Pass: 4, 7.
- Related: consistent-cross-document-transitions (timing/blocking), directional-navigation-transitions (SPA equivalent).


[[category: ui-behaviors]]
### custom-button-actions | ui-behaviors | Baseline: newly (Invoker Commands, 2025-12-12)
- Legacy to flag: buttons wired with `onclick`/`addEventListener('click')` plus `getElementById` to drive another element; data-attribute click delegation for show/toggle/custom actions.
- Modern rule: `<button commandfor="target-id" command="--my-action">`; listen for `command` event on the target (`event.command`, `event.source`, `event.target`). Custom commands MUST start with `--`.
- Gotchas:
  - `command` event does not bubble: listen on the target, or ancestor with `{capture:true}`.
  - `commandfor` id must be in same tree (document or shadow root); in shadow DOM use `event.composedPath()[0]` not `event.target`.
  - Custom commands have no semantics: you must set `aria-pressed` (toggles), `aria-expanded` (reveals content), `aria-haspopup` (menu/listbox/tree/grid/dialog), and use `aria-disabled="true"` instead of `disabled` when the button disables on activation (focus loss).
  - Polyfill `invokers-polyfill`, loaded only if `!('commandForElement' in HTMLButtonElement.prototype)`; it does not manage ARIA.
  - Manual fallback: shim `CommandEvent`, document `click` delegation with `button[commandfor]`, honour `defaultPrevented`, resolve target via `button.getRootNode().getElementById`.
- Detect: (source) `grep -nE "onclick=|addEventListener\('click'"` on buttons whose only job is toggling another element; (DOM) buttons lacking `aria-pressed/expanded` where state is toggled.
- Tag: [SHOULD] stated preferred; missing ARIA state [MUST] only if it removes state from AT (WCAG 4.1.2).
- Pass: 2, 6.
- Related: declarative-dialog-popover-control, interest-triggered-tooltips.


[[category: ui-behaviors]]
### declarative-dialog-popover-control | ui-behaviors | Baseline: newly (Invoker Commands 2025-12-12; Popover 2025-01-27)
- Legacy to flag: `onclick="dlg.showModal()"`, `classList.toggle('open')` modals, custom JS toggling popovers/menus/dialogs, `aria-expanded` hand-synced.
- Modern rule: `<button commandfor="id" command="toggle-popover|show-popover|hide-popover|show-modal|close">` with target `[popover]` or `<dialog>`; browser handles state, focus, `aria-expanded`.
- Gotchas:
  - Do NOT combine `popovertarget` and `commandfor` on one button for the same popover (double toggle).
  - Buttons inside `<form>` (incl. `method="dialog"`) MUST have explicit `type="button"` to run the command; no-type command button in a form does nothing. Don't put `command="close"` in `form method="dialog"`; pick one strategy.
  - Hiding a popover from a button inside it loses focus: return focus to the trigger by script.
  - Use `show-modal` for modal behaviour (focus trap, inert page).
  - Polyfills: `invokers-polyfill` gated on `'commandForElement' in HTMLButtonElement.prototype` (dynamic import, never unconditional); `@oddbird/popover-polyfill` gated on `Object.hasOwn(HTMLElement.prototype,'popover')`; use `setAttribute` not `.popover`; `:is(:popover-open, .\:popover-open)`; hide pre-load with `@supports not selector(:popover-open)`.
  - Polyfill does not set `aria-expanded` on the command button: handle it yourself.
  - Listen for `command` directly on target (non-bubbling).
- Detect: (source) `grep -nE "showModal\(|\.show\(|classList.toggle\(.*(open|modal)"`; (DOM) `div.modal`/`role=dialog` not `<dialog>`; custom popups without `[popover]`.
- Tag: [SHOULD] stated recommended; hand-rolled modal without focus trap/Esc [MUST] under WCAG 2.1.2/2.4.3 (not stated by guide, my inference).
- Pass: 2, 6, 7.
- Related: custom-button-actions, light-dismiss-a-dialog, animate-to-from-top-layer, interest-triggered-tooltips.


[[category: ui-behaviors]]
### directional-navigation-transitions | ui-behaviors | Baseline: newly (view transitions 2025-10-14; active view transition 2026-01-13)
- Legacy to flag: SPA view/step/slide changes that swap content instantly, or hand-built slide animations via class toggles and timeouts.
- Modern rule: `document.startViewTransition({update, types:[direction]})`; CSS `html:active-view-transition-type(forward)::view-transition-old(root){animation-name:slide-to-left}` etc.; keyframes animate `transform`/individual transform props only.
- Gotchas:
  - Use a non-linear timing function on `::view-transition-group(root)` (`animation: .4s ease-in-out both`); `linear` feels mechanical.
  - Animate `transform`/`opacity` only; avoid layout/paint properties.
  - Reduced motion: `@media (prefers-reduced-motion: reduce){::view-transition-group(root){animation:none !important}}`.
  - Feature-detect `document.startViewTransition`; if absent call `updateDOM()` immediately.
  - Directions: forward right-to-left motion; reverse for back; slideshow up/down.
- Detect: (source) `grep -n "startViewTransition"` without `types`; transitions animating `left/margin/width`; (manual) forward/back.
- Tag: [CONSIDER] enhancement; reduced-motion handling [SHOULD].
- Pass: 4.
- Related: cross-document-transitions, group-element-transitions, dynamic-sort.


[[category: ui-behaviors]]
### drag | ui-behaviors | Baseline: mixed (user-select limited, no Safari unprefixed)
- Legacy to flag: draggable floating panels/dialogs/toolbars whose whole body or header is the drag area; mouse-only (`mousedown/mousemove`) dragging; no clamping to viewport; no keyboard path.
- Modern rule: separate focusable handle with `button` role; Pointer Events + `setPointerCapture`; `position: fixed` with `left/top` clamped through one helper; arrow keys (~15px steps, `preventDefault`) through the same helper.
- Gotchas:
  - Handle CSS: `cursor:grab/grabbing`, `touch-action:none`, `-webkit-user-select:none` then `user-select:none`, on the handle only.
  - Primary button only; skip when target is another control; record pointer offset on `pointerdown`; clear state on `lostpointercapture`; use document-level listeners if the handle can be re-rendered mid-drag; optionally 4px threshold.
  - Re-clamp after viewport/element resize; for layout-heavy elements translate during drag, commit on release.
  - Dialog/popover: `margin:0` before assigning `left/top`.
  - A11y: handle is a `<button type="button" aria-label="X handle. Use arrow keys to move.">`, not a scripted header. Provide a single-pointer non-drag alternative (move-to menu, dock buttons, directional pan buttons, click-a-grid-cell). Visibly hidden `aria-live="polite"` region present on load; message describes position ("docked left"), never raw coordinates; clear after ~1s; add a help button explaining keys.
  - No JS: element must stay visible and usable at a default position; hide the handle until JS initialises.
- Detect: (source) `mousedown`+`mousemove` drag code, `header.addEventListener('mousedown'`; (DOM) draggable panel without button handle or live region; (manual) drag off-screen, resize window.
- Tag: [MUST] single-pointer + keyboard alternative (WCAG 2.5.7, 2.1.1; guide uses "must"); rest [SHOULD].
- Pass: 2, 4, 6.
- Related: drag-and-drop, declarative-dialog-popover-control, platform-controls-dismiss-dialog (not in this batch).


[[category: ui-behaviors]]
### drag-and-drop | ui-behaviors | Baseline: mixed (moveBefore limited, no Safari; reading-flow limited, Chromium only; user-select limited, no Safari unprefixed)
- Legacy to flag: HTML5 `draggable`/`dragstart` reordering (no touch/keyboard), whole-item drag, clone-based "ghost" element, reordering with CSS `order`/`row-reverse`, jittery live-shifting list while dragging, no keyboard path.
- Modern rule: dedicated drag handle; Pointer Events with `setPointerCapture`; move the REAL DOM node once on release via `container.moveBefore(item, ref)`; show drop marker (not live shift); FLIP-animate with `translate`; provide keyboard reorder and a polite live-region announcement.
- Gotchas:
  - Reorder real DOM; visual, keyboard and reading order must match.
  - Handle: `cursor: grab/grabbing`, `touch-action:none` ONLY on the handle, `user-select:none` (+`-webkit-` prefix first for Safari); toggle a root class for grabbing cursor.
  - Follow one `pointerId`, primary button only; `Escape` cancels (restore, animate back, announce).
  - Find destination from layout midpoints (`offsetTop+offsetHeight/2`, account for `clientTop/scrollTop`; RTL rows use `offsetLeft+scrollLeft`, reversed comparison), not `event.target`/`elementFromPoint` (except multi-container).
  - Marker via `data-drop` + `::before/::after` fixed, custom props `--drop-x/y/w/h`; no CSS anchor positioning (drifts on autoscroll); no `transform/filter/contain` on list or ancestors; use `Highlight` under forced-colors.
  - Autoscroll rAF loop scaled to edge distance; no `scroll-behavior:smooth`; padding space ~1rem for focus ring+scale; put end space on last item margin.
  - Keyboard options: visible move buttons/actions menu (best default), arrow or modifier+arrow on handle (bare arrows get intercepted by SR browse mode), grab-move-drop with `aria-pressed`, announce state/keys, drop on handle blur. Arrow keys follow visual direction in RTL.
  - After move: `scrollIntoView({block:'nearest',inline:'nearest'})` before animating, `focus({preventScroll:true})`, `scroll-margin`; draw focus ring on item via `.item:has(.handle:focus-visible)`; hint text in DOM, not CSS `content`; avoid rotation on lift; `minmax(0,1fr)` columns.
  - `reading-flow: grid-rows` for complex layouts (Chromium only; elsewhere keep DOM order logical).
  - `moveBefore` fallback: `before()`/`append()` drops pointer capture (re-capture, keep listeners on `document`) and blurs focus (refocus, delay live-region ~500ms).
  - If order is user data (priority, playlist), treat reordering as essential, not optional.
- Detect: (source) `draggable="true"`, `ondragstart`, `dragover`; `order:` / `flex-direction:*-reverse` for sort; cloneNode in drag code; (DOM) draggable items with no handle button or move controls; (manual) tab and operate with keyboard, VoiceOver.
- Tag: [MUST] a keyboard alternative exists (WCAG 2.1.1; and 2.5.7 needs a non-drag single-pointer alternative, see doubts); rest [SHOULD].
- Pass: 2, 4, 6.
- Related: drag, dynamic-sort, interest-triggered-action-previews.


[[category: ui-behaviors]]
### dynamic-sibling-animations | ui-behaviors | Baseline: newly (sibling-index()/sibling-count(), 2026-08-18)
- Legacy to flag: stagger animations built with `:nth-child(1..n){animation-delay:...}` ladders, inline `style="--i:3"`, or JS setting per-item delays.
- Modern rule: `animation-delay: calc(sibling-index() * var(--stagger-time))` with `animation: fade-in .4s both`.
- Gotchas:
  - `sibling-index()` is 1-based; use `both` fill so the first keyframe holds during the delay.
  - Reduced motion: `animation:none` under `prefers-reduced-motion: reduce` (MANDATORY per guide).
  - Support test must use a literal: `@supports (animation-delay: calc(sibling-index() * 0.1s))` / `CSS.supports(...)`. Never put `var()` in `@supports`/`CSS.supports` (always parses true).
  - Fallback A: JS sets `--sibling-index` (only when unsupported); base delay uses `var(--sibling-index)`, override with `sibling-index()` inside `@supports` (otherwise IACVT resets delay to 0s in old browsers).
  - Fallback B (no JS, small fixed lists): keep `:nth-child()` delays inside `@supports not (...)` so higher specificity does not override `sibling-index()`.
- Detect: (source) `grep -nE ":nth-child\(\d+\).*animation-delay|--i:|animation-delay:\s*calc\(var\(--i"`; (DOM) per-item inline delay custom props.
- Tag: [CONSIDER] cleanup; reduced-motion [SHOULD].
- Pass: 4.
- Related: animate-element-entry-exit.


[[category: ui-behaviors]]
### dynamic-sort | ui-behaviors | Baseline: view transitions newly (2025-10-14); moveBefore limited (no Safari); element-scoped view transitions limited (Chrome/Edge 147)
- Legacy to flag: sort/filter implemented by `innerHTML = ...` re-render, recreating nodes, or faking order with CSS `order`/`flex-direction: row-reverse`; table sort that rebuilds `<tbody>`; `aria-live` on the list.
- Modern rule: reorder existing nodes with `container.moveBefore(node, null)` per node (fallback `append`); optionally wrap in `list.startViewTransition(update)` (fallback `document.startViewTransition`, then plain); each item `view-transition-name: match-element`.
- Gotchas:
  - MANDATORY reorder, never recreate (loses focus, scroll, image state; breaks view-transition identity matching).
  - DOM order must equal visual order.
  - Tables: move `<tr>` inside `<tbody>`; never reorder `<thead>` or recreate `<tbody>`.
  - Reduced motion: `animation:none` on `::view-transition-group/old/new(*)`.
  - New transition skips the in-flight one; always apply final state in the update callback.
  - Large lists: every named element is captured, `match-element` is no cheaper; skip transition above a few hundred items; virtualise above ~1000 (skip transition then); `content-visibility:auto` + `contain-intrinsic-size`; no layout reads in the loop; apply on confirm for expensive sorts.
  - Document-level transition blocks pointer events on the page; prefer scoped; names only need uniqueness within scope.
  - Announce once: one visually hidden `<p role="status">` already in DOM, set `textContent` once ("Sorted by price, low to high, 24 items"); no `aria-live` on list; keep focus on the control; current sort readable from the control (`aria-pressed`/select/radios, label state not action). Hide with clip technique, not `display:none`.
- Detect: (source) `innerHTML =` in sort handlers; `order:` for sorting; (DOM) `aria-live` on list container; unnamed sort state on toggle buttons; (manual) sort and check focus loss.
- Tag: [MUST] announce/status and visual-equals-DOM order (WCAG 1.3.2, 4.1.3); animation [CONSIDER].
- Pass: 2, 4, 6.
- Related: group-element-transitions, drag-and-drop, scoped-component-transitions (not in batch).


[[category: ui-behaviors]]
### group-element-transitions | ui-behaviors | Baseline: newly (view transitions, view-transition-class 2025-10-14)
- Legacy to flag: list/card add/remove/reorder animations via JS FLIP libraries or height-collapse hacks; lists that jump on add/remove.
- Modern rule: unique `view-transition-name` per item (inline) plus shared `view-transition-class: list-item`; style `::view-transition-group(.list-item)` (duration, non-linear easing); entry/exit via `::view-transition-new(.list-item):only-child` and `::view-transition-old(.list-item):only-child`; wrap update in `document.startViewTransition()`.
- Gotchas:
  - Names must be unique; classes are shared.
  - `:only-child` on old/new means added or removed element.
  - Ease-out for entry, ease-in for exit.
  - Transition snapshots are not interactive: set `::view-transition{pointer-events:none}` so non-transitioned elements stay clickable, and `:root{view-transition-name:none}` to disable the default root snapshot.
  - Reduced motion: `animation:none !important` on group/old/new `(*)`.
  - Fallback: if no `startViewTransition`, run `updateDOM()` directly; unsupported `view-transition-class` rules are ignored.
- Detect: (source) JS animating height/opacity on removed items with timeouts; `startViewTransition` without root name none on partial-page updates; (manual) add/remove items.
- Tag: [CONSIDER].
- Pass: 4.
- Related: dynamic-sort, directional-navigation-transitions.


[[category: ui-behaviors]]
### highlight-text-ranges | ui-behaviors | Baseline: newly (Custom Highlight API, 2026-03-24)
- Legacy to flag: search-result/syntax/spellcheck highlighting by wrapping matches in `<span>`/`<mark>` via `innerHTML` regex replace, which breaks DOM, listeners, and a11y tree.
- Modern rule: `TreeWalker` (SHOW_TEXT) to collect text nodes; `Range` on text nodes; `new Highlight(...ranges)`; `CSS.highlights.set(name, h)`; style with `::highlight(name)`; `priority` for overlap.
- Gotchas:
  - Ranges must be set on text nodes, not elements.
  - `CSS.highlights.clear()` before re-registering (guide says MANDATORY) to avoid stale ranges.
  - Cache text-node list; rebuild only on DOM change.
  - Allowed properties in `::highlight()` only: `color`, `background-color`, `text-decoration` (+longhands), `text-shadow`, `-webkit-text-stroke-color`, `-webkit-text-fill-color`, `-webkit-text-stroke-width`; `background-image`, `font-size`, `padding` ignored.
  - Highlights are not in the accessibility tree: use `<mark>` when the highlighted text is semantically relevant (user-selected passage, tutorial emphasis). Reserve custom highlights for transient visual effects (search hits).
  - Contrast: text/background 4.5:1 (3:1 large); highlight vs adjacent colours 3:1 unless another indicator (underline, text-shadow); never colour alone (e.g. errors: wavy underline, label, icon).
  - Fallback `if (!CSS.highlights)` wrap matches in `<mark>` via DocumentFragment, `textContent` (no HTML injection).
- Detect: (source) `innerHTML.replace(.*<mark|<span class="highlight`; `highlight` regex wrappers; (DOM) `span.hl` runs inside prose; (screenshot) low-contrast yellow on white highlights.
- Tag: [SHOULD] contrast and not colour-only (WCAG 1.4.3/1.4.1 as cited by guide are AA, so [MUST] if failed); API choice [CONSIDER].
- Pass: 2, 3, 6.
- Related: none.


[[category: ui-behaviors]]
### interactive-content-reveal | ui-behaviors | Baseline: registered custom properties newly (2024-07-09); masks widely (2023-12-07)
- Legacy to flag: spotlight/flashlight/cursor-reveal effects built with canvas, per-frame JS style writes of full gradient strings, or `clip-path` JS animation; jumpy on/off reveal.
- Modern rule: `@property --inner-size/--outer-size { syntax:"<length-percentage>"; inherits:true; initial-value:0px }`; `mask-image: radial-gradient(circle at var(--mouse-x) var(--mouse-y), black var(--inner-size,0%), transparent var(--outer-size,0%))`; `mask-repeat:no-repeat`; transition only the size props; JS updates only `--mouse-x/--mouse-y` in `pointermove` using a cached, ResizeObserver-refreshed rect.
- Gotchas:
  - Position props need not be registered (and must not transition).
  - `.reveal-layer{pointer-events:none}`; size changes triggered by `.container:hover`.
  - MANDATORY: underlying content must stay fully visible, legible, keyboard-reachable by default; spotlight is non-essential. Never gate essential content from keyboard/AT users.
  - Reduced motion: `transition:none !important`.
  - Content must survive 200% zoom and reflow at 400% (1280x1024 start) without 2D scroll; no flashing >3/second.
  - Without `@property`, mask still works but jumps; always give `var()` fallbacks. Without mask support (or old Chrome) use `-webkit-mask-image` and design a functional base state.
- Detect: (source) `mousemove` handlers writing `style.background = radial-gradient(...)`; `grep -n "mask-image\|radial-gradient.*var(--mouse"`; (DOM) hover-only reveal of essential content; (manual) keyboard-only pass.
- Tag: [MUST] if essential content is hidden to keyboard users (WCAG 2.1.1/1.4.13-adjacent); effect [CONSIDER].
- Pass: 3, 4, 6.
- Related: none.


[[category: ui-behaviors]]
### interest-triggered-action-previews | ui-behaviors | Baseline: limited, experimental (Interest invokers: Chrome/Edge 149 only)
- Legacy to flag: hover-only previews via `mouseenter/mouseleave` (+ `focus/blur` often missing) to show an effect before commit.
- Modern rule: `<button interestfor="target-id">`; listen for `interest` / `loseinterest` (`InterestEvent.source`) on the target; style with `:interest-source` / `:interest-target`; delays `interest-delay-start/-end` or `interest-delay`.
- Gotchas:
  - Invoker is a `<button>` or `<a>`; one target per invoker; many invokers per target.
  - Previews MUST NOT be the only way to access information (AT users may not get it); only for secondary info available elsewhere.
  - Do NOT announce previews through a live region (hover/tab noise).
  - Polyfill `interestfor` (npm, prefer bundling over CDN); gate on `'interestForElement' in HTMLButtonElement.prototype`.
  - Polyfill CSS: classes `.interest-source/.interest-target` instead of pseudo-classes, so write `:is(:interest-source, .interest-source)`; delays must pass through CSS variables (`--interest-delay-start` then `interest-delay-start: var(...)`).
  - Set start delay to 0s when a preview is already open so users can scrub across triggers.
- Detect: (source) `mouseenter`/`mouseover` preview handlers; (DOM) `[interestfor]`; (manual) keyboard focus gives the same preview.
- Tag: [CONSIDER] experimental.
- Pass: 4, 6, 7.
- Related: interest-triggered-tooltips.


[[category: ui-behaviors]]
### interest-triggered-tooltips | ui-behaviors | Baseline: limited (interest invokers Chrome/Edge 149; popover="hint" Chrome/Edge 151, Firefox 153, no Safari; Popover newly 2025-01-27)
- Legacy to flag: tooltips via `title=`, CSS `:hover` + `::after attr(data-tip)`, JS mouseenter-positioned divs, Popper/Tippy-style libs, hover-only help, `role="tooltip"` divs with no keyboard/dismiss, "?" icons that only work on hover.
- Modern rule: tooltip `<div popover="hint" id="t">` + trigger `<button|a interestfor="t">`; positioned by CSS anchor positioning (`position-area: block-start; position-try-fallbacks: flip-block; inset:auto; margin:0`) using the implicit anchor from `interestfor`. Toggletip: `<button type="button" interestfor="h" popovertarget="h" popovertargetaction="show" aria-label="More about X">?</button>` followed immediately by `<div id="h" popover="hint">`.
- Gotchas:
  - Choose tooltip (short, missable), toggletip (visible "i/?" button, longer or wanted-on-demand, works on touch/SR), or inline (needed to act, e.g. password rules).
  - Trigger needs a visual indicator of extra info.
  - ARIA: hint equal to trigger name: add nothing; unnamed trigger: `aria-labelledby`; trigger that opens on activation (toggletip): `role="tooltip"` on hint + `aria-expanded` on trigger synced from `toggle` event; other trigger (link/action): `role="tooltip"` + `aria-describedby`, never `aria-expanded`. Never attach activation-opened hint to a control already using `aria-expanded` (menu button). No `aria-haspopup`, no live region. Existing author ARIA wins.
  - Guide wants a startup script (before the polyfill, rerunnable for new content) setting those attributes by comparing normalised hint text to accessible name; sync `aria-expanded` with a CAPTURING `toggle` listener on `document` (toggle does not bubble); popover is the source of truth, not `interest` events; hidden popover is a valid describedby/labelledby target.
  - Do NOT move focus into the target on interest (WCAG 3.2.1); keep hint right after trigger in DOM.
  - WCAG 1.4.13: dismissible (Esc), hoverable, persistent.
  - NVDA skips descriptions in browse mode: hints must be missable.
  - `popovertargetaction="show"` not toggle (hover already opened; click would close). Keep `hint`, not `auto`, so open menus are not closed.
  - Where `hint` unsupported it degrades to `manual`; switch toggletips to `popover="auto"` in a capturing `beforetoggle` listener (detect via `probe.popover = "hint"`).
  - Anchor positioning fallback: polyfill `@oddbird/css-anchor-positioning` gated on `CSS.supports("anchor-name: --a")`; needs explicit `anchor-name`/`position-anchor` (no implicit anchors), `anchor()` insets instead of `position-area`+fallbacks, never wrap polyfilled rules in `@supports`. Without polyfill, put `inset:auto; margin:0` inside `@supports (position-area: block-end)` only, else popover is stranded at 0,0.
  - Popover polyfill caveats as in declarative-dialog-popover-control.
- Detect: (source) `grep -nE "title=|data-tooltip|data-tip|role=\"tooltip\"|mouseenter"`; (DOM) `[title]` on icon buttons, `:hover` pseudo content, no keyboard/focus trigger; (manual) Tab to trigger, press Esc, hover onto tooltip, touch device.
- Tag: [MUST] WCAG 1.4.13 + no focus move on interest (3.2.1) stated by guide; markup choice [SHOULD].
- Pass: 2, 4, 6.
- Related: interest-triggered-action-previews, declarative-dialog-popover-control, animate-to-from-top-layer.


[[category: ui-behaviors]]
### light-dismiss-a-dialog | ui-behaviors | Baseline: limited (`closedby`: Chrome/Edge 134, Firefox 141; no Safari)
- Legacy to flag: modal dialogs closed by backdrop click via JS click-outside handlers or overlay `<div onclick=close>`; `<div class=modal>` instead of `<dialog>`.
- Modern rule: `<dialog closedby="any" aria-labelledby="...">` opened with `showModal()`. Values: `any` (backdrop + Esc + dev), `closerequest` (default for modal: Esc + dev), `none` (dev only). Style `dialog::backdrop`.
- Gotchas:
  - Always open modals with `showModal()` (top layer, focus trap, Esc).
  - Keep a visible close button.
  - Needs accessible name (`aria-labelledby`/`aria-label`).
  - `closedby` is useless on non-modal (`show()`) dialogs (no backdrop).
  - Do critical pre-close logic in `close`/`cancel`, not click.
  - Components inside using Esc (menu, combobox) must capture Esc so the dialog does not close.
  - Safari fallback MANDATORY: `if (!('closedBy' in HTMLDialogElement.prototype))` click listener: ignore unless `event.target === dialog`, compare click coords to `getBoundingClientRect()`, `dialog.close()` if outside.
- Detect: (source) `grep -nE "overlay.*click|click.*outside|e.target === (overlay|backdrop)"`; (DOM) `[role=dialog]` divs; dialogs without `closedby`; (manual) click backdrop, press Esc.
- Tag: [SHOULD] stated; Esc/close-button/name [MUST] (WCAG 2.1.1, 4.1.2).
- Pass: 2, 4, 6.
- Related: declarative-dialog-popover-control, animate-to-from-top-layer.


[[category: ui-behaviors]]
### motion | ui-behaviors | Baseline: mixed (overview; individual features not dated except via linked guides)
- Legacy to flag: JS scroll listeners for scroll-bound effects; animating left/top/width/height; JS-timed show/hide of dialogs/popovers; global `* { animation-duration: 0.01ms !important }` reduced-motion hack; `animation: x` then `animation: none` override under `reduce`; auto-playing carousels/banners with no pause button; `setTimeout`/`getAnimations().find(name)` to find the Animation behind an event.
- Modern rule (bullets):
  - `clip-path` / `mask-image` for geometric reveals and fade-out edges.
  - Scroll-Driven Animations (`animation-timeline: scroll()`) for non-essential scroll-bound effects; View Transitions for complex layout-state changes.
  - Animate `opacity` and `transform` (incl. individual `translate`/`scale`/`rotate`) so work stays on the compositor.
  - Discrete enter/exit: `transition-behavior: allow-discrete`, `@starting-style`, and `overlay` for top-layer (`<dialog>`, `[popover]`). Put `transition-behavior` AFTER the `transition` shorthand or the shorthand resets it.
  - Reduced motion: if reduced motion means NO animation, default static and enable inside `@media (prefers-reduced-motion: no-preference)` (nest the media query in the rule). If it means gentler motion, declare base and override params inside `reduce` (e.g. `animation-duration: 20s`).
  - Use `event.animation` (AnimationEvent/TransitionEvent); detect with `'animation' in AnimationEvent.prototype`.
- Gotchas:
  - Pause control: auto-starting motion lasting over 5s beside other content needs a keyboard-operable visible button (WCAG 2.2.2). "`prefers-reduced-motion` doesn't replace the control". If label toggles Pause/Play, do NOT also set `aria-pressed`.
  - Flashing: never more than 3 flashes/second, and not even inside `no-preference` (WCAG 2.3.1).
  - "DO NOT globally apply `animation-duration: 0.01ms`"; handle case by case. Keep non-motion transitions (color, background-color) on under reduce; only dampen movement, scale, rotation, persistent loops.
  - Final state: when animation is disabled, element must still end at final state (no stuck `opacity: 0`; focus/selection indicators still show).
  - `clip-path` and `mask-image` also clip the element's own focus outline; when the clipped element is focusable (e.g. scroller `tabindex="0"`), draw focus ring on an unclipped parent.
  - If reduced motion means animation/transition never runs (no-preference gating, `none`, zero duration and delay), `animationend`/`transitionend` never fire; code waiting on them to remove/hide must proceed when `element.getAnimations()` is empty, or keep a short opacity transition.
  - `event.target.getAnimations().find(...)` fails for WAAPI animations (no animationName), duplicate names on one element, and pseudo-elements; `event.animation.effect.pseudoElement` exposes the pseudo target.
  - Consider defaulting to static and letting users opt in to motion.
- Detect: (source) `animation-duration:\s*0\.01ms`, `animation:\s*none` inside `prefers-reduced-motion`, `transition:.*(left|top|width|height)`, `addEventListener\(['"]scroll`; (DOM) `document.getAnimations()` entries with non-compositor properties, running infinite animations with no pause button; (manual) keyboard to the pause button, flash count.
- Tag: [MUST] for pause/stop control (WCAG 2.2.2 AA), flash limit (2.3.1 A), final state not hidden; [SHOULD] for compositor-only properties and case-by-case reduced motion.
- Pass: 4 (also 6)
- Related: animate-element-entry-exit, animate-to-from-top-layer (referenced, not in this list), same-document-transitions, parallax-scroll-effects, scroll-entry-exit-effects


[[category: ui-behaviors]]
### move-dom-element-without-losing-state | ui-behaviors | Baseline: limited (moveBefore: Chrome 133, Edge 133, Firefox 144; no Safari)
- Legacy to flag: `appendChild`/`insertBefore` to reparent or reorder elements that hold state (iframes, focused inputs, playing media, running CSS animations), causing reload, restart, focus loss.
- Modern rule: `newParent.moveBefore(node, referenceOrNull)`; same args as `insertBefore`, `null` appends. Atomic move, no remove/insert.
- Gotchas:
  - Feature-detect `'moveBefore' in Element.prototype`, fall back to `insertBefore`/`appendChild` (which WILL reset iframe, animation, focus).
  - Custom elements: `connectedCallback`/`disconnectedCallback` do NOT fire on `moveBefore`; implement `connectedMoveCallback()`.
  - A11y: do not drop focus to `<body>`; prefer user-triggered moves; do not break meaningful reading order for screen readers when panels must be read in sequence; announce important moves (e.g. to "Favorites") via a live region.
- Detect: (source) `appendChild|insertBefore` on nodes containing iframe/video/input/animations or on reorders; (manual) iframe reloads or focus loss after reorder.
- Tag: [CONSIDER] progressive enhancement (not Baseline); the a11y points inside are [SHOULD].
- Pass: 4, 6
- Related: persistent-top-layer-ui, sortable-table, scoped-component-transitions


[[category: ui-behaviors]]
### parallax-scroll-effects | ui-behaviors | Baseline: newly (scroll-driven animations, since 2026-10-27; Chrome 115, Edge 115, Firefox 159, Safari 26)
- Legacy to flag: scroll event listeners + `getBoundingClientRect` + inline `transform` for parallax; `background-attachment: fixed` hacks; scroll-timeline-polyfill.
- Modern rule: `.wrapper { overflow: clip; height: 100vh; view-timeline: --wrapper }`, `.layer { animation: parallax linear both; animation-timeline: --wrapper }` with `@keyframes parallax { from { transform: translateY(...) } }`. Stagger via per-layer `--offset` (nth-child) or `calc(100px * sibling-index())`, or via `animation-range: entry 25% exit calc(100% / sibling-count() * sibling-index())` (same start, different end per layer).
- Gotchas:
  - Wrapper is NOT the scroller; it clips and needs a height equal to one layer.
  - Declare `animation-timeline` and `animation-range` AFTER the `animation` shorthand, or the shorthand resets them.
  - Feature detect `@supports ((animation-timeline: view()) and (animation-range: entry))`; the `animation-range` half is required to exclude partial-support browsers. Do NOT use `scroll-timeline-polyfill`. If decorative, no fallback (progressive enhancement).
  - JS fallback (IntersectionObserver gating a scroll listener) must itself check `matchMedia('(prefers-reduced-motion: reduce)')` because CSS media queries do not affect inline styles it sets. Always use native CSS where supported.
  - Animate only transform/opacity. Sample CSS cancels with `animation: none` under reduce (see Conflicts).
  - `sibling-index()`/`sibling-count()` are newer functions; guide gives no support note for them.
- Detect: (source) `addEventListener\('scroll'` writing `style.transform`, `translateY\(` set from `scrollY`, `background-attachment:\s*fixed`, `scroll-timeline` polyfill import; (DOM) layers with inline transform changing on scroll.
- Tag: [SHOULD] native CSS over scroll handlers; reduced-motion handling [MUST-ish] only as 2.3.3 AAA, so [SHOULD].
- Pass: 4
- Related: scroll-entry-exit-effects, scrollytelling, motion


[[category: ui-behaviors]]
### persistent-top-layer-ui | ui-behaviors | Baseline: limited (moveBefore as above)
- Legacy to flag: reparenting an open `<dialog>`, `[popover]` or fullscreen element with `appendChild`/`insertBefore`, which closes it.
- Modern rule: `newParent.moveBefore(dialogOrPopover, null)` keeps modal/popover/fullscreen open.
- Gotchas:
  - Must feature detect (`'moveBefore' in Element.prototype`).
  - Fallback: traditional move closes the top-layer element; record `hasAttribute('open') || matches(':popover-open')` first, then re-call `showModal()` or `showPopover()` after the move. Fullscreen cannot be restored by this snippet.
  - Re-opening a non-modal `<dialog>` that was opened with `show()` via `showModal()` changes its modality (the sample uses `showModal` whenever it exists); flag as a doubt.
- Detect: (source) reparent calls on dialog/popover nodes; (manual) overlay disappears when UI reflows/moves.
- Tag: [CONSIDER] edge case, not Baseline.
- Pass: 4, 2
- Related: move-dom-element-without-losing-state


[[category: ui-behaviors]]
### physics-based-easing | ui-behaviors | Baseline: widely (`linear()` since 2023-12-11; Chrome 113, Firefox 112, Safari 17.2)
- Legacy to flag: JS spring/bounce libraries (GSAP/Motion/rAF loops) for simple hover/enter effects; stacked multi-keyframe fake bounces; only `ease`/`cubic-bezier` used where a spring is intended.
- Modern rule: `transition: scale 0.8s var(--spring-easing)` where `--spring-easing: linear(0, 0.016 0.5%, ... 1)` generated from a tool/JS easing/SVG path. Store as custom properties.
- Gotchas:
  - Always set a duration; `linear()` does not derive one (physics duration must be tuned).
  - Do not apply bounce/overshoot easing to `opacity` (values outside 0-1 flicker).
  - Prefer on transform/opacity-class properties (`scale`, `translate`) for compositor.
  - More stops = smoother but bigger CSS; simplify in generator.
  - Fallback: declare normal easing first, `linear()` later in same rule (invalid value is dropped), or `@supports not (animation-timing-function: linear(0, 1))`. Optional JS fallback via `CSS.supports('animation-timing-function','linear(0, 1)')`.
  - Reduced motion: sample sets `transition: none` for `.element` under `reduce`.
  - Sample JS lazy-imports `https://cdn.jsdelivr.net/npm/motion@latest/...` (unpinned CDN, supply-chain doubt).
- Detect: (source) GSAP/anime/Motion spring on hover; `cubic-bezier\(.*,\s*(1\.\d|-\d)` fake overshoots; absence of `linear(` where springy motion is visible; (DOM) computed `transitionTimingFunction` starting `linear(`.
- Tag: [CONSIDER] craft improvement; a11y bullet [SHOULD].
- Pass: 4, 8
- Related: motion


[[category: ui-behaviors]]
### platform-controls-dismiss-dialog | ui-behaviors | Baseline: limited (`closedby`: Chrome 134, Edge 134, Firefox 141; no Safari)
- Legacy to flag: custom Esc keydown handlers, back-button/popstate hacks, click-outside listeners to close a dialog; `<div role="dialog">` modals; `<dialog>` opened with `.show()` or `open` attribute expecting Esc to work.
- Modern rule: open with `showModal()` or the `command="show-modal"` invoker; modal dialogs respond to close requests (Esc, mobile back, AT dismiss). `closedby="closerequest"` is the default for modals (redundant). `closedby="any"` adds light dismiss. Close button: `<button command="close" commandfor="id">`.
- Gotchas:
  - Close-request behavior only applies to dialogs opened in modal state.
  - Always keep a visible close button.
  - Components inside the dialog that use Esc (menu, combobox) must capture Esc when focused so the dialog is not closed accidentally.
  - No fallback needed for Esc; back-gesture and light dismiss are progressive enhancement (no good way to polyfill back button).
- Detect: (source) `keydown.*Escape` handlers on dialogs, `popstate` hacks, `role="dialog"` on div, `<dialog` without `showModal`/`show-modal`; (DOM) `dialog:modal` count vs `[role=dialog]`; (manual) press Esc, try back gesture.
- Tag: [SHOULD] native modal dialog; close button visible is [SHOULD] (alternative dismiss).
- Pass: 4, 6, 7
- Related: prevent-page-scroll-under-modal-dialog, persistent-top-layer-ui


[[category: ui-behaviors]]
### prevent-page-scroll-under-modal-dialog | ui-behaviors | Baseline: limited (overscroll-behavior on non-scrollable containers: Chrome 144, Edge 144, Firefox 150; no Safari)
- Legacy to flag: `html/body { overflow: hidden }` or `position: fixed` scroll locks on modal open; JS wheel/touchmove preventDefault; `body.modal-open` class.
- Modern rule: `dialog:modal { overscroll-behavior: contain }` and `dialog::backdrop { overflow: hidden; overscroll-behavior: contain }`.
- Gotchas:
  - `showModal()` makes the rest inert (focus, clicks) but does not stop scroll over `::backdrop` or chaining out of the dialog.
  - `::backdrop` defaults to `overflow: visible` (not a scroll container) so `overscroll-behavior` is ignored; set `overflow: hidden` or `auto`. NEVER `overflow: clip` or `visible` on dialog/backdrop.
  - DO NOT lock root: it removes scrollbar (layout shift), can reset scroll position, breaks `position: sticky`.
  - Cannot feature-detect non-scrollable support: `@supports (overscroll-behavior: contain)` is true everywhere. Treat as progressive enhancement; unsupported browsers still contain when dialog content overflows.
  - Safari unsupported: page can still scroll under a dialog that does not overflow (see Conflicts).
- Detect: (source) `overflow:\s*hidden` on `body|html` toggled by modal, `position:\s*fixed` on body, `no-scroll|modal-open` classes; (DOM) computed `overscrollBehavior` on `dialog:modal` and `::backdrop`, `document.documentElement` overflow while dialog open; (manual) wheel over backdrop.
- Tag: [SHOULD] guide states it as the recommended modern practice.
- Pass: 4, 7
- Related: platform-controls-dismiss-dialog


[[category: ui-behaviors]]
### same-document-transitions | ui-behaviors | Baseline: newly (View transitions since 2025-10-14; Chrome 111, Safari 18, Firefox 144)
- Legacy to flag: instant swap between list and detail views in a SPA with no continuity; hand-rolled FLIP animations or clone-and-fly elements; JS-driven hero morphs.
- Modern rule: `document.startViewTransition(() => updateDOM())`; pair elements by unique `view-transition-name`. Per-item unique names on the list and set the matching name on the detail hero dynamically, or set the name on the clicked item via a `.selected` class.
- Gotchas:
  - Feature-detect `if (!document.startViewTransition)` and update the DOM directly; return early.
  - At most ONE element per name in old and new state; 2+ duplicates means no transition (instant update).
  - Remove temporary names after `transition.finished` (otherwise next navigation errors).
  - Focus: transitions do not manage focus; move focus to the new heading/view container (`tabindex="-1"`) after update or `finished`. Mandatory per guide.
  - Fix stretched text: `width: fit-content` on both old/new text elements; for aspect-ratio changes set `::view-transition-old/new(name) { height: 100% }`; `object-fit` works on snapshots.
  - Limit shared elements to primary content (hero, headings). Do not transition elements with running animations (snapshots appear paused).
  - Reduced motion: `animation: none !important` on `::view-transition-group(*)`, `-old(*)`, `-new(*)`.
  - Transition renders in top layer above any z-index.
- Detect: (source) `startViewTransition`, `view-transition-name` duplicates; (DOM) multiple elements with same computed `view-transition-name`; (manual) list-to-detail jump with no continuity, focus lost after view switch.
- Tag: [SHOULD] focus routing and reduced-motion handling (WCAG 2.4.3 focus order is A/AA for lost focus: treat focus loss as [MUST]); the morph itself [CONSIDER].
- Pass: 4, 6
- Related: scoped-component-transitions, motion, sortable-table


[[category: ui-behaviors]]
### scoped-component-transitions | ui-behaviors | Baseline: limited (element-scoped view transitions: Chrome 147, Edge 147 only; same-doc VT is newly)
- Legacy to flag: `document.startViewTransition` for a component-level change (reorder list, remove card item), which overlays root, blocks pointer events, hides `position: fixed` headers and open popovers, and prevents concurrent transitions.
- Modern rule: `componentEl.startViewTransition(() => update())`; child names via `view-transition-name: match-element` (name derived from DOM node identity) or explicit names unique within the scope. Scope element self-participates via UA `view-transition-name: root` and `view-transition-group: contain`.
- Gotchas:
  - `match-element` needs the SAME DOM nodes moved (appendChild/move), never recreated via `innerHTML`.
  - Re-calling on the same scope skips the active transition and rejects `ready`; attach `transition.ready.catch(() => {})`.
  - Scope clipping (`overflow: hidden|scroll|clip`) auto-applies `overflow: clip` on `::view-transition-group-children(root)`. Inner clipped captured elements need `view-transition-group: contain` + `view-transition-class` + `::view-transition-group-children(.cls) { overflow: clip }`.
  - Names collide with nested scopes unless `view-transition-scope: all` on the child scope. Idle components repeated on a page should set `view-transition-scope: all` to stop outer transitions capturing their internals.
  - To let an outer transition move a component while inner runs: wrap inner scope in a named wrapper.
  - DO NOT `view-transition-name: none` on a clipping or geometry-changing scope element (disables automatic clipping).
  - Removal must keep focus: move focus to adjacent control inside the update callback.
  - Reduced motion: `animation: none !important` on group/old/new `(*)`.
  - Fallback: feature detect `'startViewTransition' in Element.prototype`; if absent run update with NO animation. Falling back to `document.startViewTransition` is "not recommended".
- Detect: (source) `document.startViewTransition` wrapping small component updates; (manual) fixed header or popover vanishing during a list reorder, page unclickable mid-transition.
- Tag: [CONSIDER] limited availability; focus rule [SHOULD].
- Pass: 4
- Related: same-document-transitions, sortable-table


[[category: ui-behaviors]]
### scroll-completion-effects | ui-behaviors | Baseline: limited (scroll method promises: Chrome 150, Edge 150; no Firefox/Safari)
- Legacy to flag: `setTimeout(..., 500)` guessing smooth-scroll duration; manual `new Promise` around `scrollend` with timer fallback; highlight/focus fired immediately at scroll start.
- Modern rule: `await el.scrollIntoView({behavior:'smooth', block:'center'})` (also `scroll/scrollTo/scrollBy` on Element/Window); resolves when scroll settles, immediately if already in place.
- Gotchas:
  - New scroll on same container aborts the old one and RESOLVES (not rejects) the pending promise; guard with an incrementing id and return after await if stale.
  - After awaiting, `focus({ preventScroll: true })` to avoid a second competing scroll.
  - Chrome bug: promise resolves too early when the root scroller scrolls; do not wrap content in an `overflow-y: auto` div as workaround.
  - Unsupported browsers return `undefined`; `await undefined` degrades to running post-scroll code at once (fine for decorative highlight). Faithful fallback: `result instanceof Promise`, else `scrollend` + `scroll`-idle 100ms timer.
  - A11y: trigger should be `<a href>` for in-page redirects; move focus to destination; do not convey info only through the visual highlight; use a live region for important results.
- Detect: (source) `setTimeout` near `scrollIntoView|scrollTo`, `scrollend` wrapped in Promise; (manual) highlight fires before target arrives, focus jump double-scrolls.
- Tag: [CONSIDER] not Baseline; focus/a11y bullets [SHOULD].
- Pass: 4, 6
- Related: scroll-target-on-load, scroll-snap-state-sync


[[category: ui-behaviors]]
### scroll-entry-exit-effects | ui-behaviors | Baseline: newly (scroll-driven animations since 2026-10-27)
- Legacy to flag: IntersectionObserver or scroll handlers toggling `.in-view` classes to fade/scale items in and out; AOS-style libraries; polyfills.
- Modern rule: `.item { animation: grow auto linear backwards, shrink auto linear forwards; animation-timeline: view(inline); animation-range: entry, exit; }` (anonymous `view()`), or named `view-timeline: --tl inline` + `animation-timeline: --tl`, or single `@keyframes` using `entry 0%`/`entry 100%, exit 0%`/`exit 100%` with `animation: x auto linear both`.
- Gotchas:
  - Entry uses `backwards` fill, exit uses `forwards`. In the single-keyframes form, set the resting state explicitly (`entry 100%, exit 0% { scale: 1 }`) or it interpolates straight from entry 0% to exit 100%.
  - Declare `animation-timeline`/`animation-range` after the `animation` shorthand.
  - Wrap in `@media (prefers-reduced-motion: no-preference)` AND `@supports ((animation-timeline: view()) and (animation-range: entry))` (range check required for partial-support filter). No `scroll-timeline-polyfill`; decorative effects need no fallback.
  - `view()` default axis block; use `view(inline)` for horizontal scrollers. Named `view-timeline` must be `<dashed-ident>`; use `timeline-scope` on a shared ancestor if not flat-tree ancestor.
  - Fallback script: IntersectionObserver with 101 thresholds setting `style.scale`; must check `matchMedia('(prefers-reduced-motion: no-preference)')` since CSS media does not gate inline styles.
  - Only transform/opacity-class properties.
- Detect: (source) IntersectionObserver adding classes for reveal, `data-aos`, ScrollTrigger; (DOM) elements stuck at `opacity: 0` pre-reveal; (manual) content invisible without JS.
- Tag: [SHOULD] native over JS; gating on `no-preference` [SHOULD].
- Pass: 4
- Related: scrollytelling, parallax-scroll-effects, motion


[[category: ui-behaviors]]
### scroll-snap-realtime-feedback | ui-behaviors | Baseline: limited (`scrollsnapchanging`: Chrome 129, Edge 129; no Firefox/Safari). Scroll snap itself widely (2020-01-15). focusgroup limited (Chrome 150, Edge 150)
- Legacy to flag: gallery/carousel with thumbnail strip or dots that update only after settle, or via scroll-handler geometry math; carousel controls out of sync with content; hand-built roving tabindex toolbars.
- Modern rule: on the scroll container, `scrollsnapchanging` -> add `.pending` class from `event.snapTargetInline` (or `snapTargetBlock` for vertical); `scrollsnapchange` -> set `.active` + `aria-current="true"` on the settled item's control, remove from others. Sync initial state with a one-off geometry check on `load`. Wrap component in `<section>` with accessible name and `focusgroup="toolbar wrap"`.
- Gotchas:
  - `aria-current` is NOT set on pending; only on settled item.
  - Initial/restored scroll position fires no snap event; run closest-item check (container must be `offsetParent`, i.e. `position: relative`; center-distance assumes `scroll-snap-align: center`).
  - Fallback is MANDATORY (else UI desyncs): `'onscrollsnapchanging' in HTMLElement.prototype` else `scroll` + rAF throttled closest-item calc, 100ms debounce promote, plus `scrollend` where supported; clear stale `.pending`.
  - focusgroup fallback: if `!('focusGroup' in HTMLElement.prototype)`, add `role="toolbar"` and roving tabindex (ArrowLeft/Right, `focus({preventScroll:true})`); never install when native present.
  - A11y: button name must match the content text/description it controls; scroll container needs `tabindex="0"`, accessible name, role (`role="region"`).
  - NOT an auto-advancing carousel pattern: auto-rotating single-slide carousels need pause/stop, keyboard, name-role-state (tab-like pattern).
- Detect: (source) scroll handlers computing active slide, dots with `onclick` only; (DOM) `[aria-current]` not tracking visible slide, scroller without tabindex/name; (manual) swipe and watch thumbnails.
- Tag: [SHOULD] control/content parity and `aria-current` (WCAG 4.1.2 level A for state); fallback mandatory [SHOULD].
- Pass: 4, 6
- Related: scroll-snap-state-sync, swipe-to-reveal, scroll-completion-effects


[[category: ui-behaviors]]
### scroll-snap-state-sync | ui-behaviors | Baseline: limited (`scrollsnapchange`: Chrome 129, Edge 129)
- Legacy to flag: scroll-spy tables of contents using scroll listeners and offset math or IntersectionObserver libs to highlight the active section.
- Modern rule: `main { overflow-y: auto; scroll-snap-type: y proximity } h2 { scroll-snap-align: start }`; `main.addEventListener('scrollsnapchange', e => setActiveLink(e.snapTargetBlock.id))` setting `aria-current="location"` (or `true`) on active ToC link inside `<nav aria-label="Table of contents">`.
- Gotchas:
  - Visual sync does not expose state: `aria-current` required.
  - `scroll-snap-type: ... mandatory` can make content between snap points unreachable when taller than the screen.
  - Anchor targets need `tabindex="-1"` so focus lands there and keyboard scroll continues from it.
  - Scroll container: `tabindex="0"`, accessible name, role (`role="region"` unless it has implicit role like `<main>`).
  - Fallback `'onscrollsnapchange' in HTMLElement.prototype` else IntersectionObserver (root: main, rootMargin `-1px 0 0 0`, thresholds `[0, 0.9]`, pick header with smallest bottom > scrollport top); behavior differs (fires during scroll, not on settle).
- Detect: (source) `scroll` listeners + `offsetTop` loops for ToC, no `aria-current`; (DOM) ToC links without `aria-current`, headings without `tabindex=-1`; scroll-snap-type `mandatory` on long sections.
- Tag: [SHOULD] aria-current and focusable scroller; [CONSIDER] the event itself.
- Pass: 4, 6
- Related: scroll-snap-realtime-feedback, scroll-target-on-load


[[category: ui-behaviors]]
### scroll-target-on-load | ui-behaviors | Baseline: limited (`scroll-initial-target`: Chrome 133, Edge 133; no Firefox/Safari)
- Legacy to flag: `DOMContentLoaded`/`load` handlers calling `scrollIntoView()` or setting `scrollLeft` to start a feed/calendar/gallery mid-list; `window.onload` scroll jumps.
- Modern rule: `.item.target { scroll-initial-target: nearest }` on a descendant of a scroll container (can be the root).
- Gotchas:
  - Moves the visual viewport only, NOT keyboard focus; call `focus()` yourself if needed.
  - Instant, no smooth animation. Only one element per scroll container (first in tree order wins).
  - Give media `aspect-ratio` or fixed size, since position is computed in initial layout.
  - Precedence: URL fragment and container-level `scroll-start` win over it.
  - Fallback: `CSS.supports("scroll-initial-target","nearest")` else on `DOMContentLoaded` `scrollIntoView({behavior:"instant", block:"center"})`.
- Detect: (source) `scrollIntoView` / `scrollLeft =` in load handlers; (manual) layout shift moving the intended start item off-screen after images load.
- Tag: [CONSIDER] not Baseline.
- Pass: 4
- Related: swipe-to-remove, swipe-to-reveal, scroll-completion-effects


[[category: ui-behaviors]]
### scrollytelling | ui-behaviors | Baseline: newly (scroll-driven animations since 2026-10-27)
- Legacy to flag: GSAP ScrollTrigger / scroll-listener storytelling; position: sticky + JS section toggles; Lottie-on-scroll libs; custom IntersectionObserver choreography.
- Modern rule: named `view-timeline: --tl-N block` on tracked sections, `timeline-scope: --tl-1, ...` on `html` (common ancestor), animated sections `animation: animate-in auto linear both, animate-out auto linear forwards; animation-range: entry 25% cover 50%, exit 50% exit 75%; animation-timeline: --tl-N`.
- Gotchas:
  - Without `timeline-scope` on a shared ancestor, the animated element cannot see timelines named on non-ancestors.
  - Shorthand ordering: `animation-timeline`/`animation-range` after `animation`.
  - `@supports ((animation-timeline: scroll()) and (animation-range: 0% 100%))`; range check required; no polyfill; decorative = no fallback.
  - Reduced motion sample: `animation: none !important; opacity: 1 !important; transform: none !important` (content must stay visible).
  - Fallback JS adds `.scroll-fallback` class so sections hide ONLY when script runs; the JS sample has no feature check of its own (would run even where native works; wrap it in the same `CSS.supports`).
  - `backface-visibility: hidden` used with rotateY.
  - Only transform/opacity.
- Detect: (source) ScrollTrigger/`gsap.registerPlugin`, `position: sticky` + scroll listeners; (DOM) sections `opacity: 0` with no animation timeline; (manual) content hidden when JS/scroll fails.
- Tag: [CONSIDER] effect is optional; reduced-motion and content-visible-without-motion [SHOULD].
- Pass: 4, 8
- Related: scroll-entry-exit-effects, parallax-scroll-effects


[[category: ui-behaviors]]
### search-hidden-content | ui-behaviors | Baseline: `<details>` widely (2020-01-15); `hidden="until-found"` limited (Chrome 102, Edge 102, Firefox 148; no Safari)
- Legacy to flag: accordions/tabs/"read more" that hide text with `display: none`, `visibility: hidden`, `height: 0`, or by not rendering, making it unfindable by Ctrl+F and text-fragment links; JS-only accordion; radio-group exclusive accordions.
- Modern rule: prefer `<details><summary>`; mutually exclusive groups use shared `name` attribute (`<details name="my-accordion">`). When you need custom control, `hidden="until-found"` and a `beforematch` listener (on the element, or delegated; it bubbles) to sync `aria-expanded`, close siblings, set classes.
- Gotchas:
  - Never set `display`/`visibility` (e.g. `display: none`) on a `hidden="until-found"` element: breaks the feature.
  - Put borders/padding/background on a nested wrapper, not on the hidden element, to avoid remnants/shift.
  - Not for sensitive/internal data; not a replacement for `.sr-only`.
  - `beforematch` handler MUST update ARIA (`aria-expanded="true"` on the controlling button). In the sample, setting `panel.hidden = 'until-found'` on others.
  - Do NOT avoid it for lack of Safari support: fallback `if (!('onbeforematch' in HTMLElement.prototype))` remove `hidden` from all `[hidden="until-found"]` and update aria refs (mandatory). For exclusive panels, fall back to all content shown linearly with anchor-fragment navigation.
- Detect: (source) `display:\s*none` on collapsed panels, `\.hidden`/`v-show` accordions, `max-height: 0` collapses, `hidden` attribute on collapsed content; (DOM) collapsed panel text not matched by Find in page; (manual) Ctrl+F for text inside collapsed section.
- Tag: [SHOULD] guide prefers it; not WCAG-mandated.
- Pass: 4, 5, 6
- Related: (none cited here)


[[category: ui-behaviors]]
### sortable-table | ui-behaviors | Baseline: mixed (invoker commands newly, since 2025-12-12; moveBefore limited; element-scoped VT limited)
- Legacy to flag: clickable `<th onclick>` or `<th role=button>`/`<a>` headers; sort state shown only as an arrow icon or class; `aria-sort="none"`; re-rendering `<tbody>` with `innerHTML`; reordering via CSS `order`; `aria-live` on the table; button label "Sort ascending"; string sort of formatted numbers; per-button click listeners.
- Modern rule: `<th scope="col"><button type="button" commandfor="tableId" command="--sort">Name</button></th>`; one `table.addEventListener('command', e => e.command === '--sort' && sortBy(e.source))`. `aria-sort="ascending|descending"` on the `<th>` of the active column only. Sort with `Intl.Collator(undefined, {numeric:true, sensitivity:'base'})`, numbers/dates from `data-value` / `<time datetime>`, `data-type` per column. Reorder by `tbody.moveBefore(row, null)` (existing `<tr>`s). Optional `tbody tr { view-transition-name: match-element }` + `table.startViewTransition(...)`. Announce once in a `role="status"` element already in the DOM: `Sorted by X, ascending, N rows`.
- Gotchas:
  - Button, not th/a/role=button; no `aria-sort` on the button; remove from other headers; first activation ascending, repeat toggles, new column resets to ascending.
  - Keep `<caption>` as table name; sort only `<tbody>` rows. Keep focus on activated button. Button 24px min target, `:focus-visible` outline, fills the cell; non-sortable headers keep matching padding/weight (`th:has(> button)` drops padding).
  - Sort icon: `aria-hidden`, `currentColor`, styled from `th[aria-sort]` in CSS.
  - Keep button label as column name (aria-sort conveys state).
  - DOM order must equal visual order (no CSS `order`).
  - Status element hidden with `clip-path: inset(50%)` + 1px size, NOT `display: none`.
  - Narrow screens: wrapper `overflow-x: auto; role="region"; aria-labelledby=caption; tabindex="0"`; table `min-inline-size`.
  - Fallback if no invoker commands (`!('commandForElement' in HTMLButtonElement.prototype)`): per-button click listener ONLY then, else double sort cancels itself. Never `pointer-events: none` fallback. Buttons do nothing without JS; add from script if table must stay fully readable.
  - Missing moveBefore/scoped VT: fall back per `dynamic-sort` (not in list).
  - `sortRows` reads the DOM per comparison; cache for large tables.
- Detect: (source) `th.*onclick`, `innerHTML` on tbody, `aria-sort="none"`, `localeCompare` loops, `aria-live` on table; (DOM) `th[aria-sort]` count > 1, `th` with role=button, sortable header without `<button>`; (manual) keyboard sort, SR announcement.
- Tag: [MUST] button inside th (keyboard operability, WCAG 2.1.1 A) and `aria-sort` on one header (4.1.2); [SHOULD] rest.
- Pass: 2, 4, 6
- Related: move-dom-element-without-losing-state, scoped-component-transitions, dynamic-sort, responsive-table, icons (referenced)


[[category: ui-behaviors]]
### spatial-navigation | ui-behaviors | Baseline: n/a (no new API; JS pattern over roving tabindex and geometry)
- Legacy to flag: arrow-key handlers that index into DOM order or assume fixed grids (`index +/- columns`); `preventDefault()` on every arrow key; WASD/hjkl shortcuts; D-pad navigation applied to ordinary page text/lists; multiple tab stops per rail.
- Modern rule (bullets):
  - Only in composite widgets with matching role: `grid` (rows of interactives), `tablist`, `combobox`, `listbox`, `tree`, `treegrid`. Container is ONE tab stop, roving `tabindex` (`0` active, `-1` rest) plus `focus()`; tabindex alone is not enough for screen readers.
  - Candidates: focusable descendants passing `checkVisibility()` (hidden items have 0,0 rects).
  - Read `getBoundingClientRect()` live on each keypress; no global rect cache.
  - Direction filter by edges (`candidate.left >= current.right - tolerance` for right), not centres.
  - Prefer candidates overlapping on perpendicular axis, smallest gap, tie-break by centre offset. Else score `gap + w * perpendicularCentreOffset`, `w >= 2`, tune.
  - No candidate: return without `preventDefault()` so native scrolling continues.
  - On move: `preventDefault()`, update roving tabindex, `focus()`, `scrollIntoView({block:'nearest', inline:'nearest'})`.
- Gotchas:
  - Skip when modifier held, `e.defaultPrevented`, or target consumes arrows: use `e.composedPath()[0]`; check `:read-write, select, input[type="range"], [role="slider"]` (closed shadow roots cannot be inspected).
  - Listener scoped to widget container. Act only if the focused element is itself a candidate (do not `closest()` to a parent).
  - Overriding arrows unconditionally breaks accessibility (guide cites WCAG 1.4.10; arguably 2.1.1/2.1.2 is the better citation).
- Detect: (source) `keydown` handlers with `ArrowUp|ArrowDown` + `preventDefault` unconditional, `key === 'w'`; (DOM) many `tabindex="0"` items in a rail; widget with no role; (manual) arrow keys at edge should still scroll.
- Tag: [SHOULD] role + single tab stop; [CONSIDER] 2D nav itself.
- Pass: 4, 6
- Related: accessibility, css-layout (referenced); scroll-snap-realtime-feedback (focusgroup)


[[category: ui-behaviors]]
### swipe-to-remove | ui-behaviors | Baseline: mixed (scroll snap, IntersectionObserver, MutationObserver, WAAPI widely; `scrollbar-width` newly 2024-12-11; `overscroll-behavior` limited; `scroll-initial-target` limited)
- Legacy to flag: touch-only swipe-to-delete built with `pointerdown/move/up` transforms or gesture libraries; swipe actions with NO button alternative; deleting with no undo or announcement.
- Modern rule: `li > .track > .content` where `.track` (once `.is-initialized`) is `display: grid; grid-template-columns: 100% 100% 100%; overflow: scroll clip; overscroll-behavior-x: none; scrollbar-width: none; scroll-snap-type: x mandatory`, with `::before/::after` spacers `scroll-snap-align: start` carrying the action color, and `.content { scroll-snap-align: start; scroll-initial-target: nearest }` (also gated on `.is-initialized`). Detect commit with IntersectionObserver rooted at the track (thresholds: activate 0.8, commit 0.2, commit before snap settles). Outer viewport IntersectionObserver lazily sets up items; MutationObserver picks up new rows.
- Gotchas:
  - Use `mandatory`, not `proximity`; commit at ratio about 0.2.
  - Row JS-upgrade gate: swipe CSS only applies after `.is-initialized`, else page scroll can shift (initial-target walks up to document).
  - Safari: `role="list"` on the `ul` with `list-style: none`.
  - Safari scroll-latching bug: if `globalThis.GestureEvent`, `item.inert = true` and delay `remove()` 5000ms (else next row inherits scroll).
  - Must provide button alternative per swipe action (WCAG 2.5.1 Pointer Gestures); 24x24 CSS px (2.5.8); button name includes item name (`<span class="visually-hidden">`); with a button present do NOT add `tabindex` to the track (arrow keys on a focused track commit with no confirmation). Buttons that appear only on hover/focus must also show on tap.
  - Remove path: move focus first to next/previous row or list heading (`tabindex="-1"`) so it is not lost to `<body>`; announce `"{label} removed"` in a `role="status"` element already in DOM; guard against double commit (`is-removing`); reduced motion shortens collapse and skips slide.
  - Track focus ring: `.track:focus-visible .content { outline: auto; outline-offset: -2px }` (track is clipped).
  - `forced-colors: active`: replace white icon with `CanvasText` via `mask`, `forced-color-adjust: none`.
  - Confirm/undo destructive actions (toast).
  - `overscroll-behavior-x: none` stops browser back gesture; no fallback needed since track always overflows.
  - Without `scroll-initial-target`: set `track.scrollLeft = track.clientWidth` AFTER adding `.is-initialized` and BEFORE attaching inner observer (else seen as a swipe and commits), plus ResizeObserver to re-apply on resize (Safari); unobserve track before height animation.
  - Dual actions: direction picks the handler; split `linear-gradient(to right, left 50%, right 50%)` with `background-attachment: local`.
  - DO NOT drive transforms from pointer events.
- Detect: (source) `touchstart|pointerdown` + `translateX` swipe code, `swipe` libs (hammer.js); (DOM) list rows without per-row buttons, `inert` rows lingering; (manual) keyboard/voice access to action, undo present.
- Tag: [MUST] non-gesture alternative (WCAG 2.5.1 A); target size 24px (2.5.8 AA) [MUST]; [SHOULD] native scroll-snap approach.
- Pass: 4, 6, 7
- Related: swipe-to-reveal, scroll-target-on-load, scroll-snap-realtime-feedback


[[category: ui-behaviors]]
### swipe-to-reveal | ui-behaviors | Baseline: mixed (scroll snap widely; `scrollbar-width` newly; `overscroll-behavior` limited; `scroll-initial-target` limited)
- Legacy to flag: touch swipe menus built with pointer/touch/wheel handlers translating content; swipe-only actions (mail rows, side menus) with no visible buttons; panels hidden with `display: none`/offscreen but still tabbable.
- Modern rule: `.SwipeReveal { display: grid; grid-template-columns: 100% max-content; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior: chain }`, `.content { scroll-snap-align: start; scroll-initial-target: nearest }`, `.panel { scroll-snap-align: end; display: flex; &:first-child { scroll-snap-align: start } }`. A visible trigger button (`aria-expanded`, name `"<item> actions"`) scrolls the panel into view with `scrollTo({left, behavior:'smooth'})` and flips panel buttons from `tabindex="-1"` to `0`.
- Gotchas:
  - `overscroll-behavior: chain` = chaining yes, local bounce no; `contain` traps; `none` blocks both. Older browsers ignore `chain` and fall back to `auto`; if a base style set `contain`/`none`, declare `overscroll-behavior: auto` right before `chain`.
  - `scroll-behavior: smooth` only inside `prefers-reduced-motion: no-preference`.
  - Use `mandatory`, not `proximity`; no JS interception of `wheel/touchmove/pointermove`.
  - Panel buttons must be real `<button>`/`<a>`; name includes the item; 24x24 px; keyboard path to them. Pair `focusin` + `:focus-visible` with `scrollIntoView({block:'nearest', inline:'start'})` so tabbing back to content closes the panel.
  - Swipe-opened state must update `aria-expanded`/tabindex: use `scroll-snap-realtime-feedback`.
  - WCAG 2.5.1: swipe cannot be the only path; alternative may exist elsewhere (detail page button) but costly for repeated actions; long-press menu is weak (not discoverable).
  - Leading-panel layout needs `scroll-initial-target` or a `scrollTo({behavior:'instant'})` on `load` using `CSS.supports('scroll-initial-target','nearest')`. The guide's fallback code block is MISSING (heading and prose only).
  - Sample JS references `setActionTabIndexes()` that is never defined, and matches triggers by `aria-label$="actions"` / "leading"/"trailing" substrings (brittle).
  - `scrollbar-width: none` is cosmetic.
- Detect: (source) `touchmove`/`pointermove` with `translateX`, `swipe`-menu libs; (DOM) panel actions `tabindex=-1` with no trigger; (manual) keyboard, voice-control reach to every revealed action.
- Tag: [MUST] non-swipe alternative (WCAG 2.5.1 A), 24px target (2.5.8 AA); [SHOULD] snap-based mechanics.
- Pass: 4, 6, 7
- Related: swipe-to-remove, scroll-snap-realtime-feedback, scroll-target-on-load, pull-to-reveal (referenced)


[[category: user-experience]]
### content-first-noise-reduction | user-experience | Baseline: mixed (popover newly, since 2025-01-27; invoker commands newly, 2025-12-12; container scroll-state queries limited: Chrome/Edge 144 only)
- Legacy to flag: load-time newsletter modals and interstitials; big cookie walls; stacked sticky bars (announcement + header + sub-nav) eating the viewport; always-visible top bar on scroll; JS custom overlays/menus for secondary UI; permanent toolbars of rarely-used actions; layout shift from late-loading images/ads; auto-opened popovers; long FAQ/specs always expanded.
- Modern rule:
  - Required notices (cookie consent) as a small non-modal bar well under 15% viewport, with a text-labeled dismiss ("Accept"/"Close"). Blocking dialogs only for consequential actions (delete account, pay, edit personal data).
  - Fixed/sticky bars under 12% viewport height, single row, never stacked.
  - Hide top bar on scroll-down, show on scroll-up: `html{container-type:scroll-state}` plus `@container scroll-state((scrolled: bottom) and (scrollable: top)) { .top-bar{transform:translateY(-100%)} }`; bottom bars slide down. Alternative: shrink header to under 80% of its height.
  - Secondary UI via `popover` + `popovertarget` (or `commandfor`/`command="toggle-popover"`), `details/summary` for specs, FAQs, fine print; horizontal carousels instead of long stacked lists; drawers as side-pinned popover.
- Gotchas:
  - Use `transform`, not layout-affecting properties, so content doesn't jump. `.top-bar:focus-within { transform:none }` so a focused bar element is never hidden.
  - `(scrollable: top)` makes the bar reappear at the very top even after Home key jumps (which don't update `scrolled`).
  - `:target { scroll-margin-top }` at least the bar's height so anchor links don't land under the bar.
  - Reserve space for images/ads/embeds (`width`/`height` attrs); don't insert content above the viewport.
  - No scroll-state support (Firefox, Safari): bar simply never hides (acceptable), or JS fallback gated by `!CSS.supports('container-type','scroll-state')`, scroll listener `{passive:true}`, clamp `y` to avoid rubber-band flips, hide only after scrolling past `bar.offsetHeight`, `.top-bar.is-hidden:not(:focus-within)`.
  - Popover default is centered; use anchor positioning (`viewport-aware-dropdowns`) to place by button. Default `popover="auto"` closes on Esc or outside click.
  - Popover polyfill `@oddbird/popover-polyfill`: MANDATORY feature-detect (`Object.hasOwn(HTMLElement.prototype,"popover")`), load only when missing; don't use the `popover` IDL property before polyfill loads (use `setAttribute`); polyfill sets `.\:popover-open` class, so write `[popover]:is(:popover-open, .\:popover-open)` (a bare `:popover-open` in a list drops the rule); hide pre-load via `@supports not selector(:popover-open) { [popover]:not(.\:popover-open){display:none} }`.
  - Without `commandfor` support the button does nothing: prefer `popovertarget`; otherwise import `invokers-polyfill` only when `'commandForElement' in HTMLButtonElement.prototype` is false.
- Detect: (DOM) `position:fixed|sticky` elements, sum of their heights over 12% of `innerHeight`, count stacked; modal `dialog[open]`/overlay present within first seconds of load (cookie/newsletter); CLS from img without width/height; `img:not([width]):not([height])`; JS menus lacking `[popover]`; `details` unused on long FAQ (screenshot/manual). (source) `scroll` listeners toggling header classes; `z-index` wars.
- Tag: [SHOULD] for interruption, bar-size, no-layout-shift rules (guide states them as DO NOT/under X%); [CONSIDER] hide-on-scroll (limited availability) and popover/details swaps.
- Pass: 2, 3, 4, 5.
- Related: form-factor-adaptation (safe areas, scroll-padding for fixed bars), natural-interactions (popover animation); points at `shrinking-header-on-scroll`, `viewport-aware-dropdowns`, `declarative-dialog-popover-control`, `navigation-drawer`.


[[category: user-experience]]
### form-factor-adaptation | user-experience | Baseline: mixed (text-wrap: balance newly 2024-05-13; text-wrap: pretty limited, no Firefox; container queries/safe-area assumed widely)
- Legacy to flag: tiny hit targets; viewport media queries for component layout; fixed bottom bars colliding with notches/home indicator; focused fields hidden behind fixed bars; icon buttons with no name; fixed `height` on text boxes; ellipsis-truncated headings; `overflow-x:hidden` on html/body to hide horizontal scroll; orphans in headings.
- Modern rule:
  - Targets: `--target-size: 24px`, `44px` under `@media (pointer: coarse)`, applied via `min-block-size`/`min-inline-size` to button/select/textarea/inputs/`[role=button]`/`nav a`/label-wrapped checkbox/radio; icon hit area extended with `::after{inset:-10px}`. Inline links in sentences exempt.
  - Containers: `container: name / inline-size` and `@container name (inline-size > 40rem)`; media queries only for input device (`pointer: coarse`) and user settings (`prefers-color-scheme`).
  - Safe areas: `viewport-fit=cover` meta, `padding-bottom: max(0.75rem, env(safe-area-inset-bottom, 0px))` (and left/right/top); `scroll-padding-bottom` >= bar height plus safe-area so focus isn't obscured (2.4.11).
  - Text: `text-wrap: balance` on `h1,h2,h3`, `text-wrap: pretty` on `p, li`.
  - Icon buttons named by `aria-label`/`img alt`/hidden text; decorative icons `aria-hidden="true"`.
  - Overflow: `img,video{max-inline-size:100%;block-size:auto}`, `body{overflow-wrap:break-word}`, `:where(a,code){overflow-wrap:anywhere}`, toolbars `flex-wrap:wrap`, `min-inline-size:0` on non-control flex items.
- Gotchas:
  - A container query styles descendants, never the container itself. Don't query `height`/`block-size` on an `inline-size` container; `container-type:size` only with definite height.
  - Two thresholds: 24 px (WCAG 2.5.8 AA) and 44 px on touch (2.5.5, which is AAA; guide cites it as touch requirement).
  - Extended hit areas must not overlap each other or pass screen edge.
  - `anywhere` breaks ordinary words in flex items/table cells: restrict to links/code.
  - Never set `overflow-x:hidden`/`clip` on html/body: content is cut off and unreachable; fix the too-wide element.
  - Horizontally scrolling table/map/diagram containers: `tabindex="0"`, `role="region"`, accessible name; page itself must not scroll sideways at 320 px (1.4.10).
  - Don't apply `balance`/`pretty` to `*` (layout cost; balance only helps short text). Unsupported browsers ignore both, no fallback needed.
  - Use `min-block-size` not `height` on text containers; no `text-overflow:ellipsis` on headings; don't clip controls with parent `overflow:hidden`.
- Detect: (DOM) interactive `getBoundingClientRect` under 24 px (under 44 px with `pointer:coarse`); `html/body` computed `overflow-x:hidden`; document `scrollWidth > innerWidth` at 320 px; fixed-position elements with zero safe-area padding when `viewport-fit=cover`; heading with `text-overflow:ellipsis`; icon buttons with empty accessible name; (source) `@media (max-width` used for component layout; `height:\s*\d+px` on text boxes. (screenshot) widows/orphans in headings; bottom bar under home indicator.
- Tag: [MUST] for 24 px targets, 320 px reflow without 2-D scroll, focus not obscured (WCAG 2.5.8, 1.4.10, 2.4.11 cited); [SHOULD] container queries, `text-wrap`, 44 px touch.
- Pass: 2, 3, 6, 7.
- Related: respect-os-text-scale, accessibility, content-first-noise-reduction; points at `responsive-design`, `size-aware-styling`, `content-based-styling`, `responsive-table`, `form-fields-automatically-fit-contents`, `improve-text-layout-and-legibility`.


[[category: user-experience]]
### natural-interactions | user-experience | Baseline: mixed (popover newly 2025-01-27; `popovertarget` implicit anchor newly 2026-01-13; `linear()` widely 2023-12-11; `position-area` with caveat)
- Legacy to flag: controls with no hover/press feedback; `outline:none` focus; menus/dropdowns that open only on hover; hover-only revealed card actions (invisible on touch/keyboard); dropdowns that animate from center or just appear; JS touch-listener carousels; scroll-jacking carousels without snap; popovers not tied to their trigger.
- Modern rule:
  - Each control gets distinct hover, `:active` (e.g. `scale: 0.97`), and `:focus-visible` states (hover shadow, press scale, focus outline, combinations visibly different). Focus ring `outline: 2px solid CanvasText; outline-offset: 3px`.
  - Disclosures open from trigger: `position-area: bottom span-right; inset:auto; margin:0; transform-origin: top left` (corner touching trigger), animate with `scale`/`opacity`; spring via inline `linear(0, 0.45 15%, 1.08 35%, ...)` inside `@media (prefers-reduced-motion: no-preference)`.
  - Swipeable scrollers: `overflow-x:auto; scroll-snap-type:x mandatory` with `scroll-snap-align:start` items; no touch listeners.
  - Optional motion blur (`filter: blur(6px)`) only for large, fast, brief movements, always inside reduced-motion guard.
  - Actions: `<button>` for actions, `<a href>` for navigation. Hover menus must also open on click/tap/keyboard, stay open as pointer moves in, close on `Esc` (2.1.1, 1.4.13).
  - Hover-revealed content must also show on `:focus-within` and by default under `@media (hover: none)`.
- Gotchas:
  - `CanvasText` for ring colour: contrasts in light, dark (`color-scheme: light dark`) and forced colors; `currentColor` fails when button text matches page bg; with custom page bg choose ring with 3:1 (1.4.11).
  - Animate only compositor properties (`transform`, individual `scale/translate`, `opacity`); `filter` isn't compositor-only.
  - `transform-origin` must be changed whenever placement changes.
  - Write `linear()` inline, not via a custom property, and precede with a keyword-easing declaration, else old browsers drop both; `.dropdown:is(:popover-open, .\:popover-open)` for polyfill.
  - Without anchor positioning (`CSS.supports('position-area: bottom')` false) `inset:auto` puts popover top-left of viewport; set `top/left` from trigger `getBoundingClientRect()` in `beforetoggle`.
  - Popover polyfill rules as in content-first-noise-reduction (feature detect `Object.hasOwn(HTMLElement.prototype,"popover")`, no IDL `popover` before load, hide pre-load via `@supports not selector(:popover-open)`).
  - Scroller with no focusable items: add `role="region" aria-label="..." tabindex="0"`; if items focusable, tabbing already scrolls them in.
  - Menus and hovercards have dedicated guides (`menu`, `hovercard`); exit transitions need `animate-to-from-top-layer`.
- Detect: (DOM) interactive element computed style identical in `:hover`/`:active`/`:focus-visible` vs default (compare via forced state or CSS inspection); `outline-style:none` without replacement; hover-only reveal: elements with `opacity:0|visibility:hidden` toggled by `:hover` with no `:focus-within`/`(hover:none)` rule; `transform-origin` center on anchored popover; scrollers with `overflow-x:auto` lacking `scroll-snap-type`. (source) `mouseenter|mouseover` handlers opening menus without click/keydown, `touchstart|touchmove` listeners for carousels, `outline:\s*(none|0)`. (screenshot) menus appear without motion. (manual) keyboard and touch walk.
- Tag: [MUST] for keyboard reachability, hover-only menus/reveals, focus ring contrast (WCAG 2.1.1, 1.4.13, 1.4.11 cited); [SHOULD] state feedback, trigger-origin motion, native snap scrollers; [CONSIDER] motion blur, springy easing.
- Pass: 4, 6, 8.
- Related: content-first-noise-reduction (popover polyfill), accessibility (focus), form-factor-adaptation; points at `menu`, `hovercard`, `motion`, `declarative-dialog-popover-control`, `viewport-aware-dropdowns`, `physics-based-easing`, `carousel`, `carousel-snap-highlights`, `swipe-to-reveal`, `navigation-drawer`, `interest-triggered-tooltips`, `interest-triggered-action-previews`, `animate-to-from-top-layer`.

