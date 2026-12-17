# 25 · Color science: perception and spaces, contrast and color vision, palette systems and the CSS color platform, meaning and data-visualization color

Sources: four research passes run on 2026-12-17, each reading primary sources where it could reach them (papers, W3C specs and Understanding documents, MDN, the web-features explorer, Apple HIG JSON pages, Material Color Utilities source, design-system docs) and recording where it could not. Each line carries its own provenance tag. Tags differ slightly between parts and are defined at the top of each part; in all of them "unverified" (or S/U) means the claim came from a search snippet, a secondary write-up or memory, and must not back a Blocker.

Spot checks by the maintainer on 2026-12-17: the WCAG 3 Working Draft header reads "W3C Working Draft 10 September 2026" (https://www.w3.org/TR/wcag-3.0/); the OKLCH cusp, maximum-chroma and contrast-at-L=0.60 tables in part A were recomputed from Ottosson's matrices and the WCAG 2 luminance formula and matched.

Part A numbers marked (C) are computed, not quoted. Section ids used by references/augment/color.md: A = perception and spaces, B = contrast and color vision, C = palette systems and CSS, D = meaning, harmony and data visualization.

Paraphrased digest for review purposes. Quotations are short and attributed.

## A · Perception, color spaces, gamut


Provenance tags:
- **F** = I read it on the fetched page.
- **S** = it came only from a search-result excerpt; the page itself was not opened.
- **U** = recalled from memory, unverified.
- **C** = I computed it from Ottosson's published OKLab matrices and the WCAG 2 luminance formula (script below). It is not a literature claim.

### 1. Colour spaces: what each is for

- **[SHOULD] Use OKLab/OKLCH for ramps, interpolation and gamut mapping, not CIELAB/LCH or HSL.** Ottosson reports these RMS errors (lower is better):
  - Lightness: OKLab 0.20, CIELAB 1.70, HSV 11.59.
  - Chroma: OKLab 0.81, the lowest in his comparison.
  - Hue: OKLab 0.49, CIELAB 0.69, IPT 0.48, JzAzBz 0.43.
  - He says CIELAB's "largest issue is their inability to predict hue", worst for blue. — https://bottosson.github.io/posts/oklab/ (F)
- **[CONSIDER] OKLab's headline numbers are self-validated.** Ottosson notes that the lightness and chroma test data was *generated with CAM16*, not taken from human experiments, and that the hue test data came from the same set used to derive OKLab. He describes the CAM16 match as "close". OKLab assumes D65 and "normal, well-lit viewing conditions", with no surround or adaptation modelling. — same URL (F)
- **[CONSIDER] OKLab has "no concept of reference white"**, which "reduces Oklab's ability to predict lightness" in UI pickers. His fix is the toe-corrected **Lr**:
  - Constants: k1=0.206, k2=0.03, k3=(1+k1)/(1+k2).
  - Lr "closely matches the lightness estimate of CIELab"; at 50% it gives 0.18419 against CIELAB's 0.18406.
  - Okhsl and Okhsv use Lr and are sRGB-bounded pickers. Okhsl saturation is still uneven near 100%. — https://bottosson.github.io/posts/colorpicker/ (F)
  - Implication: raw OKLCH L is slightly too compressed near black for UI ramps. Lr (Okhsl "l") is better for the dark end.
- **Levien's 2021 critique** (https://raphlinus.github.io/color/2021/01/18/oklab-critique.html, F):
  - IPT, ICtCp and OKLab "are all quite good" on hue linearity. The blue→purple drift is mainly a CIELAB problem.
  - OKLab beats IPT on lightness.
  - He wants "a little more contrast in the near-black region".
  - He warns that "indexing off an existing color space retains any flaws in that space".
- **[MUST] Do not use OKLab for blending or compositing.** Wikipedia: OKLab "is not suitable for image blending or processing"; linear RGB is correct there. — https://en.wikipedia.org/wiki/Oklab_color_space (F)
- **Neutrals:** OKLab/OKLCH "just don't get chroma as close to zero when colors are achromatic" (Isaac Muse, CSSWG). Hue is undefined for greys. — https://lists.w3.org/Archives/Public/public-css-archive/2023Mar/1271.html (S); Wikipedia (F)
- **OKLCH gradients can detour through unrelated hues.** For gradients between distant hues, interpolate in OKLab (straight line, passes near grey once), not OKLCH. — https://chriscoyier.net/2023/05/25/two-things-that-are-not-great-about-oklch/ (F); HN thread https://news.ycombinator.com/item?id=45010876 (S)
- **HCT (Material)** = CAM16 hue and chroma plus L* tone. MCU source comment: "A difference of 40 in HCT tone guarantees a contrast ratio >= 3.0, and a difference of 50 guarantees a contrast ratio >= 4.5." When a colour is out of gamut, HCT "keeps the tone, and reduces chroma". — https://raw.githubusercontent.com/material-foundation/material-color-utilities/main/typescript/hct/hct.ts (F); https://github.com/material-foundation/material-color-utilities/blob/main/concepts/color_spaces.md (F)
  - The Material blog says elements under ¼" / 40dp need a tone difference of 50, larger ones 40. — https://m3.material.io/blog/science-of-color-design (S; page body did not render)
  - The guarantee holds because tone is L*, a direct function of luminance Y. OKLCH L does not give it.
- **CAM16-UCS:** Ottosson calls it strong on uniformity but with poor numerics, not scale invariant, and its chroma compression hurts blending (F, oklab post). Li and Luo's sUCS/sCAM (Optics Express 32(3):3100, 2024, doi:10.1364/OE.510196) is a newer simple UCS combining IPT-style hue linearity with CAM16-UCS uniformity. I found no independent head-to-head against OKLab. — https://colour.readthedocs.io/en/latest/_modules/colour/models/sucs.html (S)
- **HDR spaces:**
  - JzAzBz (Safdar et al. 2017, Optics Express) takes absolute XYZ and targets HDR/WCG. Its authors claim best overall performance. — https://color.org/events/prague/MuhammadSafdar2017.pdf (S)
  - ICtCp is defined in BT.2100 for HDR video. An independent study found it best on its test but "still distant from achieving perceptual uniformity". — https://infoscience.epfl.ch/record/222897 (S)
  - **For UI, neither is needed unless reviewing HDR media.**
- **Rules of thumb (my synthesis):**

  | Task | Space |
  |---|---|
  | Ramps / tokens | OKLCH, with Lr for dark steps |
  | Gradients between hues | OKLab |
  | Same-hue tint/shade | OKLCH |
  | Contrast | WCAG 2 luminance (the legal floor), with APCA as advisory |
  | Contrast-guaranteed tonal systems | HCT / L* |
  | Gamut mapping | OKLCH chroma reduction |
  | Compositing / shadows / blur | linear sRGB |

### 2. CSS Color 4: gamut mapping, P3, HDR

- **Default interpolation space is OKLab.** CSS Color 4 §13.3 says it "defaults to Oklab" when the host syntax doesn't specify one. Legacy sRGB colours interpolate in gamma-encoded sRGB. Interpolating in OKLCH can produce out-of-gamut colours even when both endpoints are in gamut. — https://www.w3.org/TR/css-color-4/ (F)
- **The spec now lists three permitted gamut-mapping algorithms** (F, same URL, §14.2). All "aim at constant-lightness, constant-hue chroma reduction in the OkLCh color space" with relative-colorimetric intent:
  1. Binary search with local MINDE: deltaEOK, **JND 0.02** (the spec gives 2 as the deltaE2000 equivalent), epsilon 0.0001.
  2. EdgeSeeker: a lookup table, with an example using 400 hue samples per region.
  3. Ray trace: "comparable to binary search… but resolves much faster".
  - "Implementations may choose any of the three."
  - The spec calls plain clipping "the simplest and least acceptable method".
  - It prefers OKLCh over CIE LCH because of hue shifts at 270°–330°.
- **[MUST] Assume browsers still clip, not map.**
  - A 2024 CSSWG note says all browsers clip. One analysis of an out-of-gamut OKLab colour found L dropping from 90% to 68% and hue moving about 21°. — https://lists.w3.org/Archives/Public/public-css-archive/2024Feb/0549.html (S)
  - An August 2025 issue (#10579) still calls browser output "currently clipped". Clipping is "much worse… for higher lightnesses", while dark colours tolerate it. — https://lists.w3.org/Archives/Public/public-css-archive/2025Aug/0460.html (F)
  - I found no confirmation that any browser shipped mapping by 2026.
  - Review implication: any authored `oklch()` beyond the target gamut is a real rendering bug, worst for light tints.
- **Chroma reduction "fails terribly for yellows"** (CSSWG commenter, S). Lilley's slides: a P3 yellow intersected in OKLCH gives a "somewhat desaturated result", improved by clipping within ΔEOK < 0.02. — https://www.w3.org/Graphics/Color/Workshop/slides/lilley/lilley.html (F)
- **[SHOULD] P3 accents need an sRGB fallback.** Declare an sRGB-safe value as the base, then override inside `@media (color-gamut: p3)`. `stylelint-gamut` flags unwrapped P3. Evil Martians says P3 adds about 30% more colours, and that OKLCH chroma stays below about 0.37 for both sRGB and P3. — https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl (F)
  - `color-gamut` takes `srgb | p3 | rec2020`. It tests UA *and* display. Baseline widely available since February 2023. — https://developer.mozilla.org/en-US/docs/Web/CSS/@media/color-gamut (F)
- **HDR:** `dynamic-range-limit: standard | no-limit | constrained | dynamic-range-limit-mix()`. The initial value is `no-limit`, and it is inherited. MDN marks it "Limited availability". — https://developer.mozilla.org/en-US/docs/Web/CSS/dynamic-range-limit (F)
  - Shipped in Chrome/Edge 136 (April 2025). Safari 26 is reported but sources conflict. No Firefox support. — https://caniuse.com/mdn-css_properties_dynamic-range-limit (S)
  - **[SHOULD]** Pages that show HDR images in grids or alongside UI chrome should set `constrained` or `standard` on thumbnails, so HDR highlights don't outshine white UI text.

### 3. Perceptual effects that break naive palettes

- **Helmholtz–Kohlrausch (H-K):** at equal luminance, saturated colours look brighter.
  - Strongest for reds, pinks and blues; weaker for green and yellow.
  - Strongest in dark surrounds.
  - Example figure: a white lamp needed about 2× the luminance of a red LED to match brightness.
  - High, Green and Nussbaum (Color Res. Appl. 48, 2023, doi:10.1002/col.22839) give an "equivalent achromatic lightness" L*EAL. — https://en.wikipedia.org/wiki/Helmholtz%E2%80%93Kohlrausch_effect (F)
  - **Neither WCAG 2 nor APCA models H-K.** A W3C-hosted APCA description says so explicitly. — https://www.w3.org/WAI/GL/task-forces/silver/wiki/Visual_Contrast_of_Text_Subgroup/APCA_model (S)
  - **[CONSIDER]** Saturated red/blue/magenta fills look heavier and brighter than a same-L neutral or yellow. Balance accent weight perceptually, not by L.
- **Abney effect:** adding white shifts perceived hue, not just saturation. Burns et al. (1984) found shifts grow as purity falls, toward redness at short wavelengths. — https://en.wikipedia.org/wiki/Abney_effect (S)
  - Implication: blue tints made by mixing toward white read purple-ish. Tint ramps may need per-step hue compensation; OKLab's constant hue reduces but does not remove this (Ottosson built in a blue constraint for it, F).
- **Bezold–Brücke:** as intensity rises, hues below about 500 nm shift toward blue and hues above shift toward yellow. — https://en.wikipedia.org/wiki/Bezold%E2%80%93Br%C3%BCcke_shift (S). Relevant to HDR and peak-brightness accents.
- **Hunt effect** (colourfulness rises with luminance) and **Stevens effect** (contrast rises with luminance) (U). The same palette looks duller and flatter on a dim screen or in dark mode, so dark-mode accents seem muddier at equal chroma. OKLab does not model either (it has no viewing conditions, F). CAM16 does.
- **Simultaneous contrast (Albers, Interaction of Color, 1963) and chromatic adaptation** (U). A chip's appearance depends on its surround. Tokens tested on white will shift on tinted or dark surfaces. True Tone and Night Shift change the white point the user adapts to (U).
- **Small-area colour loss** (Szafir, IEEE VIS 2017 / TVCG 2018). Slides fetched and text extracted from https://cmci.colorado.edu/visualab/VisColors/17-VIS-ModelingColorDifference.pdf (F). Data: http://cmci.colorado.edu/visualab/VisColors/
  - Discriminability "varies inversely with" mark size.
  - The 50% JND for points is about **7× larger than** the CIELAB ΔE=1 assumption. Distractors make it worse.
  - Elongated marks (lines, bars) do better than points, with gains asymptotic in elongation.
  - Example: a 6px point needs 16 Δa\* JND; a 6px line needs 9.4.
  - Tested sizes: lines 0.05°–0.35°, points 0.25°–2°.
  - **13 of 18 nine-step sequential ColorBrewer ramps are "not robust"** at 4px lines and 10px points.
  - Caveat: crowdsourced, 50% JND thresholds.
  - **[MUST]** For icons, 1–2px strokes, status dots and chart lines, adjacent hues must differ far more than in swatches. Use lightness difference, not hue alone.
- **Halation and irradiation in dark mode:**
  - Material M2: saturated colours "visually vibrate" against dark surfaces, so desaturate, avoid pure white text, and use #121212. — https://m2.material.io/design/color/dark-theme (S; page body didn't render)
  - Empirical polarity evidence (NN/g summary): Piepenbrock 2013 found "light mode won across all dimensions", and "the smaller the font, the better it is for users to see the text in light mode". Dobres 2017 found light mode better at night. Dark mode helps cloudy ocular media (Legge 1985, n=7). — https://www.nngroup.com/articles/dark-mode/ (F)
  - The "~50% have astigmatism, so halation" claim traces to popular articles, not primary research (S).
  - WCAG 3 has an open issue on "too much contrast, halation" (S, https://www.w3.org/groups/wg/ag/activity/2026/).

### 4. Practical implications

- **Equal OKLCH L does not mean equal WCAG contrast** (C). At L=0.60 and 90% of the max sRGB chroma, contrast against white is:

  | Hue | Contrast vs white |
  |---|---|
  | Green | 3.68 |
  | Cyan | 3.78 |
  | Yellow | 3.88 |
  | Grey | 3.95 |
  | Orange | 4.04 |
  | Blue | 4.09 |
  | Red | 4.40 |
  | Magenta | 4.46 |
  | Violet | 4.48 |

  - That is about a 0.8 spread across hues at the same L, right on the 4.5 threshold.
  - Grey reaches 4.5:1 on white at L≈0.568.
  - Saturated colours at the same L have *lower* luminance than grey on red/violet hues and *higher* on green/yellow/cyan. So "step 600 passes on every hue" must be checked per hue. Evil Martians' changelog agrees: "Just OKLCH is not enough" for contrast (F).
- **Max chroma varies hugely by hue and lightness** (C, sRGB, OKLCH):

  | Hue | Cusp L | Cusp C |
  |---|---|---|
  | Yellow (h≈110) | 0.965 | 0.211 |
  | Cyan (195) | 0.90 | 0.154 |
  | Green (145) | 0.865 | 0.272 |
  | Orange (70) | 0.79 | 0.171 |
  | Magenta (350) | 0.66 | 0.274 |
  | Red (25) | 0.63 | 0.255 |
  | Violet (305) | 0.57 | 0.296 |
  | Blue (265) | 0.455 | 0.311 |

  - At L=0.9: blue max C=0.048, yellow 0.196.
  - At L=0.3: yellow max C=0.065, blue 0.206.
  - So a ramp with constant C across steps *must* go out of gamut (and get clipped) at the light end for blue/violet and at the dark end for yellow/orange.
  - Ramps should follow a chroma curve that peaks near each hue's cusp L, not a constant C.
- **Lightness-uniform ramps:**
  - Space steps evenly in Lr, or in L\*/HCT tone if contrast guarantees matter.
  - Taper chroma toward both ends, scaled to that hue's max C.
  - For warm hues, allow a small hue rotation per step (yellow → orange-ish when dark avoids olive/brown mud; U, common practice).
  - Validate each step's WCAG ratio against intended backgrounds.
- **Dark mode is not a mirrored ramp:**
  - Reduce chroma (H-K, halation, Hunt).
  - Raise accent lightness to keep contrast.
  - Avoid #000 and #fff extremes (Material, S).
  - Re-check contrast per pair, since the luminance curve is non-linear and a mirrored step gives a different ratio.
- **Tinted neutrals:**
  - Keep neutral chroma tiny and constant (roughly C ≤ 0.01–0.02; U, practitioner range) with one fixed hue.
  - Watch for OKLCH achromatic noise when converting greys (S).
  - Tinted greys shift under simultaneous contrast next to strong accents (U).

### Implications for a UI review tool (checkable rules)

1. **Out-of-gamut tokens** [MUST]
   - Measure: convert every `oklch()`, `oklab()`, `lch()` or `color()` value to linear sRGB.
   - Flag: any channel outside [0,1] that is not inside `@media (color-gamut: p3)` or another P3 guard. Same for P3 values that fall outside P3.
   - Report ΔEOK between the authored and clipped colour. Severity is higher when ΔEOK > 0.02 and L > 0.8, since light colours clip worst.
2. **Missing sRGB fallback for P3** [SHOULD]
   - Flag: `color(display-p3 …)` or high-C `oklch()` with no preceding sRGB declaration.
3. **Contrast by luminance, not by L** [MUST]
   - Compute the WCAG 2 ratio for every text/background token pair (4.5 / 3 / large-text thresholds). WCAG 3's algorithm is "yet to be determined" as of the April 2026 Editor's Draft. — https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html (F)
   - Keep APCA advisory.
   - Flag: docs that justify contrast by "same L step" or "same palette step across hues".
4. **Ramp audit** [SHOULD]
   - For each hue ramp, compute Lr per step. Flag step-to-step ΔLr irregularity above about 1.5× the median step.
   - Flag: constant C across all steps where steps exceed that hue's max C (clipping).
   - Flag: hue drift above about 5° between adjacent steps unless intentional. This is a heuristic threshold, not from literature.
5. **Interpolation space** [SHOULD]
   - Flag: gradients between hues more than 90° apart declared `in oklch` (hue detour).
   - Flag: legacy-sRGB gradients that go through grey mud (complementary endpoints with no `in oklab`).
   - Flag: compositing, shadows or mix done in OKLab where linear-light is intended.
6. **Small-mark discriminability** [MUST for data/status UI]
   - For icon strokes ≤2px, status dots ≤10px or chart lines that are distinguished only by colour, require a large difference. Proxy: ΔEOK ≥ about 0.1 *and* a lightness difference. This proxy is derived from Szafir's roughly 7× JND inflation and the 16 Δa\* point / 9.4 line figures; calibrate it.
   - Flag: sequential ramps of 9 steps used for thin lines.
7. **Dark-mode adaptation** [SHOULD]
   - Flag: dark theme accents with the same or higher chroma than the light theme.
   - Flag: pure #000 backgrounds with #fff body text.
   - Flag: body text in the dark theme below 4.5:1 *and* (advisory) extremely high contrast at small sizes, given the halation concern.
   - Flag: dark tokens generated by L-mirroring (L_dark = 1 − L_light) with no per-pair contrast check.
8. **Saturated-accent weight** [CONSIDER]
   - Note when red, magenta or blue fills at the same L as neutral or yellow elements carry unintended visual priority (H-K).
9. **HDR media** [CONSIDER]
   - Pages embedding HDR images or video next to UI with no `dynamic-range-limit` on thumbnails get an advisory finding.
10. **Neutral tint consistency** [CONSIDER]
    - Neutral tokens should share one hue, with C varying smoothly. Flag mixed hues or noisy C across the grey scale.

### Conflicts or doubts

- **"OKLCH L means equal contrast"** is wrong. The table above shows about a 0.8 ratio spread at the same L (C). Even Evil Martians retracted the "contrast" wording (F).
- **"OKLab is perceptually uniform"** overstates it. Its validation is against CAM16-generated data, and Ottosson calls it "OK" (F). Levien and HN commenters dispute the uniformity claims (F/S). JzAzBz and IPT beat it on hue RMS (F). Treat OKLab as a much better engineering default, not ground truth.
- **CSS gamut mapping in the spec is not what browsers do.** The spec allows three algorithms. Browsers clip (S 2024, F 2025). Chroma reduction itself is criticised for yellows (S). A review tool should model clipping, not the spec.
- **HCT vs OKLCH:** HCT gives contrast guarantees through L\* tone, which OKLCH L lacks. OKLCH is native in CSS. Ramp-building advice that cites both is mixing models.
- **Dark mode:** the "dark mode reduces eye strain" claim lacks support. The evidence favours light mode for small text (F, NN/g). Halation and astigmatism numbers are anecdotal (S). Advice to "always offer dark mode" is a preference argument, not a performance one.
- **APCA:** practitioners often call it "WCAG 3 contrast". It was pulled in 2023, and the WCAG 3 algorithm is undecided (F). Don't gate on APCA.
- **Szafir figures** are 50%-JND thresholds from crowdsourced Mechanical Turk viewing. Absolute numbers are display-dependent. The direction (smaller is worse, lines beat points) is solid.
- **Search-only (S) items to verify before quoting:**
  - Material 40dp / tone-50 blog text.
  - Material M2 dark-theme quotes.
  - Safari `dynamic-range-limit` version.
  - The 90%→68% clipping example.
- **Unverified (U) items need a source before they go into the guidelines:**
  - Hunt, Stevens and Albers claims.
  - Neutral-chroma ranges.
  - The warm-hue rotation advice.

Computation script, if a caller wants to re-run it: `/private/tmp/claude-501/s/637238060924/scratchpad/ok.py` (run with `python3 -I`).

## B · Contrast, color vision deficiency, dark mode, forced colors

### 1. WCAG 2.x contrast math, WCAG 3 status, APCA

- WCAG 2 contrast ratio "far overstates contrast for dark colors", so a 4.5:1 pair "can be functionally unreadable when a color is near black". It is binary pass/fail and ignores size and weight ("does not apply in a binary way"). It can pass unreadable pairs and fail readable ones. Source: APCA's own critique, an advocate source: https://git.apcacontrast.com/documentation/WhyAPCA (fetched). [SHOULD] Treat WCAG 2 as the legal floor, not as proof that dark-on-dark text is readable.
- The "orange button" case: on a mid orange, black text measured 6.44:1 and passed while white measured 3.26:1 and failed. APCA reverses the verdict: black Lc 45, white Lc 64. These are blog and case-study numbers, not standards-body findings. https://www.bounteous.com/insights/2019/03/22/orange-you-accessible-mini-case-study-color-ratio/ and https://uxdesign.cc/orange-you-accessible-65afa6cf0a2 (unverified, search snippets). [CONSIDER] When white-on-saturated-mid-tone fails WCAG 2 but has a high APCA Lc, report the disagreement. Do not pass it.
- Polarity: the WCAG 2 ratio is symmetric, so swapping text and background gives the same score. APCA gives a signed Lc that differs by polarity. The license requires implementations to indicate polarity: https://github.com/Myndex/apca-w3 LICENSE (fetched).
- WCAG 3 Working Draft dated **10 September 2026**. The editor's note says "The contrast algorithm used in WCAG 3 is yet to be determined", and "the requirement assumes the algorithm will include a size/weight factor". Text contrast (minimum and enhanced) and graphical object contrast are placeholders marked *Developing*. Another note says "A separate requirement may be needed if red/green color vision deficiency (CVD) is not accounted for within the contrast algorithm". The draft "still has several years of work". APCA is not mentioned. https://www.w3.org/TR/wcag-3.0/ (fetched)
- APCA was marked for removal in early 2023 and pulled from the July 2023 draft. Roselli estimates WCAG 3 lands around 2030 at the earliest. His advice for using APCA today: choose colors that also pass WCAG 2, or document the WCAG 2 failures and have a response ready. Do not call APCA "WCAG 3". https://adrianroselli.com/2026/04/wcag3-contrast-as-of-april-2026.html (fetched). The AG WG's 2026 agenda included an alternative "Simplified Contrast Guidelines… DPS Contrast" proposal and an open APCA/halation issue: https://www.w3.org/groups/wg/ag/activity/2026/ (unverified, search snippet).
- APCA versions: base algorithm 0.0.98G-4g with an output clamp of about ±Lc10; library apca-w3 0.1.9 on npm, license field "Limited W3 License". The license covers "web-delivered and web-based content only". Implementations that are "incorrect in operation or methodology… including… polarity" are "deemed in breech of license". Anything outside the W3 agreement falls under AGPL v3. Patents pending. https://github.com/Myndex/apca-w3 and its LICENSE.md, plus the npm registry (fetched). [MUST, for the tool itself] If loupe computes and labels a score "APCA", it must use the current constants and the signed, polarity-aware output. Otherwise call it "APCA-like" or use apca-w3 directly. Check whether AGPL or the web-only scope affects a native iOS/macOS audit.
- APCA Lc guide: 90 preferred for body text; 75 minimum for body columns (18px/400, 16px/500, 14px/700); 60 minimum for non-body content text; 45 for large or heavy text (36px regular, 24px bold); 30 "absolute minimum for any text", which covers placeholder and disabled text; 15 for non-text such as dividers at least 5px solid, and "anything below this level as invisible". https://git.apcacontrast.com/documentation/APCA_in_a_Nutshell (fetched)
- Bridge-PCA: an independent Myndex project, not AG WG. A pair it passes also passes WCAG 2. It maps Lc 60, 75 and 90 to 3:1, 4.5:1 and 7:1. It fixes some WCAG 2 false passes but keeps the false fails. "W3 license only" constants. https://github.com/Myndex/bridge-pca (fetched). [CONSIDER] Bridge-PCA is the cleanest single score when a team wants a perceptual metric without risking WCAG 2 non-conformance.
- Apple's HIG names WCAG and APCA as "Two popular standards", but Accessibility Inspector uses WCAG AA values: up to 17pt needs 4.5:1; 18pt and above, or bold at any size, needs 3:1. https://developer.apple.com/design/human-interface-guidelines/accessibility (fetched via JSON). This is the Apple platform floor, and bold at any size counts as "large", which is looser than WCAG's 14pt-bold rule.

### 2. Color vision deficiency

- Prevalence among European Caucasians: about 8% of men and about 0.4% of women; 4–6.5% of Chinese and Japanese men (Birch 2012, JOSA A 29(3):313). https://pubmed.ncbi.nlm.nih.gov/22472762/ (unverified, abstract via search)
- By type, men: protanopia about 1%, protanomaly about 1%, deuteranopia about 1%, deuteranomaly about 5%. Women with red/green CVD about 0.5%. Tritan and achromat types together "perhaps 1 in 30-50,000"; achromatopsia about 1 in 33,000. https://www.colourblindawareness.org/colour-blindness/types-of-colour-blindness/ (fetched). Deuteranomaly, a mild anomalous form, is the most common case, so simulating only dichromacy overstates what most CVD users experience.
- Simulation accuracy, from a DaltonLens review:
  - Protanopia and deuteranopia: Viénot 1999 or Brettel 1997, both adapted to sRGB. Viénot "behaves a bit better with extreme values".
  - Tritanopia: Brettel 1997 is the "basically only valid choice". Viénot is unsuitable and Machado models it poorly.
  - Anomalous trichromacy: Machado 2009, with severity 0–1. It has "at least a sound theory" but is unevaluated, and it "consistently ranks lower" for full dichromacy.
  https://daltonlens.org/opensource-cvd-simulation/ (fetched). Machado presents its model as unifying normal vision, anomalous trichromacy and dichromacy, with matrices in 0.1 severity steps: https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html (fetched).
  - [SHOULD] Simulate protan and deutan with Viénot, tritan with Brettel, and anomalous types with Machado at about 0.6. Do sRGB linearization before simulating.
- WCAG 1.4.1 Use of Color, from the Understanding doc https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html (fetched):
  - [MUST] A link that differs from body text by color alone needs at least 3:1 against the surrounding text (G183), plus a non-color cue. F73 fails links that are "not visually evident without color vision".
  - [MUST] Required or error fields marked by color alone fail (F81). Green/red validation outlines "need an additional visual indicator, regardless of contrast".
  - [MUST] Charts that encode by color need a pattern, text or label (G111, G14; F13 is the failure).
  - The hover and focus cue for links is advisory (C15), not required.
- Apple: "Convey information with more than color alone"; consider letting people customize chart colors. https://developer.apple.com/design/human-interface-guidelines/accessibility (fetched). The App Store Accessibility Nutrition Labels include "Differentiate Without Color Alone" (shapes or text in addition to or instead of color). https://developer.apple.com/help/app-store-connect/manage-app-accessibility/overview-of-accessibility-nutrition-labels (unverified)

### 3. Non-text contrast, states, focus

- 1.4.11 Non-text Contrast, from https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast.html (fetched):
  - [MUST] Visual cues that identify a state, such as selected, checked or focused, need 3:1 against adjacent colors.
  - Author-added hover styling is "not 'required to identify'" the hover state, so it is exempt. It must not lower the component's own contrast.
  - State colors only need to contrast with each other when they appear side by side.
  - Inactive or disabled components are exempt.
  - Charts: only graphics needed for understanding need 3:1, and labels or values on the chart remove the requirement.
  - Gradients: measure the central color of the object. If the object can't be recognized once the low-contrast background is removed, it fails.
  - [MUST] Never round: 2.999:1 fails.
  - The unmodified browser default focus style is exempt from contrast but must stay visible.
- 2.4.13 Focus Appearance (AAA): the indicator area must be at least "a 2 CSS pixel thick perimeter of the unfocused component", with "a contrast ratio of at least 3:1 between the same pixels in the focused and unfocused states". Exempt when the user agent draws it unmodified. https://www.w3.org/WAI/WCAG22/Understanding/focus-appearance.html (fetched). [SHOULD] Use this as loupe's quality bar for custom focus rings even when the target is AA.

### 4. Dark mode evidence

- Piepenbrock et al. 2013, *Ergonomics* 56(7), "Positive display polarity is advantageous for both younger and older adults". Dark-on-light won on acuity and proofreading for ages 18–33 and 60–85. The advantage grows as text shrinks ("the smaller the font, the better… in light mode"). Participants reported no difference in perceived readability, and fatigue did not differ. https://www.nngroup.com/articles/dark-mode/ (fetched), https://informahealthcare.com/doi/abs/10.1080/00140139.2013.790485 (unverified). Proposed mechanism: higher luminance constricts the pupil, which reduces aberration and increases depth of field (Buchner, Mayr & Brandt 2009). https://madoc.bib.uni-mannheim.de/26118/ (unverified)
- Dobres et al. 2017: no polarity effect in daytime lighting; light mode better at night, and small text worse in dark mode. Legge et al. 1985: all 7 participants with cloudy ocular media read faster in dark mode. Aleman 2018: choroid thinned in light mode, but n=7. NN/g recommends light mode as default, a dark option offered, and dark prioritized for long-form readers. https://www.nngroup.com/articles/dark-mode/ (fetched)
- Gazit et al. 2025, *Ergonomics*, DOI 10.1080/00140139.2025.2483451, examines background mode by age and gender. A snippet says light mode "generally enhances performance across all demographic groups". https://eprints.whiterose.ac.uk/id/eprint/231852/ (metadata fetched, results unverified)
- Astigmatism and halation: the optics of halos are well described, but I found no controlled study of light-on-dark reading in people with astigmatism. The advice against pure white on pure black rests on practitioner opinion. https://www.levelaccess.com/blog/accessibility-for-people-with-astigmatism/ (unverified). Evidence quality: low.
- Apple dark mode, from https://developer.apple.com/design/human-interface-guidelines/dark-mode (fetched via JSON):
  - "no lower than 4.5:1… strive for… 7:1, especially in small text".
  - Two background sets, base (dimmer) and elevated (brighter), so foreground layers "appear to advance".
  - Test with Increase Contrast and Reduce Transparency on, both separately and together.
  - "Soften the color of white backgrounds" in content images.
  - Supply light and dark variants plus an increased-contrast variant for every custom color: https://developer.apple.com/design/human-interface-guidelines/color (fetched).
- Material dark theme (M2):
  - #121212 base surface.
  - Brand surfaces are made by overlaying primary at low opacity (8% gives #1F1B24).
  - Desaturated accents.
  - The white elevation overlay's opacity rises with elevation; Flutter computes it as (4.5·ln(e+1)+2)%.
  - M3 replaced overlays with tonal surface containers.
  https://m2.material.io/design/color/dark-theme and https://api.flutter.dev/flutter/material/ElevationOverlay-class.html (unverified; the page is JS-only and did not render). I could not verify a "15.8:1" figure, so it is not used here.
- Migraine and photophobia: no controlled trial shows that dark mode or lower screen luminance reduces interictal photophobia. The evidence is indirect (lighting spectrum studies, and a Mayo study whose lead author has a lighting-company conflict of interest). https://newsnetwork.mayoclinic.org/discussion/easing-migraine-related-light-sensitivity-with-the-right-kind-of-white-light/ (unverified). Supported takeaway: user-controllable brightness and theme.
- Irlen syndrome and "visual stress": Griffiths et al. 2016, a systematic review of 51 items using Cochrane risk of bias, found most studies at high or uncertain risk of bias, with lower-risk studies showing less benefit. Colored overlays "cannot be endorsed". https://eprints.whiterose.ac.uk/id/eprint/104441/ (unverified, via search). [MUST NOT] Recommend tinted backgrounds as an accessibility fix.

### 5. Forced colors, prefers-contrast, platform settings

- In forced colors mode the browser replaces `color`, `background-color`, `border-color`, `outline-color`, `text-decoration-color`, `column-rule-color`, and SVG `fill` and `stroke` with system colors. `box-shadow` and `text-shadow` become `none`. `background-image` becomes `none` unless it is a `url()`, so gradients are lost. `color-scheme` is forced to `light dark`. Explicitly set system colors are kept. Colors come from native element semantics, so `role="button"` on a div does not get `ButtonText`. Text over images gets a backplate. `forced-color-adjust: none` opts out and should be used sparingly. Baseline since September 2022. https://developer.mozilla.org/en-US/docs/Web/CSS/@media/forced-colors (fetched)
- System colors: Canvas, CanvasText, LinkText, VisitedText, ActiveText, ButtonFace, ButtonText, ButtonBorder, Field, FieldText, Highlight, HighlightText, SelectedItem, SelectedItemText, Mark, MarkText, GrayText, AccentColor, AccentColorText. Window, WindowText, ThreeDFace and similar are deprecated. AccentColor may be fixed by browsers to limit fingerprinting. https://developer.mozilla.org/en-US/docs/Web/CSS/system-color (fetched)
- `prefers-contrast` values are no-preference, more, less and custom. `custom` matches `forced-colors: active` palettes. Baseline since May 2022. https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-contrast (fetched)
- [MUST] Focus indicators drawn with `box-shadow` or a background change vanish in forced colors. Use `outline: 2px solid transparent`, which the browser forces to a visible color. https://accessibility.huit.harvard.edu/news/2026/05/deep-dive-contrast-themes (unverified)
- `fill: currentColor` for SVG in forced colors behaves inconsistently across Chromium and Firefox. Map icons to system colors by purpose instead. https://github.com/w3c/csswg-drafts/issues/6310 (unverified)
- Apple Liquid Glass and materials, from https://developer.apple.com/design/human-interface-guidelines/materials (fetched):
  - Use the regular variant for text-heavy components.
  - Use the clear variant only over visually rich media. "If the underlying content is bright, consider adding a dark dimming layer of 35% opacity."
  - Use vibrant system colors on materials.
  - Increase Contrast and Reduce Transparency change how glass renders.
- App Store "Sufficient Contrast" criteria: check both light and dark mode. "a common mistake is… forgetting dark mode." If the defaults fall short, make sure Increase Contrast gives sufficient contrast. https://developer.apple.com/help/app-store-connect/manage-app-accessibility/sufficient-contrast-evaluation-criteria (unverified)

### 6. States, placeholders, images

- 1.4.3, from https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html (fetched):
  - Large text is 18pt (24px) or 14pt bold (about 18.66px).
  - No rounding: 4.499:1 fails.
  - Inactive components are exempt.
  - [MUST] Placeholder text and text shown on hover or focus must meet 4.5:1.
  - A wide halo stroke counts as background; a thin outline counts as part of the glyph.
  - Thin fonts render fainter because of anti-aliasing, so use thicker weights or exceed the minimum (advisory).
  - Logotypes are exempt, but not when the low contrast was chosen by the author or the logo acts as a control.
  - Text over images with insufficient contrast fails (F83).
- Measuring text over images: WCAG gives no normative method. The defensible practice is worst-case: the lowest contrast between the text color and any background pixel behind the glyph box. This is my inference, not W3C text.

### Implications for a UI review tool

1. **Score:** compute the unrounded WCAG 2 ratio as the pass/fail result. Compute the signed APCA Lc with apca-w3 0.1.9 constants and the ±10 clamp as advisory, or use Bridge-PCA. Flag two specific mismatches:
   - WCAG passes but |Lc| < 60 for body text: dark-on-dark false pass.
   - WCAG fails but |Lc| ≥ 75: orange/blue false fail. Report as "fails WCAG 2; perceptually readable; choose a pair that passes both".
2. **Thresholds by role:**
   - Body text: 4.5:1 and Lc ≥ 75 (target Lc 90 or 7:1 for small text, per Apple).
   - Large text (≥ 24px, or ≥ 18.66px bold; Apple treats bold at any size as large): 3:1 and Lc ≥ 45–60.
   - Placeholder and hover/focus text: 4.5:1. Never use APCA's Lc 30 as a pass for placeholders.
   - Disabled controls are exempt. Still flag them at Lc < 30 as a usability issue, because disabled text should stay legible.
   - Component boundaries and state indicators: 3:1 against adjacent colors.
   - Dividers: Lc ≥ 15 (otherwise "invisible").
3. **Focus:**
   - 3:1 against adjacent colors (1.4.11).
   - Area ≥ a 2px perimeter and a 3:1 change between focused and unfocused pixels (2.4.13, used as the quality bar).
   - Detect `outline: none` or `outline: 0` without a replacement, and `box-shadow`-only rings with no transparent outline fallback.
4. **Color-only signaling:**
   - Links styled only by color need ≥ 3:1 against body text plus an underline or other cue.
   - Error or valid states signaled only by border hue fail (F81).
   - Chart series need distinct shape, dash or direct labels.
   - Run Viénot protan and deutan, Brettel tritan, and Machado deuteranomaly at 0.6. Compare CIEDE2000 ΔE between key pairs before and after simulation. ΔE below about 10–15 is my heuristic, not a sourced number. Also check that the relative luminance difference survives.
5. **Dark mode:**
   - Re-run every check in both schemes.
   - Flag pure #000 surfaces carrying pure #FFF body text as a halation risk. Mark it CONSIDER with low evidence.
   - Elevation should be expressed by lightness (base vs elevated), not shadow.
   - Flag saturated accents carried over unchanged from light mode.
   - Flag small text (< 14px) in dark mode against Piepenbrock's size effect.
   - Do not claim dark mode helps fatigue, migraine or myopia.
6. **Forced colors:** emulate `forced-colors: active`. Fail when:
   - a meaning-bearing icon disappears (background-image or SVG fill),
   - a focus ring disappears,
   - a custom control loses its boundary (box-shadow only),
   - a state such as selected or checked is lost,
   - `forced-color-adjust: none` is used broadly.
   Look for use of Highlight/HighlightText for selection and GrayText for disabled. Check for a `prefers-contrast: more` branch.
7. **Apple:** each custom color needs light, dark and increased-contrast variants. Test with Increase Contrast and Reduce Transparency, separately and together. Text on clear glass over bright media needs the about 35% dimming layer.
8. **Text on images, gradients and glass:** sample the pixels under each glyph's bounding box. Score the worst-case (minimum) contrast, and the 5th percentile for photos. Also sample across scroll positions for translucent bars, and fail on the worst frame.

### Conflicts or doubts

- The WCAG 3 contrast method is undecided (Sept 2026 draft), and APCA is not in it. Any "WCAG 3 = APCA" language in loupe is wrong and should go.
- APCA licensing (web-only scope, AGPL fallback, polarity-compliance clause, pending patents) may constrain a tool that audits native apps or ships its own implementation. A legal read is needed.
- APCA's critique of WCAG 2 is written mainly by APCA's author. The independent evidence base for APCA's specific Lc thresholds is thin.
- Apple's "bold at any size = 3:1" is looser than WCAG's 14pt-bold rule. On the web, apply WCAG.
- Halation and astigmatism, migraine and dark mode, and Irlen overlays all have weak or negative evidence. Material's "15.8:1" figure and the exact elevation percentages were not verified, because the page needs JavaScript.
- Dark-mode performance results depend on ambient light. Lab studies use young, normally sighted samples, and dark mode helps some people with low vision (Legge 1985, n=7).
- `fill: currentColor` in forced colors behaves differently across Chromium and Firefox, so test it in a real browser.
- Not verified: DPS contrast details, and the evaluation criteria for "Differentiate Without Color Alone".

## C · Palette systems, tokens, the CSS color platform


### 1. Material 3 dynamic color (HCT)

- [MUST] HCT tone is CIELAB L*, so tone distance tells you the contrast. The MCU source says: "A difference of 40 in HCT tone guarantees a contrast ratio >= 3.0, and a difference of 50 guarantees a contrast ratio >= 4.5." Source: material-color-utilities `hct.ts`, mirrored at https://developer.android.com/agents/skills/xr/display-glasses-with-jetpack-compose-glimmer/references/material-hct-source (fetched). A gap of 40 tones is therefore large-text or UI-component contrast only. It is not enough for body text.
- [SHOULD] Pipeline: one source color becomes "five key colors: primary, secondary, tertiary, neutral, and neutral variant". Each key color gets a tonal palette, and the scheme assigns specific tones to roles. Hue runs 0–360, chroma tops out "around 120", tone runs 0–100. https://developer.android.com/design/ui/mobile/guides/styles/color (fetched)
- [MUST] Name roles by use, not by hue: "on-primary rather than on-blue". Container and on-container pairs "have tonal values that provide accessible contrast". Light and dark schemes each get their own tone assignments and "aren't necessarily inversions". Same URL (fetched).
- [SHOULD] Starting tones per role: for example, primary is tone 40 in light and tone 80 in dark. Hard constraints include a fg/bg contrast range and a minimum tone delta between pairs such as primary and primaryContainer. https://chromium.googlesource.com/external/github.com/material-foundation/material-color-utilities/+/91da30d89e70c3dc9575ec71a1ebe8874d881f29/concepts/scheme_generation.md (fetched, partial)
- [CONSIDER] Variants: Content, Expressive, Fidelity, Fruit salad, Monochrome, Neutral, Rainbow, Tonal spot (the default on Android 12–13), Vibrant. Fidelity schemes may change tones to hit the source chroma. MCU also ships a 2025 spec (`ColorSpec2025.kt`) with per-variant chroma multipliers. Source: search results covering MCU and the Flutter API (unverified: only snippets were read).
- [SHOULD] Contrast level is a `contrastLevel` parameter on scheme constructors. I could not fetch m3.material.io (JS-rendered), so I have no confirmed values or semantics for standard, medium and high (unverified).
- [CONSIDER] M3 Expressive adds higher-chroma container colors inside the accent roles, plus the Surface-Container and Surface-Container-High roles. Source: Wear OS docs https://developer.android.com/design/ui/wear/guides/styles/color (search snippet, unverified). Android Authority reports that apps already on dynamic color pick up Expressive palettes automatically (unverified).
- [MUST] Ship a static fallback scheme, "Otherwise, the system uses the baseline purple color scheme." Never make color "the only affordance or indicator". Avoid "pairing colors with similar tones". Use "tokens instead of hard-coded color values." https://developer.android.com/design/ui/mobile/guides/styles/color (fetched)
- [SHOULD] Hue limits chroma. Yellow has little chroma at low tones, and blue peaks at dark tones, so a scale with the same chroma at every step is physically impossible for some hues. Same URL (fetched).

### 2. Apple: semantic and dynamic colors, Liquid Glass

- [MUST] "Avoid hard-coding system color values… The actual color values may fluctuate from release to release." "Avoid redefining the semantic meanings of dynamic system colors", for example "don't use the separator color as a text color, or secondaryLabel color as a background color." https://developer.apple.com/design/human-interface-guidelines/color (fetched via the HIG JSON endpoint)
- [MUST] Backgrounds come in a system set and a grouped set, each with primary, secondary and tertiary steps. Primary is "for the overall view", secondary is "for grouping content… within the overall view", and tertiary groups content "within secondary elements". Labels run label, secondary, tertiary and quaternary, plus placeholder, separator, opaque separator and link. Same URL (fetched).
- [MUST] In Dark Mode, the system uses "base" and "elevated" background sets. Elevated is brighter, so foreground interfaces "advance", and the switch is automatic for popovers and sheets. "Using a custom background color can make it harder for people to perceive these system-provided visual distinctions." Contrast: "no lower than 4.5:1… For custom foreground and background colors, strive for a contrast ratio of 7:1, especially in small text." https://developer.apple.com/design/human-interface-guidelines/dark-mode (fetched)
- [MUST] Custom colors need light and dark variants, and "an increased contrast option for each variant that provides a significantly higher amount of visual differentiation". This applies "even if your app ships in a single appearance mode… to support Liquid Glass adaptivity." Source: HIG Color (fetched).
- [SHOULD] macOS accent color: a user's chosen accent replaces the app's accent everywhere except fixed-color sidebar icons. `controlAccentColor` is the user's pick. Source: HIG Color (fetched).
- [MUST] Liquid Glass "has no inherent color, and instead takes on colors from the content directly behind it". Text and symbols on small glass elements are monochrome and flip dark or light depending on the content behind them. "Apply color sparingly"; for emphasis, "apply color to the background rather than to symbols or text"; "Refrain from adding color to the background of multiple controls." Source: HIG Color (fetched).
- [MUST] Materials: "use vibrant colors on top of [materials]". Do not use quaternary label on thin or ultraThin materials. The HIG shows a systemGray3 label on a material as a crossed-out wrong example. Clear glass is for media backgrounds only, and "If the underlying content is bright, consider adding a dark dimming layer of 35% opacity." "Don't use Liquid Glass in the content layer." https://developer.apple.com/design/human-interface-guidelines/materials (fetched)

### 3. Web design systems and token architecture

- [SHOULD] Radix 12-step scale: steps 1–2 are app and subtle backgrounds; 3, 4 and 5 are component background at normal, hover and pressed/selected; 6 is a non-interactive border; 7 is an interactive border; 8 is a stronger border and focus ring; 9 is solid ("highest chroma"); 10 is solid hover; 11 is low-contrast text; 12 is high-contrast text. Steps 11 and 12 are guaranteed to reach APCA Lc 60 and Lc 90 on step 2 of the same scale. https://www.radix-ui.com/colors/docs/palette-composition/understanding-the-scale (fetched)
- [CONSIDER] Radix ships alpha variants and P3 definitions, and notes "alpha blending works differently in P3 than in sRGB". It says custom palettes on a "reasonable background" give similar contrast, which is weaker than a guarantee. https://www.radix-ui.com/colors/docs/overview/custom-palettes (fetched)
- [SHOULD] Adobe Leonardo generates colors from target contrast ratios against one background color. A global `contrast` multiplier rescales every ratio (useful for a high-contrast theme), and `lightness` sets the background. Output tends to land "slightly higher" than the target. Interpolation can run in LCH, LAB, CAM02, HSLuv and other spaces. The README does not mention APCA. https://github.com/adobe/leonardo/blob/main/packages/contrast-colors/README.md (fetched)
- [MUST] IBM Carbon uses role tokens grouped by UI element: `$background`, `$layer-01..03` (each layer sits on the one before), `$field-01..03`, `$text-primary`, `$support-error`, `$focus`, `$interactive`, with `-hover`, `-active` and `-selected` suffixes. There are four themes: White, Gray 10, Gray 90 and Gray 100. Component tokens such as `$button-primary` "should never be used for anything other than their own component." https://carbondesignsystem.com/elements/color/tokens/ (fetched)
- [SHOULD] GitHub Primer has base scales (`base.color.blue.3`) and functional tokens named property-role-modifier: `--fgColor-accent`, `--bgColor-accent-emphasis`, `--borderColor-accent-muted`. Pattern tokens add component and state: `--button-primary-bgColor-hover`, `--control-checked-bgColor-rest`. Themes: light, light-high-contrast, light-tritanopia, light-colorblind, dark, dark-high-contrast, dark-dimmed, dark-tritanopia, dark-colorblind. Variant themes hold only override tokens. https://primer.style/foundations/primitives/color and https://github.com/primer/primitives (fetched)
- [SHOULD] Atlassian tokens all start with `color.` followed by the property (background, border, icon, text). Accents get dedicated tokens. Because tokens map per theme, the 2024–25 brand refresh reached token users "automatically". https://atlassian.design/foundations/color-new and https://community.developer.atlassian.com/t/a-visual-refresh-of-our-ui-foundations-is-coming/84949 (search snippets only; the exact names `color.background.danger.bold` and `color.text.subtle` are unverified)
- [SHOULD] Tailwind v4 moved "the entire default color palette from rgb to oklch" for a wider gamut, kept "the balance between all the colors the same as it was in v3", and implements opacity as `color-mix(in oklab, var(--color-blue-500) 50%, transparent)`. Untouched v4 defaults are therefore OKLCH values. Hex-matching against the v3 palette will miss them. https://tailwindcss.com/blog/tailwindcss-v4 (fetched)
- [SHOULD] Evil Martians: HSL L is not perceptual ("Different hues represent different 'real' lightness values"). In OKLCH, "All backgrounds with L≥87% have good contrast with black text". "Each hue has a different maximum chroma." Browsers gamut-map by clipping, which can shift hue, so ship an sRGB fallback plus P3 under `@media (color-gamut: p3)`. https://evilmartians.com/chronicles/oklch-in-css-why-quit-rgb-hsl (fetched). Harmonizer uses OKLCH plus APCA for "consistent chroma and contrast across all levels and hues". apcach generates colors to a target APCA or WCAG contrast. https://evilmartians.com/chronicles/exploring-the-oklch-ecosystem-and-its-tools (fetched)
- [CONSIDER] Huetone "helps you to create accessible color systems with predictable contrast ratios". It uses APCA, takes its inspiration from Stripe's 2019 article, and runs on chroma.js. https://github.com/ardov/huetone (fetched)
- [SHOULD] Common architecture across these systems: primitive (hue plus step) → semantic/functional (role: fg, bg, border, by emphasis) → component tokens (scoped, never reused). Typical sizes: 12 steps per hue (Radix), 13 tones in the M3 palettes plus role mapping, Carbon's 10-step scales (inferred, unverified), and 4–8 tones per accent role in M3 (fetched: "group of four to eight compatible colors").

### 4. CSS color platform: support status (web-features explorer, fetched)

- [MUST] `oklch()`/`oklab()`: Widely available since 2025-11-09 (Safari 15.4, Chrome 111, Firefox 113). https://web-platform-dx.github.io/web-features-explorer/features/oklab/
- [MUST] `color-mix()`: Widely available since 2025-11-09. https://web-platform-dx.github.io/web-features-explorer/features/color-mix/
- [SHOULD] Relative color syntax (`oklch(from var(--x) l c h)`): Newly available since 2024-09-16, widely available expected 2027-03-16 (Chrome 125, Firefox 128, Safari 18). Older Safari (16.4+) resolved channels to typed values, and hue math needed `deg`. Use a literal in `@supports`, because `var()` inside `@supports` doesn't work. https://web-platform-dx.github.io/web-features-explorer/features/relative-color/ and https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_colors/Relative_colors
- [MUST] `light-dark()` only works when `color-scheme` includes `dark` ("must have a value of light dark, usually set on the :root"). It now also accepts two `<image>` values. MDN says "Widely available… since May 2024" (see Conflicts). https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/light-dark
- [SHOULD] `contrast-color()`: Newly available since 2026-04-10 (Safari 26, Firefox 146, Chrome 147), widely available expected 2028-10-10. It returns only `white` or `black`. Spec: "The precise color contrast algorithm… is UA-defined at this level"; UAs should not "simply use the WCAG 2.1" ratio; "Having a color pair with sufficient contrast does not guarantee that the text will be legible." MDN: on mid-tones such as `#2277d3` it returns black, which is unreadable for small text. https://web-platform-dx.github.io/web-features-explorer/features/contrast-color/, https://drafts.csswg.org/css-color-5/, https://developer.mozilla.org/en-US/docs/Web/CSS/color_value/contrast-color
- [SHOULD] Gradient interpolation (`linear-gradient(in oklch, …)`): Newly available since 2024-06-11, widely available 2026-12-11, so it reached widely available this month. https://web-platform-dx.github.io/web-features-explorer/features/gradient-interpolation/. The default interpolation space is Oklab, and `shorter hue` is the default hue method. https://developer.mozilla.org/en-US/docs/Web/CSS/color-interpolation-method (fetched). However, CSS Color 4 lets UAs interpolate pairs of legacy colors (hex, rgb, hsl) in gamma-encoded sRGB for web compatibility, so a gradient of two hex colors still goes through sRGB. W3C list archives, e.g. https://lists.w3.org/Archives/Public/public-css-archive/2022Oct/1062.html (fetched snippets; current spec text unverified). The sRGB "gray dead zone" (Erik Kennedy's term): "Gradients often go through a dead zone." https://developer.chrome.com/docs/css-ui/access-colors-spaces (fetched)
- [SHOULD] `@property` (typed `<color>`, needed to animate colors or gradient stops): Newly available since 2024-07-09, widely available expected 2027-01-09. https://web-platform-dx.github.io/web-features-explorer/features/registered-custom-properties/
- [CONSIDER] `accent-color`: Limited availability. Safari added it in 26.2 (2025-12-12), and Chrome Android has never supported it, so Baseline has been "blocked since December 2025 by Chromium". https://web-platform-dx.github.io/web-features-explorer/features/accent-color/
- [MUST] `forced-colors` and `forced-color-adjust`: Widely available since 2025-03-12. https://web-platform-dx.github.io/web-features-explorer/features/forced-colors/
- [SHOULD] `color-gamut` media query: Widely available since 2025-08-14. https://web-platform-dx.github.io/web-features-explorer/features/color-gamut/

### 5. Failure modes in real products

- [MUST] Hard-coded hex in components. Apple, Android and Carbon all say to use tokens or system colors (sources above).
- [MUST] Hue-named tokens used semantically (`--blue-500` on a link, `--red` on error). M3 says to name the role ("on-primary rather than on-blue"), and Primer and Carbon names are role-first.
- [MUST] Semantic tokens repurposed. Apple: don't use separator as text color or secondaryLabel as a background. Carbon: component tokens are never used outside their component.
- [SHOULD] Alpha overlays whose contrast changes per surface. Radix says alpha behaves differently in P3, and its contrast guarantee is stated only for same-scale step 2. Apple: quaternary on thin materials is "too low". Contrast of an alpha color has to be computed against every surface it lands on.
- [SHOULD] One color carrying two meanings (brand color as both link and error). Android: "Be consistent with the meaning of color… red… in one text field, but purple for the other… would cause confusion." The brand-color-as-error case itself is my inference.
- [MUST] Status shown by color alone. Android: "Never make color the only affordance or indicator". Red and green fail for some kinds of color blindness.
- [MUST] Palettes generated by stepping HSL lightness, which gives unequal perceived lightness across hues (Evil Martians).
- [SHOULD] `contrast-color()` used on mid-tone brand backgrounds without checking the result (MDN).
- [SHOULD] Dark mode built by inversion, or with custom backgrounds that flatten base and elevated (Apple Dark Mode).

### Implications for a UI review tool

**Token checks**

1. Flag raw color literals (`#hex`, `rgb(`, `hsl(`, `oklch(` with numeric arguments) outside token-definition files. Severity is higher in component files. In SwiftUI and UIKit, flag `Color(red:green:blue:)` or `UIColor(red:...)` where a system semantic color exists.
2. Flag hue-named tokens used at semantic sites. A regex such as `--(red|blue|green|gray|slate|zinc|neutral)-\d{2,3}` used directly in `color:`, `background:` or `border-color:` in component CSS or Tailwind classes (`text-red-600` on error text) means no semantic layer exists. Recommend a three-tier structure: primitive → role (`fg/bg/border × default/muted/emphasis × accent/danger/success/warning`) → component.
3. Flag component-scoped tokens (`--button-*`) used in another component (Carbon rule).
4. Coverage: each role needs light, dark and increased-contrast values (Apple, Primer). Flag themes with no high-contrast variant and no `@media (prefers-contrast: more)` branch.
5. Collision: the same token or value used for link, focus and error, or brand equal to danger. Require a non-color cue (icon, text, underline) on every status color.
6. Scale sanity: convert each primitive scale to OKLCH. Flag non-monotonic L, steps whose L differs across hues by more than about 0.05 at the same index (Harmonizer-style consistency; the threshold is my heuristic), and scales whose L values look evenly spaced in HSL but not in OKLCH (a sign of HSL generation).
7. Contrast by step distance: if the system uses HCT or L*, a tone delta of 50 or more passes 4.5:1 and 40 or more passes 3:1. Anything less on text pairs fails. With Radix-like scales, text must use step 11 or 12 on steps 1–2 only. Text on steps 3–5 or on alpha steps needs a computed check.
8. Alpha tokens: compute the composited contrast against every background token they can land on, not one.

**CSS checks**

9. A `light-dark(` call with no `color-scheme: light dark` (or `dark`) on `:root` or an ancestor makes the function silently return the light value.
10. Gradients between two legacy colors with no `in <space>`, or long hue jumps (complementary stops), are at risk of the gray dead zone. Suggest `in oklch`, which is Widely available as of Dec 2026.
11. `contrast-color()`: flag it when it is applied to a variable or brand color with OKLCH L roughly in the 0.45–0.7 mid-tone band (my heuristic, based on MDN's `#2277d3` example), or used without a fallback. It is only Newly available.
12. Relative color syntax or `@property` without `@supports` or a fallback in products that support older browsers (both are Newly available, not Widely).
13. `accent-color` used as the only styling for checkboxes and radios, given that Chrome Android lacks support.
14. Custom-colored components (icons as background images, SVG fills, box-shadow focus rings) with no `@media (forced-colors: active)` handling, or `forced-color-adjust: none` on text or controls.
15. Wide-gamut colors (P3, or `oklch` with high C) with no sRGB fallback or `@media (color-gamut: p3)` guard, since browsers clip.
16. Slop signal: OKLCH values that exactly match Tailwind v4 defaults. The detector needs a v4 table as well as the v3 hex table.

**Apple checks**

17. Custom opaque background colors on iOS sheets or popovers. These defeat base and elevated.
18. Colored text or symbols on Liquid Glass, more than one tinted glass control in a group, glass in the content layer, clear glass over non-media content, or quaternary label on thin or ultraThin materials.

### Conflicts or doubts

- **light-dark() Baseline.** MDN's wording "Widely available… since May 2024" conflicts with Baseline rules: it became Newly available around May 2024, so Widely available would be around Nov 2026. Both readings put it at Widely available now, but don't cite the May 2024 date as the widely-available date.
- **Interpolation of legacy colors.** The rule that two legacy colors interpolate in sRGB comes from 2021–23 WG threads. I did not confirm the current CSS Color 4 text or what browsers ship today. Verify in a browser before stating it as fact.
- **M3 contrast levels and Expressive.** m3.material.io would not render, so contrast-level semantics (the standard, medium and high values) and the details of the Expressive palette are unverified. The tone-delta guarantee (40 → 3:1, 50 → 4.5:1) is verified from source.
- **APCA vs WCAG 2.** Radix, Harmonizer and Huetone target APCA Lc values. WCAG 2.x is still the legal and conformance baseline, and the CSS spec itself discourages naive WCAG 2.1 for `contrast-color()`. A review tool should report WCAG 2 ratios as pass or fail and can add APCA as advice. It should not mix the two thresholds.
- **Apple contrast.** Apple's 4.5:1 minimum and its "strive for 7:1" for custom colors are stricter than WCAG AA for custom colors. Treat 7:1 as a SHOULD.
- **Atlassian specifics.** Exact token names and refresh dates are unverified (the pages are JS-rendered). Only the `color.` + property prefix and the automatic propagation through tokens are supported by the snippets.
- **Carbon step count, and "4–8 tones per accent" vs 12 steps.** Systems differ. Don't enforce one step count. Enforce role coverage and monotonic perceived lightness instead.
- **OKLCH L ≥ 0.87 → black text OK.** This is a single-source heuristic from Evil Martians. Use it as a hint, not a pass or fail.

## D · Meaning, harmony, emotion, brand and data-visualization color


Source tags: **(fetched)** means I read the primary text, abstract, or author or tool page. **(unverified)** means the claim comes from search-result summaries or secondary write-ups and nobody has checked it against the primary text. Evidence grades: **replicated**, **single study / small set**, **opinion / folklore**.

### 1. Colour–concept associations and semantics

- **Colour preference comes from what people associate with a colour.** Palmer & Schloss (PNAS 2010) propose "an ecological valence theory in which color preferences arise from people's average affective responses" to objects of that colour. Their WAVE predictor accounts "for 80% of the variance with a single predictor". https://pmc.ncbi.nlm.nih.gov/articles/PMC2889342/ (fetched). The paper is a single lab and a US sample, and later cross-cultural work from the same group supports the theory. Implication: a hue's appeal depends on what it calls to mind in this product's domain, so a hue has no fixed "personality".
- **[MUST] People decode a colour code across the whole set, which they call assignment inference.** Schloss, Lessard, Walmsley & Foley (Cogn. Research 2018) gave people unlabelled recycling bins. People chose bins that "optimized the color-object associations of the entire set", even when that meant using a weakly associated bin. Sets worked best when assigned pairs were strongly associated and unassigned pairs weakly associated. https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5820393/ (unverified; abstract seen via search). Single study, later extended by the same lab. Check: for status, category or tag colours, ask whether each colour fits its own concept and also fits the other concepts badly. Success-green next to an "active" green is a failure.
- **[SHOULD] Semantic discriminability matters as much as perceptual difference.** Schloss, Leggon & Lessard (TVCG 2020): "increasing semantic distance improved performance, independent of variation in perceptual distance, and when these two factors were uncorrelated, responses were dominated by semantic distance." https://arxiv.org/abs/2009.03171 (fetched abstract). Mukherjee et al. (TVCG 2022, VIS 2021 honourable mention) generalise this. Whether a set of concepts can be colour-coded depends on how far apart their colour-association distributions are. Concepts once thought "non-colorable" could still be decoded when the colours were semantically discriminable. https://arxiv.org/abs/2108.03685 (unverified). This is a lab-replicated programme with crowdsourced samples.
- **[SHOULD] Semantically resonant colours speed up chart reading.** Lin, Fortuna, Kulkarni, Stone & Heer (EuroVis 2013): expert-chosen resonant colours (fruit, political parties) "improve speed on chart reading tasks compared to a standard palette", and an algorithm that picks colours from image statistics gave similar gains. https://idl.uw.edu/papers/semantically-resonant-colors (unverified). The benefit holds only where the categories have strong colour associations. Check: when categories have conventional colours (parties, fruit, file types, environments such as prod in red), flag an arbitrary palette order that contradicts them.
- **[MUST] On light backgrounds people read darker as more.** Schloss et al. (TVCG 2019): with no apparent opacity variation, viewers infer that darker colours mean larger quantities ("dark-is-more"). The "opaque-is-more" bias works with this on light backgrounds but conflicts with it on dark backgrounds, where it can override it. https://authors.library.caltech.edu/89412 (unverified). Replicated by Sibrel et al. (JoV 2020). Check: on a light surface, a sequential ramp or heatmap should map high values to dark. When a chart moves to dark mode, test the mapping again instead of inverting it blindly.

### 2. Colour and emotion; culture

- **[CONSIDER] Colour–emotion associations are largely shared across nations, with local differences.** Jonauskaitė et al. (Psychological Science 2020; 4,598 participants, 30 nations) found average cross-national pattern similarity of r = .88. Nation still predicted associations "above and beyond" the universal pattern, and similarity was higher between nations that are linguistically or geographically close. https://biopen.bi.no/bi-xmlui/bitstream/11250/2761614/1/Jonauskaite_etal_2020_PsychScience.pdf (title and authors fetched; numbers unverified, from abstract summaries). Large sample, but the study rated colour *terms*, not colour patches, and the data came from an online convenience survey.
- **Real cultural differences exist and are specific.** In the same dataset, Chinese participants associated white with sadness, which the authors link to white as the funeral colour. Red is the wedding colour in China. https://www.sciencedaily.com/releases/2020/09/200910150247.htm (unverified). Check: for products localised for East Asian markets, flag white or red used as sole carriers of celebration or mourning. Do not invent other "colour X means Y in culture Z" claims without a source.
- **[MUST NOT] The red-effect literature does not replicate well.**
  - Attractiveness: preregistered replications by Lehmann & Calin-Jageman (Social Psychology 2017) found the effect to be "small, potentially even nonexistent". https://econtent.hogrefe.com/doi/10.1027/1864-9335/a000296 (unverified). The 2018 adversarial-collaboration meta-analysis (with Elliot) found clear signs of upward bias, and preregistered studies gave smaller effects that could not always rule out zero. https://wviechtb.github.io/metadat/reference/dat.lehmann2018.html (unverified).
  - Cognitive performance: Gnambs (Psychonomic Bulletin & Review 2020; 67 effect sizes) found that after correcting for publication bias there was "no evidential value for an effect of red color on intellectual performance". Effects were also "substantially larger" in the initial studies than in later ones. https://link.springer.com/article/10.3758/s13423-020-01772-1 (unverified).
  - Elliot's own 2015 review calls theory in this area "nascent" and urges "patience and prudence" about real-world application. https://www.frontiersin.org/articles/10.3389/fpsyg.2015.00368/full (unverified).
  - Grade: replication failures and meta-analytic null. A review tool should never argue that "red raises urgency or arousal so conversions go up".

### 3. Harmony

- **[SHOULD] Harmony and preference rise with hue *similarity*, not with complementary contrast.** Schloss & Palmer (Attention, Perception & Psychophysics 2011) found that "pair preference and harmony both increase as hue similarity increases". Preference "relies more strongly on component color preference and lightness contrast". Pairs with "highly contrastive hues are generally judged to be neither preferable nor harmonious". Figure-colour preference, though, rises with hue contrast against the background. https://link.springer.com/article/10.3758/s13414-010-0027-0 (fetched abstract). Replicated within the lab. Implication: analogous hues plus a clear lightness step is a defensible default. Use a contrasting hue for the small figure or accent element on a field, which is what an accent is.
- **[CONSIDER] Ou & Luo's two-colour harmony model.** It comes from 1,431 colour pairs. Secondary summaries name its factors as similar hue and chroma, lightness difference, high lightness, and a hue effect, with blue most and red least harmonious. https://zendy.io/title/10.1002/col.20208 (unverified; full text closed). This is a single lab's psychophysics on uniform patches, with no direct UI validation.
- **Colour-wheel schemes (complementary, triadic, split) and Itten's rules have no empirical support.** Schloss & Palmer's data contradict the idea that complementary pairs are "harmonious". Grade: opinion. Treat wheel schemes as ways to generate candidates, never as a reason a palette is good.
- **60-30-10 is interior-decorating advice.** Sources call it a decades-old designers' "classic" but name no origin, study, or date, and offer variants such as 70-20-10. https://www.livingetc.com/us/advice/is-the-60-30-10-rule-outdated (unverified). Grade: folklore. The defensible core is the dominant-field-plus-small-accent figure/ground effect described above.

### 4. Data-visualisation colour

- **[MUST] No rainbow or jet for ordered data by default.**
  - Crameri, Shephard & Heron (Nature Communications 2020): jet-like maps produce visual error that "can be >7% of the displayed data variation". They also block "any visual intuitive order" and make data "unreadable for readers with common colour-vision deficiencies". https://www.nature.com/articles/s41467-020-19160-7 (fetched PDF).
  - Borland & Taylor (IEEE CG&A 2007) found that 40–59% of IEEE Vis papers using pseudocolour each year from 2001 to 2005 used rainbow. https://sci.utah.edu/~kpotter/Library/Papers/borland:2007:RCCH/index.html (unverified).
  - Grade: strong consensus and replicated perceptual findings. Ware, Stone & Szafir (CG&A 2023), "Rainbow Colormaps Are Not All Bad", argue that a carefully built rainbow can serve as a "color ruler" for reading values. https://ccom.unh.edu/publications/rainbow-colormaps-are-not-all-bad (unverified). So flag rainbow as the default; do not call it banned for every use.
- **[MUST] Account for colour-vision deficiency.** Crameri et al.: "worldwide 0.5% of women and 8% of men are subject to a colour-vision deficiency", with red–green the most common type (fetched). Check: no red/green-only encodings for good/bad or diff, and status must also show shape, icon or text.
- **[SHOULD] Sequential maps should be perceptually uniform and monotonic in lightness.** Viridis-family maps are built so equal data steps look equal, use a blue-to-red-to-yellow path chosen as "relatively friendly to common forms of colorblindness", and keep that uniformity in greyscale. https://bids.github.io/colormap/ (fetched). Crameri's scientific colour maps (batlow and others) meet the same bar (fetched).
- **[MUST] Match the scheme type to the data type** (ColorBrewer, Brewer). https://colorbrewer2.org/learnmore/schemes_full.html (fetched).
  - Sequential data: lightness steps "dominate"; light means low and dark means high.
  - Diverging data: a light midpoint tied to a meaningful value (zero, mean, median), with dark contrasting hues at both ends.
  - Qualitative data: categories differ by hue at roughly equal lightness. Use the "Accent" style of extra saturation only for small or important classes, and do not emphasise unimportant ones.
  - Check: a diverging map on data with no meaningful midpoint, or a qualitative palette on ordered data, is a finding.
- **[SHOULD] How many distinguishable colours depends on mark size.**
  - Szafir (TVCG 2018): the ability to perceive colour differences "varies significantly across mark types". Summaries report that smaller marks need larger differences and that bars and lines are easier to tell apart than points. https://cmci.colorado.edu/visualab/VisColors/ (page fetched; direction unverified). CIELAB ΔE assumes large isolated patches, which chart marks are not.
  - The common "5–7 colours" rule is an anecdotal military guideline that Healey (1996) cites without justification. https://www.cs.ubc.ca/tr/1996/tr-96-10 (unverified).
  - Recent work reports categorical-task accuracy dropping sharply beyond about six categories, which it attributes more to reasoning load than to discrimination. https://arxiv.org/pdf/2508.17460 (unverified).
  - Check: more than about 6–8 categorical hues on small marks (scatter points, sparklines, thin lines) means group, facet, or label directly.
- **Tableau 10 and Observable 10.** Tableau 10 was redesigned under Maureen Stone. It uses a full hue circle of nameable basic hues, and Tableau 20 adds light/dark pairs of the same hue. https://www.tableau.com/blog/colors-upgrade-tableau-10-56782 (unverified; 403 on fetch). Observable's 2024 palette says it followed the same Stone/Miller method. https://observablehq.com/blog/crafting-data-colors (unverified; blocked). Design principle: categorical hues should be distinct and *nameable*, so people can say "the orange line".
- **Dark-mode charts.** I found no dedicated empirical study. Two related findings: dark-is-more reverses or conflicts on dark backgrounds (Schloss 2019), and viridis-type maps run dark to light, so the dark end disappears into a dark surface. Grade: inference.

### 5. Brand and distinctiveness

- **[SHOULD] Distinctive brand assets are measured by Fame and Uniqueness.**
  - Romaniuk (Ehrenberg-Bass, *Building Distinctive Brand Assets*, 2018) defines distinctive assets as non-name elements that trigger the brand for category buyers, measured by Fame (share of buyers linking the asset to the brand) and Uniqueness (it evokes only this brand). https://contagious.com/io/article/jenni-romaniuk-on-distinctive-assets (unverified). This is an industry-research framework built on survey methods; peer-reviewed validation is thinner than practitioners suggest.
  - A secondary blog claims colour scores weakest of the asset types: about 12% Fame and 39% Uniqueness. I could not trace this to a primary source (unverified), so do not repeat the number.
  - Plausible mechanism: colour is shared across a category, which caps its uniqueness.
- **Tech brands converge on blue.**
  - 99designs reports blue in 61% of top tech-company logos. https://99designs.com/logo-design/business-of-color/technology (unverified)
  - Hotwire with the University of Sydney (2022) found about 50% blue in each stage group of tech companies. https://www.sydney.edu.au/content/dam/corporate/documents/news-opinions/2022/hotwire-australia-2022---decoding-tech-brands-research-paper.pdf (unverified)
  - The samples differ, and no source measures convergence over time.
  - Implication: in software, blue and blue-violet have low uniqueness by construction. A generic blue/purple gradient fails the Uniqueness test as well as looking like a trend.
- **[CONSIDER] Colour meaning depends on the product category.**
  - Labrecque & Milne (JAMS 2012) link blue logos with competence and red with excitement, and higher saturation with excitement and dominance. https://link.springer.com/article/10.1007/s11747-010-0245-y (unverified).
  - A 2024 Journal of Consumer Research paper ("Competent or Sad Blue? Lively or Aggressive Red?") shows the background colour changes those meanings. https://ideas.repec.org/a/oup/jconrs/v51y2024i4p820-844..html (unverified).
  - Grade: lab studies. The meanings are not fixed.
- **Deriving a palette from the subject.** Ecological valence and Lin et al.'s image-statistics method give a defensible procedure: take colours from the objects, materials and imagery the product is actually about, then check Uniqueness against category competitors. I found no study testing this procedure end to end for UI theming, so it is an evidence-informed method, not a validated one.

### Implications for a UI review tool

1. **Status and category set check (MUST).** List every semantic colour token: success, warning, error, info, tags, environments, chart series. Flag:
   - two concepts sharing a hue family at similar lightness;
   - a hue that fits a *different* concept in the same set better than its own, for example brand green used next to success green;
   - a colour as the only carrier of state (CVD rule).
   - Detect by extracting token values and computing ΔE (OKLab/CIEDE2000) between semantic tokens. Then do a manual association pass: "would an unlabelled user guess this mapping?"
2. **Chart scheme-type check (MUST).** For each chart, classify the data (ordered, diverging around a meaningful value, nominal) and the scheme. Flag:
   - rainbow, jet, hsl-sweep or turbo as the default for ordered data;
   - a diverging map with no meaningful midpoint;
   - a qualitative palette on ordered data;
   - red/green-only diverging pairs.
   - Detect via colormap names in code (`jet`, `rainbow`, `interpolateRainbow`, `hsl(` loops) or by sampling the gradient and checking that lightness is monotonic.
3. **Lightness direction (MUST).** On light surfaces, high values should be dark. In dark mode, re-check the sequential ramp ends against the surface. Flag a ramp whose extreme matches the background lightness.
4. **Categorical count versus mark size (SHOULD).** Flag more than about 6–8 hues on points or thin lines. Suggest direct labels, faceting, or an "Other" group, and cite Szafir's mark-size dependence rather than a magic number.
5. **Nameable categorical hues (SHOULD).** Flag categorical palettes whose members can't be told apart by name ("the blue one, no, the other blue").
6. **Harmony claims (SHOULD).** When proposing a theme, justify it by:
   - hue relationship (analogous or near hues plus a deliberate lightness step for coherence);
   - one contrasting accent reserved for figure-level or action elements;
   - fit to the product's subject.
   - Never use "complementary" or "triadic" as the justification.
7. **Brand Uniqueness (SHOULD).** When reviewing theming, compare the primary hue against 3–5 category competitors. Flag a primary in the crowded blue to violet band for software unless the brand already owns it (it has Fame). Propose candidates derived from the subject's materials and imagery.
8. **Localisation (CONSIDER).** For localised products, flag culturally loaded single-colour signals, such as white for celebration in Chinese-market UI, only where a source supports the claim.
9. **Evidence hygiene (MUST).** A review must not justify a colour choice with emotion or conversion folklore. The reasons allowed are contrast, CVD robustness, semantic fit or association, scheme-to-data fit, and distinctiveness against competitors.

### Folklore to reject

- "Red increases urgency, arousal or conversions" and "red hurts test performance". Both fail replication or meta-analysis (Lehmann et al.; Gnambs 2020).
- "Red button beat green by 21%". This was one 2011 Performable page of about 2,000 visits, where the page was green, so it shows contrast with the surroundings, not a property of red (secondary accounts, unverified). Don't cite button-colour A/B legends at all.
- "Blue = trust, green = growth, purple = luxury" as fixed meanings. Meanings depend on context and category (Palmer & Schloss 2010; JCR 2024).
- "Complementary and triadic schemes are harmonious." Data show harmony rising with hue similarity (Schloss & Palmer 2011).
- "60-30-10 is a rule." It is decorating advice with no traceable source.
- "Humans can distinguish only 5–7 colours." This is an unexplained anecdote; the real limit depends on mark size and task.
- "Rainbow is always wrong." Better: rainbow is the wrong default for ordered data, while crafted rainbows have niche uses (Ware, Stone, Szafir 2023).
- "Colour is the strongest brand asset." Industry data suggest colour often has low Uniqueness. The exact percentages circulating online are untraced.
- "Colour X means Y in culture Z" lists from listicles. Only specific, sourced contrasts (white and mourning in China) should be used.

### Conflicts or doubts

- **Jonauskaitė 2020** used colour *words*, not displayed colours, so transfer to UI swatches is an assumption. The r = .88 figure is from abstract summaries; I couldn't fetch the publisher page (403).
- **Ou & Luo** factors and the "blue most harmonious, red least" claim come from secondary summaries; the full text is closed. Uniform-patch psychophysics may not carry over to UI layouts.
- **Schloss & Palmer**: preference rises with hue similarity, but figure-on-ground preference rises with hue contrast. A reviewer must say which judgment applies (whole-palette coherence versus an accent on a field).
- **Szafir**: I confirmed only that mark type matters. The direction "smaller marks need more difference" and the JND values come from secondary slides.
- **Romaniuk's colour Fame/Uniqueness figures** are unverified. The DBA framework is mostly published in books and practitioner venues, with limited independent peer review.
- **Tableau and Observable design notes**: both pages blocked automated fetches, so the details come from search snippets.
- **Dark-mode charts** have no direct empirical study that I found. The guidance above is inferred from the opacity/lightness biases.
- **Semantic-discriminability work** is almost entirely from one lab (Schloss) using crowdsourced US samples. It is internally replicated and still needs independent and cross-cultural replication.
- **Blue-convergence percentages** come from industry studies with incompatible samples, and Bynder's all-sector study points to black for tech. The direction is plausible; the exact figure is not.
