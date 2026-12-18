# 26 · Expert practice: review method, defensive layout, forms and checkout, search and filtering, feedback, AI features, data display and folklore

Sources: one research pass on 2026-12-18 over practitioner and research sources not yet in loupe (NN/g, Baymard, GOV.UK Design System, Deque, WebAIM, Ahmad Shadeed, Josh Comeau, Smashing Magazine, Microsoft HAX, Datawrapper, Pencil & Paper, Jakub Krehel, W3C Internationalization, EU and US enforcement sources). Each item was checked by grep against references/, SKILL.md and scripts/ before it was kept. Already covered and not repeated: placeholder and floating labels, inline-validation timing, asterisks, question protocol, input widths, `type="number"`, spellcheck, check-answers pages, toasts, `aria-disabled`, carousels, infinite scroll, hamburger menus, skeleton timing, confirm versus undo, icon labels, the sparkle icon, streaming autoscroll, citations next to the claim, agent approvals, fake reasoning transcripts, the Trust-gate patterns, i18n expansion, forced colours, reduced motion, Carbon and Polaris tables and charts, tabular numbers, `text-wrap`, concentric radii, shadows, motion durations.

Paraphrased digest for review purposes. Quotations are short and attributed.

**Provenance.** `fetched` = the page was opened and read in this run; `unverified` = seen only through a search snippet or a secondary summary, so it is weighted lower and never backs a Blocker alone.

**Grades.** CS controlled study · FD large field data or benchmark · STD standard, law or regulator · PC practitioner consensus (several independent specialists) · SP single practitioner opinion. Strength words in the references follow the grade: STD can be MUST only where the source says must; CS and FD give SHOULD; PC gives SHOULD or CONSIDER; SP gives CONSIDER.

**Detect codes.** DOM (measurable in a running page), SRC (greppable in source), EYE (screenshot or visual judgment), FLOW (walk a task).

**Disposition key.** *Added* = new check in the named file and section. *Sharpened* = an existing line there gained the item and was replaced, not duplicated. *Not adopted* = left out, with the reason. *Rejected* = folklore or unethical, listed so a review never cites it.

## A. Review method and critique (how loupe itself should review)

**A1. One reviewer finds about a third; report coverage honestly.**
Check: a single-evaluator review should not present "no findings" in an area as "clean"; it should say what was not attacked and, where cost allows, merge two or more independent passes (separate contexts that do not see each other's findings) before deduplicating. Exception: machine-measured checks (contrast, target size) are not subject to evaluator variance.
Number: single evaluators found 35% of problems on average across six projects; Nielsen's model 1−(1−0.34)^i gives ~71% at 3 and ~87% at 5 evaluators (computed here, not quoted); Nielsen recommends at least 3, about 5. NN/g 2023: 3 to 5 independent evaluators, 1 to 2 hours each, no peeking.
Detect: process rule. Source: https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/theory-heuristic-evaluations/ (Nielsen, 1994) and https://www.nngroup.com/articles/how-to-conduct-a-heuristic-evaluation/ (NN/g, 2023-06-25) `fetched`. Grade: FD (six case studies). Disposition: Added: references/augment/red-team.md, Softness audit (Unexamined ground). The process change (a second blind pass) is left to the workflow files.

**A2. Evaluator effect: different reviewers report different problems.**
Check: when two passes (or a rerun) disagree, the union is the result, not the intersection; a finding is not weaker because only one pass saw it, provided it carries evidence. Number: Hertzum & Jacobsen (IJHCI 2003) report any-two agreement of 5% to 65% across 11 studies of heuristic evaluation, cognitive walkthrough and think-aloud, for novices and experts, for cosmetic and severe problems alike (abstract via search snippet). CUE-2: 75% of 310 problems found by only 1 of 9 teams; CUE-4: 205 of 340 (60%) reported once by 17 teams; controlled conditions raise agreement (Sauro: 59% vs 17%). Detect: process. Sources: https://dscout.com/people-nerds/cue-studies (Molly Malsam, 2023-02-21) `fetched`; Hertzum & Jacobsen abstract `unverified` (publisher page 403). Grade: CS/FD. Disposition: Added: references/augment/red-team.md, Softness audit (Unexamined ground), CUE-2 figure and the union rule.

**A3. Severity from one rater is unreliable; rate on three factors.**
Check: Impact should consider frequency (how often/how many users meet it), impact (how hard to overcome) and persistence (one-time vs every time), plus market impact; a judged (non-measured) Major from a single pass should be re-rated independently before it outranks measured findings. Number: mean of 3 independent raters "satisfactory"; 0 to 4 scale. Detect: process; loupe's Impact rule currently has no frequency or persistence factor. Source: https://www.nngroup.com/articles/how-to-rate-the-severity-of-usability-problems/ (Nielsen, 1994-11-01) `fetched`. Grade: PC. Disposition: Added: references/augment/red-team.md, Softness audit (frequency, impact, persistence). Not done here: the Impact tie-break in SKILL.md and the report template.

**A4. Automated accessibility checks cover about half the issues by volume, and six failure types dominate.**
Check: run an axe-core pass (or equivalent) as a floor and report its coverage limit; prioritise the six most common failures before judged findings. Number: Deque, 2,000+ audits, ~13,000 pages, ~300,000 issues: 57% of issues by volume fully covered by automated axe testing (vs the usual 20 to 30% by SC count). WebAIM Million 2026: 95.9% of home pages fail; low-contrast text 83.9%, missing alt 53.1%, missing input labels 51%, empty links 46.3%, empty buttons 30.6%, missing lang 13.5%; 56.1 errors per page; pages with ARIA average 59.1 errors vs 42 without; about 22% of `role="menu"` uses created barriers. Detect: DOM (axe-core injected via the existing Playwright runners). Sources: https://www.deque.com/blog/automated-testing-study-identifies-57-percent-of-digital-accessibility-issues/ (Deque, 2021-03-10) `fetched`; https://webaim.org/projects/million/ (WebAIM, Feb 2026) `fetched`. Grade: FD. Disposition: Added: references/augment/a11y-cognition-ethics-i18n.md, WCAG 2.2: newer success criteria. Not done here: an axe step in scripts.

**A5. Report structure that review consumers actually use.**
Check: the report opens with a short executive summary, includes a few positive findings (what to keep, so fixes don't remove it), and anchors findings to annotated screenshots. Number: CUE report lengths ranged 5 to 52 pages for the same study; recommended cap ~25 pages. Source: https://dscout.com/people-nerds/cue-studies (2023-02-21) `fetched`. Grade: FD (CUE comparisons) / PC. Disposition: Not adopted here: report structure belongs to references/report-template.md, outside this change. Positive findings stay limited to the one 'what to keep' line in red-team.md.

**A6. Test text size via the browser default font size, not only zoom.**
Check: set the browser's default font size to 32 px and 48 px and re-run the layout pass; px font sizes ignore it, px media queries keep the wide layout when text has doubled. Exception: zoom-only users are already covered by the reflow pass. Detect: DOM (Playwright can set default font size per context in Chromium via preferences; otherwise inject `html{font-size:200%}` as a proxy, marking it as a proxy). Source: https://www.joshwcomeau.com/css/surprising-truth-about-pixels-and-accessibility/ (Josh Comeau, 2022-05-17, updated 2025-05-15) `fetched`. Grade: SP (consistent with WCAG 1.4.4). Disposition: Added: references/augment/typography.md, Web delivery. Not done here: a default-font-size mode in the stress runner.

---

## B. Layout robustness (defensive CSS and units)

**B1. Flex and grid children overflow at their min-content width.**
Check: a flex item holding long unbroken text (URLs, IDs, file names, user names) or a grid `1fr` track holding a wide child (carousel, code block, table) causes horizontal scroll unless the item has `min-width: 0` (flex) or the track is `minmax(0, 1fr)`; `overflow-wrap` alone does not fix it. Exception: tracks that are meant to size to content. Detect: DOM (stress with a 60-char unbroken string; check `scrollWidth > clientWidth` on ancestors) + SRC (`1fr` without `minmax(0`). Source: https://ishadeed.com/article/defensive-css/ (Ahmad Shadeed, 2021-12-07) `fetched`. Grade: PC. Disposition: Added: references/augment/craft.md, Grids and intrinsic layout (replaces the Every Layout recipe lines). Not done here: a stress-runner string.

**B2. Sticky headers and sidebars on short viewports.**
Check: when the viewport is short (landscape phone, 400% zoom, split screen), stacked sticky/fixed bars (header + secondary nav + cookie bar) can consume most of the height and overlap content; gate stickiness on a height media query (e.g. `@media (min-height: 600px)`) or collapse bars. Exception: a single slim bar. Number: Shadeed uses 600 px as the example threshold. Detect: DOM (at 1280×400 and at 320×256 CSS px, sum heights of `position: fixed|sticky` elements; flag > ~40% of viewport height, our heuristic). Source: Shadeed 2021 `fetched`. Grade: SP + WCAG 1.4.10 rationale. Disposition: Added: references/augment/craft.md, Grids and intrinsic layout, with our 40% threshold marked as ours.

**B3. Sticky inside grid needs `align-self: start`.**
Check: a `position: sticky` aside in a grid or flex row stretches to the row height and never sticks. Detect: SRC/DOM (sticky element whose height equals its row). Source: Shadeed 2021 `fetched`. Grade: PC. Disposition: Added: references/augment/craft.md, Grids and intrinsic layout.

**B4. Text over an image needs a background colour for when the image fails.**
Check: light text placed on a hero or card image has no fallback `background-color` on the image or container; on load failure or slow network the text sits on white. Detect: DOM (block images via Playwright route, re-measure contrast). Source: Shadeed 2021 `fetched`. Grade: PC. Disposition: Sharpened: references/augment/color.md, Contrast beyond the ratio (text over images).

**B5. `justify-content: space-between` with a variable item count.**
Check: rows of tags, cards or actions laid out with `space-between` spread unevenly when there are fewer items than designed for; use `gap`. Detect: SRC + DOM (render with 2 items). Source: Shadeed 2021 `fetched`. Grade: SP. Disposition: Added: references/augment/craft.md, Grids and intrinsic layout.

**B6. Media queries in rem/em; never shrink the root to 62.5%.**
Check: breakpoints in px keep the wide layout when the user's default text size is large; `html { font-size: 62.5% }` shrinks third-party rem components and fights user settings. Horizontal padding and borders may stay px. Detect: SRC (`@media (min-width: NNNpx)`, `font-size: 62.5%`). Source: Comeau 2022/2025 `fetched`. Grade: SP. Disposition: Added: references/augment/typography.md, Web delivery.

**B7. Hover effects gated to hover-capable pointers.**
Check: hover-only animations and reveals not wrapped in `@media (hover: hover)` (optionally `and (pointer: fine)`) stick after a tap on touch devices and need a long-press to reveal; pair with `:focus-visible`/`:focus-within`. Exception: hybrid devices report only the primary input, so never use these queries to hide functionality, only effects. Detect: SRC (`:hover` rules outside a hover media query that change layout or reveal content). Sources: https://www.smashingmagazine.com/2022/03/guide-hover-pointer-media-queries/ (Cristian Díaz, 2022-03-28) `fetched`; Emil Kowalski's skill says the same (`unverified`, third-party summary). Grade: PC. Disposition: Added: references/augment/craft.md, Web interaction hygiene.

---

## C. Forms and transactional flows

**C1. Memorable dates: three text fields, accept month names, no auto-advance.**
Check: dates people know (birth, issue date) use day/month/year text inputs (2/2/4 character widths), accept "jan"/"january", never move focus automatically between fields, and set `bday-day|month|year`; a calendar picker is for dates people must look up. Error: highlight only the faulty part and name it; priority missing > impossible > rule. Number: GOV.UK saw "hundreds" of month-name errors in one service before accepting names. Exception: scheduling dates (calendar picker fits). CONFLICT to record: loupe's web translation says "native `<input type="date">` first"; GOV.UK says memorable dates are not picker dates. Detect: DOM (DOB field type), FLOW. Source: https://design-system.service.gov.uk/components/date-input/ (GOV.UK DS, current) `fetched`. Grade: PC (tested with public users). Disposition: Added: references/augment/product-gov-systems.md, Text inputs and placeholders, with the CONFLICT resolved (known dates: three fields; near dates: native date input); replaced the thinner date-of-birth line in Question pages; references/apple/components-presentation.md, Pickers web note.

**C2. Character count: show late, don't block, announce on pause.**
Check: a limit counter appears only near the limit (GOV.UK threshold example 75%), the limit is stated in hint text, typing past the limit is allowed (so pasted text can be edited down) with an error on submit, and screen readers hear the count after typing stops, not per keystroke. `maxlength` that silently truncates paste is a finding. Prefer raising a backend limit users keep hitting. Number: tested with 17 users incl. low digital skills and disabled users (2017). Detect: SRC (`maxlength` on textareas), DOM. Source: https://design-system.service.gov.uk/components/character-count/ `fetched`. Grade: PC. Disposition: Added: references/augment/product-gov-systems.md, Text inputs and placeholders.

**C3. `<select>` is a last resort for public users.**
Check: a select for a short list should be radios (or a narrowing question); users fail to close it, try to type in it, confuse focused with selected, pinch-zoom options, and miss that it scrolls. Preselect a value only for settings, never for questions (it biases answers). Exception: long known lists (country) where an accessible autocomplete is better. Detect: DOM (select with ≤ ~7 options in a public-facing form; our threshold, unverified). Source: https://design-system.service.gov.uk/components/select/ `fetched`. Grade: PC. Disposition: Added: references/augment/product-gov-systems.md, Text inputs and placeholders; the 7-option threshold is marked as ours.

**C4. Prefix and suffix units sit outside the input and are not the only label.**
Check: £, kg, % adornments are outside the field, the unit is also in the label or hint (screen readers skip adornments), and a typed unit ("£50") is accepted. Note: some users click prefixes expecting an action. Detect: DOM. Source: https://design-system.service.gov.uk/components/text-input/ `fetched`. Grade: PC. Disposition: Sharpened: references/augment/product-gov-systems.md, Text inputs and placeholders (prefix and suffix line).

**C5. Defaults: pick the predictable common value, never the profitable one.**
Check: fields with a predictable answer default to it (country from event location), because users rarely change defaults; an arbitrary default (first alphabetical) is a miss, and a default set to the most expensive option costs credibility (and in add-ons crosses the Trust gate). Number: swapping the top two search results moved top-hit clicks only from 42% to 34% (Joachims via Nielsen). Detect: FLOW/EYE. Source: https://www.nngroup.com/articles/the-power-of-defaults/ (Nielsen, 2005-09-25) `fetched`. Grade: CS (cited) + PC. Disposition: Added: references/augment/ux-research.md, Form design authors.

**C6. Prevent double submission on payment and create actions.**
Check: a submit that creates or pays can be sent twice on a slow connection; show a pending state on first activation and ignore repeats client-side, and dedupe server-side (idempotency) because JS may not run. Exception: GOV.UK only adds the client guard when research shows double sends, but server dedupe always. Detect: FLOW (throttle network, double-click Pay/Create, count requests). Source: https://design-system.service.gov.uk/components/button/ `fetched`. Grade: PC. Disposition: Sharpened: references/augment/product-gov-systems.md, Disabled submit and buttons (replaces the double-submission line).

**C7. One primary button per page; destructive confirmation is a two-step with the warning style only on the second.**
Check: more than one default/primary button on a page dilutes the next step; the red warning style is reserved for the final confirm of an action that cannot be undone, with the consequence in the text, not only the colour. Detect: DOM (count primary-styled buttons per view). Source: GOV.UK button `fetched`. Grade: PC. Disposition: Sharpened: references/augment/product-gov-systems.md, Disabled submit and buttons (one primary button; warning style on the final step only).

**C8. Review step mistaken for confirmation.**
Check: an order-review page whose only "Place order" button is below the fold reads as the confirmation page; add a second button above the fold or a sticky one, show the total and cost breakdown prominently, and let people edit in place (or return straight to review) with an edit link next to each group. Number: 11.6% of test users mistook review for confirmation; up to 11% abandonment; 23% of sites misplace the button; 38% send users backward to edit; 38% put edit links far from the data. Detect: FLOW + EYE (viewport screenshot at 390×844). Source: https://baymard.com/blog/office-depot-order-review-experience (Edward Scott, Baymard, 2019-07-15) `fetched`. Grade: FD. Disposition: Added: references/augment/ux-research.md, Checkout: review step, address and card fields.

**C9. Address validation as an overlay showing original vs suggestion.**
Check: checkouts validate addresses and present the suggestion in an overlay beside the user's own entry (both selectable); inline suggestions styled like the form get missed; Back closes the overlay. Number: 9% of 150+ test orders had address typos; 47% of sites have no validator; 55% lack automatic address lookup (2023). Detect: FLOW. Source: https://baymard.com/blog/address-validator (Edward Scott, 2023-11-28) `fetched`. Grade: FD. Disposition: Added: references/augment/ux-research.md, Checkout: review step, address and card fields.

**C10. Card fields visually enclosed as a distinct secure area.**
Check: card inputs sit in a visually enclosed region (border/background unique to payment) so the step that triggers distrust reads as protected. Number: 19% abandoned a checkout for not trusting the site with card details (Baymard 2025, n=1,026); 66% of major US sites still did not emphasise card fields (2016). Exception: big brands need it less. Do NOT adopt the companion finding that a home-made seal performed well (see Rejected). Detect: EYE. Source: https://baymard.com/blog/perceived-security-of-payment-form (Jamie Holst, 2016, updated with 2023/2025 data) `fetched`. Grade: FD. Disposition: Added: references/augment/ux-research.md, Checkout: review step, address and card fields; the seal finding is rejected below and a false seal joins the Trust gate.

---

## D. Search, filtering and navigation

**D1. Batch vs live filtering decided by speed and intent.**
Check: live (per-click) filtering only when results update in under 1 s; otherwise, and by default on mobile, batch with an explicit Apply. During updates dim the result area with one progress cue rather than flickering items; keep scroll position while the person is still in the filters. Detect: FLOW (throttled network). Source: https://www.nngroup.com/articles/applying-filters/ (Katie Sherwin, 2016-02-07) `fetched`. Grade: PC. Disposition: Added: references/augment/ux-research.md, Search, filtering and navigation scent.

**D2. Mobile filter Apply says what it will show.**
Check: the mobile filter tray has a sticky apply button labelled with the result count ("Show 24 results"), and facet options show counts so people avoid zero-result combinations. Detect: DOM/EYE. Sources: NN/g 2016 (counts) `fetched`; Baymard filtering guideline 1125 ("Show X results") `unverified` (page body not served). Grade: PC/FD. Disposition: Added: references/augment/ux-research.md, Search, filtering and navigation scent (Baymard 1125 marked unverified).

**D3. Applied filters overview, never count-only.**
Check: active filters are listed above results as removable chips with "Clear all"; on mobile a horizontally scrolling row (last chip cut at half or faded) plus a count; a bare "Filter (3)" forces reopening the tray. Number: 28% of sites have no overview. Detect: DOM (apply a filter, look for chips outside the tray). Source: https://baymard.com/blog/how-to-design-applied-filters (Baymard, 2020, updated 2026-05-13) `fetched`. Grade: FD. Disposition: Added: references/augment/ux-research.md, Search, filtering and navigation scent.

**D4. Autocomplete list limits and highlighting.**
Check: ≤10 suggestions on desktop, 4 to 8 on mobile; no internal scrollbar; bold the predicted remainder, not the typed characters; scope suggestions styled distinctly (indent, italic or colour); arrow keys move and loop, Return submits; every suggestion returns good results. Number: only 19% of sites get autocomplete fully right; 80% have it; users picked a suggestion in 23% of searches (n=136). Detect: DOM (count options in `role="listbox"`), EYE. Sources: https://baymard.com/blog/autocomplete-design (Edward Scott, 2022-08-02) `fetched`; https://www.nngroup.com/articles/site-search-suggestions/ (NN/g, 2018-05-20) `fetched`. Grade: FD. Disposition: Added: references/augment/ux-research.md, Search, filtering and navigation scent.

**D5. Hover menus: open delay, close grace, diagonal safety.**
Check: hover-opened menus wait for the pointer to settle (NN/g: ~300 to 500 ms) and stay open ~500 ms after it leaves; submenus use a safe-triangle (pointer-to-submenu-corners cone with ~15° tolerance, two bad moves before closing, an idle timeout) so diagonal travel does not switch siblings; touch and pen ignore it; every top item also links to a real page. CONFLICT: NN/g's open delay vs React Aria's no-open-delay (they rely on the triangle instead); resolution: submenus inside a menu use the triangle with no delay, page-level mega menus use the delay. Detect: FLOW (move diagonally across siblings). Sources: https://www.nngroup.com/articles/timing-exposing-content/ (Aurora Harley, 2015-01-11) `fetched`; https://www.nngroup.com/articles/mega-menus-work-well/ (Nielsen & Li, 2017-03-26) `fetched`; https://react-aria.adobe.com/blog/creating-a-pointer-friendly-submenu-experience (Adobe, undated) `fetched`. Grade: PC. Disposition: Added: references/augment/craft.md, Web interaction hygiene, with the CONFLICT resolved. Not added to modern-web-components.md, whose entries follow the guides.

**D6. Information scent over click counts.**
Check: navigation labels are specific and front-loaded, not vague or branded ("Solutions", "Resources", invented product nouns); judge depth by scent and wayfinding (breadcrumbs, local nav, hub pages), never by a click budget. Detect: EYE (list nav labels; flag labels that don't predict their page). Source: https://www.nngroup.com/articles/3-click-rule/ (Page Laubheimer, 2019-08-11) `fetched`. Grade: PC (rule refuted by Porter's data). Disposition: Added: references/augment/ux-research.md, Search, filtering and navigation scent.

**D7. False floors.**
Check: a layout that ends visually at the fold (full-bleed hero exactly 100vh, a hard horizontal rule, a footer-like band) suppresses scrolling; leave cut-off content or a clear continuation cue. Number: 57% of viewing time above the fold, 74% in the first two screenfuls, 81% in three (2018; was 80% above fold in 2010). Detect: EYE/DOM (hero height ≈ viewport height with nothing peeking). Source: https://www.nngroup.com/articles/scrolling-and-attention/ (Therese Fessenden, 2018-04-15) `fetched`. Grade: FD (eyetracking). Disposition: Added: references/augment/ux-research.md, Reading and scanning patterns.

**D8. Language selector: names not flags; suggest, don't redirect.**
Check: languages are listed in their own names ("Deutsch"), never as flags (flags are countries); location, language and currency are separate settings; IP or location may suggest a locale in a non-blocking banner but never force-redirect; the selector is on every page (header and footer), keyboard reachable, and the choice is remembered. Avoid bare "EN/DE" codes (they break under browser auto-translate). Detect: DOM/FLOW. Sources: https://www.w3.org/International/questions/qa-site-conneg (W3C i18n, undated) `fetched`; https://www.smashingmagazine.com/2022/05/designing-better-language-selector/ (Vitaly Friedman, 2022-05-04) `fetched`. Grade: STD-adjacent (W3C guidance) + PC. Disposition: Added: references/augment/a11y-cognition-ethics-i18n.md, Localization and internationalization beyond RTL.

---

## E. Feedback, notifications, onboarding

**E1. Pick indicator, validation or notification by scope and urgency.**
Check: passive state on an element is an indicator next to it; input problems are validations that stay until fixed; system events are notifications. Errors never go in a brief auto-dismissing toast (a test user missed a 5 s error toast and waited five minutes); routine confirmations never need dismissal. Detect: FLOW/EYE. Source: https://www.nngroup.com/articles/indicators-validations-notifications/ (Kim Flaherty, 2024-01-17) `fetched`. Grade: PC + observation. Disposition: Sharpened: references/augment/product-gov-systems.md, Feedback, toasts and notifications.

**E2. Notification permission after first value, with what will be sent.**
Check: no notification prompt at first launch; ask after the person has experienced the value, preceded by what kinds of notifications they'll get. Bursts of more than five go out as one batched message; in-app per-type notification settings exist (not only OS settings). Number: average 56 notifications/day (Telefonica 2016, cited). Detect: FLOW (fresh install/profile). Source: https://www.nngroup.com/articles/push-notification/ (Alita Kendrick, 2018-11-18) `fetched`. Grade: PC. Disposition: Added: references/writing.md, Notifications.

**E3. Onboarding: pull revelations over decks and tours.**
Check: a deck-of-cards or coach-mark tour shown before use is skipped and forgotten and does not improve task performance; help appears at the moment of need, is dismissible and recallable (a persistent "What's new" list), and multistep help stays beside each step. Exception: genuinely novel interaction paradigms (AR, gestures) may justify a walkthrough. Detect: FLOW (first run). Source: https://www.nngroup.com/articles/onboarding-tutorials/ (Page Laubheimer, 2023-02-12) `fetched`. Grade: PC (NN/g studies, no figures). Disposition: Sharpened: references/writing.md, Onboarding (replaces the snippet-only NN/g citation).

**E4. Confirmation dialogs: proportion to consequence; outcome-named buttons; no affirmative default.**
Check: the safe option or nothing is the default focus; the dialog names the object ("Delete 'Q3 plan'?"); typing a word is reserved for rare catastrophic actions; routine confirmations offer "don't ask again"; banks and similar can confirm only outliers (a payment far above the user's normal). Detect: DOM (`autofocus` on destructive button), FLOW. Source: https://www.nngroup.com/articles/confirmation-dialog/ (NN/g) `fetched`. Grade: PC. Disposition: Added: references/writing.md, Confirmations and destructive actions. The outlier-payment point is left out: it is a product decision, not a reviewable defect.

---

## F. AI and agent features

**F1. Microsoft HAX 18 guidelines as the AI checklist spine.**
Check each AI feature against: G1 what it can do; G2 how well (known failure rate or limits); G3 timing by context; G4 relevant info; G5 social norms; G6 bias; G7 efficient invocation; G8 efficient dismissal (one action, no penalty); G9 efficient correction (edit/refine in place); G10 scope when in doubt (ask or degrade instead of guessing); G11 why it did that; G12 remember recent interactions; G13 learn from behaviour; G14 update cautiously (no disruptive shifts); G15 granular feedback; G16 consequences of user actions; G17 global controls (switch AI features off, data use); G18 notify about changes (model or behaviour updates). Number: 150+ recommendations condensed to 18; validated with 49 design practitioners against 20 AI products (CHI 2019). Not meant as a mechanical checklist. Detect: FLOW per guideline. Sources: https://www.microsoft.com/en-us/haxtoolkit/library/ (titles) `fetched`; https://www.microsoft.com/en-us/research/publication/guidelines-for-human-ai-interaction/ (Amershi et al., 2019) `fetched`. Grade: CS-lite (practitioner evaluation study). Disposition: Added: references/augment/landscape.md, AI features (intent, and checks for G1, G2, G8, G10, G13, G14, G17, G18).

**F2. Proactive AI suggestions are dismissible in one action and stay dismissed.** (HAX G8, G13)
Check: inline suggestions, auto-panels and "Try AI" banners close with one action, don't return the same session, and a dismissal is learned. Detect: FLOW. Source: HAX `fetched`. Grade: as F1. Disposition: Added: references/augment/landscape.md, AI features.

**F3. A global off switch and change notices for AI behaviour.** (HAX G17, G18; EU DFA addictive-design right is analogous)
Check: settings let people turn AI features off and control data use; when the model or behaviour changes, the product says so (release note in-product). Detect: FLOW (settings). Source: HAX `fetched`. Grade: as F1. Disposition: Added: references/augment/landscape.md, AI features.

**F4. Disclaimers next to the input, paired with an action.**
Check: AI limitation notices sit near the prompt box (not footer or help icon), in plain words, with a specific action ("Check figures against your statement"), and appear in onboarding; vague "for reference only" fails. Detect: EYE. Source: https://www.nngroup.com/articles/explainable-ai/ (Megan Chan, 2025-12-12) `fetched`. Grade: PC. Disposition: Sharpened: references/writing.md, AI feature copy (replaces the snippet-only PAIR line).

**F5. Step-by-step "reasoning" is not an explanation.**
Check: do not present model chain-of-thought or step lists as an account of why the answer is right (they are often post-hoc and unfaithful, Turpin et al. NeurIPS 2023); show sources and stated limits instead. Distinct from loupe's "fake Thinking steps" tell: this applies to real model reasoning too. Source: NN/g 2025-12-12 `fetched`. Grade: CS (cited paper) + PC. Disposition: Added: references/augment/landscape.md, AI features; also in the folklore list in references/augment/ux-research.md.

**F6. Citation layout trades fluency for verification.**
Check: dense-citation answers benefit from an aligned sidebar of sources (higher critical-thinking and synthesis scores as citation density rose); hover cards suit quick checks; footers and collapsed lists hide sources. People rarely click citations whatever the design, so the source title must be visible without clicking. Number: N=372 between-subjects (He & Liu, arXiv 2601.14611, 2026-01-21). Detect: EYE. Source: https://arxiv.org/abs/2601.14611 `fetched` (abstract only). Grade: CS (preprint). Disposition: Added: references/augment/landscape.md, AI features, as CONSIDER (preprint).

**F7. Agent undo windows are stated; autonomy is set per task type.**
Check: an agent action log shows status per action (done, in progress, undone) and, where undo expires, the window ("Undo available for 15 minutes"); autonomy is configurable per task type (scheduling vs sending) rather than one global level; the agent's escalation path offers options or a human for ambiguous cases. Source: https://www.smashingmagazine.com/2026/02/designing-agentic-ai-practical-ux-patterns/ (Victor Yocco, 2026-02-11) `fetched`; no studies cited, metric targets unsourced. Grade: SP. Disposition: Added: references/augment/landscape.md, AI features, as CONSIDER (single practitioner). Escalation path left out: no checkable condition.

---

## G. Data display

**G1. Dual-axis charts.**
Check: two y-axes with independent scales let any two series look correlated or crossing; for general audiences use side-by-side charts, an indexed (% change) chart, or annotate the second series. Exception: the second axis is a unit conversion of the same data (°C/°F), or a trained audience (finance) that reads them routinely. Number: a 2011 study found dual-scale charts slower and less accurate (cited). Detect: DOM/SRC (chart config with two y-axes). Source: https://www.datawrapper.de/blog/dualaxis (Lisa Charlotte Muth, 2018-05-08, updated 2026-07) `fetched`. Grade: PC + cited CS. Disposition: Added: references/augment/product-gov-systems.md, Data visualization.

**G2. Line charts: zero is optional; context in grey; label lines directly.**
Check: line charts need not start at zero (bars must), but add the zero line when values approach it and extend to 100% for shares near 100%; comparison series in grey with the focus series in colour; label lines at their ends in matching colour (check that labels survive mobile widths); mark projections with a shaded range; avoid smoothing that invents values; line markers only when the intervals matter. Detect: EYE. Source: https://www.datawrapper.de/blog/line-charts (Lisa Charlotte Muth, 2018-01-22) `fetched`. Grade: PC. Disposition: Added: references/augment/product-gov-systems.md, Data visualization. Projection shading and marker rules left out as build detail.

**G3. Table cell vertical alignment and sticky edges.**
Check: rows whose heights vary by more than ~3 lines top-align (centre only for small variation; never bottom-align); the first column sticks during horizontal scroll, the header during vertical; a density switcher (P&P: 40/48/56 px) persists per user and offers reset. Detect: DOM. Source: https://www.pencilandpaper.io/articles/ux-pattern-analysis-enterprise-data-tables (Vassilatos & Crawshaw, 2026-02-23) `fetched`. Grade: PC. Disposition: Added: references/augment/product-gov-systems.md, Density, tables and rows.

---

## H. Interface craft details

**H1. Images get a faint inner outline.**
Check: photos and thumbnails on a surface of similar lightness lose their edge; a 1 px outline at ~10% black (light mode) or white (dark mode) with `outline-offset: -1px` defines it without a visible border. Exception: images already framed by a card edge. Detect: SRC/EYE. Source: https://jakub.kr/writing/details-that-make-interfaces-feel-better (Jakub Krehel, undated) `fetched`. Grade: SP. Disposition: Added: references/augment/craft.md, Interface details and micro-interactions.

**H2. Icon+text buttons need less padding on the icon side.**
Check: equal padding around an icon+label button looks heavier on the icon side; reduce it there (optical alignment). Detect: EYE. Source: Krehel `fetched`. Grade: SP (consistent with loupe's optical-alignment line). Disposition: Added: references/augment/craft.md, Interface details and micro-interactions.

**H3. `tabular-nums` can change glyph shapes.**
Check: in some faces (Inter cited) turning on tabular figures also swaps numeral designs; check the rendered digits in the shipped build, not just the width. Detect: DOM (type-eval specimen with and without). Source: Krehel `fetched`. Grade: SP. Disposition: Sharpened: references/augment/typography.md, Legibility (figures line).

**H4. `-webkit-font-smoothing: antialiased` is a conditional, not a fix.**
Check: global `antialiased` thins dark-on-light body text and lowers its apparent contrast (worst with light-grey text and thin weights); acceptable for light-on-dark text on macOS, where default rendering looks too heavy. Flag it when set on `html/body` with dark text on a light background. Detect: SRC. Sources: Krehel (recommends it on root) `fetched`; https://usabilitypost.com/2012/11/05/stop-fixing-font-smoothing/ (Dmitry Fadeyev, ~2012) `fetched`. CONFLICT recorded; resolution above. Note: macOS dropped subpixel AA in 10.14, so today the difference is smaller (from memory, `unverified`). Grade: SP vs SP. Disposition: Added: references/augment/typography.md, Web delivery, with the CONFLICT resolved by polarity.

---

## I. Measure: evidence nuance

**I1. Line length is a comfort preference, not a speed rule.**
Check: keep loupe's 45 to 75 ch measure as a [SHOULD] for comfort, but cap findings for long measure at Minor unless combined with other reading problems: on screen, 100-character lines were read faster than 25 with equal comprehension, while people rated 55 easiest (and 95 cpl read faster in a 2005 replication). Detect: DOM (already measured). Sources: https://journals.uc.edu/index.php/vl/article/view/5671 (Dyson & Kipping, Visible Language 1998) `fetched`; Dyson & Haselgrove 2001 and Shaikh & Chaparro 2005 `unverified` (citations via search). Grade: CS. Disposition: Sharpened: references/augment/craft.md, Measure and text settings: 45 to 75 stays as comfort; a long measure alone is Minor at most.

---

## J. Trust and law (update loupe's dated status)

**J1. EU Digital Fairness Act: proposal published.**
Update: loupe says no draft confirmed; the Commission published COM(2026) 1100 on 11 November 2026 (procedure 2026/0356(COD)), a regulation replacing the UCPD with a general ban on behaviour-distorting interfaces plus a fixed list of banned dark patterns, a right to switch off compulsive-use features, easier online cancellation, reminders before trials end or subscriptions renew, limits on personalised pricing, and minors' protections (loot boxes, pay-to-progress). Not law yet. Check: trial/renewal reminders and an in-product way to switch off engagement features (streaks, autoplay, infinite feed) are now forward-looking compliance items. Sources: https://www.europarl.europa.eu/legislative-train/package-consumer-protection/file-digital-fairness-act (EP Legislative Train, updated 2026-11-20) `fetched`; "10 banned patterns, points 53-62" and "6% turnover fines" `unverified` (law-firm snippets). Grade: STD (proposal). Disposition: Sharpened: references/augment/ux-research.md, Trust gate intent (replaces 'no draft is confirmed').

**J2. Decline options must be plainly worded (FTC v Amazon, 2025).**
Check: the decline path on an upsell or subscription offer is a clear, equal button, not loaded wording ("No thanks, I don't want free shipping"); recurring charges are clearly marked; cancellation uses the same method as sign-up and is not "difficult, costly, confusing or time consuming". Number: $2.5B ($1B penalty, $1.5B refunds), 2025-09-25; Amazon admitted no wrongdoing. Detect: FLOW/EYE. Source: https://www.pbs.org/newshour/economy/amazon-to-pay-2-5-billion-to-settle-ftc-allegations-it-duped-customers-into-enrolling-in-prime (AP/PBS, 2025-09-25) `fetched`. Grade: STD (enforcement settlement). Disposition: Added: references/augment/ux-research.md, Trust gate intent and the decline-wording gate item.

**J3. Dark patterns are judged by effect, not intent.**
Check: reviewers do not accept "we didn't mean it" as a defence; a choice that is asymmetric in effort or clarity fails whatever the intent; consent obtained through a dark pattern is not consent (CCPA regulations). Source: https://deceptive.design/articles/enforcement-advisory-dark-patterns and https://www.cppa.ca.gov/announcements/2024/20240904.html (CPPA Enforcement Advisory 2024-02, 2024-09-04) `fetched`. Grade: STD. Disposition: Added: references/augment/ux-research.md, Trust gate opening line.

---

## Rejected or downgraded (folklore, contradicted, or unethical)

Disposition for this whole section: listed in references/augment/ux-research.md, "Folklore a review never cites", so no finding rests on any of them. The fabricated-seal lesson became a Trust-gate item.

- **The 3-click rule.** No published data supports it; Porter's study found no extra drop-off or dissatisfaction past three clicks. Judge scent and wayfinding instead. (NN/g 2019 `fetched`)
- **"7±2 items per menu" (Miller).** Laws of UX itself warns against using the magic number to justify design limits; Miller was about memory span and absolute judgment, and menus are recognised, not recalled. (lawsofux.com `fetched`)
- **"Users don't scroll" / everything above the fold.** People scroll (43% of viewing time below the fold in 2018), but attention falls fast; the fix is priority and avoiding false floors, not cramming. (NN/g 2018 `fetched`)
- **Zebra striping as a readability requirement.** n=244: no consistent accuracy or speed effect, no harm, 46% preferred it. Neither require it nor flag it alone; flag it only when it collides with hover/selected states (P&P). (Enders, ALA 2008 `fetched`)
- **"Lines over 75 characters hurt reading."** Speed is higher at ~100 cpl with equal comprehension; 45 to 75 is a preference. Keep as comfort, Minor. (Dyson & Kipping 1998 `fetched`)
- **Global `-webkit-font-smoothing: antialiased` as a "fix".** Thins and greys dark body text; only for light-on-dark. (Fadeyev `fetched`)
- **`focusable="false"` on every SVG.** Was for IE11's double tab stop; dead weight now (Soueidan 2019 said it targeted IE). Not a finding either way. (sarasoueidan.com `fetched`)
- **"`display: flex/grid` on a table destroys its semantics."** Fixed in Chromium, Gecko and WebKit as of Roselli's 2023 update; only `display: contents` remains risky. Don't flag flex/grid tables on that ground. (adrianroselli.com, updated 2023-10-07 `fetched`)
- **Trust seals, including made-up ones, as conversion tools.** Baymard found a fabricated seal outperformed most real SSL seals and invented padlocks raised perceived security. Recommending them would be deceptive; loupe should treat a seal that implies a verification that never happened as a Trust-gate fail (Testimonials of Uncertain Origin analogue). Keep only the honest lesson: visually enclose card fields. (Baymard `fetched`)
- **Accelerating or "backwards-ribbed" progress bars to feel faster.** Harrison et al. (CHI 2010, UIST 2007) report perceptual gains, but I could not open the numbers, and a bar that misstates progress is the dishonest-progress pattern loupe already rejects. Not adopted. (chrisharrison.net `fetched`, numbers `unverified`)
- **Autonomy-dial metric targets (85% acceptance, 5% reversion, 5-15% escalation).** Presented as "industry benchmarks" with no source; do not turn them into thresholds. (Yocco 2026 `fetched`)
- **"Always show a confidence percentage" for AI.** Yocco proposes percentages; NN/g and loupe's PAIR line prefer categories with an action. Keep loupe's rule.
- **Step-by-step reasoning as transparency.** Displays are often unfaithful post-hoc rationalisations (NN/g 2025, Turpin 2023). See F5.
- **Prevent-double-click on every button.** GOV.UK limits it to evidence of double sends; the server-side guard is the real fix. See C6.
- **NN/g's 300 to 500 ms open delay for every submenu.** Adobe's safe-triangle approach without delay is better inside menus; the delay suits page-level mega menus. See D5.

## Areas searched with nothing new kept

Content design (Winters, Podmajersky, Yifrah): loupe's writing.md already covers front-loading, 25-word sentences, voice charts, reading age. Typography canon (Butterick, Rutter): covered. Motion canon and vestibular safety: covered; no fetched critique of Disney-principle mapping found in time (`not researched further`). Tokens and design systems (Curtis, Frost, DTCG): not reached in this run. Toasts, disabled buttons, aria-disabled, icon-button naming: covered. India's 2023 dark-pattern guidelines (13 types): search returned only California results; `unverified`, not kept.

## Sources not reached
- MeasuringU evaluator-effect article (403); Hertzum & Jacobsen 2003 full text (403).
- Microsoft HAX CHI paper PDF (binary, no extractor available); titles taken from the HAX library page.
- Baymard guideline 1125 (mobile Apply button) body; Baymard pagination vs infinite scroll (paywalled).
- Stephen Few "Common Pitfalls in Dashboard Design" PDF (binary).
- CPPA advisory PDF (binary); used the agency announcement and deceptive.design summary.
- Harrison et al. 2010 progress-bar numbers.
