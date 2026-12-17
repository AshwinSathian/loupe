# 24 · Practitioner reels: craft details, micro-interactions, UX laws, form fixes and vibe-coded tells

Sources: six Instagram reels by @theecommguy (handle read from the on-screen watermark), supplied to the maintainer as MP4 files and reviewed on 2026-12-17. No post URLs or post dates were available. Titles as shown on screen:

1. "10 Niche Design Hacks" (64.7 s)
2. "10 High Craft Transitions AI Won't Do Unless You Ask" (50.1 s)
3. "10 High Craft Transitions AI Won't Do Unless You Ask", second set (51.6 s)
4. "10 Design tips for better UI/UX" (53.5 s)
5. "15 giveaways that your website is vibe coded" (31.4 s)
6. "10 design tips for better UX/UI" (60.4 s)

Method: audio transcribed with Whisper (small.en), every second of video sampled as a frame, and every before/after panel and code caption read from full-resolution crops. Transcription slips are corrected from the on-screen text: "heart swap" is "hard swap", "heart stop" is "hard stop", "text the code" is "text decode", "toe stack" is "toast stack", "fits law" and "hicks law" are Fitts's and Hick's laws, "allow a pace" is "allow paste", "keyword focus" is "keyboard focus".

Paraphrased digest for review purposes. Code is quoted as shown on screen.

**Provenance and weight.** These are short practitioner videos: each tip is a claim with a before/after demo and no evidence, so every check built from this digest carries `(unverified)` and never makes a Blocker on its own. Where a tip restates a rule loupe already sources better (WCAG, NN/g, Apple, Emil Kowalski, Baymard), the better source keeps the rule and this digest is only a pointer. The reels present each tip as a win on its own; loupe adds the condition under which it is right, because the same list applied everywhere is a slop tell (references/slop-catalog.md, praised-product clone: "Every button squishes...").

**Disposition key.** *Covered* = loupe already has the rule (file and section named). *Added* = new check, file named. *Sharpened* = an existing line gained the reel's mechanism or detection. *Conflict* = the reel's advice disagrees with a sourced rule; the resolution is in the named file.

## Reel 1: "10 Niche Design Hacks"

Format: before/after panels, each with a one-line CSS caption.

| # | Tip as shown | On-screen code | Disposition |
|---|---|---|---|
| 1 | Tabular numbers: "every digit's a different width"; columns of prices jitter | `font-variant-numeric: tabular-nums;` | Covered: craft.md (Measure and text settings; Web interaction hygiene); slop-catalog.md (Type, typesetting slips) |
| 2 | Optical centering: a geometrically centered play triangle "still looks wrong"; "trust your eyes, not the math" | `.play-icon { transform: translateX(15%); }` | Sharpened: craft.md (Web interaction hygiene, optical alignment) with the centroid geometry |
| 3 | Concentric radius: inner radius equals outer radius minus padding | `border-radius: calc(var(--outer-r) - var(--pad));` | Covered: craft.md (nested radii); slop-catalog.md (Shape) |
| 4 | Alpha borders: gray borders "look pasted on the second you add color"; transparent ones blend with any surface (demo on white, beige, blue, orange) | `border-color: rgb(0 0 0 / 0.12);` | Sharpened: craft.md (Web interaction hygiene, layered shadows and crisp borders) with the failure and its detection |
| 5 | Layered shadows: "one big shadow looks fake"; three or four faint ones are "how real lighting works" | `box-shadow: 0 1px 1px #0001, 0 4px 8px #0001, 0 16px 32px #0001;` | Covered: craft.md (Shadows and elevation; layered shadows) |
| 6 | Balanced headlines: the lone word on the last line | `h1 { text-wrap: balance; }` | Covered: craft.md (Measure and text settings) |
| 7 | Origin-aware popovers: menus "shouldn't appear in thin air"; grow from the button | `.menu { transform-origin: top left; }` | Covered: craft.md (Motion rules of thumb, origin-aware popovers) |
| 8 | Strong ease-out: "linear animation feels robotic"; start fast, land soft | `transition: transform .4s cubic-bezier(.22, 1, .36, 1);` | Covered: craft.md (ease-out, custom curves; motion canon). The curve is evidence, not a preset |
| 9 | Masked scroll edges: hard edges on a horizontal scroller "look broken"; fade them so people know there is more | `mask-image: linear-gradient(90deg, #0000, #000 15% 85%, #0000);` | Added: craft.md (Interface details and micro-interactions) with conditions |
| 10 | Tactile buttons: "a color change isn't a click"; shrink a little on press and add a tiny top highlight | `.btn:active { transform: scale(.96); }` | Covered (press scale): craft.md (Motion rules of thumb). Sharpened: the top highlight, tied to the one-light-source rule |

## Reel 2: "10 High Craft Transitions AI Won't Do Unless You Ask"

Format: live demos, no code.

| # | Tip as shown | Disposition |
|---|---|---|
| 1 | Dark mode wipe: the new theme spreads out from the toggle "like ink" (demo: "Same page, new mood.") | Conflict with Paco Coursey's instant theme switch (craft.md, Motion rules of thumb). Resolved in craft.md (Interface details): a single snapshot reveal from a toggle the person pressed is allowed; per-element theme transitions stay banned |
| 2 | Number odometer: each digit rolls into place; "it never just swaps out" (1,248 → 3,905 → 12,640) | Added: craft.md, with conditions |
| 3 | Text decode: characters scramble, then resolve into the headline | Added as a tell: slop-catalog.md (Motion). Allowed only when the content really is being decoded or revealed |
| 4 | Drag lift: the card lifts, its shadow grows, the list parts around it | Covered: references/apple/patterns.md (drag and drop), modern-web-behaviors.md (Drag, reorder and sort). Added: craft.md line on the live drop slot |
| 5 | Avatar fan-out: stacked faces spread apart on hover | Added: craft.md (physics flourishes line) with its touch and keyboard failure |
| 6 | Toast stack: notifications compress into a pile, then expand | Covered in part: product-gov-systems.md (Feedback, toasts). Added: craft.md line on expanding on focus and pausing timers |
| 7 | Swipe actions: the row slides and the actions stretch behind it (Archive, Delete) | Covered: references/apple (swipe actions); modern-web-behaviors.md (Swipe, reveal and hidden content) |
| 8 | Checkmark draw: the circle closes, then the tick draws itself | Added: craft.md (confirm success on the control) |
| 9 | Carousel depth: side cards shrink and blur, the centre card stays sharp | Added: craft.md (physics flourishes line, blur legibility); carousel validity stays in ux-research.md |
| 10 | Delete collapse: the row folds away and the list closes the gap | Added: craft.md (list removals) |

## Reel 3: same title, second set

| # | Tip as shown | Disposition |
|---|---|---|
| 1 | Toggle squash: the knob stretches as it slides, then lands round | Added: craft.md (physics flourishes); native switches already do this, so never rebuild a native switch for it |
| 2 | Hold to confirm ("Hold to delete"): letting go early drains the fill back; "safer deletes" | Added: craft.md, with the WCAG 2.1.1 keyboard-timing condition; undo still wins where possible (slop-catalog.md, confirm instead of undo) |
| 3 | Magnetic button ("Get started →"): leans toward the cursor, the label leans further | Conflict with Apple: no magnetism on hover elements, because it feels like losing control (references/apple/inputs-tech.md, iPadOS pointer). Added as a tell: slop-catalog.md (Motion, hover theatrics) |
| 4 | Tab pill glide (Day / Week / Month / Year): the front edge moves first, the back catches up | Added: craft.md (selection indicator) |
| 5 | Skeleton handoff: the shimmer itself reveals the content, "no hard swap" | Covered: skeleton validity in ux-research.md and slop-catalog.md. Added: craft.md line on the in-place handoff |
| 6 | Button to progress ("Upload"): the button becomes the bar, then turns back | Added: craft.md, with conditions |
| 7 | Origin-aware menu (Rename / Duplicate / Share link / Move to... / Delete): grows from the button clicked | Covered: craft.md (origin-aware popovers) |
| 8 | Search expand: the icon unrolls into the field and slides aside ("Search products", typed "lamps under $200") | Added: craft.md, with the visible-search condition; slop-catalog.md already flags an expanding field with no clear button |
| 9 | Velocity tilt: a slider's value bubble swings with drag speed | Added: craft.md (physics flourishes) |
| 10 | Liquid heart: the like fills like a glass that sloshes, then settles | Added: craft.md (physics flourishes; emphasis budget) |

## Reel 4: "10 Design tips for better UI/UX"

Format: before/after panels with a caption numbered 11 to 20.

| # | Caption | Before / after labels | Disposition |
|---|---|---|---|
| 11 | "Pulse to confirm success" | Instant swap / Check draws + pulse | Added: craft.md (confirm success on the control) |
| 12 | "Expand the same element (shared layoutId)" | Disconnected swap / Same object expands | Covered: craft.md (Interaction craft, spatial consistency); modern-web-behaviors.md (View transitions); slop-catalog.md (discontinuous motion) |
| 13 | "Crossfade icons with scale + blur" | Hard swap / Crossfade + blur | Sharpened: craft.md (about 2px of blur on a crossfade) gains the scale step |
| 14 | "Rubber-band past bounds, then spring back" | Hard stop / Rubber-band | Covered natively (references/apple/inputs-tech.md, patterns.md). Added: craft.md line for custom web gesture surfaces |
| 15 | "Use masks to reveal, not just fades" | Plain fade / Masked reveal | Added: craft.md, limited to arrivals that mean something; the every-section entrance stays a slop tell |
| 16 | "Stage the focus: dim everything else" | Fights for attention / Background steps back | Covered: Apple modal dimming (references/apple/components-presentation.md); ux-research.md (Von Restorff) |
| 17 | "The more it's used, the less it should animate" | Animated every time / Instant | Covered: craft.md (frequency test, Emil Kowalski; Rauno Freiberg) |
| 18 | "Fitts's law: big, close targets are faster to hit" | Tiny, far target / Big, close target (a "Welcome back" card: corner × vs a "Got it" button) | Covered in part: ux-research.md (Laws of UX). Added there: the in-flow dismiss |
| 19 | "Hick's law: fewer choices, faster decisions" | Eight choices / Three choices (a context menu) | Covered: ux-research.md, with its counter-use (never hide a familiar menu on Hick's authority) |
| 20 | "Doherty threshold: respond in under 400ms" | Waits on the server / Responds instantly (a like) | Covered: ux-research.md (Response time; optimistic UI preferred) |

## Reel 5: "15 giveaways that your website is vibe coded"

Spoken list, each with a small illustration card. The reel's framing: vibe coding is fine, but avoid these so it is not obvious.

| # | Tell | Disposition |
|---|---|---|
| 1 | Purple and blue gradients | Covered: slop-catalog.md (decorative gradients; legacy indigo) |
| 2 | Excessively rounded corners | Covered: slop-catalog.md (one radius everywhere) |
| 3 | Inter typography | Covered: slop-catalog.md (default sans-only stack), as a convergence risk, never an error |
| 4 | Pill-shaped buttons | Covered in part: slop-catalog.md (pills and blobs; pill-everything). Sharpened there: pill as the default for every button |
| 5 | Glowing effects | Covered: slop-catalog.md (decorative gradients and glow) |
| 6 | Bento grid layouts | Covered: slop-catalog.md (research-blessed patterns; keynote landing page) |
| 7 | Frosted glass effects | Covered: slop-catalog.md (glass in the content layer) |
| 8 | Oversized bold headlines (card: "Build faster together", one word in a gradient) | Covered: slop-catalog.md (the template page; hero type) |
| 9 | Floating 3D shapes (glossy spheres and cubes) | Covered in part: slop-catalog.md (generic imagery: stock 3D blobs). Sharpened there |
| 10 | Thin outline icons (home, settings, user) | Added: slop-catalog.md (Icons and imagery) |
| 11 | Gradient text ("Next level growth") | Covered: slop-catalog.md, measured by measure.js |
| 12 | Generic stock images (laptop on a desk) | Covered: slop-catalog.md (generic imagery) |
| 13 | Repeated section backgrounds (alternating tinted bands) | Added: slop-catalog.md (Composition and layout) |
| 14 | Overused shadows | Covered: slop-catalog.md (shadow defaults) |
| 15 | Generic color palettes (navy, indigo, lavender) | Covered: slop-catalog.md (legacy indigo; second-layer defaults) |

One tell proves nothing; loupe's cluster threshold (6 or more tells across 3 or more channels) still decides the verdict.

## Reel 6: "10 design tips for better UX/UI"

Format: before/after panels numbered 11 to 20, each with a red "before" result chip, a green "after" chip and a code caption.

| # | Caption | Before chip / after chip | On-screen code | Disposition |
|---|---|---|---|---|
| 11 | "Show real content first" (spoken: "Load your text before assets") | "Blank until everything loads" / "Readable right away" | `<!-- text renders first; images keep their space --> <img src="whey.jpg" width="400" height="400" loading="lazy" alt="">` | Covered: modern-web-platform.md (Loading, priority and images); modern-web-components.md (media `aspect-ratio`) |
| 12 | "Offer undo, don't ask to confirm" | "Tapped through it anyway" / "One tap to put it back" | `removeItem(id); toast('Item removed', { action: 'Undo', onAction: () => restoreItem(id) });` | Covered: slop-catalog.md (confirm instead of undo). Note: product-gov-systems.md forbids auto-dismissing a toast that carries an action, so the reel's toast needs to persist |
| 13 | "Highlight only the differences" | (all rows equal weight) / "Only what actually differs", with a "Differences only" switch | `// hide rows where every product matches const diff = rows.filter(r => new Set(r.values).size > 1);` | Added: craft.md (comparison tables) |
| 14 | "Show password rules upfront" (spoken: "allow paste, and let people see their passwords") | "Which requirements?" / "Account created" | `<input type="password" aria-describedby="pw-rules"> <ul id="pw-rules"><li>8+ characters</li><li>1 number</li></ul>` | Covered: ux-research.md (password rules before typing; no composition rules beyond length); slop-catalog.md (paste blocking). Added: ux-research.md, show-password control. Conflict noted: the demo's live three-rule checklist is the composition-rule pattern loupe already advises against |
| 15 | "Mark optional fields" | (unmarked) / "Skipped the optional ones" | `<label for="company">Company <span>(optional)</span></label>` | Covered: product-gov-systems.md (Carbon, Polaris); references/apple/inputs-tech.md |
| 16 | "Use descriptive button text" | "'Cancel' the cancel...?" / "Buttons say what happens" | `<!-- say what happens, not "OK" --> <button>Keep subscription</button> <button>Cancel subscription</button>` | Covered: writing.md (dialog buttons, Apple alerts; "Click here") |
| 17 | "Show format hints upfront" | "What format, then?" / "Right the first time"; the field echoes "Starts 25 December 2026" | `<label for="start">Start date</label> <p id="start-hint">Format: DD/MM/YYYY</p> <input id="start" aria-describedby="start-hint">` | Covered: writing.md (hint text shows the format). Added: writing.md, echo the parsed value for ambiguous formats |
| 18 | "Keep keyboard focus visible" | "Where is the focus?" / "Always know where you are" | `/* never remove outlines without a replacement */ :focus-visible { outline: 3px solid #e2702a; outline-offset: 3px; }` | Covered: slop-catalog.md (keyboard and focus neglect); a11y-cognition-ethics-i18n.md (2.4.13); measured by interact-runner.js |
| 19 | "Check contrast in every state" (spoken: hover, disabled, placeholder, text over images) | Placeholder 1.6:1, hover 1.8:1, disabled 1.3:1 / 4.8:1, 12:1, 6.1:1 | `::placeholder { color: #6b7280; } /* 4.8:1 */ .btn:hover { background: #33373e; } /* 12:1 */ .btn:disabled { color: #4b5563; background: #e5e7eb; } /* 6.1:1 */` | Added: workflow-intake.md (Judging measurements): the measure runner reads rest states only, so hover, focus, pressed and selected states are driven or listed Unverified. Disabled stays exempt from WCAG and is advisory only |
| 20 | "Make tables readable on mobile" (spoken: "sticky first column or card") | "Swipe, squint, swipe back" / "Every value keeps its label" | `@media (max-width: 600px) { tr, td { display: block; } } td::before { content: attr(data-label) " "; font-weight: 700; }` | Covered: modern-web-components.md (responsive-table), which prefers `@container` over `@media` and warns that `display: block` on cells can strip table semantics |
