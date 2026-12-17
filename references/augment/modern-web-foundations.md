# Modern web platform: HTML, CSS, JS, forms, accessibility and visual design

<!-- contents -->
Contents: HTML platform: semantics, overlays, disclosure and media · Web components · CSS architecture: cascade, selectors, tokens and queries · CSS layout, sizing and motion properties · JavaScript platform builtins and Temporal · Forms: structure, autofill, validation and input handling · Form controls: styling and custom pickers · Accessibility: structure, names, focus, announcements and text scale · Visual design: color, theming and scrollbars · Visual design: typography and text layout · Visual design: effects, masks and canvas · Where loupe overrides these guides
<!-- /contents -->

Covers: platform-native HTML, CSS, JavaScript, form, accessibility and visual-design practice from 77 Modern Web Guidance guides, as checks that replace legacy patterns and scripts.
Loaded by: pass 2 structure, pass 3 visual, pass 4 interaction and motion, pass 5 content, pass 6 accessibility, pass 7 platform fit (pass 1 slop scan and 8 distinctiveness read the visual-design topics; pass 9 red team reads the "delete this script" checks)
Snapshot: 2026-11-30 (Modern Web Guidance skill version 2026_11_16-268fb9ea)
Source: Modern Web Guidance, https://github.com/GoogleChrome/modern-web-guidance, copyright Google, CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/); parts derived from MDN Web Docs, W3C, WHATWG and IETF material. Summarised and modified by loupe; the source guides hold the authoritative text and code.
Tags: [MUST] only where breaking the rule is a WCAG A/AA failure or a security hole the guide states; [SHOULD] the guide's preferred or required modern practice; [CONSIDER] optional or progressive enhancement; [Taste] never used here. In reports a check labelled "Apple silent" shows Research, except WCAG-backed ones, which show Web. Test tags: (DOM) rendered DOM or computed style, (source) grep-able in source, (screenshot), (manual). A legacy pattern that works and breaks no rule is Minor at most; MWG alone never makes a Blocker.

Rule for every entry whose Baseline is not "widely": the defect is the feature present without its fallback; the absence of the feature is never a finding. Where an entry says "adds to Web", the rule itself lives in references/web-mapping.md and only the MWG addition is kept here.

## HTML platform: semantics, overlays, disclosure and media

### html
Pass: 2, 4, 6, 7, 9 · Baseline: widely (guide states none per rule; `closedby`, `details::details-content` and `<search>` carry no status in the guide, so do not assume widely) · Guide: html/html
Legacy: div/span buttons and headings, skipped heading levels, `role="search"` divs, `title` tooltips, positive `tabindex`, inline `onclick`, `autocomplete="off"` on personal fields, `loading="lazy"` on hero images, images without `width`/`height`, hand-built modal or accordion, `display:none` menus.
Modern: native elements for semantics, overlays, disclosure and focus; each rule below stands alone.
- [MUST] WCAG 1.4.4: `<meta name="viewport" content="width=device-width, initial-scale=1.0">` present; never `user-scalable=no` or `maximum-scale=1`. (source) `user-scalable=no|maximum-scale=1`. — adds to Web: see references/web-mapping.md Text
- [SHOULD] `<!DOCTYPE html>`; `lang` on `<html>` and on foreign-language elements. (DOM) `html:not([lang])`. — Apple silent
- [SHOULD] One `<h1>` per view (a modal dialog may have its own), no skipped heading levels. (DOM) heading-level jumps. — Apple silent
- [SHOULD] Landmarks `<header> <nav> <main> <aside> <footer>`, at most one `banner`, `main`, `contentinfo`; `<search>` replaces `role="search"`. (DOM) multiple `main`. — Apple silent
- [SHOULD] `<button>` for actions (`type="button"` inside forms), `<a>` strictly for navigation; role matches behavior. (DOM) `div[onclick]`, `[role=button]:not(button)`. — Apple silent
- [MUST] WCAG 4.1.2: Every interactive element has an accessible name; decorative `<svg>` gets `aria-hidden="true"`, decorative `<img>` `alt=""`; informative SVG (logo, chart, icon button) is named, complex visuals get a text alternative. (DOM) — Apple silent
- [MUST] WCAG 4.1.2: No `aria-hidden="true"` or `role="presentation"` on a focusable element or its ancestor. (DOM) — Apple silent
- [SHOULD] No redundant boolean values (`disabled`, not `disabled="disabled"`); no ARIA role on a div where a native element exists. (source) — Apple silent
- [SHOULD] `<blockquote cite>`; `<figure>` + `<figcaption>` (first or last child) only for self-contained referenced units, not every image; `<cite>` is a work title, not an author; `<pre><code>` for blocks, never bare `<pre>`. (source) — Apple silent
- [SHOULD] A scrollable `<pre>` needs `tabindex="0"`, `role="region"` and a name via `aria-labelledby` or `aria-label`. (DOM) — Apple silent
- [SHOULD] `fetchpriority="high"` on the LCP element; for a CSS-background LCP image `<link rel="preload" as="image">` plus `fetchpriority="high"`; demote with `fetchpriority="low"`; do not overuse. (source) — Apple silent
- [SHOULD] `loading="lazy"` on off-screen images and iframes, never above the fold; `width` and `height` on every `<img>` (CLS); `srcset`/`sizes`; `<picture>` with fallback `<img>`. (DOM) `img[loading=lazy]` in first viewport, `img:not([width]):not([height])`. — Apple silent
- [SHOULD] Modal = `<dialog>` + `showModal()` (focus trap, backdrop, Esc); `closedby="any"` for backdrop light-dismiss; `<form method="dialog">` closes it and sets `returnValue`, read in the `close` event; a visible close control is required for voice control. A `<dialog>` is not modal without `showModal()`. (source) — Apple silent
- [SHOULD] Non-modal UI uses `popover` + `popovertarget`; never call `showModal()` on a popover element (`<dialog popover="auto">` is valid, use `show()` only for non-modal). Dialog for interruptions needing action, popover for transient info, details for inline expansion. (source) — Apple silent
- [SHOULD] `<details>`/`<summary>` with `<summary>` first child; exclusive accordion = same `name` on each `<details>` inside a `<section>` with a label; style with `details[open]`, `details::details-content`. (source) — Apple silent
- [SHOULD] No links or buttons inside `<summary>`; do not hide the marker (`list-style: none`) without another directional cue; no text alternative on state-indicator icons; a navigable heading uses `<h2><button aria-expanded aria-controls>`, not a heading in `<summary>`. (DOM) — Apple silent
- [SHOULD] `inert` for hidden sections and the background of a custom modal, paired with CSS dimming (`[inert]` alone does not dim). (DOM) — Apple silent
- [MUST] WCAG 2.4.3: Natural DOM order for tabbing; `tabindex` only 0 or -1; no `order`/`flex-flow: row-reverse` that desyncs visual and DOM order; focused element not obscured; do not use `focus({preventScroll:true})` unchecked. (DOM) `[tabindex]:not([tabindex="0"]):not([tabindex="-1"])`. — Apple silent
- [SHOULD] Move focus to the start of content injected by a user action (not for live-region updates); preserve or return focus when the focused element is removed. (manual) — Apple silent
- [SHOULD] `form="id"` attaches outside inputs; `<datalist>` + `list` only for light suggestions (unstylable, screen reader quirks); specific `autocomplete` tokens (`name`, `given-name`, `family-name`, `email`, `street-address`, `cc-number`, `address-level2`); `current-password` vs `new-password`; align `type`, `inputmode`, `autocomplete`. (DOM) — Apple silent
- [SHOULD] No `autocomplete="off"` on credential, address, payment or contact fields (browsers ignore it). (DOM) `input[autocomplete=off]`. — Apple silent
- [MUST] No autoplay audio without a stop, pause or volume control (1.4.2). Background video: `muted`, no `controls`, `role="none"` or `aria-hidden="true"`, yet still give users a playback control (see overrides). `<video>` otherwise gets `width`/`height`, `poster`, `<track kind="captions">`, native `controls`. (manual) — Apple silent
- [SHOULD] State goes to CSS via custom properties on the `style` attribute; no inline styles for static design; no inline event handlers; never convey state by color alone. (source) `onclick=`. — Apple silent
- [SHOULD] No `title` attribute for tooltips (keyboard inaccessible). (DOM) `[title]` on non-form controls. — Apple silent
- [SHOULD] `<ul>`/`<ol>`/`<dl>` for list content; do not change a native element's semantics with ARIA unless critical; `<blockquote>` only for quotations, never visual indent. (DOM) — Apple silent
Gotchas: background video without `controls` is non-focusable, which is fine only because a separate control exists.

## Web components

### web-components
Pass: 2, 6, 7 · Baseline: n/a (orientation; custom elements, shadow DOM and templates are widely in the sibling guides) · Guide: html/web-components
Legacy: custom `<my-button>` reimplementing focus, activation and ARIA; custom elements for what a styled `<button>`/`<details>` does; a parallel component system inside a React/Vue/Svelte app; customized built-ins (`is="..."`).
Modern: build a custom element only for encapsulated state, a scriptable API, or behavior no native element expresses (a like toggle qualifies; a button that only changes color does not). Wrap the real `<button>`; do not re-implement it.
- [SHOULD] Decision order: the existing framework component model first; static markup then plain HTML/CSS or server partials; SSG islands make only the interactive part an element; push a built-in element further before replacing it. (manual) — Apple silent
- [SHOULD] Kebab-case tag with a hyphen; `super()` first; semantic elements inside shadow templates (a slot does not change the role of projected content); `mode: 'open'` (closed hides `shadowRoot` from scripts, tests and accessibility checkers). (source) `mode:\s*['"]closed`. — Apple silent
- [MUST] WCAG 4.1.2: An ARIA `id` reference never crosses a shadow boundary (see accessible-web-components). (source) — Apple silent
- [SHOULD] No customized built-ins (`extends HTMLButtonElement`, `is="..."`): Safari has permanently declined to ship them, so presence is the defect. (source) — Apple silent
- [SHOULD] A hyphenated element with `role=button` and `tabindex` but no inner `<button>` reimplements a native control. (DOM) — Apple silent
Gotchas: closed shadow roots break audit tooling, not a WCAG rule.

### custom-elements
Pass: 2, 4, 6 · Baseline: widely for define/lifecycle (status line not in this guide); `connectedMoveCallback`/`Node.moveBefore()` newer, status not stated (present without a guard is the defect; absence is not) · Guide: html/custom-elements
Legacy: `role`/`aria-*` hard-coded on the host; hide-until-defined with `opacity:0` or `display:none` that never recovers; whole-`body` FOUC guard; `innerHTML` re-render of the shadow tree; attributes reflected only for styling; shadowed globals.
Modern: `customElements.define('kebab-name', Class)`; attributes and properties in sync (strings in attributes, coerced); `ElementInternals.states` + `:state(name)` for runtime style-only state; meaning to assistive tech via `ElementInternals` ARIA.
- [SHOULD] Setup is idempotent: `connectedCallback` runs on every insertion; tear down in `disconnectedCallback` but allow re-insert; define `connectedMoveCallback` when setup is expensive. (source) — Apple silent
- [SHOULD] `super()` first; the DOM may be incomplete in the constructor and even in `connectedCallback`: use `slotchange` and `attributeChangedCallback`; elements may exist before `define()` already carrying attributes and children. (source) — Apple silent
- [SHOULD] `observedAttributes` and hooks are snapshotted at `define()`; adding later is silently ignored; observe only attributes that need a reaction. (source) — Apple silent
- [SHOULD] FOUC guard `my-el:not(:defined){visibility:hidden; opacity:0; animation: defined-fallback 0.2s 2s forwards}` must fail open (reveal after about 2s); `opacity:0` alone leaves focusables in the tab order (2.4.7); scope to specific elements or `:has(:not(:defined))`, not `body`. (source) `:not(:defined)\s*\{[^}]*(opacity|display)` with no timeout. — Apple silent
- [SHOULD] Reflection guards `oldVal !== newVal` against loops; a boolean attribute is present or absent, never `"false"`. (source) — Apple silent
- [MUST] Accessible state updates on every path (upgrade, attribute, setter, interaction), else shown and announced state diverge (4.1.2); update only changed nodes, because replacing a focused node moves focus to `<body>` (2.4.3). (manual) — Apple silent
- [MUST] Custom states are invisible to assistive tech: also set ARIA via `internals` (e.g. `ariaBusy`), show state in text not color alone (1.4.1), announce outcomes as status messages (4.1.3). (manual) — Apple silent
- [SHOULD] Do not shadow global attributes (`style class id slot part title lang dir`, `role`, `ariaLabel`) with class fields; `disabled` is not global on non-form elements (ignore activation and set `internals.ariaDisabled`); if `:host` sets `display`, add `:host([hidden]){display:none}`. (source) `get role()`, `:host {display:` with no `[hidden]` rule. — Apple silent
- [SHOULD] Custom state is runtime-only (lost on reload, re-create, SSR); use an attribute when markup must set it. A custom element has no role or keyboard behavior; decorative content gets `aria-hidden="true"`. (manual) — Apple silent
Gotchas: `#private` fields are not inherited; names are `#private`, symbol keys, lowerCamelCase props, kebab-case tags; the FOUC guard costs up to about 2s of blank content on slow script load.

### accessible-web-components
Pass: 2, 6 · Baseline: ARIA attribute reflection widely (since 2023-10-24); `ariaLabelledByElements` newly (since 2025-04-04, Chrome/Edge 135, Firefox 136, Safari 16.4) · Guide: html/accessible-web-components
Legacy: `aria-labelledby` pointing into or out of a shadow root; `role`/`aria-*` as host attributes; div-based custom controls; `delegatesFocus` combined with host role/state; roving focus without explicit targets.
Modern: semantic markup inside the template first; fill gaps with `attachInternals()` (`internals.role`, `internals.ariaChecked`); cross shadow boundaries with reflected element properties (`ariaLabelledByElements`, `ariaDescribedByElements`).
- [MUST] An `id` in `aria-labelledby`/`aria-describedby` resolves only inside the referencing element's own tree; cross-tree references are silently ignored and lose the name or relationship (4.1.2, 1.3.1). (source) `aria-labelledby=` on or inside hyphenated elements with `attachShadow`. — Apple silent
- [SHOULD] Element-reference properties resolve outward only (shadow to light or ancestor tree, including slotted content), never inward; a host cannot be labeled by its own shadow content. Reference Target is not yet broadly available; keep label and target in one tree or use `aria-label` text. (source) — Apple silent
- [SHOULD] A host that is the interactive control (e.g. switch) sets `tabIndex = 0` in `connectedCallback` if absent, never in the constructor (throws on `createElement`); static hosts (callout, card) get no `tabindex`. (source) — Apple silent
- [SHOULD] `delegatesFocus: true` when wrapping an inner focusable control or on a form-associated element; do not combine with a host role/state or focus skips the host's state; judge case by case (see shadow-dom). (source) — Apple silent
- [SHOULD] Roving focus or a newly revealed region: target `tabindex="-1"` plus `.focus()`. Internals semantics are defaults a light-DOM attribute can override; fallback where unavailable is `setAttribute('role', ...)`. (source) `setAttribute('role'`. — Apple silent
Gotchas: an empty-looking host may carry semantics via `ElementInternals`; check the accessibility tree before flagging.

### form-associated-custom-elements
Pass: 2, 5, 6 · Baseline: widely (since 2023-03-27; Chrome 77, Edge 79, Firefox 98, Safari 16.4) · Guide: html/form-associated-custom-elements
Legacy: a custom control that mirrors its value into a hidden `<input>` to submit.
Modern: `static formAssociated = true`; `attachInternals()`; `internals.setFormValue(v)` (or a `FormData` for multi-value); `internals.setValidity(flags, message, anchor)`; implement `formResetCallback`, `formDisabledCallback(disabled)`, `formStateRestoreCallback(state)`.
- [SHOULD] `formAssociated = true` is required; without it the form APIs are unavailable. (source) a custom control without it. — Apple silent
- [SHOULD] `setValidity({})` clears; the anchor element receives focus on report; validate in `connectedCallback` once attributes are present. (source) — Apple silent
- [SHOULD] In `formDisabledCallback` disable internal controls; never set `disabled` on the host (it sticks after a `<fieldset disabled>` toggles; the host already matches `:disabled`). (source) — Apple silent
- [SHOULD] Dispatch built-in `input` (per user change, `InputEvent`) and `change` (on commit, `Event`), not custom events. `:user-valid`/`:user-invalid` are not consistently wired for form-associated elements; verify before relying. (manual) — Apple silent
- [MUST] Set a role (e.g. `internals.role = 'group'`) and state when the element handles interaction or groups controls; do not set an accessible name through `ElementInternals` unless the element has its own visible label, since it overrides an external `<label for>` (4.1.2, 3.3.2). (DOM) — Apple silent
- [SHOULD] Hidden-`<input>` mirroring is the defect, except as the fallback where `'attachInternals' in HTMLElement.prototype && 'setFormValue' in ElementInternals.prototype` is false (visually hidden native input synced to the value). (source) `<input type="hidden"` filled by a custom element's script. — Apple silent
Gotchas: the guide's example uses `delegatesFocus: true` and `shadowRoot.querySelector('[tabindex]')` as the anchor.

### shadow-dom
Pass: 2, 3 · Baseline: widely (guide gives no status line; `adoptedStyleSheets` limits noted) · Guide: html/shadow-dom
Legacy: re-parsing `innerHTML` templates per instance; a duplicated `<style>` per instance; deep nested shadow roots and div soup; `closed` mode.
Modern: `this.attachShadow({mode:'open', delegatesFocus:true})`; one module-scope `<template>`, `template.content.cloneNode(true)` per instance; share a constructed `CSSStyleSheet` via `adoptedStyleSheets`.
- [SHOULD] Deep-clone the template content so each instance owns its nodes. (source) — Apple silent
- [SHOULD] Slots: whitespace text nodes are assigned to the default slot, so it is rarely empty; `::slotted(*:first-child)` matches the first DOM child, not the first in that slot; `slotchange` (including initial assignment) is the reliable signal that light children arrived after upgrade. (source) — Apple silent
- [CONSIDER] Stylesheet choice: `<style>` in template (encapsulated, works without JS, duplicated); `<link>` (cacheable, FOUC risk); `adoptedStyleSheets` (fastest at scale, needs JS, no `@import` in constructed sheets). (source) — Apple silent
- [SHOULD] Flat, semantic markup: deep nesting and many shadow roots add style-resolution and layout cost. (DOM) — Apple silent
- [SHOULD] `delegatesFocus` forwards host focus to the first focusable child and routes `:focus` to the host. (source) — Apple silent
- [SHOULD] `mode: 'open'` so audit tools reach the tree. (source) `mode:\s*['"]closed`. — Apple silent

### prerendering-custom-elements
Pass: 3, 7 · Baseline: widely (Declarative Shadow DOM, since 2024-02-20; Chrome 111, Firefox 123, Safari 16.4) · Guide: html/prerendering-custom-elements
Legacy: components rendered only after JS (FOUC, empty tags until upgrade); client re-render that discards server markup on upgrade.
Modern: SSR the shadow tree with `<template shadowrootmode="open">` as the first child of the host; on upgrade reuse `this.shadowRoot` if present, else `attachShadow`; hydrate in place, do not re-render.
- [SHOULD] Constructor never creates a second root: `if (!this.shadowRoot) { attachShadow(...); append(template...) }`. (source) unconditional `attachShadow`. — Apple silent
- [SHOULD] Attach listeners once against existing markup, not unguarded in `connectedCallback` (it re-runs on move). (source) — Apple silent
- [SHOULD] Component CSS goes inside the `<template shadowrootmode>` (`<style>` or `<link>`), not a script-loaded sheet; page-level `:not(:defined)` guards live in the light-DOM stylesheet (`:host` does not apply from outside) and only cover client-rendered instances that missed SSR. (source) — Apple silent
- [SHOULD] Use `open`, not `closed`; serialize with `getHTML({serializableShadowRoots:true})` and `serializable: true`. (source) — Apple silent
- [CONSIDER] Engines without `shadowrootmode` leave the template inert: detect `Object.hasOwn(HTMLTemplateElement.prototype, 'shadowRootMode')` and attach imperatively from the same markup. (source) — Apple silent
- [SHOULD] `:not(:defined)` elements visible and empty at first paint with no JS are the symptom. (screenshot) — Apple silent

### styling-web-components
Pass: 2, 3 · Baseline: Shadow parts widely (2020-07-28), cascade layers widely (2022-03-14), container queries widely (2023-02-14); `:host-context()` limited (Chrome/Edge only); `:state()` status not stated in guide · Guide: html/styling-web-components
Legacy: `:host-context([theme=dark])`; consumers using `!important` or deep selectors to reach inside; reflected `data-*` attributes for internal style state; a wrapped `<button>` rendering in system font; viewport media queries inside components.
Modern: theme through inherited custom properties; expose a few high-level `part="..."` hooks, re-exported with `exportparts="inner: outer"`; state via `:host(:state(x))` and `tag:state(x)`; `@container` for component responsiveness.
- [SHOULD] No `:host-context()`: Firefox and Safari have declined, so presence is the defect. (source) `:host-context`. — Apple silent
- [SHOULD] Do not seed a public custom property on `:host` (only host-targeting rules could override it); use `var(--x, fallback)`, or a private alias `--_card-bg: var(--card-bg, white)` on `:host`. (source) — Apple silent
- [SHOULD] `::slotted()` matches only top-level assigned nodes and loses to any light-DOM rule; reserve `!important` for structural fixes. (source) `::slotted(...) !important`. — Apple silent
- [CONSIDER] Expose few, high-level parts, not every `<div>`; custom properties for constrained design-system values, parts for unrestricted styling. (DOM) high `[part]` count. — Apple silent
- [SHOULD] Wrapped native controls need `font: inherit` (usually `color: inherit`) inside the shadow tree; `:host` styles do not reach the inner element. `display: contents` plus `all: inherit` is a tradeoff: `all: inherit` wipes UA defaults, and `getBoundingClientRect()`/`getClientRects()` return zero so anchor positioning breaks. (DOM) inner `button` font differs from page. — Apple silent
- [SHOULD] `@layer` inside a shadow root is scoped to it; same-named page layers are independent. Container queries need `:host {display:block; container-type:inline-size}` (size containment does not apply to `inline` or `contents`). (source) — Apple silent
- [CONSIDER] Custom states are read-only to the outside (consumers cannot forge them); do not sync `data-state`/`data-loading` from JS purely for CSS. (source) — Apple silent
Gotchas: a disabled host styled only by `pointer-events: none` still activates by keyboard; implement `ariaDisabled` and ignore activation (see custom-elements); do not assume a `display: contents` host keeps the inner control's role in every browser.

## CSS architecture: cascade, selectors, tokens and queries

### css
Pass: 1, 2, 3, 8 · Baseline: mixed (few figures stated; `corner-shape: squircle`, `@scope`, `@layer` and nesting carry no data in the guide) · Guide: css/css
Legacy: BEM names used to manage specificity; global `*` resets; `!important` fights; physical `margin-left` and the like; hard-coded colours and sizes inline; duplicated fallback rules; JS toggling for parent or state styling; hand-written dark selectors; separate `:last-child` override rules; hover-on-disabled order bugs.
Modern: platform cascade tools instead of naming and override discipline. Most items are maintainability, not accessibility; none is a Blocker.
- [SHOULD] Remove knowledge duplication with `currentColor`, `inherit`, `em`, `cqi`/`cqb` instead of repeated values or new variables. (source) — Apple silent
- [SHOULD] Logical properties (`margin-inline-start`); ask "would this flip in RTL?" and keep physical properties where it should not. (source) `margin-left|padding-right|text-align:\s*left|left:` in components that should flip. — Apple silent
- [SHOULD] `@layer` with the order declared upfront (`@layer reset, base, theme, components, utilities;`) instead of BEM; `:where()` inside layers so selectors compete only on meaningful signals. (DOM) no `CSSLayerBlockRule`/`CSSLayerStatementRule` in the stylesheet. — Apple silent
- [SHOULD] `inherit`/`initial`/`unset`/`revert` instead of repeating values (`transition: inherit`); `revert-layer` for unavoidable overrides when the fallback value is also layered. (source) — Apple silent
- [SHOULD] `:has()` instead of JS parent classes; `:nth-child(1 of [open])` for the first matching item; `:is()`/`:where()` forgiving parsing instead of duplicated fallback rules (`[popover]:where(:popover-open, .\:popover-open)`). (source) — Apple silent
- [SHOULD] `:not()` to exclude irrelevant states (`li:not(:last-child)`, `button:hover:not(:disabled)`) instead of override rules. (source) `:last-child\s*\{[^}]*(border|margin)[^}]*(none|0)`, `:hover` without `:not(:disabled)`. — Apple silent
- [CONSIDER] `@scope (.card) to (.content)` to exclude deeply nested subtrees and for proximity-based theming (`.dark .invert` vs `.light .invert` resolve wrongly when nested). (source) `.dark .x` plus `.light .x` pairs. — Apple silent
- [CONSIDER] Native nesting where it helps readability; `corner-shape: squircle` and elliptical `border-radius: 10px / 20px` as progressive enhancement. (source) — Apple silent
- [SHOULD] Custom properties on `:root`; no inlined non-trivial values (`#f06`, `.3em`; `transparent` and `0` are fine); tiers literal, semantic, general UI, component, fewer tiers for smaller scopes, following existing naming. (source) repeated hex or px literals instead of `var(--...)`. — Apple silent
- [SHOULD] No global `*` resets: they cannot be overridden by web components or lower layers without `!important`; reset specific element types or conditions instead. (source) `\*\s*\{[^}]*(margin|padding)`. — Apple silent
- [CONSIDER] Specialization overrides (`button.primary`) are legitimate; "avoid BEM" is a style opinion, not a platform rule; count `!important` as a signal, not a verdict. (source) — Apple silent
Gotchas: do not nest `:has()` or put pseudo-elements inside it or inside `:is()`/`:where()`; `.card :not(.content *)` breaks for nested cards; reordering plain hover and disabled rules changes the outcome; hand-offs for focus rings and touch targets go to the accessibility entries, theming to dark-mode, color and browser-ui-theming.

### child-state-based-styling
Pass: 2, 4 · Baseline: widely (`:has()`, since 2023-12-19) · Guide: css/child-state-based-styling
Legacy: JS toggling `.is-active`/`.has-error`/`.is-checked` on a parent from a child's `change`/`focus`/`input` event.
Modern: `.container:has(.child:checked | :focus | :invalid | :focus-within)` redefining CSS variables for the alternate state; `:not(:has(...))` for the negative.
- [SHOULD] Parent state comes from `:has()` on the container, not a script-toggled class. (source) `classList.toggle\('(is-|has-)` on `closest(...)`/`parentElement` in input handlers. — Apple silent
- [SHOULD] Scope to the component (`.theme-card:has(...)`); no `body:has(...)` for local effects (broad `:has()` costs layout recalculation). (source) — Apple silent
- [SHOULD] Critical state gets `@supports not selector(:has(*))` with a class fallback plus a small script gated on `!CSS.supports('selector(:has(*))')`; decorative effects need none. A missing fallback is Minor at most, since `:has()` is widely available. (source) — Apple silent

### content-based-styling
Pass: 2, 3 · Baseline: widely (`:has()`, since 2023-12-19) · Guide: css/content-based-styling
Legacy: modifier classes (`.card--has-image`, `.card--text-only`) injected by templates or JS to change a layout by which children exist.
Modern: `.card:has(img) { flex-direction: row }` with a default for the other case; `.card:not(:has(img))` for absence.
- [SHOULD] Presence-driven layout uses `:has()`, scoped to the component, not `body:has(img)`. (source) `card--has-`, `has-image`, `with-thumb`; `querySelector('img')` then `classList.add`. — Apple silent
- [SHOULD] Critical layouts: `@supports not selector(:has(*))` with a `.has-image` class, best injected by SSR or the template because presence is known at render time; otherwise a small script gated on `!CSS.supports('selector(:has(*))')` after load and dynamic injection. Decorative variants need no fallback. (source) — Apple silent

### style-parent-with-has
Pass: 4, 6 · Baseline: widely (`:user-valid`/`:user-invalid`, 2023-11-02; `:has()` widely) · Guide: css/style-parent-with-has
Legacy: JS adding `.has-error` to a fieldset or card; `:invalid` styling an untouched required field red on load.
Modern: `.card-section:has(:user-invalid) { border-left-color: ...; background: ... }`; `:user-invalid` only matches after user interaction or a submit attempt. Parent styling is emphasis only.
- [MUST] Each field keeps its own visible error text; the parent tint never replaces it (colour alone fails 1.4.1 and 3.3.1). Generated icon with alt text: `content: "⚠️" / "Error"`. (DOM) — Apple silent
- [SHOULD] Start fields at `aria-invalid="false"`, not unset; set `true` and the error id in `aria-describedby` (via `data-error="<id>"`) only while `:user-invalid` matches: hidden text referenced by `aria-describedby` is still announced. Firefox/Safari expose empty `required` as invalid from load; Chromium does not after interaction unless `aria-invalid="true"`. Full pattern: accessible-error-announcement. (DOM) — Apple silent
- [SHOULD] One polite page-level live region written about 500 ms later; never one live region per error; after a failed submit move focus to the first invalid field. (manual) — Apple silent
- [SHOULD] Listen with capture for `invalid` (does not bubble) and `blur`; checkbox/radio go `:user-invalid` on `change` without blur; `reset` clears state after the event, so resync in `setTimeout`; leave a server-set `aria-invalid="true"` alone (the `flagged` WeakSet). (source) — Apple silent
- [SHOULD] `.visually-hidden:where(:not(:focus-within, :active))` with `!important` on every declaration (`clip-path: inset(50%)`, 1px box, `white-space: nowrap`). (source) — Apple silent
- [CONSIDER] Fallback for `:user-invalid` without `:has()`: JS toggles `.has-error-fallback`, checking `:is(:user-invalid, .user-invalid-fallback)`; `UserInvalidFallback` uses a WeakMap for dirty state, gated by `CSS.supports('selector(:user-invalid)')`. Scope `:has()` to `.field-group` or the card, not `body`. (source) — Apple silent
- [SHOULD] No raw `:invalid` styling; no `classList.add('error')` toggles. (source) `:invalid` without `:user-invalid`. — Apple silent

### design-token-reactivity
Pass: 2, 3 · Baseline: newly (container style queries, 2026-05-19; Chrome 111, Safari 18, Firefox 151) · Guide: css/design-token-reactivity
Legacy: higher-order tokens (density, theme, surface) encoded as class or attribute selector patterns or as JS framework props and context.
Modern: set a custom property on an ancestor (`.bugs { --density: compact }`), then `@container style(--density: compact) { .card { padding: 8px } }`; the property need not be registered.
- [CONSIDER] Style queries need no `container-type` or `container-name` (a name can target a specific container); a container cannot be styled by the query that targets it, only descendants match. (source) — Apple silent
- [CONSIDER] Not for core features (guide: not recommended, no cheap fallback); a density toggle is a non-core example where no fallback is fine. Present in core layout without a fallback is the defect; absence is not. (source) — Apple silent
- [CONSIDER] Selector fallback: `data-density="..."` plus `:where([data-density=compact]) .card { padding: var(--card-padding-compact) }`, then the style-query rules after it (same specificity, later wins). Limit: nested containers cannot override each other. (source) `[data-density]`, `.theme-*`, `.compact` parent-class patterns. — Apple silent
- [CONSIDER] CSS feature check: `--style-queries-supported: check` on `:root`, gate with `@container style(--style-queries-supported)`; JS check sets `--x: yes` inside a style query on `body` and reads `getComputedStyle(document.body).getPropertyValue('--x')`, never `CSSContainerRule`. (source) — Apple silent

### usage-aware-component-variations
Pass: 2 · Baseline: newly (container style queries, 2026-05-19) · Guide: css/usage-aware-component-variations
Legacy: `.featured .button`, `.toolbar .badge` descendant selectors coupling the context producer to every reacting component; context via framework props or modifier classes.
Modern: a container sets a semantic flag (`.featured { --surface: featured }`); components react with `@container style(--surface: featured) { .button { ... } .badge { display:block } }`.
- [CONSIDER] No `container-type` for style queries; a query cannot match the element that sets the property, only descendants. (source) — Apple silent
- [CONSIDER] Use it for behaviour (what to render or which variant); `design-token-reactivity` for token shifts; size queries for space-driven changes. (source) — Apple silent
- [CONSIDER] Keep plain descendant selectors for fixed one-off relationships; style queries pay off when both sides evolve independently and they cross shadow DOM, descendant selectors do not. (source) repeated `.featured .x`, `.dark .x`, `.hero .x` families. — Apple silent
- [CONSIDER] Fallback: `:where(.featured) .button {...}` first, the style-query block after (ties, later wins); it still couples to the class name, so remove it once support is wide. (source) — Apple silent

### selector-atrule-combinations
Pass: 2, 3 · Baseline: newly (style queries, 2026-05-19) · Guide: css/selector-atrule-combinations
Legacy: duplicated rule blocks combining a selector with a media query, e.g. `@media (prefers-color-scheme: dark) { :root:not(.light) {...} }` plus a copy under `:root.dark`.
Modern: compute the combined condition once onto a custom property on `:root` (`--color-scheme: light`, then `dark` via `@media` or `:has(> head > meta[name=color-scheme][content=dark])`), then branch with `@container style(--color-scheme: dark)` / `@container not style(...)`.
- [CONSIDER] The custom property must be set on an ancestor of every rule that needs matching; a style query cannot restyle the element that sets it (`:root` itself). (source) — Apple silent
- [CONSIDER] Utility classes such as `.if-dark { display:none !important }` must be gated by `not style(...)`, because their shown `display` is unknown and they must beat component styles. (source) — Apple silent
- [CONSIDER] Critical branching does not use style queries; duplicating the rules the naive way is correct there. Non-critical: base styles outside `@container`, style queries only as overrides. A duplicated `prefers-color-scheme: dark` and `.dark` block pair is Minor at most. (source) — Apple silent

### atrule-support-conditionals
Pass: 2 · Baseline: limited (`@supports at-rule()`: Chrome/Edge 148, Firefox 157, no Safari) · Guide: css/atrule-support-conditionals
Legacy: JS-only feature detection for CSS at-rules; `@supports at-rule(@x){ @x {...} }` wrappers guarding nothing; `@supports (container-type: style)` used to detect style queries.
Modern: `@supports at-rule(@property) {...}` (also nestable in a rule) gates declarations that depend on an at-rule; elsewhere probe a property, value or selector, e.g. `@supports (color: --foo())` for `@function`, `@supports (container-type: scroll-state | size | anchored)`.
- [SHOULD] Do not wrap an at-rule only to guard itself; CSS already ignores unknown at-rules. (source) `@supports\s+at-rule\(` wrapping the same at-rule. — Apple silent
- [SHOULD] `at-rule()` matches by name only (`@supports at-rule(@container style(--a:1))` does not work); no `container-type` value exists for style queries, so `@supports (container-type: style)` detects nothing: use `@container style(--a: 1) or (not (style(--a: 1))) {...}`. (source) `@supports \(container-type:\s*style\)`. — Apple silent
- [CONSIDER] Use `@supports at-rule()` only for at-rules whose support is narrower than `at-rule()` itself (detect `at-rule()` with `at-rule(@media)`); present without a fallback is the defect, absence is not. (source) — Apple silent
- [CONSIDER] `@property` trick: register `syntax: "*"; inherits: false` whose value is a space and use `var(--x, fallback)`; it fails for declarations on the root element. Never `CSS.registerProperty` for this. JS last resort: `globalThis.CSSFunctionRule` or a probe in `new CSSStyleSheet().replaceSync()`; add a root class and branch in CSS, never apply styles from JS. Container queries parse with an unknown prelude, so the CSSOM cannot report support. (source) — Apple silent

### reduce-style-repetition
Pass: 2 · Baseline: limited (`@function`: Chrome/Edge 139 only) · Guide: css/reduce-style-repetition
Legacy: the same gradient, clamp or layout formula pasted across rules; Sass-only functions for runtime values.
Modern: `@function --name(--param <type>, --other: default) returns <type> { result: ... }`, called as `background: --fancy-gradient(#ed73d7, #5d87e9)`.
- [CONSIDER] Names and params start with `--`, defaults use `:`, types are `<color>`, `<length>`, `type(<number> | <percentage>)`. (source) — Apple silent
- [CONSIDER] The last matching `result` wins; there is no early return: default `result` first, then `@media`/`@container` overrides inside. (source) — Apple silent
- [CONSIDER] Unsupported browsers make the value invalid: declare a plain fallback on the line before (`background: #5d87e9; background: --fancy-gradient(...)`). Absence of `@function` is never a finding; an `@function` call with no fallback line is. (source) — Apple silent
- [CONSIDER] A function with no runtime input belongs in a precompiler (Sass); do not over-engineer simple property-value pairs. The same gradient or `clamp()` formula pasted across several rules is the repetition signal. (source) — Apple silent

## CSS layout, sizing and motion properties

### css-layout
Pass: 2, 3, 4, 7 · Baseline: mixed (per feature: popover newly 2025-01-27; `scrollbar-gutter` newly 2024-12-11; subgrid, `<dialog>`, container size queries, dynamic viewport units widely; `flex-wrap: balance` Chrome/Edge 150 only; anchor positioning Chrome/Edge 157, Safari 27, no Firefox per the guide's figures; grid lanes/`masonry` Safari 27.2 only; unprefixed `line-clamp` none yet) · Guide: css/css-layout
Legacy: fixed `width`/`height`; floats or `inline-block` grids; margin spacing in flex rows; `vh`/`100vw` full-bleed; `overflow:hidden` hiding layout bugs; JS-positioned popovers; `order`/`*-reverse` on interactive content; padding-hack aspect ratios.
Modern: pick by shape. 1-D row or column: flexbox. Nested element aligning with grandparent tracks: subgrid. Rows and columns: grid. Prose in balanced columns: multi-column. Varied heights packed tight: grid `grid-auto-flow: dense` today. Floating element tethered to a trigger: anchor positioning.
- [SHOULD] Intrinsic sizing first (`min-content`, `max-content`, `fit-content`, `fr`, `minmax()`) before fixed sizes and extra media queries; logical properties; `place-*` shorthands; `aspect-ratio` to reserve space for media. (source) `padding-top:\s*\d+%`, `float:`. — Apple silent
- [SHOULD] No `overflow:hidden` to mask layout bugs: replaced elements (`img`, `canvas`, `svg`, `video`, `iframe`) are `display:inline` and leave a gap; fix with `display:block|grid|flex`. (DOM) `overflow:hidden` wrapper around media with a baseline gap. — Apple silent
- [SHOULD] Flexbox: `flex-wrap: wrap` whenever overflow is possible; `gap` not child margins; `flex: 1 1 250px`; `align-items: safe center` so focusable content is not clipped; `margin-inline-start: auto` pushes an item to the end; `min-inline-size: 0` on items with long unbreakable content. (DOM) a flex row that does not wrap at narrow widths. — Apple silent
- [CONSIDER] `flex-wrap: wrap; flex-wrap: balance;` for tag clouds, pills and button groups (falls back to `wrap`); `balance` is Chrome/Edge 150 only, so a hard requirement on it is the defect. (source) — Apple silent
- [SHOULD] Flexbox pitfalls: no `justify-self` on flex items; no both `flex-basis` and `width` on one item (`flex-basis` wins); remember the axis flip under `flex-direction: column`; `space-around` gives half-gaps at the ends, `space-evenly` does not. (source) `justify-self` inside flex. — Apple silent
- [MUST] No `order` or `*-reverse` on a container with focusable children, and no `dense` on interactive content: tab order follows the DOM, a likely 2.4.3 and 1.3.2 failure rated by actual focus order. (DOM) `getComputedStyle(el).order !== '0'` or `flexDirection` ending `-reverse`. — Apple silent
- [SHOULD] Grid: `repeat(auto-fit | auto-fill, minmax(200px, 1fr))` (`auto-fit` stretches filled tracks, `auto-fill` keeps empty ones at the minimum; both need a definite inline-size on the container); `grid-template-areas` for page shells; `justify-items`/`align-items` align within a track, `justify-content`/`align-content` align the tracks. (source) — Apple silent
- [SHOULD] Subgrid fixes ragged card rows: write an explicit `grid-template-rows` on the line before `subgrid` as a same-cascade fallback; subgrid one axis only when child count varies. (screenshot) titles and CTAs not aligned across sibling cards. — Apple silent
- [SHOULD] Container queries: declare `container-type: inline-size` (or `size`, which needs a definite block-size or the container collapses) or `container: card / inline-size` first; `block-size` is not a valid `container-type`; a container ignores its children's intrinsic size; query units `cqi`/`cqb`/`cqw`/`cqh`/`cqmin`/`cqmax` fall back to the small viewport (`svw`/`svh`) with no qualifying ancestor, e.g. `font-size: clamp(1rem, 4cqi, 2rem)`. (source) — Apple silent
- [SHOULD] `popover` for transient non-modal UI (top layer, no z-index), `<dialog>.showModal()` for modal, never both on one element. (source) — Apple silent
- [CONSIDER] Anchor positioning: `anchor-name`, `position-anchor`, `position-area`, `anchor()`, `anchor-size()`, `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline`; no mixing physical and logical keywords in one `position-area`; feature-detect with `@supports (anchor-name: --x)` and give an absolute-position fallback. Not safe as a hard requirement. (source) `position:\s*absolute` popovers with JS-computed `top`/`left`. — Apple silent
- [SHOULD] `overflow:auto` rather than `scroll`; `overflow:clip` (+ `overflow-clip-margin`) to clip without a scroll container (`hidden` still scrolls programmatically); `scrollbar-gutter: stable`; `overscroll-behavior: contain|none` on nested scrollers, `chain` on intermediate swipe wrappers. (source) — Apple silent
- [SHOULD] Multi-line truncation: `display:-webkit-box; -webkit-line-clamp:N; -webkit-box-orient:vertical` plus an unprefixed `line-clamp:N`; the prefixed form is fully specified and not deprecated. (source) `-webkit-line-clamp` without `line-clamp` is not a defect. — Apple silent
- [SHOULD] Mobile full-height uses `dvh`/`dvb` (`min-block-size: 100dvb`). Full width uses `100%`; every `vw` variant (`100vw`, `100dvw`, `100svw`) includes the scrollbar and overflows, see overrides. (DOM) horizontal scrollbar on `html` at 360px. — Apple silent
- [CONSIDER] Masonry: `grid-template-rows: masonry` / `display: grid-lanes` only behind `@supports`; fallback multi-column (`columns: 3 200px; break-inside: avoid`) or grid `dense`. (source) — Apple silent
Gotchas: sizing a container and its children to fill each other; hand-offs to dialog and popover, tooltips, dropdown and scrollbar guides (outside this file).

### size-aware-styling
Pass: 2 · Baseline: widely (container size queries, 2023-02-14) · Guide: css/size-aware-styling
Legacy: viewport `@media (min-width)` breakpoints to re-layout a card or nav that may sit in a sidebar or main column.
Modern: declare the container (`container-type: inline-size`), default to the small stacked layout, then `@container (min-width: 400px) { .card { flex-direction: row } }`.
- [SHOULD] Reusable components size by their container, not the viewport; the same card in sidebar and main should differ. (DOM) absence of `@container` in a component library; `@media \(min-width` in component CSS. — Apple silent
- [CONSIDER] `container-type: size` also works but needs explicit sizing; revealing extra details by container width is allowed (`display:none` default, `block` at `min-width: 600px`) but removes content, so check content parity in pass 5. (source) — Apple silent
- [CONSIDER] Fallback: safe stacked default; media-query enhancement for old browsers; inside `@supports (container-type: inline-size)` reset the media-query rule and let `@container` decide. (source) — Apple silent

### fluid-scaling
Pass: 3, 6 · Baseline: widely (container size queries, 2023-02-14) · Guide: css/fluid-scaling
Legacy: font-size and padding scaled with `vw` inside components; stepping between fixed breakpoints for component internals.
Modern: `container-type: inline-size` (optionally `container-name`) on the wrapper, then `cqi`/`cqb` on any property: `font-size: clamp(1rem, 5cqi, 2.5rem)`, `padding: 5cqi`; no `@container` rule is needed for the units.
- [MUST] Wrap in `clamp()`; keep max at most 2.5x min so 1.4.4 Resize Text (AA) holds (the 2.5x figure is a guide heuristic, not a WCAG number). (source) `font-size:\s*\d+(\.\d+)?vw` without `clamp`; `calc\(.*vw` in component text. — Apple silent
- [SHOULD] Do not shrink the container on zoom (guide's vague rule); `container-type: size` needs an explicit size; check that text doubles at 200% zoom. (DOM) font-size at 200% zoom. — Apple silent
- [CONSIDER] Fallback: `font-size: clamp(1rem, 5vw, 2.5rem)` first, then `@supports (font-size: 1cqi)` override; test the viewport fallback. (source) — Apple silent

### responsive-design
Pass: 2, 3, 6 · Baseline: not stated · Guide: css/responsive-design
Legacy: viewport media queries resizing components that live in different containers; `100vh`/`100vw` on mobile; images with no reserved space (CLS); `font-size: Xvw` alone.
Modern: container queries for components; `dvh` over `vh`; `aspect-ratio` on `img`/`video`; fluid type as `clamp(2rem, 1rem + 5vw, 4rem)`.
- [MUST] No bare `vw` for `font-size`; mix a font-relative min and max with a viewport term, max at most 2.5x min: viewport units do not grow with zoom, so text grows only once the min overtakes the viewport term, and with that cap 500% browser zoom can still reach the 200% 1.4.4 needs. (source) `font-size:\s*[\d.]+vw` without `clamp`. — Apple silent
- [SHOULD] `dvh` over `vh` on mobile containers (`height:\s*100vh` is the symptom); `dvw` does not fix `100vw` overflow (see overrides). (DOM) address-bar jump at mobile viewport. — adds to Web: see references/web-mapping.md Safe areas and viewport
- [SHOULD] Every `<img>`/`<video>` has `width`/`height` or `aspect-ratio`. (DOM) layout shift when images load. — Apple silent
- [SHOULD] Component-relative scaling uses fluid-scaling, not viewport units. (source) — Apple silent

### overflow-clipping-control
Pass: 3 · Baseline: `overflow: clip` widely (2022-09-12); `overflow-clip-margin` limited (per guide: Firefox 148 only) · Guide: css/overflow-clipping-control
Legacy: `overflow: hidden` used to clip when a scroll container is not wanted; wrapper divs with padding and negative margins so shadows are not cut; hand-computed inner radius for nested rounded children.
Modern: `overflow: clip` plus `overflow-clip-margin: <box> || <length>` (`content-box | padding-box | border-box`, e.g. `content-box 15px`); the `content-box` edge gives concentric inner curves on padded rounded cards, a length lets child shadows or `drop-shadow()` bleed out.
- [CONSIDER] On non-replaced block containers `overflow: clip` is required, with `hidden`/`auto`/`scroll` the margin is ignored; replaced elements (`img`, `video`, `canvas`) already default to `overflow: clip` and `overflow-clip-margin: content-box`. (source) — Apple silent
- [SHOULD] `clip` blocks all scrolling including programmatic: not where JS scrolls the box or where `position: sticky` depends on the container. (source) — Apple silent
- [CONSIDER] Fallback ladder: `overflow: hidden` base, then `@supports (overflow-clip-margin: content-box|15px) { overflow: clip; overflow-clip-margin: ... }`; if shadows or badges must not be cut, `overflow: visible`. Absence of `overflow-clip-margin` is not a defect. Verify before flagging: the guide's browser claims are doubtful. (screenshot) clipped glow or shadow at the card edge. — Apple silent

### animate-to-intrinsic-sizes
Pass: 4, 6 · Baseline: limited (Chrome/Edge 129 only; no Firefox/Safari) · Guide: css/animate-to-intrinsic-sizes
Legacy: `max-height: 1000px` expand/collapse hacks; JS measuring `scrollHeight` and animating px; `height: 0` to `auto` that snaps.
Modern: `interpolate-size: allow-keywords` on `:root`, transition `block-size`/`inline-size`, then switch to `auto`/`min-content`/`max-content`/`fit-content` (`content` for flex-basis); `calc-size(basis, size + 20px)` only for math on the intrinsic size.
- [CONSIDER] Without `interpolate-size` the keyword transition is off by default (`numeric-only`); `calc-size()` enables interpolation per property by itself. Keyword to keyword (`min-content` to `max-content`) is impossible, one end must be a length or percentage (`0` to `auto`); no mixing intrinsic keywords inside one `calc-size()`. (source) — Apple silent
- [CONSIDER] Unsupported browsers drop the whole `calc-size()` declaration: put `block-size: auto;` on the line before; the instant jump is the accepted fallback. Absence is not a defect. (source) `max-height:\s*\d+px` with `transition`; `scrollHeight` in JS setting `style.height`. — Apple silent
- [SHOULD] Reduced motion: `@media (prefers-reduced-motion: reduce){ transition: none !important }` on every animated selector. — adds to Web: see references/web-mapping.md Color, contrast, preferences. (source)
- [MUST] Content collapsed to zero size stays in the accessibility tree and tab order (focus lands on invisible content, 2.4.7; SC unverified for this case): after the class is added, wait for the `CSSTransition`s (`getAnimations().filter(a => a instanceof CSSTransition)`, `transition.finished`), then set `hidden = true` only if the class is still present. (manual) keyboard walk. — Apple silent
- [SHOULD] Keep `aria-expanded` on the trigger in sync (the guide's sample toggles only the attribute, not the class). Animating `block-size` triggers layout. (DOM) — Apple silent

### calculate-with-intrinsic-sizes
Pass: 4, 6 · Baseline: limited (`calc-size()` and `interpolate-size`: Chrome/Edge 129 only) · Guide: css/calculate-with-intrinsic-sizes
Legacy: JS measurement to animate to content size; fixed pixel sizes standing in for "content size plus padding"; `max-height` accordion hacks.
Modern: `calc-size(<basis>, <calc-sum>)`, basis `auto | min-content | max-content | fit-content | content` (flex-basis only) `| any | nested calc-size() | <length-percentage>`; `size` in the second argument refers to the basis; logical `inline-size`/`block-size`.
- [CONSIDER] Use `calc-size()` only to modify an intrinsic size; plain `0` to `auto` uses `interpolate-size: allow-keywords` on `:root`. `size` is invalid in the first argument; omitting it in the second makes a fixed value; one intrinsic basis per call; percentages resolve against the container, not `size`. (source) — Apple silent
- [CONSIDER] Declare a keyword or length fallback on the line before; optionally gate with `@supports (inline-size: calc-size(auto, size + 0px))` or `CSS.supports('inline-size','calc-size(auto, size + 0px)')`; never measure with JS. Absence is not a defect. (source) `style.height = el.scrollHeight + 'px'`. — Apple silent
- [MUST] A collapsed panel with `height:0` but `visibility: visible` keeps focusable descendants reachable (2.4.7; SC unverified); set `visibility: hidden` closed, `visible` open, and include `visibility` in the transition so it stays visible until the close finishes. (DOM) keyboard walk. — Apple silent
- [SHOULD] Reduced motion: replace the layout animation with an opacity fade or an instant size jump (the guide's `transition: opacity 1.5s` is too long and drops the `visibility` transition, see overrides). — adds to Web: see references/web-mapping.md Color, contrast, preferences. (manual)

### individual-transform-properties
Pass: 4 · Baseline: widely (since 2022-08-05) · Guide: css/individual-transform-properties
Legacy: `transform: translate(..) rotate(..) scale(..)` restated in full on `:hover` or in keyframes to change one function; competing animation and transition on the same `transform`.
Modern: use `translate`, `rotate`, `scale` separately; each transitions or animates independently (`transition: scale .3s` on hover while a keyframe animates `translate`).
- [SHOULD] Order is fixed: `translate`, `rotate`, `scale`, then `transform`; `transform` does not override the individual properties (`scale: 2; transform: scale(3)` gives 6x); use `transform` for a different order. (source) `:hover\s*\{[^}]*transform:\s*(translate|rotate)`. — Apple silent
- [SHOULD] If a state or animation changes them, put identity values (`translate: 0px; rotate: 0deg; scale: 1`) on the base element so the stacking context and containing block exist in the base state, not only on hover (z-index jumps, anchor-positioning shifts); identity is not `none`. Fixed or absolute descendants are then always trapped. (DOM) stacking context appears only on hover. — Apple silent
- [CONSIDER] Fallback: keep full `transform` for old browsers, gate hover rules with `@supports not (translate: 0px)` and `@supports (translate: 0px)`. (source) — Apple silent

### dynamic-sibling-styling
Pass: 3, 4 · Baseline: newly (`sibling-count()`/`sibling-index()`, 2026-08-18; Chrome 138, Safari 26.2, Firefox 154) · Guide: css/dynamic-sibling-styling
Legacy: long `:nth-child(n)` ladders for per-item colour, rotation or delay; JS writing `--i` or inline styles per item to stagger or fan out; hand-placed circular layouts.
Modern: `sibling-index()` (1-based) and `sibling-count()` inside `calc()`: `hsl(calc(360deg / sibling-count() * sibling-index()), 70%, 50%)`; fan `rotate(calc(10deg * (sibling-index() - (sibling-count()+1)/2)))`; circle with `cos()`/`sin()` + `translate()`.
- [CONSIDER] a long `:nth-child(n)` ladder giving per-item values, or JS `style.setProperty('--i'`, is the signal; replace only when support allows. (source) — Apple silent
- [CONSIDER] CSS fallback: base `--index: var(--sibling-index)`, then override with `sibling-index()` only inside `@supports (top: calc(sibling-index() * 1px))`. JS fallback is gated by `!CSS.supports('top: calc(sibling-index() * 1px)')`, injected index must be 1-based, sets `--sibling-index` and `--sibling-count`. (source) — Apple silent
- [SHOULD] Circle layout needs `position: absolute; place-self: center`. (screenshot) — Apple silent

## JavaScript platform builtins and Temporal

Most items apply only when loupe reads source. Temporal is not Baseline widely (no Safari): present without a polyfill or fallback is the defect, absence is not.

### js
Pass: 5, 7, 9 · Baseline: not stated (platform builtins; no per-feature figures) · Guide: js/js
Legacy: `JSON.parse(JSON.stringify(x))`, `_.cloneDeep`, `[...a].sort()`, `.reduce()` group-by buckets, `let resolve; new Promise(r => resolve = r)`, `AbortController` + `setTimeout`, `'Failed: ' + err.message` re-throws, manual `split('&')` query parsing, `String.fromCharCode(...bytes)`, `innerHTML = ''`, `document.createEvent()`.
Modern: the builtin per row below. All [CONSIDER] code hygiene; the two security-adjacent points are `innerHTML` under Trusted Types and not leaking `cause` chains. A library that a builtin replaces is a pass 9 subtraction.
- [CONSIDER] `structuredClone(value)` replaces the JSON round trip and `_.cloneDeep`: keeps cycles, shared refs, `Date`, `RegExp`, `Map`, `Set`, `ArrayBuffer`, typed arrays, `BigInt`, `Error`, `undefined`, `NaN`, `-0`, sparse holes; `{transfer:[buf]}` moves buffers. (source) `JSON\.parse\(JSON\.stringify`, `_\.cloneDeep`. — Apple silent
- [CONSIDER] Keep JSON where wire normalization is the point (`Date` to ISO string, `toJSON()`, `replacer`/`reviver`, dropped `undefined`/functions/symbols, `NaN` to `null`). `structuredClone` throws `DataCloneError` on functions, symbols, DOM nodes, `localStorage`, `dataset`, `getComputedStyle`, `Event`, `URLSearchParams`, `FormData`, `Headers`, `Promise`, `WeakMap`/`WeakSet` and any `Proxy` (Vue `reactive()`, MobX); class prototypes, methods, non-enumerables and `#private` are lost; it may be missing in bare Node `vm` contexts. (source) — Apple silent
- [CONSIDER] Copying array methods `toSorted`, `toReversed`, `toSpliced`, `with` (negative index OK), `findLast`, `findLastIndex` replace `[...a].sort()` and `.slice().sort()`. `findLast*` pass the original forward index; strings, `Set`, `NodeList`, `Map.keys()` and generators have no `toSorted` (convert first, `[...set].sort()`); `Uint8Array.toSorted()` is numeric and returns a typed array while plain arrays sort as UTF-16 strings; typed arrays have no `toSpliced`; copying methods turn sparse holes into `undefined`. (source) `\[\.\.\.\w+\]\.(sort|reverse)\(`, `\.slice\(\)\.(sort|reverse)`. — Apple silent
- [CONSIDER] `Object.groupBy` / `Map.groupBy` replace `reduce` bucket builders (`\.reduce\(.*\?\?= ?\[\]`). `Object.groupBy` returns a null-prototype object (read with `Object.hasOwn` or `?? []`) and stringifies keys; `Map.groupBy` keeps non-string keys. Keep `reduce` for transforming elements, scalar aggregates or pre-seeded empty keys. (source) — Apple silent
- [CONSIDER] `Promise.withResolvers()` when resolve/reject are used outside the executor; keep `new Promise` for self-contained work; synchronous throws outside an executor are not auto-rejected, wrap in `try/catch` + `reject`. (source) — Apple silent
- [CONSIDER] `AbortSignal.timeout(ms)` and `AbortSignal.any([...])` replace `AbortController` + `setTimeout`: reason is `TimeoutError`, not `AbortError`, so check both; `ms` is required and negative throws `RangeError` or `TypeError`; in Node the timer is unref'd; keep the manual pair for sliding or idle timeouts or custom reasons. (source) `new AbortController` near `setTimeout`. — Apple silent
- [CONSIDER] `new Error(msg, {cause: err})`; subclasses forward `(message, options)` to `super`; keep the interpolated message if callers assert on it; never set `.cause` afterwards (it becomes enumerable); never leak raw `cause` chains (queries, paths, credentials) to clients. (source) — Apple silent
- [CONSIDER] `URLSearchParams` / `new URL(x, base).searchParams` replace `split('&')`: `+` decodes to a space (encode a literal `+` as `%2B`); `?debug` and `?debug=` both give `''`; duplicates: `get` first, `Object.fromEntries` last, `getAll` all; `=` inside values is preserved; `%ZZ` stays literal; only one leading `?` is stripped. Do not pass `location.hash` (strip `#`; for hash routes take the part after `?`), cookies (`;`-delimited) or a full URL. (source) `\.split\('&'\)`. — Apple silent
- [CONSIDER] `TextEncoder`/`TextDecoder` replace `String.fromCharCode(...bytes)` (mojibake; stack overflow at about 65 KB): reuse one decoder with `{stream:true}` plus a final `decode()` flush; `{fatal:true}` throws `TypeError`; `{ignoreBOM:true}` keeps the BOM; `'latin1'` maps to `windows-1252`; for `btoa()` raw binary strings keep chunked `String.fromCharCode` or `Buffer` (UTF-8 text through `btoa` throws `InvalidCharacterError`). (source) `fromCharCode\.apply|fromCharCode\(\.\.\.`. — Apple silent
- [CONSIDER] `el.replaceChildren(...)` replaces `innerHTML = ''` and removal loops: atomic, one `MutationObserver` record, works under Trusted Types, removes text and comment nodes, inserts strings as text, returns `undefined`; for `<template>` use `tpl.content.replaceChildren()`; do not pass a live `HTMLCollection` you need to keep. (source) `innerHTML\s*=\s*['"]{2}`. — Apple silent
- [CONSIDER] `new Event` / `new CustomEvent` / `new MouseEvent` replace `createEvent` / `initEvent`; state `bubbles`, `cancelable` and `composed` explicitly (all default `false`; `composed:true` crosses shadow DOM). (source) `createEvent\(`, `initEvent`. — Apple silent
Gotchas: sanitizing untrusted HTML strings is a separate guide outside this file.

### calculate-event-differentials
Pass: 5, 7 · Baseline: Temporal limited (Chrome/Edge 144, Firefox 139, no Safari); `Intl.DurationFormat` newly (2025-03-04) · Guide: js/calculate-event-differentials
Legacy: `new Date() - start` millisecond math, `Math.floor(ms/86400000)`, hand-built "3d 4h" strings, `${d.years}y ${d.months}m` interpolation, trial or countdown logic ignoring DST and month length.
Modern: `Temporal.Now.zonedDateTimeISO(tz)` with `.since(start, {largestUnit, smallestUnit})` / `.until(end, ...)`, then `duration.toLocaleString(locale, {style:'long'|'short'|'narrow'|'digital'})` (`Intl.DurationFormat`); `duration.toString()` is ISO 8601 for machines only (`<time datetime>`, APIs).
- [CONSIDER] `ZonedDateTime` differences default to `largestUnit: 'hour'` (`PT720H`): pass `'day'|'month'|'year'` for a human breakdown, `smallestUnit: 'minute'` to drop noise. (source) `86400000|1000 \* 60 \* 60`, `Math.floor\(.*\/ ?(1000|60)`, `getTime\(\) -`. — Apple silent
- [CONSIDER] `Duration.compare(d1, d2, {relativeTo})` and `round({largestUnit})` need `relativeTo` (PlainDate or ZonedDateTime) when calendar units (years, months, weeks) or DST are involved; pass an explicit IANA zone when the event zone differs from the user's. (source) — Apple silent
- [CONSIDER] Combine date and time with `PlainDate.from(d).toPlainDateTime(t).toZonedDateTime(tz)` or `toZonedDateTime({timeZone, plainTime})`, not `` `${d}T${t}` `` (but see overrides: coordinate-global-events builds exactly that). Temporal objects are immutable; no fallback to `Date`/`getTime()` arithmetic; `.sign < 0` means expired. (source) — Apple silent
- [CONSIDER] `HH:MM` for `<input type="time">` via `.toPlainTime().toString({smallestUnit:'minute'})`, not `.slice(0,5)`. `'en-US'` in examples is only for deterministic output; pass `undefined` for the user's locale. (source) — Apple silent
- [CONSIDER] Polyfill: feature-detect `typeof Temporal === 'undefined'`, dynamically `import()` `temporal-polyfill` (about 15 KB), assign `globalThis.Temporal = module.Temporal` yourself (the import does not), optionally set `Date.prototype.toTemporalInstant`. (source) — Apple silent
- [CONSIDER] Countdown or "x days left" English-only or off by one across DST is the visible symptom. (screenshot) — Apple silent

### capture-location-agnostic-data
Pass: 5 · Baseline: Temporal limited (Chrome/Edge 144, Firefox 139, no Safari) · Guide: js/capture-location-agnostic-data
Legacy: a birthdate, card expiry or alarm stored as `new Date('1990-01-01')` (shows 1989-12-31 west of UTC); placeholder day for month-only data; `formatToParts()` to read y/m/d; `` new Date(`${d}T00:00:00Z`) ``.
Modern: the narrowest Plain type: `PlainDate` (birthdate), `PlainTime` (daily alarm), `PlainDateTime` (floating local schedule), `PlainMonthDay` (annual events), `PlainYearMonth` (card expiry, billing period); read `.year/.month/.day` directly; compare with `.equals()` or `compare()`.
- [CONSIDER] A date-only value is not a moment: no `new Date('YYYY-MM-DD')`, `toISOString().slice/split`, `getTimezoneOffset` or `UTC[+-]\d` for it. (source) `new Date\(['"`]\d{4}-\d{2}-\d{2}`. (DOM) date shows the previous day in a western-timezone browser; card expiry stored with a day. — Apple silent
- [CONSIDER] Give `calendar: 'iso8601'` when building `PlainMonthDay`/`PlainYearMonth` from objects or non-ISO calendars; do arithmetic on a `PlainMonthDay` only after `.toPlainDate({year})`. (source) — Apple silent
- [CONSIDER] `PlainDate.add({months:1})` defaults to `overflow:'constrain'` (Jan 31 gives Feb 28/29); `{overflow:'reject'}` throws `RangeError`. (source) — Apple silent
- [CONSIDER] Plain types are not for moments in time: use `Instant` or `ZonedDateTime` for logs and cross-zone scheduling; identify zones by IANA name, never a fixed offset such as "UTC-5". Date interop `plainDate.toZonedDateTime('UTC').toInstant()` then `new Date(instant.epochMilliseconds)`, documenting the zone choice (reading back through a zone can drift the date); never build `Date` from hand-made ISO strings. Polyfill as in calculate-event-differentials. (source) — Apple silent

### coordinate-global-events
Pass: 5 · Baseline: Temporal limited (no Safari) · Guide: js/coordinate-global-events
Legacy: scheduling a meeting with `new Date` plus manual UTC offsets; hand-padded hour/minute strings; ignoring DST gaps and overlaps.
Modern: `Temporal.ZonedDateTime.from(str, {disambiguation})`, `.withTimeZone('Asia/Tokyo')`, display with `.toLocaleString('en-US', {hour:'numeric', minute:'2-digit'})`.
- [CONSIDER] `disambiguation: 'reject'` throws `RangeError` on a skipped or repeated local time (e.g. 02:30 on 2025-03-09 in `America/New_York`): use it to detect and warn; `'compatible'` (default) resolves silently. (source) — Apple silent
- [CONSIDER] Not `PlainDateTime` for global events (no zone, no DST); `.withTimeZone()` returns a new immutable object. (source) `getTimezoneOffset`, hard-coded `-05:00`/`UTC-5` labels, `padStart(2,'0')` on hours. (screenshot) meeting time labelled with a fixed offset or no zone. — Apple silent
- [CONSIDER] Same polyfill snippet as calculate-event-differentials. (source) — Apple silent

### sort-high-precision-timestamps
Pass: 5 · Baseline: Temporal limited (no Safari) · Guide: js/sort-high-precision-timestamps
Legacy: `new Date(ts)` / `Date.parse()` on microsecond or nanosecond ISO strings in logs, audit timelines or traces; equal-millisecond events collide and sort unstably.
Modern: `Temporal.Instant.from(iso)`, sort with `Temporal.Instant.compare(a, b)`, intervals with `curr.since(prev)`, equality `a.equals(b)`, display `gap.toLocaleString(locale, {style:'narrow'})`, serialize `instant.toString()` (UTC, `Z`).
- [CONSIDER] No `Date.parse(` or `new Date(ts)` inside sort comparators; do not compare `.toString()` output. (source) `new Date\(.*(ts|timestamp)`. (screenshot) log rows out of order within the same millisecond. — Apple silent
- [CONSIDER] Browsers clamp `Temporal.Now.instant()` to ms/us resolution (Spectre mitigation): parse the source's recorded timestamp; `performance.now()`/`performance.mark()` for local sub-ms measurement. (source) — Apple silent
- [CONSIDER] Do not collapse an interval to a `Number`: `total('nanoseconds')` exceeds `MAX_SAFE_INTEGER` for spans over about 104 days; keep a `Duration`. Compare with `equals()`, not `compare()===0` or string equality; wall-clock via `instant.toZonedDateTimeISO(tz)`. (source) — Apple silent

### support-global-calendar-systems
Pass: 5, 7 · Baseline: Temporal limited (no Safari) · Guide: js/support-global-calendar-systems
Legacy: assuming 12 months and Gregorian-only date math; hand-rolled Hijri/Hebrew/Chinese conversions or heavy libraries; `month === 12` as year end; manual y/m/d string concatenation for display.
Modern: `plainDate.withCalendar('hebrew'|'islamic-civil'|'japanese'|'chinese'|...)`; `targetDate.toLocaleString('en-u-ca-<id>', {day, month:'long', year, era:'long'})`.
- [CONSIDER] Use `monthCode`, not numeric `month`, to identify months across years in leap-month calendars (Hebrew, Chinese); loop with `monthsInYear` and `daysInMonth`; last month is `date.month === date.monthsInYear`, never `=== 12`; `inLeapYear` can mean a whole extra month in lunisolar calendars. (source) `getMonth\(\) === 11`, `month <= 12`. — Apple silent
- [CONSIDER] Compare with `Temporal.PlainDate.compare()`; check `Intl.supportedValuesOf('calendar').includes(id)` and fall back to ISO with a warning; include the era for era-based calendars (Japanese, Buddhist). (source) — Apple silent
- [CONSIDER] Some Islamic calendar variants depend on moon observation while `Intl` uses calculated approximations: for critical religious or cultural dates use domain experts or specialist libraries. Applies only to products that need non-Gregorian calendars; a fixed 12-month grid or hard-coded `toLocaleDateString\('en-US'` is the signal. (screenshot) — Apple silent

## Forms: structure, autofill, validation and input handling

Error-timing pattern shared by required-field-feedback, validate-input-after-interaction, select-menu-interaction and accessible-error-announcement: native attributes, `:user-invalid` for style, `aria-invalid` and `aria-describedby` synced by script while invalid, one polite page-level live region, focus to the first invalid field after a failed submit.

### forms
Pass: 2, 5, 6, 7 · Baseline: mixed (discipline guide; points to `:user-invalid`, `accent-color`, `enterkeyhint`, `autocomplete`) · Guide: forms/forms
Legacy: div/span/a as controls, nested forms, JS-only submission, placeholders as labels, `outline:none`, auto-submit on select change, split OTP/card/phone boxes, `type=number` for codes, blocked paste, `autocomplete=off` on auth fields, GET for sensitive data, inline `onclick`, submit disabled to force validity.
Modern: a real `<form>` with native validation and tokens; each distinct rule below.
- [MUST] WCAG 1.3.1 and 3.3.2: Every control has a visible `<label for>` (label above text/textarea/select, inline after checkbox/radio); format rules in the label or persistent helper text, never placeholder alone; no `aria-label` where a visible label works or one that mismatches the visible text. (DOM) `el.labels.length===0`, `input:not([name])`. — Apple silent
- [SHOULD] `<form>` with `action` and `method` (POST for sensitive or mutating, GET only idempotent, never for secrets); search/filter forms wrapped in `<search>`; multiple forms get `aria-labelledby` to their heading; `<button type="submit">` primary, `type="button"` on helpers; actionable submit text ("Save changes"). (DOM) `form form`, `div[onclick]` submit. — Apple silent
- [SHOULD] `<fieldset>` + first-child `<legend>` for groups, not for styling alone; selection matrix: 1 option checkbox, 2-5 exclusive radios, 6+ `<select>`, 10+ or dynamic `<input list>`/`<datalist>`, multiple checkboxes; label-to-input gap smaller than group gap. (screenshot) — Apple silent
- [SHOULD] No visual reordering away from DOM/Tab order; no auto-submit on select/radio/checkbox change; no textarea resize disabled without an alternate layout. (DOM) `select[onchange*=submit]`. — Apple silent
- [SHOULD] `autocomplete`, `inputmode`, `enterkeyhint`; `autocorrect="off" autocapitalize="none" spellcheck="false"` on identifier fields (usernames, emails, URLs, codes, search); single-field card and phone; no `type=number` for cards, ZIP or OTP; no multi-box auto-advance inputs (style one input, JS may set `--value-length`). (DOM) `input[maxlength="1"]` runs. — Apple silent
- [MUST] Do not block paste or disable autocomplete on auth fields (3.3.8, see references/augment/a11y-cognition-ethics-i18n.md); `new-password`/`current-password`. (DOM) `[type=password][autocomplete=off]`. — adds to Apple
- [SHOULD] Validation: native `required/minlength/maxlength/pattern`; style with `:user-invalid`, never raw `:invalid`; `setCustomValidity` with fix-it messages cleared on `input`; do not disable submit to block validation (disable after a valid submit to stop double-posts); no errors or live announcements per keystroke; client validation is UX, server validation is security. (source) `:invalid` selectors, `disabled` toggled until valid. — adds to Web: see references/web-mapping.md Forms and interaction
- [SHOULD] Timing: `input` clears errors only; `blur`/`focusout` checks if edited; `submit` blocks and routes focus to the first invalid field or an error summary. (manual) — Apple silent
- [SHOULD] Type: `font: inherit; font-size: max(1rem,1em)` (at least 16px avoids iOS zoom); tap targets at least 48px (52px for `pointer: coarse`) is a guide practice, not an AA failure (see overrides); padding/negative-margin trick to grow label hit area; `rem` + unitless `line-height`; logical properties. (DOM) control font-size under 16px, height under 48px. — adds to Web: see references/web-mapping.md Targets
- [MUST] WCAG 2.4.7: Never remove `:focus-visible` without a high-contrast alternative; hide native inputs with the `.visually-hidden` clip-path recipe, never `display:none`; border contrast e.g. `#767676` on white; `accent-color`; `appearance:none` for custom arrows. (DOM) inputs with `outline:none` and no `:focus-visible`. — adds to Apple
- [SHOULD] AJAX: check `KeyboardEvent.isComposing` before Enter-submits (ime-safe-enter-submit); `preventDefault` on AJAX submit; announce results via `role=status`/`aria-live`; `aria-expanded` + `aria-controls` for reveals; keep a server-side fallback. (source) — Apple silent
- [SHOULD] Identity and payments: password toggle is `<button type="button" aria-pressed>` with a visually-hidden warning; pay buttons state the amount ("Pay $100"); `cc-*` tokens; HTTPS; anti-CSRF tokens on mutations; sanitise before DOM injection (DOMPurify); spam protection via accessible CAPTCHA or a honeypot hidden from assistive tech (`tabindex="-1"` and `aria-hidden="true"`); no inline `onclick` (CSP); no GET for state changes. (source) `onpaste`, `onclick=`. — Apple silent
- [SHOULD] Address: single name field; `street-address` in a `<textarea>` for international sites (else `address-line1/2`); postal code optional; "Same as shipping" checkbox with `shipping`/`billing` autocomplete scoping in a `<fieldset>`; no rigid First/Last; no Latin-only. (manual) — Apple silent
- [SHOULD] Multi-page: progress indicator (`aria-current="step"` or `<progress>`); back/forward without data loss; focus to the new step heading (`tabindex=-1`) or first input; `enterkeyhint` previous/next; keep the mobile keyboard from obscuring inputs and buttons (scroll-padding); inactive steps `hidden`/`display:none`/`inert`. (manual) — Apple silent
- [SHOULD] Test with multiple devices, keyboard-only (Tab, Shift+Tab, Space, Enter, arrows), impairment emulation and completion analytics; Lighthouse alone is not enough; no sensitive data in event labels. (manual) — Apple silent
Gotchas: `lang` on `<html>`; required shown visually and via `required`; non-colour state cues; `aria-invalid="true"` on custom-invalid fields, cleared afterwards.

### autofill-address-form
Pass: 5, 6, 7 · Baseline: widely (autocomplete, since 2015-07-29) · Guide: forms/autofill-address-form
Legacy: address forms with `div`-buttons, split name/address inputs lacking `autocomplete`, `type=text` for email/phone, Latin-only regexes, generic "Continue"/"Save" submit.
Modern: real `<form>`, `<label for>`, `<button>`; `type=email`/`tel`; right `autocomplete` on every input/select/textarea; single name input `autocomplete="name"`; street address as one `<textarea autocomplete="street-address">`, or one input per line with `address-line1`/`address-line2`(/`address-line3`), only line 1 required; submit says what happens next ("Proceed to Payment").
- [SHOULD] Correct `autocomplete` tokens on identity and address fields (also supports 1.3.5). (DOM) inputs missing `autocomplete`, `[type=text]` named email/phone. — adds to Apple
- [SHOULD] Allow international names (Unicode letter matching, backend safe with Unicode); do not assume "normal" addresses; no `pattern="[A-Za-z ]+"` on names; do not split a street across inputs lacking tokens; city is `address-level2`. (source) — Apple silent
- [SHOULD] Autofill is progressive enhancement: `type`, `inputmode` and `required` still work without it. (manual) — Apple silent

### autofill-payment-form
Pass: 2, 5, 6, 7 · Baseline: widely (enterkeyhint 2021-11-02, email/tel/url types 2015, inputmode 2021-12-07) · Guide: forms/autofill-payment-form
Legacy: card number as `type=number` or four split boxes, CVC as `type=password`, no `autocomplete` on card fields, placeholders as labels or format hints, hint below the input, generic "Continue".
Modern: single `type=text inputmode=numeric autocomplete="cc-number"` plus `cc-name`, `cc-exp`, `cc-csc`; `type=email`/`tel` for contact; `for` labels; `<button>` submit; billing defaults to shipping with an edit link (or `details/summary`), `shipping address-line1` / `billing address-line1` prefixes; `enterkeyhint` (`previous`/`next`/`done`/`search`); `required`.
- [SHOULD] No `type=number` (spinners, strips leading zeros); CSC is `type=text` + `inputmode=numeric`, not `type=password` (typos unseen, little protection); one input each for card and phone numbers (also PIN, bank codes). (DOM) `input[autocomplete^=cc-]` missing, `input[type=number]` near card/zip, `#cc-csc[type=password]`, several `maxlength=4/1` inputs in a card group. — Apple silent
- [SHOULD] Format hints go above the input linked by `aria-describedby`: the keyboard or autofill popover hides hints below; a placeholder is never the label or the sole hint. (source) hint element after the input, `placeholder="MM/YY"` with no hint. — Apple silent
- [SHOULD] Allow spaces in the card number and strip server-side; pattern must allow 14 (or fewer) to 20+ digit cards; CSC is 3-4 digits; the example `maxlength="19" pattern="[\d ]{13,19}"` contradicts that (see overrides). Unicode `pattern="[\p{L} \-\.]+"` for `cc-name`; token is `address-line1`; validate in real time and before submit. (source) — Apple silent

### autofill-sign-in-form
Pass: 2, 5, 6, 7 · Baseline: widely (types, inputmode); `autocorrect` newly (2026-09-11; Chrome/Edge 153, Firefox 136, Safari 14.1) · Guide: forms/autofill-sign-in-form
Legacy: sign-in as `div` + JS submit, "Submit"/"Continue", `autocomplete="off"` on credentials, paste blocked, double-entry fields, no show-password or forgot-password link, random generated ids/names, spell/auto-correct on username.
Modern: its own `<form>` with a submit `<button>` labelled "Sign In"; email `type=email autocomplete="username"` (`id/name=email`); password `type=password autocomplete="current-password"`; both `required`; `spellcheck="false"`; `enterkeyhint`; show-password toggle and forgot-password link; paste allowed.
- [MUST] Paste is never blocked (3.3.8); credentials are asked once (guide rule, not 3.3.7: confirming a password is an essential exception); no `autocomplete="off"` on `[type=password]`. (source) `onpaste="return false"`, paste `preventDefault`, `confirm-password`/`email2`. — adds to Apple
- [SHOULD] `autocomplete="current-password"` and `required` on both fields. (DOM) password input missing `current-password`. — Apple silent
- [SHOULD] Browsers need a stable `name`/`id` (not regenerated per load or deploy) and a `<form>` with a submit button before they store credentials. (DOM) `id` matching `/[a-f0-9]{8,}|:r\d+:/`; `<div role=button>` submit; no `<form>`. — Apple silent
- [SHOULD] `autocorrect`/`autocapitalize` are always off for `type=email` but must be explicit for non-email usernames; keep sign-in fields at the top so the mobile keyboard does not cover the button; headings plus descriptive buttons per step, `enterkeyhint=next` between steps and `done` on the last. (manual) — Apple silent
Gotchas: `autocorrect` newly available only; blocked paste can reduce security (NCSC).

### autofill-sign-up-form
Pass: 2, 5, 6 · Baseline: widely (types, inputmode); `autocorrect` newly (2026-09-11) · Guide: forms/autofill-sign-up-form
Legacy: confirm-password/confirm-email fields, forced usernames, password rules shown only after failure, paste blocked, no federated login, `autocomplete="off"`, "Submit" button.
Modern: own `<form>`; button "Create account" or "Sign up"; email `type=email autocomplete="username"`; password `type=password autocomplete="new-password"` with a browser-suggested strong password; `required`; show-password toggle; paste allowed; offer third-party login; usernames only if truly needed.
- [SHOULD] `autocomplete="new-password"` (stops managers filling an existing password); `current-password` on a sign-up is the defect. (DOM) `input[autocomplete=current-password]` in sign-up. — Apple silent
- [SHOULD] Do not ask twice: no second password or email field (confirm email by verification link, offer reset); guide rule, 3.3.7 exempts password confirmation as essential. (DOM) two `input[type=password]` in one form. — adds to Apple
- [SHOULD] Strength rules via `pattern` with clear error messages (composition rules conflict with NIST/NCSC, see overrides); no unreasonable username rules, let users change username, backend ID not derived from personal data, `autocomplete="username"` on usernames; `spellcheck=false` on identifier fields. (source) — Apple silent
- [SHOULD] Same stable name/id + form + submit as sign-in; only email/phone, password and button near the top of the page. (screenshot) no federated login buttons. — Apple silent

### autofill-highlight-inputs
Pass: 3, 6 · Baseline: limited (`:autofill`: Chrome/Edge 110, Safari 15, Firefox only username/password fields) · Guide: forms/autofill-highlight-inputs
Legacy: `input:-webkit-autofill { ... }` hacks, `transition: background-color 5000s`, overriding autofill with `!important` or colour-only restyling; `outline:none` on autofilled fields.
Modern: style `input:autofill` (matches until the user edits, even to an identical value) with at least one non-colour cue, e.g. `box-shadow: inset 0 0 0 2px var(--ring)`; prefer keeping the browser's background and text colour. Custom restyle is optional (users learned the default highlight).
- [SHOULD] At least one non-colour cue. Do not remove the focus outline; if outline carries the autofill style, `:autofill:focus-visible` differs by more than colour (thickness, style, offset). (DOM) computed `outline`/`box-shadow` on `input:autofill`. — Apple silent
- [SHOULD] Do not change `border-width` or `padding` in the state (layout shift). Never matches checkbox, radio, file, button, form-associated custom elements, contenteditable; a native control in shadow DOM matches (style from inside or `::part(name):autofill`). (source) — Apple silent
- [CONSIDER] Override recipe (UA sets `background-color`, `background-image`, `color` with `!important`): inset `box-shadow: inset 0 0 0 100vmax <opaque bg>`, `-webkit-text-fill-color`, `caret-color`; the fill must be opaque and legible via `light-dark()` (UA text is `FieldText`); the rule replaces other `box-shadow` (repeat focus-ring shadows); `-webkit-text-fill-color` does not change `currentColor`. (source) `-webkit-box-shadow: 0 0 0 1000px`. — Apple silent
- [CONSIDER] Old Chrome/Safari know only `:-webkit-autofill`: wrap `input:is(:autofill, :-webkit-autofill)` so an unknown pseudo does not kill the rule; no JS fallback. (source) — Apple silent

### ime-safe-enter-submit
Pass: 4, 7 · Baseline: limited per guide data (`isComposing`: Chrome 56, Edge 79, Firefox 31; Safari listed unsupported though the body treats it as supported with an ordering bug) · Guide: forms/ime-safe-enter-submit
Legacy: chat, search, rename or command-palette handlers submitting on `keydown` with `event.key === 'Enter'` (or migrated from `keyCode === 13`) without a composition check.
Modern: in the Enter `keydown` handler call `event.preventDefault()`, then `if (event.isComposing) return;`, then `form.requestSubmit()`; applies to any custom Enter handler, `<textarea>` and single-line `<input>` (drop the `!shiftKey` test for inputs).
- [SHOULD] Custom Enter handlers check composition (CJK input is broken otherwise); not a WCAG item. (source) `addEventListener('keydown'` + `'Enter'` without `isComposing`/`229`. (manual) test with a Japanese, Chinese or Korean IME. — Apple silent
- [SHOULD] Safari (WebKit 165004): `compositionend` runs before the confirming Enter `keydown`, so `isComposing` is already false. Fix 1 (recommended): also check `event.keyCode === 229` inside the `key==='Enter'` gate (legacy `keyCode===13` handlers were already IME-safe). Fix 2: record `compositionend` `event.timeStamp` (never `Date.now()`/`performance.now()`) and block if `Math.abs(keydown.timeStamp - last) < 50`. (source) — Apple silent
- [SHOULD] Native implicit form submission needs no handling; `preventDefault` also stops the second implicit submission in an `<input>` in a `<form>`; `Cmd/Ctrl+Enter` shortcuts need no IME guard; keep an explicit `<button type="submit">` and label every input. (source) — Apple silent

### sms-otp-form
Pass: 2, 4, 6, 7 · Baseline: limited (WebOTP: Chrome/Edge 93, Safari 27 Sep 2026, no Firefox; Permissions-Policy `otp-credentials`: Chrome/Edge 108 only) · Guide: forms/sms-otp-form
Legacy: six `maxlength=1` OTP boxes with auto-advance, `type=number`/`type=tel` OTP, copy-paste-from-SMS flows, a WebOTP script calling `form.submit()`, no origin-bound SMS format.
Modern: one `<input type="text" inputmode="numeric" autocomplete="one-time-code" pattern="\d{6}" maxlength="6" required>` in a `<form method=POST>` with `<button type=submit>`; WebOTP via `navigator.credentials.get({otp:{transport:['sms']}, signal})` behind `'OTPCredential' in window`.
- [SHOULD] One field, not split boxes: split digits break autofill, paste and screen readers (the guide names no WCAG number; a split form that also blocks paste is 3.3.8, see references/augment/a11y-cognition-ethics-i18n.md); fake a segmented look with `letter-spacing` + monospace on one input. (DOM) `input[maxlength="1"]` sequences, OTP `type=number|tel` (spinners, dropped leading zeros, wheel changes), missing `autocomplete=one-time-code`. — adds to Apple
- [SHOULD] Hint above the input linked with `aria-describedby`; font-size at least 16px; `min-height:48px`. (DOM) — adds to Web: see references/web-mapping.md Targets
- [CONSIDER] SMS last line `@example.com #123456`: `@` first char of the final line, host only (no scheme, port or path), exactly one space, human-readable code sentence first. Needs a Secure Context. (manual) — Apple silent
- [SHOULD] WebOTP listener starts when the OTP step is active and aborts on submit, resend and unmount via `AbortController`; on success set `input.value = otp.code` and `form.requestSubmit()`, never `form.submit()` (skips submit handlers and validation); ignore `AbortError`. (source) `form.submit()` in OTP code, `navigator.credentials.get` without `AbortController`. — Apple silent
- [CONSIDER] Cross-origin iframe (3DS): SMS line `@shop.example #123456 @bank.example`; parent header `Permissions-Policy: otp-credentials=(self "https://bank.example")`; `<iframe allow="otp-credentials" title="...">`. Do not polyfill WebOTP; fallback tiers are Safari's `one-time-code` keyboard suggestion, then manual numeric entry. Absence of WebOTP is never a finding. (source) — Apple silent
- [CONSIDER] SMS OTP is exposed to SIM swap and interception; prefer passkeys for primary auth. (manual) — Apple silent

### form-fields-automatically-fit-contents
Pass: 3, 7 · Baseline: newly (`field-sizing`, since 2026-06-16: Chrome/Edge 123, Firefox 152, Safari 26.2) · Guide: forms/form-fields-automatically-fit-contents
Legacy: JS autosize libraries for textareas (`scrollHeight` resize on input), hidden-mirror-div hacks, `size`/`cols` recomputed by script.
Modern: `field-sizing: content` on input/textarea/select, with `min-inline-size` + `max-inline-size` on inputs, fixed `width` + `min-block-size: 3lh` + `max-block-size: 10lh` on textareas, `max-inline-size` on selects.
- [SHOULD] (source) `textarea.*scrollHeight`, `autosize` imports, `data-replicated-value`. (DOM) textarea with `overflow:hidden; resize:none` plus an inline JS height. — Apple silent
- [SHOULD] Explicit `width`/`height` override `field-sizing: content`: reset to `auto|fit-content` (and `height: auto` on textareas) if global CSS sets `width:100%`; flex/grid containers stretch children, so `align-self: start` / `justify-self: start`. (source) — Apple silent
- [SHOULD] Without a min size an empty input collapses and is unclickable; without a max it grows unbounded; a textarea keeps a fixed width or it shrinks when a long placeholder is replaced. (DOM) — Apple silent
- [CONSIDER] Fallback is graceful (fixed size); the `@supports not (field-sizing: content)` grid + `::after attr(data-replicated-value) " "` mirror is optional unless dynamic growth is critical. (source) — Apple silent

### required-field-feedback
Pass: 2, 5, 6 · Baseline: widely (`:user-valid`/`:user-invalid` since 2023-11-02) · Guide: forms/required-field-feedback
Legacy: red-on-load required fields via `:invalid`; `touched`/`dirty` classes toggled by `onBlur` JS; colour-only error state; asterisk read by screen readers; submit disabled until valid.
Modern: `required` + `input:user-invalid` (border + background shift) + a visible error element shown by `input:user-invalid + .error-msg`; a JS bridge syncs `aria-invalid` and `aria-describedby`; submit stays enabled.
- [MUST] An icon or distinct non-colour indicator beside the error text (1.4.1, 3.3.1); the icon needs a text alternative (`role="img" aria-label="Error"`) or every message is worded as an error, applied consistently. (DOM) — Apple silent
- [SHOULD] Derive `aria-invalid="true"` from `:user-invalid`, not `checkValidity()` (already false when tabbing an untouched field); start every field at `aria-invalid="false"` (Firefox/Safari expose empty required as invalid on load; Chromium not after interaction unless `aria-invalid=true`). (DOM) required inputs with no `aria-invalid`. — Apple silent
- [SHOULD] Put the error id in `aria-describedby` only while invalid (`data-error="<id>"`); hidden text referenced by `aria-describedby` is still announced. (DOM) `aria-describedby` pointing at `display:none` error nodes on load. — Apple silent
- [SHOULD] One polite `aria-live` region per page, about 500 ms delay, never a live region per message (shown-not-changed regions announce unreliably); after a failed submit move focus to the first invalid field. (DOM) error `div`s each with `aria-live`. — Apple silent
- [SHOULD] Listeners: `blur` (capture), `input`, `change` (checkbox/radio), `invalid` (capture, does not bubble), `reset` (via `setTimeout`, the UA clears state after the event); leave a server-set `aria-invalid="true"` alone. `:user-invalid` matches only after type-then-leave empty or a submit attempt. (source) — Apple silent
- [SHOULD] Asterisk as `<span aria-hidden="true">*</span>` explained once ("Fields marked * are required"), since `required` already announces; `.visually-hidden:where(:not(:focus-within,:active))` for the live region. (source) `.touched`/`.dirty`, `disabled` on submit. — Apple silent
- [CONSIDER] Fallback if `:user-invalid` is unsupported: `:is(:user-invalid, .user-invalid-fallback)` (an unknown pseudo drops a plain selector list) plus WeakMap JS using `validity.valid`, not `checkValidity()` (which fires `invalid`). (source) — Apple silent

### select-menu-interaction
Pass: 2, 5, 6 · Baseline: widely (`:user-valid`/`:user-invalid` since 2023-11-02) · Guide: forms/select-menu-interaction
Legacy: a required select showing an error on load because the placeholder option has `value=""`; scripted `blur` handlers toggling `.error` on selects.
Modern: `<select required>` whose first option is `value="" disabled selected`; style `select:user-invalid` and reveal `.error-msg` by sibling selector; same aria-invalid/aria-describedby bridge as required-field-feedback.
- [SHOULD] A select counts as interacted if its value changes (even back to default) before blur, or on submit; some browsers also count open-then-close without choosing; mobile OS pickers fire blur differently: test on real devices. (manual) — Apple silent
- [MUST] Error text carries an icon or non-colour cue (1.4.1); error id in `aria-describedby` only while invalid; single polite live region; focus the first invalid select on failed submit. (DOM) required select with no `aria-invalid`; `select:invalid` styles. — Apple silent
- [CONSIDER] Fallback `:is(:user-invalid, .user-invalid-fallback)` plus the same WeakMap JS. (source) `select` + `onblur`/`.touched`. — Apple silent

### validate-input-after-interaction
Pass: 2, 5, 6 · Baseline: widely (`:user-valid`/`:user-invalid` since 2023-11-02) · Guide: forms/validate-input-after-interaction
Legacy: `:invalid` styling that errors while typing "user@gm"; `keyup` validators; colour-only red borders; password rule lists that only turn red; hint text under the input.
Modern: native attributes (`type=email`, `pattern`, `required`, `minlength`) + `input:user-invalid` for error, `:user-valid` for optional success, error text revealed via `input:user-invalid + .error-msg`.
- [SHOULD] Format hints and password rules go above the input: autofill popovers and keyboards cover them. (DOM) `.hint` after `input`; password input with no `aria-describedby` rules. — Apple silent
- [MUST] Error text visible with an icon (`role=img aria-label="Error"`) or every message worded as an error, and says how to fix ("Enter an email address in the format you@example.com") (1.4.1, 3.3.1). (DOM) — Apple silent
- [SHOULD] Error id added to `aria-describedby` after any hint, only while invalid; a failed submit auto-focuses the first invalid field and counts as interaction. (DOM) `[aria-live]` on every `.error-msg`. — Apple silent
- [SHOULD] Password: `pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z])(?=.*[\W_]).{8,}"` plus `minlength=8` (composition rules conflict with NIST/NCSC, see overrides); its own error text, since a red rules list alone does not say what is wrong; `.field:has(input:user-invalid) .rules-list` highlight; hide satisfied rules with `visibility:hidden`, not collapse (layout shift between mousedown and mouseup loses the submit click); never hide the rules entirely until valid. (source) — Apple silent
- [SHOULD] `pattern` is a full match (implied `^...$`); `type=email` is permissive (`user@localserver` passes): add custom validation if stricter. (source) `:invalid` selectors, `keyup`/`input` validators showing errors. — Apple silent
- [CONSIDER] Same aria-invalid announcer script, `:is(:user-invalid, .user-invalid-fallback)` fallback, WeakMap JS fallback and `.visually-hidden` live region as required-field-feedback. (source) — Apple silent

## Form controls: styling and custom pickers

Customizable select (`appearance: base-select`, `::picker(select)`, `<selectedcontent>`, `::picker-icon`, `::checkmark`) is Chrome/Edge 135, Safari 27 (Sep 2026), no Firefox, and drops the iOS native wheel picker. Present without a working plain-select fallback is the defect; a plain `<select>` is never a finding.

### animated-select-picker
Pass: 4, 6, 7 · Baseline: limited (Customizable select: Chrome/Edge 135, Safari 27 Sep 2026, no Firefox) · Guide: forms/animated-select-picker
Legacy: JS-built animated dropdowns (div listbox + show/hide + transitions + z-index stacks) used in place of `<select>`; or a native select with no motion or state design.
Modern: `appearance: base-select` on both `select` and `select::picker(select)`; animate the top-layer picker with `transition: display, overlay, opacity ..., height ...`, `@starting-style` for the open state, optional `interpolate-size: allow-keywords` on `:root`; rotate `::picker-icon` via `:open::picker-icon`; trigger is `<button><selectedcontent></selectedcontent></button>` inside the select.
- [SHOULD] Keep `allow-discrete` out of the `transition` shorthand (old browsers drop the whole declaration): a separate `transition-behavior: allow-discrete` after it. The `@starting-style` rule targets `.x:open::picker(select)`. (source) `transition:.*allow-discrete`. — Apple silent
- [SHOULD] Wrap motion in `prefers-reduced-motion: reduce` (guide uses `transition: none !important`). (source) no guard. — adds to Web: see references/web-mapping.md Color, contrast, preferences
- [SHOULD] Never `overflow: hidden` on `::picker(select)`: options must stay reachable at high zoom or short viewport; no ad-hoc scroll locking, let the top-layer backdrop dismiss. (DOM) `select:open` picker computed `overflow`. — Apple silent
- [SHOULD] Set picker `color` together with `background` so dark color-scheme pages stay readable; the checked option needs more than colour (guide pairs bold + background). (screenshot) — Apple silent
- [SHOULD] Decorative inline SVGs in options set `aria-hidden="true"`. (DOM) — Apple silent
- [SHOULD] `base-select` removes longest-option auto width: set width or flex/grid constraints; keep `name`, `<label for>` and `value` on options; option SVG/div content is stripped in non-supporting browsers, so option text stands alone. (source) custom `[role=listbox]`/`.dropdown` replacing a select. — Apple silent

### branded-select-styling
Pass: 3, 7, 8 · Baseline: limited (Customizable select: Chrome/Edge 135, Safari 27 Sep 2026, no Firefox) · Guide: forms/branded-select-styling
Legacy: a JS custom dropdown (Select2/Chosen-style, `div` listbox) built to match brand; heavy `-webkit-appearance:none` select + background-image arrow.
Modern: `appearance: base-select` on `select` and `select::picker(select)`; optional `<button><selectedcontent></selectedcontent></button>`; style `::picker(select)`, `::picker-icon`, `option::checkmark`, option padding and hover; the picker is top layer, so no `z-index` fights.
- [SHOULD] Do not use it if you rely on the OS native picker (iOS wheel): `base-select` opts out of native mobile UI. (manual) — Apple silent
- [MUST] Text contrast meets 1.4.3 (4.5:1; 3:1 only for large text and UI parts); the guide quotes at least 3:1 with the background, ad-hoc colours are the author's job. (DOM) — Apple silent
- [SHOULD] Sizing by longest option disappears: set width; keep `name`, `<label>`, `value`s. Non-supporting browsers strip tags inside `<option>` and may ignore `<button>`/`<selectedcontent>`, so plain text must read well. `CSS.supports("appearance","base-select")` for detection only; no polyfill. (source) Select2/Choices/react-select imports; `select { appearance:none; background:url(arrow) }`; `<select>` replaced by `[role=combobox]`. — Apple silent

### custom-select-picker-layouts
Pass: 2, 4, 6 · Baseline: limited (Customizable select, as above) · Guide: forms/custom-select-picker-layouts
Legacy: grid/swatch/emoji/variant pickers built from divs + JS roving tabindex where a select with grid-laid options would do.
Modern: `appearance: base-select` on select and picker; `select:open::picker(select) { display:grid; grid-template-columns: repeat(2,1fr); }`; options are flex/grid cards; selected state via `option:checked`; optional `::checkmark` restyle; rich selected value via `<button><selectedcontent>`.
- [SHOULD] Declare the grid on `select:open::picker(select)`: `display` on `select::picker(select)` alone makes the picker visible while closed. (source) `select::picker(select){display:` without `:open`. (DOM) — Apple silent
- [SHOULD] Selected state uses several cues (colour, border thickness, checkmark), at least one at 3:1 against the background; the focus indicator also 3:1 (1.4.11). (screenshot) — Apple silent
- [CONSIDER] `::checkmark` behaves like a `::before` with `content:"✓" / ""`, placed first, `visibility:hidden` when unselected; nudge optical centring with `padding-right`/`padding-left`, not logical padding. `<selectedcontent>` without a wrapping `<button>` becomes picker content. (source) — Apple silent
- [MUST] WCAG 2.1.1: Keyboard: native does only Up/Down, Left/Right need scripted `keydown` using `getBoundingClientRect()`; Up/Down stay sequential through all options (flow in columns or `<optgroup>`) so screen reader users reach every option; roles cannot be overridden and `role="grid"` is not allowed in `::picker()`; otherwise build a popover + anchor positioning + `role=grid` component. (manual) swatch/emoji grids as `div[role=listbox|radiogroup]`. — Apple silent

### rich-media-picker
Pass: 2, 6, 8 · Baseline: limited (Customizable select, as above) · Guide: forms/rich-media-picker
Legacy: heavy JS rich dropdowns (avatar, icon, description rows) re-implemented with `role=listbox` divs.
Modern: `appearance: base-select` on select and picker; `<button><selectedcontent></selectedcontent></button>` mirrors the chosen option; SVG, images and text blocks inside `<option>`; picker sized with `width: anchor-size(width)`; checked state via `option:checked`.
- [SHOULD] Opt in both `select` and `::picker(select)`, else normal rendering; parser behaviour changes for select contents. (source) — Apple silent
- [MUST] A visible label (3.3.2); options carry visible text, never image or colour only. (DOM) — Apple silent
- [SHOULD] When open, the selected option is visibly identifiable (icon, contrasting outline different from focus/hover, or contrasting background); the guide pairs background + bold title and hides `::checkmark`. (screenshot) — Apple silent
- [SHOULD] Fallback browsers flatten an option to one string ("Frontend Developer React, Vue, CSS"): add visually-hidden text and full stops ("Frontend Developer. Responsibilities include: React, Vue, CSS"). (manual) — Apple silent
- [SHOULD] Never override option text with `aria-label`; no interactive elements or semantics inside `<option>` (screen readers do not announce them); no `z-index` on the picker; optionally hide `.option-desc` inside `selectedcontent`; decorative SVGs `aria-hidden="true"`. (DOM) `option` containing buttons/links. (source) `option` with `aria-label`; picker `z-index`. — Apple silent

### brand-consistent-forms
Pass: 3, 8 · Baseline: limited (`accent-color`: Chrome/Edge 93, Firefox 92, Safari 26.2) · Guide: forms/brand-consistent-forms
Legacy: rebuilt checkboxes/radios/range/progress (hidden input + styled span) only to recolour them; `-webkit-appearance:none` restyle for colour alone.
Modern: `accent-color: var(--brand)` on `body`/`form`/control, paired with `color-scheme: light dark`; lighten the brand in dark mode.
- [SHOULD] `accent-color` tints only checkbox, radio, range and progress; do not rebuild them for colour alone. (source) custom `.checkbox`/`.radio` on hidden inputs. (DOM) computed `accent-color` is `auto` on branded pages. — Apple silent
- [MUST] Do not trust automatic contrast: Safari (WebKit bug 244233) and Android Chrome (Chromium bug 343503163) can fail to invert the checkmark, leaving invisible controls; keep at least 3:1 base contrast with the background (1.4.11). (screenshot) — Apple silent
- [CONSIDER] A custom fallback via `@supports not (accent-color: ...)` is optional progressive enhancement (the guide says "must", see overrides): visually-hidden input (never `display:none`) + `span::before` box, `:focus-visible` outline on the pseudo box, `✓` via `::after`; range/progress via separate `::-webkit-*` and `::-moz-*` blocks; optional JS sets `--progress` when `!CSS.supports('accent-color','auto')`. Wrap label text in `<span>` for sibling selectors. (source) — Apple silent

### slider
Pass: 3, 4, 6 · Baseline: mixed (`accent-color` limited; `progress()` newly 2026-09-01; typed `attr()` limited, Safari unsupported) · Guide: forms/slider
Legacy: a slider rebuilt from `div`s + pointer handlers; `<input type=range>` with `::before/::after` hacks; one comma-joined `::-webkit-slider-thumb, ::-moz-range-thumb` rule.
Modern: native labelled `<input type="range" min max step value>`; recolour with `accent-color`; full styling `appearance:none; margin:0; border:0` + separate `::-webkit-slider-runnable-track`/`::-webkit-slider-thumb` and `::-moz-range-track`/`-progress`/`-thumb` blocks driven by custom properties (`--slider-track-size`, `--slider-thumb-size`).
- [SHOULD] Use native range; `[role=slider]` on a div is the defect. (DOM) `[role=slider]` on a div. — adds to Web: see references/web-mapping.md Targets
- [SHOULD] Never combine vendor pseudo-selectors in one list (an unknown pseudo drops the whole rule). (source) `::-webkit-slider-thumb,` + `::-moz-range-thumb` in one selector. — Apple silent
- [SHOULD] No `::before`/`::after` on slider pseudo-elements: generated content on form controls is not interoperable. (source) `::-webkit-slider-thumb::before|after`. — Apple silent
- [MUST] WCAG 1.4.11 and 2.4.7: Track at least 3:1; visible `:focus-visible` outline (guide: 2px, 4px offset) at least 3:1 and not colour alone; generous hit area (`block-size: 2.5rem`); never `outline:none` with no replacement. (DOM) range inputs with `appearance:none` and `outline:none`. — adds to Apple
- [CONSIDER] `accent-color` is not a complete slider API (thumb/track/fill UA-dependent); centre the WebKit thumb with `margin-block-start: calc((track - thumb)/2)` (Firefox centres itself); WebKit/Blink have no `-progress`, so JS sets `--control-value` on `input` and `--slider-progress: calc(progress(var(--control-value), var(--attr-min), var(--attr-max)) * 100%)`; if `progress()` is unsupported use the `@supports not (opacity: progress(1,0,100))` calc; if typed `attr()` is unsupported sync `--attr-min/--attr-max` from `slider.min/max`. RTL: `&:dir(rtl) { --slider-direction: to left }`. (source) — Apple silent
- [SHOULD] A formatted value or unit is exposed in DOM text and `aria-valuetext` is updated; a tooltip following the thumb uses CSS anchor positioning. (DOM) — Apple silent

### switch
Pass: 2, 6, 8 · Baseline: limited (`<input type=checkbox switch>`: Safari 17.4 only; `accent-color` limited) · Guide: forms/switch
Legacy: `div role="switch"` toggles with JS, hidden-checkbox + CSS slider hacks, `button` toggles with manual `aria-checked`.
Modern: `<input type="checkbox" switch>` with an associated `<label>` (wrapping or `for`/`id`); read `.checked` on `change`/`input` (not `.value`); colour with `accent-color`; keep native form submission; style the input so it does not depend on label structure.
- [MUST] Whatever is built is labelled, keyboard operable and has a visible `:focus-visible` outline at least 3:1 against adjacent colours (4.1.2, 2.4.7, 1.4.11; guide example `outline: 3px`, `outline-offset: 4px`). (DOM) `[role=switch]` on non-input elements, `button[aria-checked]` toggles. — Apple silent
- [CONSIDER] Not in Chrome, Edge or Firefox: absence of `switch` is never a finding. Load `input-switch-polyfill` only when `!('switch' in HTMLInputElement.prototype)` (adds `role="switch"`, `appearance:none`, syncs accent-color, drag support); an unconditional load is the defect. (source) — Apple silent

## Accessibility: structure, names, focus, announcements and text scale

### accessibility
Pass: 2, 4, 5, 6 · Baseline: mixed (mostly widely; `aria-description` and `inert` assumed, no support caveat in the guide: never rely on `aria-description` for essential information) · Guide: accessibility/accessibility
Legacy: div/span fake headings, layout tables, `<div role="button">`, placeholder-only labels, `outline:none` with no replacement, positive tabindex, `aria-hidden` on focusable items, custom focus-trapped modals, iframes without title, missing `lang`/`<title>`, icon buttons with no name, `touch-action:none` on swipe widgets, missing alt.
Modern: native HTML first; each rule below. Testing is axe/Lighthouse plus keyboard-only and real screen readers (JAWS+Chrome, NVDA+Firefox, Narrator+Edge, VoiceOver+Safari, TalkBack+Chrome); score is not usability.
- [MUST] Real `h1-h6` (no div/span headings), nested by importance (1.3.1). One `h1` (a `<dialog>`/role=dialog may have its own), no skipped levels and no headings inside `<summary>` are best practice, not WCAG failures. (DOM) `div/span` with heading-like computed font-size/weight and no heading role. — Apple silent
- [SHOULD] Landmarks `header/nav/main/aside/footer`, one `<main>`, label multiple `<nav>` (`aria-label="Primary"`), do not label a `<section>` to make a `region` except as last resort. (DOM) — Apple silent
- [MUST] Tables: `table/caption/th scope=col|row`, never for layout, splitting complex tables (spans, nesting) is best practice, not a 1.3.1 failure. Lists: `ul`/`ol` for real lists, not for separate paragraphs or checkbox/radio groups. (DOM) `table` with `role=presentation` or only layout. — Apple silent
- [MUST] Skip link before repeated nav (2.4.1), at most 1-2; its target needs `tabindex="-1"` for magnifiers, on the first heading (`<h1 id=content tabindex=-1>`), not a wrapper with focusable children (breaks the sequential focus start point); content before that heading is skipped. (manual) — Apple silent
- [SHOULD] Native HTML over ARIA; no redundant roles (`ul role=list`, `nav role=navigation`, `required aria-required`). Safari strips list semantics from `ul/ol` with `list-style:none` or flex/grid outside nav, so `role="list"` is then required (the one allowed redundant role). (source) `div role="button"`. — Apple silent
- [MUST] No interactive ARIA role on a structural element (`li role=button` wrong, use `li > span role=button`; `ul role=tree` with `li role=treeitem` is fine); a role must behave like its pattern (`role=tab` needs tab keyboard behavior); custom toggles expose `aria-expanded`/`aria-pressed` (4.1.2). (DOM) `li[role=button]`. — Apple silent
- [MUST] WCAG 4.1.2 and 2.5.3: Names: native `label/caption/legend/figcaption`; `label for/id` always (voice control needs it even if nested); prefer `aria-labelledby` over `aria-label` when a visible label exists; `title` is not a name (except iframe); placeholder is not a name; no `aria-label` on plain div/span. (DOM) `input,select,textarea` with no accessible name; `[role=presentation|none]` on interactive. — Apple silent
- [MUST] Visible text is inside the accessible name (2.5.3); distinct names for same-looking different actions ("Edit" x3) and for links to different `href` targets (4.1.2); descriptions via `aria-describedby` (visible) or `aria-description` (non-visible) (1.3.1); `aria-invalid="true"` is the only attribute that earns a description (the actual error text) and only while the error is present. (DOM) — Apple silent
- [SHOULD] Links to the same target share one accessible name; no role word or state in the label; do not stuff descriptions or errors into the label; never interactive links inside an `aria-describedby` target. (DOM) — Apple silent
- [MUST] Document: `lang` on `html`, `lang` on foreign parts (3.1.2), unique front-loaded `<title>`, updated on SPA transitions, never empty; iframes have `title` and no `scrolling=no`/`overflow:hidden`. (DOM) `html:not([lang])`, `iframe:not([title])`, `iframe[scrolling=no]`. — Apple silent
- [MUST] WCAG 2.4.3: Keyboard: logical tab order; `tabindex` only 0/-1, never above 0, none on natively focusable or static elements; `disabled` removes from tab order while `aria-disabled` keeps focus (block activation in JS); custom button-like: Enter on keydown, Space on keyup with `preventDefault` on Space keydown, and never on native controls; tab order is right-to-left in RTL. (DOM) `[tabindex]` greater than 0. — Apple silent
- [MUST] Focus: a suppressed native indicator needs a replacement at least 3:1 against adjacent content (2.4.7, 1.4.11); never hide a focusable element with `aria-hidden="true"`. (DOM) computed `outline-style:none` on `:focus-visible` with no box-shadow/border change. (source) `outline:\s*(none|0)`, `:focus\b` without `-visible`. — adds to Apple
- [SHOULD] Style `:focus-visible`, not `:focus`; prefer the native indicator; prefer `outline` over `box-shadow` (with a `forced-colors` outline fallback if box-shadow), paired with `outline-offset`. (source) — Apple silent
- [SHOULD] Targets at least 24x24 via `min-block-size`/`min-inline-size` or padding (not width/height), except where a 24px circle centred on a smaller target intersects no other target's circle; bump on `(pointer: coarse)`; `touch-action: pan-y` for horizontal swipes, never `none` except canvas. (DOM) rect under 24px; (source) `touch-action:\s*none`. — adds to Web: see references/web-mapping.md Targets
- [MUST] WCAG 1.1.1: Media: `alt` on every img, `alt=""` decorative, no "image of"; inline SVG `role="img"` + `<title>` or `aria-label`, decorative SVG `aria-hidden="true"`; complex charts get `figcaption`/`aria-describedby` + data table; transcripts, `<track kind=captions>` WebVTT, audio description. (DOM) `img:not([alt])`. — Apple silent
- [SHOULD] CSS generated content uses `content: url() / "Save"` alt syntax and keeps meaning in the DOM (see accessible-generated-content). (source) — Apple silent
- [MUST] Forms: label every control, `aria-describedby` hints placed above the input, `autocomplete` tokens on personal-data fields (1.3.5), `required`, no context shift on focus or input. (DOM) — Apple silent
- [SHOULD] Live regions: `assertive`/`role=alert` only for critical, `polite` for status; no live region for "Loading..." (use `<progress>`); one polite plus one assertive region per page; debounce; delay when focus moves; never announce into `inert` DOM. (source) — Apple silent
- [MUST] Dynamic errors are announced through a live region or by moving focus to the error list (4.1.3). (manual) — Apple silent
- [SHOULD] Dialogs: native `<dialog>.showModal()`, no JS focus trap; custom overlays use `inert` on outside content (the overlay must not be a descendant of the inert node), `role="dialog"`, focus moved in. (manual) — Apple silent
- [CONSIDER] A `.visually-hidden:where(:not(:focus-within,:active))` pattern lets focusable hidden items (skip link) appear on focus; screen-reader-only text is a last resort. Custom elements can carry ARIA via `ElementInternals`, so empty markup does not prove no semantics. (source) — Apple silent

### accessible-error-announcement
Pass: 4, 6 · Baseline: widely (`:user-invalid`, since 2023-11-02; Chrome 119, FF 88, Safari 16.5) · Guide: accessibility/accessible-error-announcement
Legacy: `:invalid` styling (red on load), a `required` field announced "invalid entry" on first focus, an error `<span>` permanently referenced by `aria-describedby`, each error its own `aria-live`/`role=alert`, no focus move after a failed submit.
Modern: style with `:user-invalid`; mirror it to `aria-invalid` via JS on `blur/change/input/invalid`; fields start `aria-invalid="false"`; set `true` and add the error id to `aria-describedby` only while `:user-invalid` matches; announce errors appearing on leave via ONE page-level polite live region (about 500 ms delay); after a failed submit move focus to the first invalid field or an error summary.
- [SHOULD] Premature "invalid" announcement is a real accessibility bug, not by itself an A/AA failure (fits 4.1.3 and 3.3.1). Firefox and Safari expose empty `required` as invalid from load, so leaving `aria-invalid` unset still announces prematurely; Chromium does not expose it after interaction unless `aria-invalid="true"`. (DOM) required fields with `aria-invalid` unset or `true` before interaction. — Apple silent
- [SHOULD] Link the error in JS only while shown (`data-error="email-error"`), never in markup: text that `aria-describedby` references is announced even when hidden. (DOM) `aria-describedby` to a hidden error node; error `display:none` yet referenced. — Apple silent
- [SHOULD] A live region that is shown rather than changed is not announced reliably: no `role="alert"` on every field error. (source) `role="alert"` per field. — Apple silent
- [SHOULD] Native validation moves focus to the first invalid field; with `novalidate` do it yourself. `invalid` does not bubble (use capture); `reset` clears `:user-invalid` after the event, so resync in `setTimeout`; leave a server-set `aria-invalid="true"` alone. (manual) — Apple silent
- [CONSIDER] Fallback if `CSS.supports('selector(:user-invalid)')` is false: JS WeakMap dirty-state, class `.user-invalid-fallback`, `validity.valid` not `checkValidity()`; wrap in `:is(:user-invalid, .user-invalid-fallback)`. (source) `:invalid` selectors for visual errors. — Apple silent

### accessible-generated-content
Pass: 6 · Baseline: newly (CSS `content` alt text, 2024-07-09; Chrome 77, Edge 79, FF 128, Safari 17.4) · Guide: accessibility/accessible-generated-content
Legacy: `::before/::after` `content` carrying meaningful text, icons or arrows with no alt, glyph or emoji decoration announced by screen readers, alt that duplicates DOM text.
Modern: `content: url(icon.svg) / "Save";` for a meaningful image; `content: "text" / "";` to silence decorative text; meaningful labels, state and instructions stay in the DOM (WCAG F87).
- [SHOULD] Meaningful text in `content` is the defect (WCAG F87, a 1.3.1 failure technique): keep labels, state and instructions in the DOM. (source) `content:\s*["'url]` in `::before/::after` without ` / `. (DOM) `getComputedStyle(el,'::before').content` carrying meaning. (screenshot) icon-only controls rendered via pseudo-elements. — Apple silent
- [SHOULD] Use the alt argument only when it differs from the primary value and is not already in the DOM: `button.save::before { content: url() / "Save" }` next to `<button>Save</button>` reads "Save save". (source) — Apple silent
- [SHOULD] No empty alt on images (`content: url() / ""` is wrong, images are already presentational); do not describe emoji by official name (`"🎉" / "Yay!"` ok, `"🎉" / "celebration"` not). (source) — Apple silent
- [CONSIDER] Fallback: single-value `content: " →";` first, then `content: " →" / "";` so old browsers do not drop the whole declaration; for a non-empty alt, old browsers keep the image but lose alt, so put the label in the DOM (visually hidden span or `aria-label`). (source) — Apple silent

### respect-os-text-scale
Pass: 3, 6, 7 · Baseline: limited (`<meta name="text-scale">`: Chrome 146 / Edge 146 Mar 2026; no Firefox, no Safari; iOS Safari never follows Dynamic Type via it) · Guide: accessibility/respect-os-text-scale
Legacy: root `font-size` in px (`html{font-size:16px}`), px font sizes, fixed `height` on text containers, `white-space:nowrap` on sentences, px breakpoints driving text layout, `font-size: 5vw`, manual `env(preferred-text-scale)` use.
Modern: add `<meta name="text-scale" content="scale">`; size text with `rem`/`em`, unitless `line-height`, relative padding where coupled to text; let the browser scale the root; fluid type includes a font-relative term: `clamp(2rem, 1.25rem + 2vw, 4rem)`.
- [CONSIDER] The meta opt-in is progressive enhancement: its absence is not a defect (unsupported browsers degrade to 16px plus manual zoom, harmless). (DOM) `meta[name=text-scale]` absent on a mobile-facing site is at most a note. — Apple silent
- [SHOULD] With the opt-in set, never set `font-size` on `:root` or `html` (px, rem or calc) and never also `calc(1rem * env(preferred-text-scale))` (double scaling). `html{font-size:62.5%}` without the meta is a loupe addition: the guide is silent on it and cites no SC. (DOM) author-set `html` font-size; (source) `html\s*{[^}]*font-size:\s*\d+px`. — adds to Web: see references/web-mapping.md Text
- [MUST] Text containers grow: `min-height`/`min-block-size`, no fixed or tight `max-height`, no `nowrap` on sentences; 200% text resize and 320 CSS px reflow (400% zoom from 1280) with no loss and no 2-D scroll except essential content (1.4.4, 1.4.10). `repeat(auto-fit, minmax(min(100%,16rem),1fr))` for card grids. (manual) browser text zoom 200% and 320px width. — adds to Web: see references/web-mapping.md Text
- [SHOULD] Never size text purely in viewport units (`font-size:\s*[\d.]+vw` without rem/em); keep fluid max at most 2.5x min; container queries or `em`-based media queries over px breakpoints. (source) — Apple silent
- [MUST] Responsive breakpoints do not assume text stays at its default size; under OS text scaling and browser zoom text stays readable and content visible without overlap, clipping or horizontal scrolling (guide MUST; 1.4.4, 1.4.10). (manual) — adds to Web: see references/web-mapping.md Text

## Visual design: color, theming and scrollbars

### color
Pass: 3, 6 · Baseline: mixed (relative color syntax and `color-mix` named; no overall tag) · Guide: visual-design/color
Legacy: colour-only error/success/state cues; borderless low-contrast fields; no dark scheme; no forced-colors handling; lightness-tweaked tints via `oklch(from ...)`.
Modern: state never by colour alone; WCAG contrast; honour `prefers-color-scheme` + `color-scheme`; `forced-colors` fallbacks with system colors; tints via tokens or `color-mix(in oklab, ...)`. Contrast floors themselves: adds to Web, see references/web-mapping.md Color, contrast, preferences.
- [MUST] Never convey state by colour alone: add icon or text (1.4.1). (screenshot) state shown by hue only; (source) `color:red` in error styles with no icon. — Apple silent
- [MUST] Contrast: 4.5:1 normal text; 3:1 large (at least 24px, or at least 18.66px bold) and icons (1.4.3, 1.4.11); 3:1 for UI component boundaries and active states (input borders, checkmarks, switch thumbs, custom focus indicators); soft gradients or subtle inset/outset shadows may soften boundaries while still passing. (DOM) computed contrast of text, borders, focus ring. — adds to Web: see references/web-mapping.md Color, contrast, preferences
- [SHOULD] `@media (prefers-contrast: more)` only reinforces low-contrast accents; it does not fix a failing default. Honour `prefers-color-scheme: dark` plus `color-scheme`. (source) — Apple silent
- [SHOULD] Forced Colors: the UA overrides colors and removes `box-shadow`, `text-shadow`, gradients, maybe `border-image`, and `url()` backgrounds are unreliable: provide `@media (forced-colors: active)` fallbacks with system colors (`CanvasText`, `LinkText`, `ButtonText`, `Highlight`, `GrayText`); use `outline`/`border` for borders and state. (source) absent `forced-colors` block where `box-shadow` or a gradient carries a border. — Apple silent
- [SHOULD] `forced-color-adjust: none` only where colour is the information (syntax highlighter, swatch), setting both text and background. (source) — Apple silent
- [SHOULD] Tints: check for a design token first; do not adjust lightness in oklch/oklab (`oklch(from var(--x) 0.9 c h)`: no gamut mapping yet, unpredictable); `color-mix(in oklab, ...)` with white/black is safe but washes out; never `in oklch` with neutrals (Chromium bug 565837690: chroma below 0.02 gets powerless hue = 0deg magenta-red); a lightness adjustment of at most 30% may be combined. (source) `in oklch` in `color-mix` with white or gray. — Apple silent

### dark-mode
Pass: 2, 3, 7 · Baseline: mixed (`color-scheme` widely 2022-02-03; `light-dark()` newly 2024-05-13; `light-dark()` images newly 2026-09-14; `accent-color` listed "limited"; `image()` supported by no browser) · Guide: visual-design/dark-mode
Legacy: dark mode via only a JS class flip or per-component media queries; no `color-scheme` (white scrollbars, form controls and canvas flash in dark); duplicated dark stylesheets; `prefers-color-scheme` read in JS without a `change` handler.
Modern: `color-scheme` on the root, tokens via `light-dark()`. Preference handling and the toggle rule: adds to Web, see references/web-mapping.md Color, contrast, preferences.
- [SHOULD] `<meta name="color-scheme" content="light dark">` in `<head>` (reduces FOUC, may not eliminate flashes; the guide marks both this and the root declaration MANDATORY) AND `color-scheme: light dark` on `:root`/`html`, not only `body` (viewport scrollbar and canvas stay light). (DOM) computed `color-scheme` on `html` = `normal`. (source) `body {color-scheme}` only. — Apple silent
- [SHOULD] Keep raw light and dark values in custom properties, then `--x: light-dark(var(--x-light), var(--x-dark))`; `accent-color: light-dark(...)` on `html`; `scrollbar-color` with `light-dark()`; style `::placeholder`, `::spelling-error`, `::grammar-error`, `::selection`, `::search-text`, `::target-text`, `::file-selector-button` with `light-dark()`. (source) `prefers-color-scheme` repeated per component. — Apple silent
- [CONSIDER] `light-dark()` accepts images (both args the same type; wrap a colour in `image(<color>)`); `image()` unsupported anywhere: use `linear-gradient(blue 0 100%)`. Image fallback via an `image-set()` switch (`--light-type: ;`, `--dark-type: type("image/do-not-use");` flipped in the media query, then `@supports (background-image: light-dark(url("a"), url("b")))`); never `type("")` for the active option (drops every option); the switch does not follow subtree `color-scheme` or a manual toggle, so flip both variables yourself. (source) — Apple silent
- [SHOULD] Any `matchMedia("(prefers-color-scheme: dark)").matches` also handles its `change` event (functional, not WCAG). (source) `matchMedia(...prefers-color-scheme` with no `addEventListener('change'`. — Apple silent
- [SHOULD] Fallback without `light-dark()`: custom properties on `:root` plus `@media (prefers-color-scheme: dark)` nested in `:root` (guide marks it mandatory), optional `@supports (color: light-dark(white, black))`; media queries on `:root`, not per component; an element setting its own `color-scheme` (`pre, code {color-scheme: dark}`) must re-declare inherited colour properties like `accent-color`. Without `color-scheme` support browsers ignore it (light UI). (source) — Apple silent
- [SHOULD] Safari's accent-color indicators (checkmark, dot) stay white (light) or black (dark) and adjust the accent behind them: test important combos in both schemes in Safari; Chromium and Firefox pick a contrasting indicator. (screenshot) — Apple silent
- [SHOULD] Iframes: Chrome and Firefox propagate `color-scheme` to the embedded page's `prefers-color-scheme`, Safari does not (resolves to system): pass the theme via URL param or `postMessage`, set class or `color-scheme` on the iframe's `<html>`. (manual) — Apple silent
- [SHOULD] Do not reimplement native controls before using these hooks; do not animate `scrollbar-color` (WebKit flicker); optional tuning of pairs to surrounding chrome (dimmer light theme under OS dark); system colors (`canvas`, `canvastext`, `accentcolor`) are mostly too limited (check support). (screenshot) dark page with light scrollbars or inputs. — Apple silent

### contrast-color
Pass: 3, 6 · Baseline: newly (`contrast-color()`, since 2026-04-10; Chrome 147, Firefox 146, Safari 26) · Guide: visual-design/contrast-color
Legacy: per-state hard-coded text colours on a dynamic, theme or user-chosen background; JS luminance computations; text-shadow or stroke hacks to rescue contrast.
Modern: `color: contrast-color(var(--bg))` (resolves to black or white, targets at least 4.5:1 AA) next to `background-color: var(--bg)`, reading the same theme variable so the foreground follows the theme.
- [SHOULD] Foreground only: never `contrast-color()` for `background-color`; no separate hard-coded text colour per interaction state when the background is dynamic. (source) repeated `color: #fff` on themed or badge classes with variable `--*-bg`; JS `getLuminance`/`isDark` helpers. — Apple silent
- [MUST] A fallback for non-supporting browsers must still meet 1.4.3 where the background is user-controlled. It resolves only to black or white, so mid-tone backgrounds can fail AA either way: measure contrast; the fallbacks do not guarantee it. (DOM) contrast of text on theme-driven backgrounds. — Apple silent
- [CONSIDER] Fallbacks: known background, hard-code; variable background, relative colour syntax in `xyz-d65` (newly, 2024-09-16): `--y: max(0, sign(0.17913 - y)); color: color(from var(--color) xyz-d65 calc(var(--y)*0.9505) var(--y) calc(var(--y)*1.089))` (0.9505, 1 and 1.089 are D65 white; `sign()` has no support data). Lower quality: `-webkit-text-stroke` + `paint-order: stroke fill`, a translucent `::before` overlay (separate text element, z-index), `text-shadow` ("can look dirty"), an SVG feColorMatrix/feMorphology filter (separate span; inline the SVG for Safari versions with WebKit bug 320118 blocking external or data-URL filter refs). (source) — Apple silent

### browser-ui-theming
Pass: 2, 6, 7 · Baseline: mixed (per feature; guide gives none itself; `field-sizing`, `:user-invalid`, `appearance: base-select` and `::picker(select)` carry no data here, and the comment calls the customizable listbox "currently buggy") · Guide: visual-design/browser-ui-theming
Legacy: custom-built select/checkbox/scrollbar/selection/validation UI where CSS hooks suffice; `<input type=button|submit|reset>`; `:invalid` styling flagging empty required fields on load; `resize: none` textareas; `user-select: none` on content.
Modern: exhaust CSS hooks before re-creating native UI, since re-creating loses accessible semantics, keyboard handling, IME and AT integration.
- [SHOULD] Hooks: `::selection` for highlight colours; `accent-color` for brand on native controls; `color-scheme` for light/dark UA UI; `scrollbar-color` with thumb at least 3:1 against the track. (source) div-based fake selects/checkboxes with role handlers. — Apple silent
- [SHOULD] Validity: `:user-invalid`/`:user-valid`, not `:invalid`/`:valid`; exclude range sliders: `input:not(input[type="range"]):user-valid`. (source) `:invalid` selectors. — Apple silent
- [SHOULD] Text fields styled as normal text containers; `::placeholder`/`:placeholder-shown`; `field-sizing: content`; textarea `resize: vertical`, and `resize: none` only with an alternative (`field-sizing: content` or custom resize buttons). (source) `resize: none`. — Apple silent
- [SHOULD] Inline choices: checkbox/radio inside `<label>`, `label:has(:checked)`; custom checkbox/radio/switch via `appearance: none` + `::before`/`::after`; file input `::file-selector-button`; sliders `appearance: none` + `::-webkit-slider-thumb`/`::-moz-range-thumb` + `::-webkit-slider-runnable-track`/`::-moz-range-track`. (source) — Apple silent
- [SHOULD] Use `<button>`, never `<input type=button|submit|reset>` (a style preference stated absolutely; the elements are valid and accessible, so Minor at most). (source) `type="button|submit|reset"` on `<input>`. — Apple silent
- [MUST] WCAG 1.4.3 and 1.4.11: Contrast: 4.5:1 text, 3:1 large text (18pt, or 14pt bold) and 3:1 non-text adjacent colours. (DOM) — adds to Web: see references/web-mapping.md Color, contrast, preferences
- [SHOULD] `scrollbar-width` other than `auto` only if another way to scroll exists (the thumb target is too small for some users); `user-select: none` only on chrome (drag handles, toolbars), never content (breaks copy, translation, AT "read from here"). (source) `scrollbar-width: thin|none`, `user-select: none` on body/p. (DOM) computed `user-select`. — Apple silent
- [CONSIDER] Dropdown via `<select>` + `appearance: base-select` + `::picker(select)` (see branded-select-styling): limited availability. (source) — Apple silent

### adapt-scrollbar-to-contrast-preferences
Pass: 3, 6 · Baseline: newly (`scrollbar-color`, since 2025-12-12) · Guide: visual-design/adapt-scrollbar-to-contrast-preferences
Legacy: a scrollbar styled only for the default theme, low-contrast thumb/track with no high-contrast override; `::-webkit-scrollbar` as the only mechanism.
Modern: thumb and track in custom properties (`--scrollbar-thumb`, `--scrollbar-track`), applied with `scrollbar-color: thumb track`, overridden inside `@media (prefers-contrast: more)` (e.g. solid black on white).
- [MUST] The default thumb has at least 3:1 against the track even without the media query (1.4.11); on macOS overlay scrollbars the track may stay transparent, so the thumb needs contrast against both track and container background. (DOM) computed `scrollbar-color` pair below 3:1. (source) `scrollbar-color`/`::-webkit-scrollbar` without `prefers-contrast`. — Apple silent
- [SHOULD] Never animate or transition `scrollbar-color` (a WebKit bug flickers the scrollbar on every change). (source) `transition` including `scrollbar-color` or `all` on a scroller. — Apple silent
- [CONSIDER] Any computed `scrollbar-width` other than `auto`, or `scrollbar-color` other than `auto` (including inherited), disables `::-webkit-scrollbar` on that element. Legacy fallback (guide SHOULD when the styling matters and the target is Baseline widely) goes after the base rule inside `@supports not (scrollbar-color: auto)`; reset `scrollbar-width: auto` there if `thin` was set; `::-webkit-scrollbar` needs explicit width/height (8px thin, 12px default) or colours do not render; custom properties cascade to the webkit selectors. (source) — Apple silent

### customize-scrollbar-color-and-thickness
Pass: 3, 6 · Baseline: newly (`scrollbar-width` 2024-12-11; `scrollbar-color` 2025-12-12) · Guide: visual-design/customize-scrollbar-color-and-thickness
Legacy: `::-webkit-scrollbar` as the only styling (Chromium/Safari-only before 26.2); JS custom scrollbars.
Modern: on the scrollable container, `scrollbar-color: thumb track` (variables `--scrollbar-thumb`/`--scrollbar-track`) and `scrollbar-width: auto | thin | none`.
- [MUST] Thumb at least 3:1 against the track AND the container background where the track may be transparent (macOS overlay) (1.4.11). (DOM) computed `scrollbar-color`. — Apple silent
- [SHOULD] `scrollbar-width: none` hides the scrollbar but keeps scrollability; on content scrollable by mouse only it is an accessibility risk this guide omits (browser-ui-theming warns). (source) `scrollbar-width: none`. — Apple silent
- [CONSIDER] Same `@supports not (scrollbar-color: auto)` fallback as adapt-scrollbar-to-contrast-preferences (reset `scrollbar-width: auto`, explicit 12px/8px webkit size); optional ("progressive enhancement") unless the target is Baseline widely. (source) `::-webkit-scrollbar` without `scrollbar-color`. — Apple silent

## Visual design: typography and text layout

### typography
Pass: 3, 5, 6 · Baseline: mixed (`text-wrap: balance` newly; `pretty` limited) · Guide: visual-design/typography
Legacy: `px` font sizes, fixed heights on text containers, `vw`-only fluid type, full-width justified body, long measure, all-caps emphasis, pixel line-heights.
Modern: relative units, unitless line-height, resilient containers, bounded measure. Size floors: adds to Web, see references/web-mapping.md Text.
- [SHOULD] Unitless `line-height` (e.g. `1.5`); `overflow-wrap: break-word` or `anywhere` for long URLs; `text-align: start`; font-size in `rem`, `em` or %, not `px` (the px ban is not itself a WCAG failure since zoom still works). (source) `font-size: \d+px`, `line-height: \d+px`. — adds to Web: see references/web-mapping.md Text
- [MUST] No fixed `height`/`block-size` on text containers (buttons, badges, tabs, cards), use `min-block-size`; survive WCAG 1.4.12 text spacing (line-height 1.5, paragraph spacing 2em, letter 0.12em, word 0.16em) with no loss. (DOM) fixed `height` with text overflow under the 1.4.12 test CSS. (source) `height: \d+px` on buttons/tabs/badges. — Apple silent
- [SHOULD] Measure at most about 80 characters (`max-width: 60ch` as example; `ch` is the width of "0"); stricter practice is 45-75. (DOM) computed line length above 80ch. — Apple silent
- [SHOULD] Avoid `text-align: justify`; if used, add `hyphens: auto` (works only with a declared `lang`); no ornate or cursive body fonts; no all-caps for emphasis (use bold, `<em>`/`<strong>` when semantic); limit emphasis. (source) `text-align: justify` without `hyphens`. — Apple silent
- [MUST] 200% resize and reflow at 320 CSS px width without horizontal scroll (1.4.4, 1.4.10); no `white-space: nowrap` or fixed widths on running text. (screenshot) 320px reflow check. — adds to Web: see references/web-mapping.md Text
- [SHOULD] `text-wrap: balance` for headlines and `<th>`, `pretty` for long-form, deliberately and never on `*`, balance not on boxed elements (see improve-text-layout-and-legibility). (source) — Apple silent
- [MUST] Fluid type `clamp(2rem, 1rem + 5vw, 4rem)`: font-relative min and max, max at most 2.5x min so browser zoom (up to 500%) can still reach 200% (1.4.4); never bare `vw`; viewport units do not grow with zoom. (source) `font-size: \d+vw` without `clamp`. — Apple silent

### improve-text-layout-and-legibility
Pass: 3, 5 · Baseline: mixed (`balance` newly 2024-05-13; `pretty` limited: no Firefox) · Guide: visual-design/improve-text-layout-and-legibility
Legacy: orphan/widow words and ragged headings fixed with `<br>`, `&nbsp;`, manual width tweaks, or JS balancers (Balance-Text).
Modern: `text-wrap: balance` on short multi-line blocks (`h1`-`h6`, subheads, pull quotes, table headers); `text-wrap: pretty` on `p`, `blockquote`, `li` and long text.
- [CONSIDER] Both degrade to normal wrapping; absence is never a finding; JS balancer libraries are slow, last resort. (source) `<br>` inside headings/paragraphs, `&nbsp;` before the last word. (screenshot) one-word last lines. (DOM) computed `text-wrap-style` = `wrap` on headings. — Apple silent
- [SHOULD] Balance limit: about 6 lines in Chromium, about 10 in Firefox, then it reverts to normal wrap; never apply globally (`*`; binary-search cost is high); it does not shrink the container (empty space at the end), so avoid it on elements with visible boxes (border, background). (source) — Apple silent
- [SHOULD] `pretty` has extra cost (checks the last about 4 lines in Chromium; other engines may check the whole paragraph); benefits show at 3 or more lines; avoid global application on very text-heavy pages. (source) — Apple silent

### equal-width-text-lines
Pass: 3, 8 · Baseline: limited (`text-fit`: Chrome/Edge 150 Jun 2026 only; `text-box` limited; `text-wrap: balance` newly 2024-05-13) · Guide: visual-design/equal-width-text-lines
Legacy: poster headings hand-sized per line with fixed `font-size`s or `vw`, JS fitters (fitty, per-line scaling scripts), SVG `textLength` tricks.
Modern: each forced line a `<span style="display:block; white-space:nowrap">`; heading gets `text-fit: grow per-line-all 300%` with the base `font-size` as the minimum.
- [CONSIDER] Use `per-line-all`, not `per-line` (skips last and forced-break lines, scales nothing with one block per line); `grow` cannot combine with `shrink`, prefer grow + minimum size; always cap with a percentage. (source) JS font-fit libraries, `font-size: Nvw` per line. — Apple silent
- [CONSIDER] The container needs a definite inline size: `text-fit` does nothing on `fit-content`/`max-content` widths or content-sized flex/grid items; computed `font-size` is unchanged, so `em` spacing does not scale. (DOM) `text-fit` computed. — Apple silent
- [CONSIDER] Spacing: all forced lines, `text-box: trim-both cap alphabetic` per line + flex/grid `gap`; any free lines, no `text-box` (it trims only first and last), let `line-height` (at most 1) govern; `text-wrap: balance|pretty` on free lines. Needs big size variance between lines; best uppercase for Western scripts; grown text looks bolder. (screenshot) — Apple silent
- [CONSIDER] Fallback `@supports not (text-fit: grow)`: `width: fit-content; font-size: min(var(--text-fit-scale, 1) * 1em, 300%)` plus JS under `if (!CSS.supports('text-fit','grow per-line-all'))` that removes the old scale, reads all widths then writes (batching is required to avoid reflow per line) with a ResizeObserver on the lockup. Free lines have no faithful fallback: `clamp(2rem, 1rem + 5cqi, 5rem)` or load fitty conditionally. Chromium-only: a `text-fit` rule with no fallback is the defect. (source) — Apple silent

### precise-text-alignment
Pass: 3 · Baseline: limited (`text-box`: Chrome/Edge 133, Safari 18.2; no Firefox) · Guide: visual-design/precise-text-alignment
Legacy: magic-number negative margins or padding nudges so text looks vertically centred with icons, in badges and buttons, or flush with an image top; asymmetric padding to compensate font leading.
Modern: `text-box: trim-both cap alphabetic` (shorthand of `text-box-trim` + `text-box-edge`) on the text element; `trim-start cap alphabetic` for flush top alignment.
- [CONSIDER] `text-box` does not inherit: apply it on the text element itself (e.g. `.button-text`), not the flex container; always give both edges even when trimming one (`trim-start cap alphabetic`), the default `text` edge excepted; some fonts want `ex` instead of `cap`. (source) `margin-top: -Npx`/`padding-top` nudges on labels near icons. — Apple silent
- [CONSIDER] It trims only the first and last line (`line-height` still spaces inner lines); for headings, buttons and UI labels, not long-form body text, and not everywhere. Unsupported browsers show default leading; no fallback code, so absence is never a finding. (screenshot) text visually off-centre against an icon. (DOM) computed `text-box-trim`. — Apple silent

### visually-stable-font-fallbacks
Pass: 3, 7 · Baseline: newly (`font-size-adjust`, since 2024-07-25) · Guide: visual-design/visually-stable-font-fallbacks
Legacy: a web font swap that jumps size or causes CLS; a fallback with mismatched x-height; manual per-fallback `font-size` hacks.
Modern: `font-size-adjust: from-font` on the text container with the stack `"MyWebFont", "Arial", sans-serif`; `cap-height from-font` for all-caps headings, `ch-width` for monospace; or a literal number (e.g. 0.545).
- [SHOULD] A web font stack with neither `font-size-adjust` nor a `size-adjust`/`ascent-override`/`descent-override` fallback face is the signal; verify by blocking the web font in DevTools. (source) `@font-face`. (manual) CLS on font load. — Apple silent
- [CONSIDER] Doubt: `from-font` takes the metric of the first available font, which while the web font is unloaded is the fallback itself, so it may be a no-op until the swap; a literal ratio or `size-adjust`, `ascent-override`, `descent-override` on a local fallback `@font-face` is the reliable route (more work to compute). Unsupported browsers render natural size and shifts return. (source) — Apple silent

### visually-stable-mixed-fonts
Pass: 3 · Baseline: newly (`font-size-adjust`, since 2024-07-25) · Guide: visual-design/visually-stable-mixed-fonts
Legacy: inline `<code>` or alternate-theme fonts looking too big or small beside body text; per-element `font-size: 0.9em` hacks.
Modern: `font-size-adjust: from-font` on the container (matches nested fonts to the container's primary font x-height); when the adjusted font is not a child of the base font, a numeric ratio (`font-size-adjust: 0.51`, x-height / font-size of the primary font).
- [CONSIDER] Polish, not an accessibility failure: mismatched x-heights beside `code {font-size: .9em}` compensation is Minor at most. (source) mixed `font-family` blocks without `font-size-adjust`. (screenshot) — Apple silent
- [CONSIDER] Doubt: `font-size-adjust` inherits as the `from-font` keyword and resolves against each element's own first font, so a child with a different `font-family` likely is not matched; the numeric form is the dependable one. Guide's fallback `@supports not (font-size-adjust: from-font)` overrides `line-height: 1.6; font-size: 1.2rem`, arbitrary placeholders, or choose fonts with similar x-heights. Unsupported browsers render natural sizes. (source) — Apple silent

### custom-text-decorations
Pass: 3, 4, 6, 8 · Baseline: mixed (`skip-ink`: all newly 2026-05-07; `border-area` limited; `border-shape` limited; `inset`/`skip-spaces` no data in guide; `corner-shape` unsupported falls back to rounded corners) · Guide: visual-design/custom-text-decorations
Legacy: fake underlines via `border-bottom`, `background-image: linear-gradient` underline or `::after` boxes; `href="javascript:void(0)"` links; hover underline animated by `width`/`background-size`.
Modern: native `text-decoration`, the default; pseudo-element `border-shape`/`clip-path` for custom or draw-on; `background-clip: border-area` for gradient outlines; `corner-shape`; `border-shape` last. Order of choice is that sequence.
- [SHOULD] `text-decoration: underline solid currentColor max(1px, 0.08em)` + `text-underline-offset: 0.2em`, wrapped in `:where()` so overrides win; thickness about 0.06-0.1em body, 0.1-0.15em headings; offset 0.15-0.25em, more for dotted or wavy; solid for links, dotted for terms/abbr, wavy for annotations/errors; offset applies to underline only. (source) `border-bottom` on `a`, `background: linear-gradient(...) 0 100% / 0 2px` underline animations. — Apple silent
- [MUST] Inline links in text blocks stay distinguishable by more than colour (1.4.1): no `text-decoration: none` on content links without another cue; the hover-reveal recipe that trims the underline to zero at rest fails this (see overrides). (DOM) links with no computed `text-decoration-line` and no other cue. (screenshot) links distinguished by colour only. — Apple silent
- [SHOULD] Real links use `<a href>` (middle-click, copy-link, screen reader), `target="_blank" rel="noopener"`; underlined non-link text must not look like a link. (source) `javascript:void(0)`. — Apple silent
- [CONSIDER] `text-decoration-skip-ink`: keep `auto` for Latin (do not declare), `all` for CJK or mixed, `none` for very thick or decorative; `text-decoration-skip-spaces` only for `none` (cover padding) or `all` (per-word) and matters only with `white-space: pre`. (source) — Apple silent
- [CONSIDER] `text-decoration-inset` hover reveal (`0 100%` to `0 0`, positive trims, negative extends, % of inline size) only inside `@media (prefers-reduced-motion: no-preference)`, trigger `:is(:hover, :focus-visible)`; the draw-on `::after` with `border-shape: shape(...)` and `clip-path: inset(-1em 100% -1em 0)` to `inset(-1em 0 -1em 0)`, `pointer-events: none`, also only under no-preference motion. A missing `text-decoration-inset` degrades to a normal visible underline (no `@supports` needed). (source) — Apple silent
- [SHOULD] `clip-path` also clips focus rings and `box-shadow`: do not rely on outline on the clipped element; style `:focus-visible` with a colour or background change. (DOM) — Apple silent
- [CONSIDER] Draw-on underline without `border-shape`: a straight `border-block-end` on `.draw::after`, with the `block-size`, `border` and `border-shape` squiggle only inside `@supports (border-shape: circle(50%))`; the `clip-path` draw-on still works. (source) — Apple silent
- [CONSIDER] Outline text: `border: ... solid transparent` + gradient `background ... border-box` + `background-clip: border-area` (no Firefox); fallback is an opaque two-layer background (surface `padding-box` over gradient `border-box`) for flat backgrounds, or a masked `::before` (`mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude`) for transparent interiors, with `background-clip: border-area` only inside `@supports (background-clip: border-area)`; never settle for a plain solid border when the gradient is the design. `border-shape: polygon()` for tags and arrows replaces only the border, not the background; fallback `@supports not (border-shape: circle(50%))` with a transparent border, a `::before` and `clip-path: polygon(evenodd, outer..., inner inset by stroke)` (diagonal inner edges look slightly thinner); a rounded rectangle is acceptable only if the shape is purely decorative. `corner-shape: bevel|scoop|notch|square|squircle|round` with `border-radius` for corners. (source) — Apple silent

## Visual design: effects, masks and canvas

HTML-in-Canvas (`<canvas content="drawable">`, `drawElementImage`, `texElementSubImage2D`, `drawElementImageToTexture`, `updateElementGeometry`) is Chrome/Edge 157 (Nov 2026) only, no Firefox or Safari: present without an HTML overlay fallback is the defect; absence is never a finding. The suggested polyfill (`three-html-render`) is loaded from an unpinned CDN script with no SRI, a supply-chain smell: loupe asks for a pinned, self-hosted copy.

### visual-effects
Pass: 3, 6, 8 · Baseline: mixed (gradient interpolation space needs a pre-2024 fallback) · Guide: visual-design/visual-effects
Legacy: PNG/SVG pattern tiles for stripes, checkers or dots; image-based pie charts; flat single-layer shadows; `in srgb` gradient muddiness; gradients over text with unchecked contrast.
Modern: layered shadows, `filter: drop-shadow()`, blend modes with `isolation: isolate`, named interpolation spaces, hard-stop gradient patterns.
- [SHOULD] Layer multiple shadows; `filter: drop-shadow()` (not `box-shadow`) for non-rectangular shapes or transparent PNGs; `mix-blend-mode`/`background-blend-mode` for lighting, scoped with `isolation: isolate`. (source) `box-shadow` on PNG logos, `background: url(stripe.png)`. — Apple silent
- [SHOULD] Name the interpolation space in gradients and `color-mix()`: default `in oklab` (stays in gamut, can wash out between opposing hues); `in oklch` keeps chroma between distinct saturated hues but can leave gamut and must not be used for alpha fades or neutrals (Chromium bug 565837690, powerless hue gives a 0deg reddish tint); no `in srgb` without a specific reason (colour picker). (source) `linear-gradient(` without a space on colour transitions through gray. (screenshot) muddy midpoints. — Apple silent
- [CONSIDER] Pre-2024 fallback: `--in-oklab:;` set to `in oklab` inside `@supports (background: linear-gradient(in oklab, white, black))`; always keep a non-empty preamble when using the variable (`to bottom var(--in-oklab)`) or old browsers hit a syntax error; not needed for `color-mix()`. (source) — Apple silent
- [CONSIDER] Patterns via hard-stop gradients (position `0` fixup): stripes `linear-gradient(to right, c1 50%, c2 0) 0 / 2em`; diagonal `repeating-linear-gradient(-45deg, c1 0 1em, c2 0 2em)`; checkerboard `repeating-conic-gradient(c1 0 25%, c2 0 50%) 0 / 2em 2em`; polka via `radial-gradient` layers; pie `conic-gradient(c1 var(--p), transparent 0%) c2` with `border-radius: 50%`. (source) — Apple silent
- [MUST] Text or icons on gradients or patterns, and gradient-filled text, meet contrast against every stop: 4.5:1 text, 3:1 large (at least 24px or 18.66px bold) and icons (1.4.3, 1.4.11). (DOM) contrast against each stop. — Apple silent
- [SHOULD] CSS backgrounds are invisible to assistive tech (guide: 'Important', cites no SC): a gradient pie or bar chart is paired with a visible percentage or label or a semantic `<table>`/`<dl>`. (source) `conic-gradient` pie with no text. — Apple silent

### complex-shapes
Pass: 3, 8 · Baseline: widely (masks, since 2023-12-07) · Guide: visual-design/complex-shapes
Legacy: PNG/SVG overlay images or stacked pseudo-elements faking brush-stroke or organic shapes; `clip-path` used where soft edges are wanted.
Modern: `mask-image: url(shape.svg)` with `mask-size: cover; mask-repeat: no-repeat`, or `url(#id)` to an inline SVG `<mask>` with `maskContentUnits="objectBoundingBox"` (coordinates 0..1, scales with the element).
- [SHOULD] Inline SVG `<mask>` is luminance by default (white reveals, black hides, gray partial); image-file masks are alpha; override with `mask-type: alpha` (CSS or attribute). `clip-path` is for geometric shapes, a mask allows semi-transparency. (DOM) computed `mask-image`. (screenshot) organic edges built from image overlays. — Apple silent
- [CONSIDER] The guide marks `-webkit-mask-*` duplicates mandatory, teaser says never; since masks are widely available, a missing prefix is not a defect (see overrides). Fallback is an unmasked rectangle; keep content readable; optional `@supports (not (mask-image: url(x))) and (not (-webkit-mask-image: url(x)))` with `clip-path: inset(5% round 15px)`. (source) — Apple silent

### shaped-cutouts
Pass: 3, 8 · Baseline: widely (masks, since 2023-12-07) · Guide: visual-design/shaped-cutouts
Legacy: notched or shaped cards built with absolutely positioned background-coloured circles or images faking cutouts (breaks on non-flat backgrounds); `clip-path` on a text-bearing card that crops text.
Modern: choose by content. Images, icons, decoration: SVG `<mask>` directly (`mask-image: url(#id)`, `maskContentUnits="objectBoundingBox"`). Cards with text: leave the text container unmasked and mask an adjacent empty decorative element of the same background colour, with a shared `filter: drop-shadow()` on the parent. Simple geometry: `mask-image: radial-gradient(circle at 50% 0%, transparent 20px, black 21px)`.
- [SHOULD] Direct masking and pure gradients can crop text: give extra padding to clear the cut. (screenshot) clipped text near notches. (source) `mask-image` on a container with text. — Apple silent
- [CONSIDER] Inline SVG for masks: `width="0" height="0"`, `aria-hidden="true"`, `position:absolute`; extend the cutout path past the edge (x=1.1) to avoid subpixel seam lines; luminance default, `mask-type: alpha` for transparency; fallback is an unmasked rectangle with the identical background (the guide's `-webkit-mask-image` duplicates are not required). (source) — Apple silent

### teaser
Pass: 3, 5, 6 · Baseline: widely (masks 2023-12-07, `lh` unit 2023-11-21); newly (`backdrop-filter` 2024-09-16) · Guide: visual-design/teaser
Legacy: a semi-transparent white gradient overlay over truncated or paywalled text ("read more" fades); overlay hacks assuming a flat background; `-webkit-mask-image` duplicates.
Modern: `mask-image: linear-gradient(to top, transparent, black 3lh)` sized in `lh`, not percent; optional blur via a wrapper with `::after` carrying `backdrop-filter: blur(var(--blur))` and its own `mask-image`.
- [SHOULD] Masks and blur change paint only: content stays in the DOM, accessibility tree, find-in-page and copy. Leave no links or controls in the faded part (still focusable but unreadable; the guide cites no SC, 2.4.7 unverified); put the CTA after the masked element. Paywalled text is not protected by it. (DOM) focusable elements inside the faded region. (source) `linear-gradient(transparent, #fff)` overlay `::after` on article/paywall. — Apple silent
- [SHOULD] Only for content truncated at source; scroll hints, single-line overflow and plain ellipsis (`line-clamp`) use other guides. A CSS-truncated excerpt uses `max-block-size` + `overflow: clip` (not a scroll container); vertical writing modes flip the gradient to `left` (`vertical-rl`) or `right` (`vertical-lr`) via a direction variable. (source) — Apple silent
- [SHOULD] Blur rules: the pseudo-element goes on a parent of the faded element (`backdrop-filter` inside a masked element does not blur its text); bleed past the text on inline sides and end by at least the blur radius (snippet uses 2x) or blurred text is cut in a straight line; the fade starts before the blur (9lh fade, 5lh blur); keep the radius small (otherwise a ghost of sharp text). Progressive blur: 4-6 stacked overlays with growing `backdrop-filter: blur()` and overlapping mask bands; no SVG `backdrop-filter: url()` (no blur in Safari or Firefox). (screenshot) fade over text. — Apple silent
- [CONSIDER] No fallback is needed; no `-webkit-mask-image` declarations (conflict, see overrides). (source) — Apple silent

### visually-texture-content
Pass: 3, 8 · Baseline: widely (masks, since 2023-12-07) · Guide: visual-design/visually-texture-content
Legacy: grunge or paper texture faked by a PNG overlay on top of the content (the texture does not affect content transparency).
Modern: `mask-image: url('grunge.png')` with `mask-repeat: repeat; mask-size: 300px`; or a gradient mask (checkerboard via four 45deg gradients with `mask-size` and `mask-position`).
- [SHOULD] Content stays readable without the texture (guide: progressive enhancement); text loses contrast where the mask is transparent, so check the weakest region (loupe addition, guide cites no SC). (screenshot) texture over text. (source) absolutely positioned texture `<div>`/`::after` with `mix-blend-mode`. — Apple silent
- [CONSIDER] Default `mask-mode: match-source`: inline SVG `<mask>` luminance, image file (PNG/SVG) and CSS gradients alpha; override with `mask-mode: luminance|alpha`. Fallback: texture-less solid fill; `@supports (not (mask-image: url(x))) and (not (-webkit-mask-image: url(x)))` may add a background-image or overlay, which will not affect content transparency. `-webkit-mask-*` duplicates are not required (see overrides). (source) — Apple silent

### apply-webgl-shaders
Pass: 6, 7, 8 · Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026; no Firefox/Safari) · Guide: visual-design/apply-webgl-shaders
Legacy: WebGL scenes with a hand-built DOM overlay, raycasting for clicks, or text and buttons rasterized into a texture with no real DOM (inaccessible, unselectable).
Modern: `<canvas content="drawable">` with children marked `drawable`; upload via `gl.texElementSubImage2D` in `canvas.onpaint`, texture pre-allocated by `texImage2D(..., null)`, sized from `canvas.captureElementImage(el)` (Math.ceil); sync with `canvas.updateElementGeometry(el, {canvasTransform})` using a Viewport * MVP * Normalization `DOMMatrix`.
- [CONSIDER] Feature test `'content' in HTMLCanvasElement.prototype`; `drawable` on every drawn element (a drawable captures its subtree except nested drawables). (source) `<canvas>` with a `content` attribute. (DOM) — Apple silent
- [CONSIDER] `captureElementImage()` throws before the first paint record: call `requestPaint()` and retry on the next `paint`; allocate level 0 only on first upload or size change (realloc clears); mutable `texImage2D`, not `texStorage2D`; `TEXTURE_MIN_FILTER` LINEAR; pass `{width,height}` to the copy; re-upload only when `event.changedElements` is non-empty; call `requestPaint()` in the rAF loop. (source) — Apple silent
- [CONSIDER] Each `updateElementGeometry` moves the element to the top of hit-test order (`preserveHitTestOrder: true` keeps it); `clearElementGeometry` removes; `canvasClip` limits the hit area; geometry also drives accessibility bounds and focus rings. (source) — Apple silent
- [SHOULD] No cross-origin content; no `ResizeObserver` created inside `onpaint` (leak); size the canvas via ResizeObserver `device-pixel-content-box` with fallback `contentRect * devicePixelRatio`. (source) — Apple silent
- [SHOULD] A canvas UI keeps real DOM, text and controls reachable by assistive tech (guide cites no SC); text rasterized into a texture with no DOM is the defect. Fallback: HTML over the canvas with CSS; a pinned, self-hosted `three-html-render` polyfill via `installHtmlInCanvasPolyfill()`. (source) `texImage2D` of html2canvas output; sibling absolutely positioned HTML tracking a 3D mesh. — Apple silent

### export-html-media-from-canvas
Pass: 7, 8 · Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026 only) · Guide: visual-design/export-html-media-from-canvas
Legacy: html2canvas, dom-to-image or snapdom-style DOM-to-canvas reimplementation for PNG or video export; slow, misses modern CSS.
Modern: `<canvas content="drawable">` with `drawable` children; in `canvas.onpaint`, 2D: `ctx.reset(); ctx.drawElementImage(el, x, y)`; WebGL: `texElementSubImage2D`; WebGPU: `device.queue.drawElementImageToTexture({source}, {texture, size})`; then `toDataURL()`/`toBlob()`/`captureStream()`.
- [CONSIDER] Same WebGL rules as apply-webgl-shaders (feature test, `captureElementImage` sizing, no realloc unless resize, LINEAR min filter, ResizeObserver outside `onpaint`); no cross-origin content. (source) `html2canvas`, `dom-to-image`, `toPng(` imports. — Apple silent
- [CONSIDER] WebGPU: texture usage `COPY_DST | RENDER_ATTACHMENT` (plus `TEXTURE_BINDING` to sample), wrong usage is a validation error not an exception; pass `size` (without it larger elements are clipped, with it scaled); textures cannot resize, recreate and rebuild bind groups. (source) — Apple silent
- [CONSIDER] 2D `drawElementImage` draws the element's last snapshot from the border box before CSS transforms and auto-syncs hit-test bounds and focus rings; `preserveElementGeometry: true` + `updateElementGeometry` manages it manually (e.g. drawing one element twice); the canvas hit-tests only elements drawn with `drawElementImage` or registered via `updateElementGeometry`. (source) — Apple silent
- [CONSIDER] Fallbacks: html2canvas/dom-to-image/snapdom, `rrweb` for frame-by-frame interaction capture, or an "export unsupported" warning. Existing html2canvas export is not a defect. (source) — Apple silent

### expose-canvas-content-to-browser-features
Pass: 6, 8 · Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026 only) · Guide: visual-design/expose-canvas-content-to-browser-features
Legacy: text and UI drawn into `<canvas>` with `fillText` or raster images (invisible to screen readers, find-in-page, translation, indexing, print, selection); canvas UI duplicated by a hidden ARIA mirror.
Modern: `<canvas content="drawable">` containing real DOM marked `drawable`; draw with `ctx.drawElementImage()` (2D), `texElementSubImage2D` (WebGL), `drawElementImageToTexture` (WebGPU); sync geometry (automatic in 2D, `updateElementGeometry` in 3D).
- [SHOULD] Canvas text and controls are exposed to assistive tech (guide cites no SC): a `<canvas>` with no child content and no `aria-label` or fallback content, or `fillText`/`strokeText` for UI copy, is the defect. (DOM) (source) — Apple silent
- [CONSIDER] A `drawable` element whose geometry is not updated is still in the accessibility tree but without geometry information; same texture allocation, `requestPaint`, `changedElements` and ResizeObserver rules as apply-webgl-shaders (WebGPU textures cannot resize); find, translate and accessibility work because descendants stay in the DOM. Fallback: overlay real HTML above the canvas; pinned `three-html-render` polyfill. (source) — Apple silent

### interactive-content-in-3d-scenes
Pass: 6, 8 · Baseline: limited (HTML-in-Canvas: Chrome/Edge 157 Nov 2026 only) · Guide: visual-design/interactive-content-in-3d-scenes
Legacy: Three.js/WebGL scenes using CSS3DRenderer-style DOM overlays, raycasting + custom event plumbing for clickable in-scene UI.
Modern: WebGL/WebGPU as in apply-webgl-shaders; Three.js: `material.map = new THREE.HTMLTexture(element)`, then `InteractionManager` (`three/addons/interaction/InteractionManager.js`): `interactions.connect(renderer, camera); interactions.add(mesh)`, calling `interactions.update()` in the animation loop before `renderer.render`.
- [CONSIDER] Feature test `'content' in HTMLCanvasElement.prototype`; `THREE.HTMLTexture` adds the element to the renderer's canvas and sets the required attributes. (source) `CSS3DRenderer`, manual `Raycaster` driving button clicks. (DOM) canvas with a `content` attribute. — Apple silent
- [CONSIDER] Same WebGL/WebGPU allocation, `requestPaint`, `changedElements`, geometry (`canvasTransform`, `preserveHitTestOrder`, `clearElementGeometry`) and ResizeObserver rules; no cross-origin content; ResizeObserver not inside `onpaint`. Fallback: overlay HTML with CSS; pinned `three-html-render` polyfill. (source) — Apple silent

## Where loupe overrides these guides

- html: background video must carry a visible pause/stop control; the guide asks for full playback control yet forbids `controls`, so moving content over 5 seconds fails 2.2.2 (A) unless a custom control exists. Its `<picture>` example puts `loading="lazy"` on the desktop hero `<img>`, contradicting its own rule: loupe flags lazy hero images. Its "no `autocomplete="off"` except highly sensitive tracking tokens" is vague: loupe asserts no `autocomplete="off"` on personal, credential, address or payment fields. The `<section aria-label>` around every accordion is optional and adds region noise on pages with several accordions.
- accessibility and html: `<details>`/`<summary>` is fine for plain-text summaries; the "no headings inside `<summary>`" rule applies when the trigger must be a navigable heading. Native `disabled` stays best for ordinary submit buttons even though the guide favours `aria-disabled` for some controls; "Enter on keydown, Space on keyup" applies only to custom `role=button`, never native buttons.
- accessible-web-components, shadow-dom, form-associated-custom-elements: `delegatesFocus` guidance conflicts (do not combine with a host role/state vs set it whenever wrapping focusable controls vs `delegatesFocus: true` with `internals.role = 'group'`). loupe asserts it is case by case: a non-focusable group role is fine.
- styling-web-components: `:host([disabled]) { pointer-events: none }` blocks the mouse only; loupe asserts `ariaDisabled` plus ignored activation (custom-elements). Do not assume a `display: contents` host keeps the inner control's role. custom-elements: the FOUC guard costs up to about 2s of blank content on slow script load (an LCP cost), acceptable only if it fails open.
- css-layout and responsive-design: `100dvw` and `100svw` do not fix `100vw` overflow, since every `vw` variant includes the scrollbar; only `100%` does, and `dvh` helps height but `dvw` does not. `order`, `*-reverse` and `dense` on interactive content are rated by actual focus order against 2.4.3 and 1.3.2 even though the guide cites no WCAG number.
- fluid-scaling, responsive-design, typography: the 2.5x max-to-min cap is a heuristic, not a WCAG number (1.4.4 requires only 200% resize); `cqi` terms do not grow on browser zoom unless the container grows; the `px` ban and the `60ch` measure are practice, not AA rules (45-75 characters is tighter).
- calculate-with-intrinsic-sizes: the reduced-motion example `transition: opacity 1.5s` drops the `visibility` transition (closing hides instantly) and is too long; loupe asserts a short opacity fade or an instant jump with `visibility` still transitioning. animate-to-intrinsic-sizes and calculate-with-intrinsic-sizes use two different ways to remove collapsed content from the accessibility tree (`hidden` after `CSSTransition.finished` vs a `visibility` transition); either passes if the content leaves the tab order and reading order.
- overflow-clipping-control: its browser claims for `overflow-clip-margin` (Firefox 148 only) and the sticky-context note are doubtful; verify against live data before flagging.
- css: `*, *::before, *::after { box-sizing: border-box }` is not a defect; "avoid BEM" is opinion; the guides apply `:has()` fallbacks inconsistently (child-state-based-styling and content-based-styling demand one although `:has()` is widely available), so a missing `:has()` fallback is Minor at most, and style-query guides (newly available) are enhancement-only for core features.
- size-aware-styling: hiding `.card-details` with `display:none` at narrow container widths removes information, not only layout: check content parity in pass 5. dynamic-sibling-styling: index-derived `hsl()` backgrounds carry no contrast guarantee.
- coordinate-global-events builds `` `${date}T${time}[${timeZone}]` `` while calculate-event-differentials and capture-location-agnostic-data ban template-literal ISO strings; loupe asserts the structured form (`PlainDate`/`PlainTime` combined, then `toZonedDateTime`). A cited "Intl.DurationFormat, Safari 16.4 (Mar 2023)" is wrong: do not repeat that Safari version.
- forms: `aria-live` per dynamic error is overridden by one polite page-level region (required-field-feedback and siblings). Its multi-page example uses `onclick="history.back()"` against its own no-inline-JS rule, and `enterkeyhint` on a `<button>` has no effect. Its ZIP example `pattern="\d{5}"` is US-only and contradicts its postal-code-optional rule. The 48px tap target (52px coarse) is practice stricter than 2.5.8 AA's 24px and near Apple's 44pt: never cite it as an AA failure. A honeypot with `tabindex="-1"` and `aria-hidden="true"` is `aria-hidden` on a focusable element: loupe asserts `display:none` or `inert`. The password toggle keeps one static `aria-label` with `aria-pressed`; do not swap the label text.
- autofill-payment-form: `maxlength="19" pattern="[\d ]{13,19}"` contradicts the guide's own 14 to 20+ digit rule. validate-input-after-interaction and autofill-sign-up-form: password composition `pattern` rules conflict with NIST and NCSC guidance, and `visibility:hidden` on satisfied rules removes them for users who re-edit: loupe treats composition rules as optional and flags none as a defect.
- ime-safe-enter-submit: guide data lists Safari as unsupported for `isComposing` while the body treats it as supported with an ordering bug, and Fix 1 relies on deprecated `keyCode`; calling `preventDefault()` before the composition check is unverified for every IME.
- rich-media-picker: the example comment says to define concise `aria-label` values on options but the text forbids overriding option text with `aria-label`; loupe asserts the text. White `#fff` on `#3b82f6` for the checked option is about 3.7:1, below 4.5:1 AA for normal text.
- brand-consistent-forms: "must implement" a hidden-input fallback is overridden because `accent-color` degrades gracefully (progressive enhancement, as slider and switch say); the guide's fallback uses `#ccc` borders (about 1.6:1, below the 3:1 of 1.4.11) and unscoped `label`/`input` rules; `@supports not (accent-color: var(--x))` is an odd test. `accent-color` is tagged "limited" although all three engines list it (Safari 26.2).
- autofill-highlight-inputs: replacing the UA autofill tint is optional; do not require it. form-fields-automatically-fit-contents: the example applies `field-sizing` to every `input`; scope it to text-like inputs.
- custom-text-decorations: the hover-reveal under `prefers-reduced-motion: no-preference` trims the underline to zero at rest despite its "Always visible" comment, and a `color-mix(in srgb, currentColor, transparent)` 50% underline can fall below 3:1: inline links need a resting non-colour cue (1.4.1).
- complex-shapes, shaped-cutouts, visually-texture-content vs teaser: complex-shapes and visually-texture-content mark `-webkit-mask-*` duplicates mandatory (shaped-cutouts uses them without saying so), teaser forbids them; masks are widely available (2023-12-07), so a missing prefix is never a defect.
- scrollbars: customize-scrollbar-color-and-thickness offers `scrollbar-width: thin|none` without the caveat browser-ui-theming gives (a non-`auto` width needs another way to scroll); the caveat wins.
- contrast-color: resolves only to black or white and "targets" 4.5:1, so mid-tone backgrounds can fail; the fallbacks (text-stroke, text-shadow, overlay) do not guarantee 1.4.3. Measure. Large-text threshold is given as 24px / 18.66px bold in color and 18pt / 14pt bold in browser-ui-theming: equivalent.
- visually-stable-font-fallbacks and visually-stable-mixed-fonts: the claim that `font-size-adjust: from-font` scales the fallback or nested fonts to the primary font is doubtful and unverified; a literal ratio or `size-adjust` on a fallback face is the dependable form, and the fallback numbers (1.6 line-height, 1.2rem) are arbitrary.
- respect-os-text-scale: the meta opt-in is Chrome/Edge 146 only and does nothing on iOS Safari (no Dynamic Type); the "no root font-size" rule applies with the meta, while `html{font-size:62.5%}` without it still harms user preferences.
- teaser: blurring or fading paywalled text hides it visually only; it is not a security control.
- visual-effects: "`in oklch` keeps chroma between distinct saturated hues" holds for near hues; between distant hues OKLCH's hue path can detour through unrelated hues, so loupe prefers `in oklab` there (references/augment/color.md, "CSS color platform").
