<!-- contents -->
Contents: Reasons a review may give for a color · Color spaces: which one for which job · Building and auditing a palette · Tokens and roles · Contrast beyond the ratio · Color-vision deficiency · Dark mode and appearances · Forced colors and contrast preferences · Wide gamut, gamut mapping and HDR · CSS color platform · Meaning and semantic fit · Harmony and composition · Data-visualization color · Brand color and distinctiveness
<!-- /contents -->

Covers: color science for review and for theming proposals: which color space suits which job, building and auditing palettes and token systems, contrast beyond the WCAG ratio, color-vision deficiency, dark mode and appearance variants, wide gamut and the CSS color platform, color meaning and harmony, data-visualization color, and brand color. It also lists the color folklore a review must not use as a reason.
Loaded by: visual (pass 3), accessibility (pass 6), distinctiveness and theming sketches (pass 8), design system only. Load by heading.
Snapshot: 2026-12-17. Sources for every line: research/digests/25-color-science.md (section in brackets: A perception and spaces, B contrast and color vision, C palette systems and CSS, D meaning and data visualization).
Digest numbers are provenance only; do not load them during a review.
Tags: [MUST]/[SHOULD]/[CONSIDER] = the source's own strength (a WCAG success criterion or platform rule is MUST; a study or design system's finding is at most SHOULD); [Taste] = our rule. In reports on native Apple targets, a check labelled 'adds to Apple' shows the Apple file's tag; on web targets see the Basis column rule in SKILL.md; 'Apple silent' shows 'Research'; [Taste] shows 'Taste' and carries no label. `(unverified)` never backs a Blocker.

Apple's color pages (references/apple/visual.md, Color and Dark Mode) still govern native apps: system and semantic colors, appearance variants, Liquid Glass color. This file adds the science underneath, and on the web it is the main color source after WCAG. A computed number (marked "computed" here) is our arithmetic on published formulas, not a literature claim.

## Reasons a review may give for a color
**Intent**: color advice is full of folklore. A finding or a theming proposal justifies a color only with evidence that transfers to interfaces. [D folklore, D implications 9]
**Checks**
- [Taste] Allowed reasons: contrast (measured), robustness to color-vision deficiency, fit between a color and its meaning within the set, fit between a scheme and its data type, consistency of meaning across the product, distinctiveness against category peers, and platform rules.
- [Taste] Never argue from emotion or conversion claims. These do not hold up:
  - "Red raises urgency or conversions" and "red hurts performance": preregistered replications and a bias-corrected meta-analysis found small or no effects (Lehmann et al.; Gnambs 2020, 67 effect sizes from 38 samples, Psychon Bull Rev 27:1374).
  - Button-color A/B legends.
  - Fixed meanings such as "blue = trust": meaning depends on the category and the surround (Palmer and Schloss 2010; JCR 2024).
  - "Complementary and triadic schemes are harmonious": measured harmony rises with hue similarity (Schloss and Palmer 2011).
  - "60-30-10" (decorating advice with no traceable source).
  - "People can tell only 5 to 7 colors apart" (an uncited anecdote; the limit depends on mark size and task).
  — Apple silent
- [Taste] Never claim dark mode reduces eye strain, migraine or myopia, and never propose tinted backgrounds or colored overlays as an accessibility fix: a systematic review found the evidence for overlays mostly at high risk of bias, and overlays "cannot be endorsed" (Griffiths et al. 2016, unverified). [B4]
- [Taste] "Colour X means Y in culture Z" only with a specific source. Supported example: white is associated with mourning and red with weddings in China (Jonauskaitė et al. 2020, unverified figures). [D2]

## Color spaces: which one for which job
**Intent**: most palette bugs come from doing a job in the wrong space. OKLab is a strong engineering default, not ground truth: its lightness and chroma were fitted to CAM16-generated data rather than human experiments, and it models no viewing conditions. [A1, A conflicts]

| Job | Space |
|---|---|
| Ramps and tokens | OKLCH; Ottosson's toe-corrected lightness Lr (Okhsl l) for the dark end |
| Gradient between distant hues | OKLab (straight path); OKLCH can detour through unrelated hues |
| Tint or shade of one hue | OKLCH |
| Contrast | WCAG 2 relative luminance; APCA only as advice |
| Contrast-guaranteed tonal system | HCT tone or CIE L* |
| Compositing, shadows, blur | linear sRGB, never OKLab |

**Checks**
- [SHOULD] Palettes built by stepping HSL lightness are a defect: HSL L is not perceptual, so equal steps give unequal perceived lightness across hues (Evil Martians). Evidence: evenly spaced HSL L that is uneven in OKLCH. [C5] — adds to Apple
- [SHOULD] Equal OKLCH L does not mean equal contrast (computed). At L = 0.60, near-maximum chroma, contrast against white is green 3.68, cyan 3.78, yellow 3.88, orange 4.04, blue 4.09, red 4.40, magenta 4.46, violet 4.48; a grey at L = 0.60 gives 3.95, and a grey reaches 4.5:1 on white at about L = 0.568. A palette that claims "step 600 passes on every hue" must be checked per hue. [A4] — adds to Apple
- [SHOULD] HCT and L* tone differences do guarantee contrast: a tone difference of 40 gives at least 3:1 and 50 gives at least 4.5:1 (Material Color Utilities, `hct.ts`). A 40 gap is large-text and non-text only. Material starts primary at tone 40 in light and tone 80 in dark. OKLCH L carries no such guarantee, so a system that cites both is mixing models. [A1, C1] — adds to Apple
- [CONSIDER] In OKLCH, backgrounds at L ≥ 0.87 (87%) carry black text well (Evil Martians; single-source hint, not a pass or fail). [C3] — Apple silent
- [CONSIDER] OKLCH greys are not exactly achromatic after conversion; hue is undefined at zero chroma. Don't read a hue drift in near-greys as a defect. [A1] — Apple silent

## Building and auditing a palette
**Intent**: maximum chroma depends on hue and lightness, so a ramp with the same chroma at every step cannot exist for some hues and gets clipped. Computed sRGB cusps (OKLCH lightness and chroma where each hue is most saturated), then maximum chroma at L = 0.9 and L = 0.3. [A4]

| Hue (OKLCH h) | Cusp L | Cusp C | Max C at L 0.9 | Max C at L 0.3 |
|---|---|---|---|---|
| Yellow (110) | 0.965 | 0.211 | 0.196 | 0.065 |
| Cyan (195) | 0.90 | 0.154 | | |
| Green (145) | 0.865 | 0.272 | | |
| Orange (70) | 0.79 | 0.171 | | |
| Magenta (350) | 0.66 | 0.274 | | |
| Red (25) | 0.63 | 0.255 | | |
| Violet (305) | 0.57 | 0.296 | | |
| Blue (265) | 0.455 | 0.311 | 0.048 | 0.206 |
**Checks**
- [SHOULD] Each hue's chroma curve peaks near that hue's cusp and tapers toward both ends. Flag a constant chroma across a scale whose light or dark steps exceed the hue's maximum (blue and violet clip at the light end, yellow and orange at the dark end). [A4] — Apple silent
- [SHOULD] Lightness is monotonic along each scale and steps are even in Lr (or in tone). Flag a step gap more than about 1.5 times the median step (our heuristic). Flag hue drift above about 5 degrees between adjacent steps unless deliberate (our heuristic); a small deliberate warm shift on dark yellows avoids olive mud (unverified practice). [A4, A implications 4] — Apple silent
- [SHOULD] Across hues at the same step index, lightness should match within about 0.05 OKLCH L (our heuristic, after Evil Martians' Harmonizer), and contrast is still checked per hue. [C implications 6] — Apple silent
- [CONSIDER] Tinted neutrals keep one hue and a small, smoothly varying chroma (practitioner range about C 0.01 to 0.02, unverified). Flag greys with mixed hues or noisy chroma. [A4] — Apple silent
- [CONSIDER] Saturated reds, magentas and blues look brighter and heavier than a neutral or yellow at the same luminance (Helmholtz–Kohlrausch). Neither WCAG 2 nor APCA models it. Balance accent weight by eye, not by L alone. [A3] — Apple silent
- [CONSIDER] Tints made by mixing toward white shift hue, not only saturation (Abney effect); blue tints drift toward purple. A tint ramp may need small per-step hue corrections. [A3] — Apple silent
- [SHOULD] Contrast-targeted generation is a sound method: Adobe Leonardo generates colors from target ratios against a background, and a single contrast multiplier yields a high-contrast theme; Radix steps 11 and 12 reach APCA Lc 60 and Lc 90 on step 2 of the same scale. Radix's guarantee holds only on that step: text on steps 3 to 5 or on alpha steps needs a computed check. [C3] — adds to Apple
- [SHOULD] Step counts differ by system (Radix 12; Material tonal palettes plus role mapping). Never enforce a step count. Enforce role coverage and monotonic perceived lightness. [C conflicts] — Apple silent

## Tokens and roles
**Intent**: the systems that hold up (Material, Apple, Carbon, Primer) all separate primitive values from roles. Primitive (hue plus step), then semantic role (foreground, background, border by emphasis), then component tokens scoped to one component. [C3]
**Checks**
- [SHOULD] Name roles by use, not by hue: "on-primary rather than on-blue" (Material). A hue-named primitive used directly at a semantic site (`--blue-500` on links, `text-red-600` on error text) means the system has no role layer. [C1, C5] — adds to Apple
- [SHOULD] Don't repurpose semantic colors. Apple: no separator color as text and no secondary label as a background. Carbon: component tokens such as `$button-primary` are never used outside their component. [C2, C3] — adds to Apple
- [MUST] Native Apple targets: every custom color has light, dark and increased-contrast values; Apple asks for the increased-contrast option even in an app that ships one appearance. Web: [SHOULD] give each role a dark value where the product offers dark mode and a `prefers-contrast: more` branch (Research, not an Apple rule). Primer ships high-contrast, colorblind and tritanopia themes as override-only token files. [C2, C3] — adds to Apple
- [SHOULD] A translucent (alpha) token has a different contrast on every surface it lands on. Compute it against each background token it can sit on (`scripts/tokens.py --base`), not one. Radix notes alpha blends differently in P3 than in sRGB. [C3, C5] — adds to Apple
- [SHOULD] One color, one meaning. Flag the same value carrying link, focus and error, or brand equal to danger. Android's color guidance: red for one field's error and purple for another "would cause confusion". [C5] — adds to Apple
- [SHOULD] Untouched framework defaults are a slop signal only when matched exactly. Tailwind v4 defaults are OKLCH values (with `color-mix(in oklab, …)` opacity), so a v3 hex table misses them; `scripts/measure.js` `defaults` knows both. [C3] — Apple silent

## Contrast beyond the ratio
**Intent**: WCAG 2's ratio is the legal floor and also an imperfect model: it overstates contrast for dark colors and is symmetric, while perceived contrast depends on polarity, size and weight. APCA models those, but its thresholds have thin independent evidence and it is not part of WCAG 3. The WCAG 3 Working Draft of 10 September 2026 says the contrast algorithm "is yet to be determined"; APCA was removed from the draft in 2023. [B1]
**Checks**
- [MUST] Pass or fail on the unrounded WCAG 2 ratio: 4.5:1 body text, 3:1 large text (24 px, or 18.66 px bold) and non-text. 4.499:1 fails; for non-text, 2.999:1 fails. [B3, B6] — adds to Apple
- [Taste] Never call APCA "WCAG 3" and never let an APCA score pass a pair that fails WCAG 2. Report APCA as advice, with the Lc, its sign (polarity) and the tool that computed it; an implementation that ignores polarity is not APCA. [B1]
- [CONSIDER] Report the two known disagreements, as advice (Research, Minor at most):
  - WCAG passes but |Lc| is under 60 for body text: typically dark-on-dark, a false pass.
  - WCAG fails but |Lc| is 75 or more: typically white on a saturated mid-tone, a false fail. In one published orange case black text measured 6.44:1 and white 3.26:1, while APCA gave black Lc 45 and white Lc 64 (blog case study, unverified). Write "fails WCAG 2; perceptually readable; choose a pair that passes both". It is still a WCAG failure.
  [B implications 1] — adds to Apple
- [SHOULD] Apple's platform floor counts bold at any size as large (3:1) in Accessibility Inspector, looser than WCAG's 14 pt bold. On the web apply WCAG. On native Apple targets, custom colors "strive for" 7:1, especially for small text (Apple). [B1, B4] — CONFLICT: Apple's bold-at-any-size large-text rule vs WCAG 1.4.3; resolution: WCAG on web, Apple's floor on native, and the 7:1 aim as a native SHOULD only.
- [MUST] Placeholder text and text shown on hover or focus need 4.5:1; APCA's Lc 30 "spot readable" row never passes a placeholder. Disabled controls are exempt, but disabled text under Lc 30 is still a usability note. [B6, B implications 2] — adds to Apple
- [MUST] State indicators (selected, checked, focused) need 3:1 against adjacent colors. Hover styling is not required to identify a state and is exempt, but it must not lower the component's own contrast. Inactive components are exempt. [B3] — adds to Apple
- [SHOULD] Custom focus indicators meet 2.4.13 (AAA) as loupe's quality bar even at AA: at least a 2 CSS px perimeter and 3:1 between focused and unfocused pixels. [B3] — adds to Apple
- [MUST] Text over images, gradients or glass needs the same contrast; insufficient contrast over an image fails (F83). How to measure is our inference, since WCAG gives none: for flat or gradient backgrounds score the worst background behind the glyphs; for photos score a low percentile (about the 5th) of the background pixels, not the single darkest; for translucent bars sample several scroll positions. `scripts/png_contrast.py` reports the most common color in a box as the background, so crop boxes tightly around the weakest-looking glyphs and run several. A Blocker needs a measured ratio from such a box; a percentile estimate alone is Major at most. Light text on an image also needs a fallback `background-color` behind it: block the images (Playwright route) and re-measure, because a failed or slow image leaves the text on white (Shadeed, Defensive CSS, 2021). [B6, B implications 8] — adds to Apple
- [SHOULD] Thin weights render fainter than their color suggests; at weight 300 and below, exceed the minimum (WCAG advisory). [B6] — adds to Apple
- [CONSIDER] APCA's license covers web content only (AGPL outside the W3 agreement). Don't present an APCA number for native screens as a licensed APCA result; use it, if at all, as a perceptual hint. [B1] — Apple silent

## Color-vision deficiency
**Intent**: about 8% of men and 0.5% of women of Northern European ancestry have a red–green color-vision deficiency (MedlinePlus: 1 in 12 men, 1 in 200 women); rates are lower in most other populations (about 4 to 6.5% of Chinese and Japanese men, Birch 2012). Deuteranomaly, a mild form, is the most common (about 5% of European men). Simulating only full dichromacy overstates what most affected people see. [B2]
**Checks**
- [MUST] Color is never the only carrier of meaning (WCAG 1.4.1; Apple "Convey information with more than color alone"):
  - A link that differs from body text by color alone needs 3:1 against the surrounding text plus a non-color cue (G183, F73).
  - Error, required and valid fields marked by color alone fail (F81), "regardless of contrast".
  - Charts that encode by color need a pattern, text or direct label (G111, F13).
  [B2] — adds to Apple
- [SHOULD] Simulate before judging a palette: protanopia and deuteranopia with Viénot 1999, tritanopia with Brettel 1997 (the only valid choice of the three), anomalous trichromacy with Machado 2009 at about 0.6 severity; linearize sRGB first. Compare key pairs before and after: hue difference that collapses while lightness difference survives is fine; both collapsing is a finding. [B2, B implications 4] — Apple silent
- [SHOULD] Red/green pairs for good/bad, diff views, and diverging maps need a lightness difference and a second cue (icon, sign, position). [D4] — adds to Apple

## Dark mode and appearances
**Intent**: dark mode is a user preference that apps honor (Apple asks apps to follow the system setting), not a readability gain. Positive polarity (dark text on light) won for both younger and older adults, and the advantage grows as text shrinks (Piepenbrock, Mayr and Buchner 2014, Human Factors 56(5)); light mode was also better at night (Dobres 2017). Dark helps some people with cloudy ocular media (Legge 1985, n = 7). Small text in dark mode gets extra contrast review per references/augment/ux-research.md (under 15 pt). [B4]
**Checks**
- [MUST] Dark is not a mirrored light ramp. Re-check contrast per pair in each appearance, because the luminance curve is non-linear and a mirrored step gives a different ratio. Material: light and dark schemes "aren't necessarily inversions". [A4, C1] — adds to Apple
- [SHOULD] Lower chroma for dark-mode accents than for light; saturated colors "visually vibrate" on dark surfaces (Material M2, unverified) and look heavier (Helmholtz–Kohlrausch). Flag dark accents with the same or higher chroma than light. Material's M2 dark surface was #121212 rather than black (unverified; M3 moved to tonal surface containers). [A3, A implications 7] — adds to Apple
- [SHOULD] Show elevation in dark mode by lighter surfaces, not shadows. Apple's base and elevated background sets do this automatically for sheets and popovers; a custom opaque background defeats it. [B4, C2] — adds to Apple
- [CONSIDER] Pure white body text on pure black: halation is a plausible risk with weak evidence (no controlled study found for astigmatism). As a readability finding, never above Minor; as a template look it counts in references/slop-catalog.md. [B4] — adds to Apple
- [SHOULD] Test with Increase Contrast and Reduce Transparency, separately and together (Apple). App Review's Sufficient Contrast criteria name forgetting dark mode as a common mistake (unverified). [B4, B5] — adds to Apple

## Forced colors and contrast preferences
**Intent**: the forced-colors rules live in references/augment/a11y-cognition-ethics-i18n.md ("Motion, forced colours, contrast and transparency preferences"). These lines add to them. [B5]
**Checks**
- [SHOULD] Map custom colors to system colors by purpose in `@media (forced-colors: active)`: `Highlight`/`HighlightText` for selection, `GrayText` for disabled, `LinkText`, `ButtonText`, `CanvasText`. `Window`, `WindowText` and `ThreeDFace` are deprecated. [B5] — Apple silent
- [SHOULD] Don't rely on `fill: currentColor` for meaning-bearing SVG icons in forced colors without testing in Chromium and Firefox; behavior differs (unverified). [B5] — Apple silent
- [SHOULD] `prefers-contrast: custom` matches forced-colors palettes; `more` deserves its own branch that raises contrast, not only borders. [B5] — Apple silent

## Wide gamut, gamut mapping and HDR
**Intent**: CSS Color 4 describes gamut mapping by chroma reduction in OKLCH, but browsers clip out-of-gamut colors, which shifts lightness and hue and is worst for light colors. Review what browsers render, not what the spec describes. [A2]
**Checks**
- [SHOULD] An authored color outside the target gamut (`oklch()`, `oklab()`, `lch()`, `color()`) with no `@media (color-gamut: p3)` guard renders clipped, shifting lightness and hue, worst for light colors (L above 0.8). `scripts/tokens.py` marks such token values `clamped: true` (it does not see media-query guards or report the size of the shift); for CSS, check the guard by reading the source. [A2, A implications 1] — Apple silent
- [SHOULD] Wide-gamut accents ship an sRGB value first and the P3 value inside `@media (color-gamut: p3)` (widely available since 2025-08-14). [A2, C4] — adds to Apple
- [CONSIDER] Pages that show HDR images in grids or beside UI set `dynamic-range-limit: constrained` or `standard` on thumbnails so highlights don't outshine white UI text. Limited availability: never flag its absence on a browser that lacks it. [A2] — Apple silent

## CSS color platform
**Intent**: what is safe to use and what needs a fallback, by Baseline status as of 2026-12-17. Where Baseline is not "widely", the defect is a missing fallback, never the feature's absence (the support rule in references/augment/modern-web-components.md). [C4]

| Feature | Status |
|---|---|
| `oklch()`, `oklab()`, `color-mix()` | Widely available since 2025-11-09 |
| Gradient interpolation (`in oklab`, `in oklch`) | Widely available 2026-12-11; default space is OKLab |
| `light-dark()` | Widely available since 2026-11-13; works only with `color-scheme` including `dark` |
| `forced-colors`, `forced-color-adjust` | Widely available since 2025-03-12 |
| `color-gamut` media query | Widely available since 2025-08-14 |
| Relative color (`oklch(from var(--x) l c h)`) | Newly available since 2024-09-16 |
| `@property` (typed `<color>`) | Newly available since 2024-07-09 |
| `contrast-color()` | Newly available since 2026-04-10 |
| `accent-color` | Limited: no Chrome Android |

**Checks**
- [MUST] `light-dark()` with no `color-scheme: light dark` (or `dark`) on the root or an ancestor silently returns the light value. [C4] — Apple silent
- [SHOULD] `contrast-color()` returns only black or white with a UA-defined algorithm, and the spec warns sufficient contrast "does not guarantee that the text will be legible". On mid-tone backgrounds (MDN's `#2277d3` gets black) it picks badly. Flag it on brand or variable colors without a measured check and a fallback. [C4] — Apple silent
- [SHOULD] A gradient between two legacy colors (hex, `rgb()`, `hsl()`) may still interpolate in gamma-encoded sRGB and pass through a grey "dead zone" (unverified for current browsers). For distant hues use `in oklab`; use `in oklch` for near hues only, since it can detour. [A1, C4] — Apple silent
- [SHOULD] Relative color syntax and `@property` behind `@supports` with a literal (not `var()`) or a fallback, where the product supports older browsers. [C4] — Apple silent
- [CONSIDER] `accent-color` as the only styling of checkboxes and radios leaves Chrome Android on defaults; acceptable when the defaults are fine. [C4] — Apple silent

## Meaning and semantic fit
**Intent**: people decode a color code across the whole set, not color by color. In unlabelled tests they chose the mapping that best fit the entire set, even using a weakly associated color for one item (assignment inference, Schloss et al. 2018, unverified). Semantic distance between concepts' color associations predicted performance independent of perceptual distance (Schloss, Leggon and Lessard 2020). [D1]
**Checks**
- [SHOULD] For status, category, tag and environment colors, ask of each color both questions: does it fit its own concept, and does it fit the other concepts in the set badly? Flag two concepts in one hue family at similar lightness (brand green next to success green), and a color that fits a sibling's concept better than its own. Measure the pairs (OKLab difference), then do the association pass by eye: would an unlabelled user guess the mapping? [D1, D implications 1] — adds to Apple
- [SHOULD] Where categories have conventional colors (parties, fruit, file types, production in red), an arbitrary palette that contradicts them slows reading; semantically resonant colors sped chart reading (Lin et al. 2013, unverified). [D1] — Apple silent
- [SHOULD] On light backgrounds people read darker as more. Sequential encodings map high values to dark on light surfaces; in dark mode, re-test the mapping instead of inverting it (Schloss et al. 2019, unverified; replicated by Sibrel et al. 2020). [D1] — Apple silent

## Harmony and composition
**Intent**: in measured judgments, pair preference and harmony rise with hue similarity, and pairs of highly contrasting hues are judged neither preferable nor harmonious; a figure on a field is preferred with more hue contrast (Schloss and Palmer 2011). Color-wheel schemes have no empirical support. [D3]
**Checks**
- [Taste] Justify a theme by: near or analogous hues with a deliberate lightness step for coherence; one contrasting accent reserved for figure-level and action elements; fit to the product's subject. Never by "complementary" or "triadic". Wheel schemes may generate candidates, never justify one.
- [Taste] Say which judgment applies: whole-palette coherence favours similar hues, an accent on a field favours contrast. A reviewer who cites one for the other is wrong.

## Data-visualization color
**Intent**: scheme type follows data type, and the number of colors people can tell apart depends on mark size. Jet-like maps distort the data by up to more than 7% of its displayed variation and are unreadable for common color-vision deficiencies (Crameri, Shephard and Heron 2020). [D4]
**Checks**
- [SHOULD] Match the scheme to the data (ColorBrewer):
  - Sequential: lightness steps dominate, light for low and dark for high on light surfaces.
  - Diverging: a light midpoint tied to a meaningful value (zero, mean, target) and dark contrasting hues at both ends.
  - Qualitative: hues at roughly equal lightness, extra saturation only for small or important classes.
  A diverging map with no meaningful midpoint, or a qualitative palette on ordered data, is a finding. [D4] — adds to Apple
- [SHOULD] No rainbow, jet, turbo or HSL-sweep as the default for ordered data. Use perceptually uniform maps with monotonic lightness (viridis family, Crameri's batlow and others). A deliberately built rainbow as a "color ruler" is a niche exception (Ware, Stone and Szafir 2023, unverified), so flag the default, don't ban the form. Detection: colormap names in code (`jet`, `rainbow`, `interpolateRainbow`, `hsl(` loops) or a sampled gradient with non-monotonic lightness. [D4] — adds to Apple
- [SHOULD] Small marks need much larger color differences (the direction is solid; the thresholds are display-dependent and partly read from slides): for points the 50% threshold is about 7× the textbook CIELAB difference of 1 (a 6px point needed 16 Δa\* units, a 6px line 9.4), lines and bars do better than points, and 13 of 18 nine-step ColorBrewer sequential ramps were not robust at 4 px lines and 10 px points (Szafir 2017–2018; crowdsourced, 50% thresholds). For status dots, 1 to 2 px strokes, sparklines and chart lines told apart by color, require a lightness difference, not hue alone. [A3, D4] — adds to Apple
- [SHOULD] More than about 6 to 8 categorical hues on points or thin lines: group, facet, add "Other" or label directly. Cite mark size, not a magic number. [D4] — Apple silent
- [SHOULD] Categorical hues should be nameable ("the orange line"), as in Tableau 10 and Observable 10 (unverified). Two members only describable as "the other blue" is a finding. [D4] — Apple silent
- [SHOULD] Dark-mode charts: check that the dark end of a sequential map does not vanish into a dark surface, and re-test the dark-is-more mapping. Inference, no direct study. [D4] — Apple silent

## Brand color and distinctiveness
**Intent**: color is shared across a category, which caps how unique it can be. Software brands crowd into blue (industry counts put it near half to 61% of tech logos, samples incompatible, unverified). Distinctive assets are judged by Fame and Uniqueness (Romaniuk, Ehrenberg-Bass; industry framework). [D5]
**Checks**
- [SHOULD] In theming review, compare the primary hue with 3 to 5 category peers from the landscape step. A primary in the crowded blue-to-violet band is low on uniqueness unless the brand already owns it (it has fame). [D5, D implications 7] — Apple silent
- [SHOULD] Derive candidates from the subject: the objects, materials and imagery the product is about (an evidence-informed method after Palmer and Schloss's ecological valence theory and Lin et al.'s image-statistics method; not validated end to end for UI). Then run contrast, appearance and color-vision checks on every candidate before proposing it. [D1, D5] — Apple silent
- [SHOULD] A brand color that fails contrast stays on non-text display surfaces; text and state use a role derived from it that passes (references/augment/distinctiveness.md). [C2] — adds to Apple
