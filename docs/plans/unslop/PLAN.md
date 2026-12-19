# What loupe takes from unslop: plan

Status: planned, 19 December 2026. Nothing is built. Target version 3.2.0.
Reviewed: [heydamir/unslop](https://github.com/heydamir/unslop) at commit `7b01aa9` (CC BY 4.0; 31,842 stars and 2,152 forks, 51 days after its first commit). Every file was read except `story.mjs`, which was skimmed.

## Verdict

unslop restyles a screen; loupe reviews one. Almost none of unslop's content should move into loupe: its rules have no sources, its starter tokens fail WCAG AA, and its reference results match rows in loupe's own slop catalogue. What is worth taking is what its three example screens exposed when loupe's engine was run on them: five things the engine does not measure and one false negative. The plan is those six engine changes, a sourced set of rules for right-to-left and CJK text, and two catalogue edits so loupe recognises unslop's own look.

## What the review found

Measured on 19 December 2026 with loupe 3.1.0 (`--only measure --widths 1440`) and loupe's contrast formula.

**unslop's tokens fail the contrast its own rules require.** `tokens.md` says muted text "stays near 4.5 to 1". Text needs 4.5:1, not near it.

| Pair from `tokens.md` | Ratio | Needs |
|---|---|---|
| Muted text on the raised surface, all six ramps | 3.92 to 4.33 | 4.5 |
| Muted text on the page, light warm and light ink | 4.31, 4.37 | 4.5 |
| Positive `#16a34a` as text on white | 3.30 | 4.5 |
| Negative `#e5484d` on the dark raised surface | 4.01 | 4.5 |
| Hairline (primary text at 8%) on any surface | 1.16 to 1.25 | 3.0 where it is a field's only boundary |

**unslop's reference results break unslop's rules and match loupe's catalogue.** In `unslop-hero-after.webp` and `unslop-dashboard-after.webp`:

- The product is renamed from EmberAI to Ember. The skill says "Do not rename the product, even when the name has AI in it".
- The chart lines glow, a stat card holds mini bars, and a figure reads `07`. `signs.md` lists all three as slop.
- The look is near-black, hairlines, an off-white primary button, mono meta text, `⌘K` keycaps, a product dashboard built from divs with macOS traffic lights. loupe's catalogue already lists these under "Praised-product clone" (first row) and "Fake product theater".

So unslop replaces one template with another. It has a section admitting the risk ("Template look") and then ships three fixed ramps, one icon set, one easing curve and a font table.

**Other weaknesses.**

- No rule cites a source. The right-to-left and CJK files read as competent, but nothing in them can be checked without redoing the research.
- No `prefers-reduced-motion`, forced colours or screen reader appears anywhere in the skill. Accessibility is one contrast rule and one focus-ring line.
- No evaluation of the skill's output exists. The tests cover the two scripts only. The evidence offered is that a video "went viral".
- Page text is not treated as data: the skill snapshots a live URL and edits from it with no injection rule.
- The motion advice (press scale 0.97, a fade-and-rise entrance with stagger) is the kit loupe's catalogue files under praised-product clones.
- The snapshot script drops `@import` sheets, constructable stylesheets and shadow roots (two of these are open pull requests there).

**What loupe's engine missed on unslop's example screens.**

| Example | In the page | loupe 3.1.0 reported |
|---|---|---|
| `dashboard.html` | 12 glow shadows on a dark gradient body | No glow tell. The dark-page test reads `background-color` only, and a gradient body has none (cause read from `scripts/measure.js:547`, not yet confirmed by a debug run) |
| `store.html` | An Arabic page with `lang="en"` and no `dir` | Nothing. `accessibility.lang` is judged by the model, never measured |
| `store.html` | Letter spacing of 1.2 to 3.3 px on Arabic text | Raw values in `type`, no finding |
| `store.html` | 15 Arabic-Indic digits and 208 Western digits on one screen | Nothing |
| All three | 30, 9 and 29 emoji as icons and label decoration | Nothing. `visual.emoji-icons` has no measured signal |
| `hero.html`, `store.html` | `animate-pulse` on a badge and a button | The selector, without saying the animation never ends |

The engine did report 15 contrast failures, gradient text, the indigo gradient, `transition: all`, the missing reduced-motion rule and content-layer glass across the three pages.

## Decisions

| # | Decision | Rejected | Why |
|---|---|---|---|
| D1 | Take no look from unslop: no ramps, font table, radius or motion tokens, no visual styles | Offer its tokens as fix values | "No house style" is a loupe rule (`references/augment/distinctiveness.md`, Guardrail). The tokens fail AA in the pairs above. |
| D2 | Treat unslop as a source of tells. Edit two existing catalogue rows and add its three ramps to the engine's default-ramp table | A new catalogue section; a base-and-accent entry in `lib/palette.mjs` | Most of the look is already catalogued. A palette entry for near-black with a white button would fire on every monochrome dark theme. Exact ramp hexes fire only on the untouched starter, as the Tailwind ramp tell does. |
| D3 | Add engine signals only where an unslop example shows a miss | Port all of `signs.md` as detectors | Off-grid spacing, heavy headings and hover scale either have no source or cannot be read reliably (Tailwind builds hover transforms from custom properties). No fixture, no detector. |
| D4 | Write loupe's own fixtures for each signal. Use unslop's examples only as an out-of-repo development check | Copy `examples/` into `evals/` | They are CC BY 4.0 and carry a credit duty. A purpose-built fixture with a pinned key is a better test. |
| D5 | Rebuild the right-to-left and CJK rules from primary sources: W3C Arabic, Hebrew, Japanese, Chinese and Korean layout requirements, the W3C articles on bidirectional markup, CSS Text, CLDR, Material's bidirectionality page. unslop's files are a topic list only | Adapt `rtl.md` and `cjk.md` with attribution | loupe keeps each source's strength words and cites the page. An unsourced file gives neither. |
| D6 | Do not take the Arabic and Hebrew hype-word lists | Add them to AI-microcopy | Nobody on this project can verify them, and loupe's copy lint is English. An unverified list is a guess. |
| D7 | A wrong `lang` is a measured failure (WCAG 3.1.1, level A). Every other new signal is a warning or a tell | All warnings | A page in Arabic declared as English is a level A failure that a script can decide. The rest are heuristics and must never fail a CI run. |
| D8 | Add one check line, for script and direction. Fold everything else into existing lines | A check per rule | A compact packet has about 2,200 tokens to spare at 32,768. |
| D9 | No image generation, story video, live-site snapshot or fix-pass order | Port them | A review tool does not generate paid images or marketing video. `review verify` is loupe's before and after. loupe already saves the page. The pass order has no evidence, and `SKILL.md` is 10 bytes under its limit. |
| D10 | No `NOTICE` entry | Add one | No unslop text or file is copied. The changelog says which misses its examples exposed. |

## Work packages

Branch `feat/loupe-3.2` from `main`. No new dependency. Each engine item is built as one slice: fixture, failing test, code, then the gates under Evals.

### WP0: the case, before any engine work

1. Case I, `evals/fixtures/rtl-app/index.html`: an Arabic storefront written for loupe, with eight planted defects (wrong `lang`, no `dir`, tracked Arabic labels, two digit systems, an unmirrored back chevron, a signed percentage with no isolation, physical margins, emoji navigation icons). Key in `evals/keys/rtl-app.md` with its sha256 committed first.
2. Baseline: the same Sonnet model without loupe, then with loupe 3.1.0, three runs each, scored against the key. Do not read the fixture while fixing the engine; 3.1 did, and had to call its state fixture a development case.

### WP1: the engine (`scripts/measure.js`, `lib/findings.mjs`, the packet line at `lib/review.mjs:782`)

1. **Glow on a gradient body.** When `body` and `html` have no opaque background colour, take the page's darkness from the colour stops of their gradient (the stop parser at `measure.js:530` to `542` already exists). Confirm the cause first with a debug run on a fixture. Fixture: `test/fixtures/glow-gradient.html`; `glow-light.html` must stay silent.
2. **`lang` against script.** New finding `lang-script-mismatch`, severity fail, criterion 3.1.1. Count letters by script in visible text, leaving out any subtree with its own `lang`. Fire when at least 70% of 20 or more letters are in a script the declared language is not written in. The table covers about 40 common languages and honours a script subtag (`sr-Latn`); an unknown language gives a coverage note, not a finding. Second signal, warning only: a dominant right-to-left script with a computed `direction` of `ltr` on the root. Fixtures: Arabic as `en` (fires), Arabic as `ar` with `dir="rtl"` (silent), an English page quoting one Arabic sentence (silent), Japanese as `ja` (silent), Japanese as `en` (fires).
3. **Arabic letter spacing.** Warning `arabic-letter-spacing` for an element whose own text is mostly Arabic script and whose computed `letter-spacing` is not zero. Source to fetch and cite: CSS Text Module Level 3 on cursive scripts and the W3C Arabic layout requirements.
4. **Digit systems.** `type.digitSystems` lists the digit sets found in visible text. Two sets on one page become a lead for the model, never a finding: a phone number or a quoted figure is legitimate.
5. **Emoji in the interface.** A `defaults` tell, "Emoji in N controls, navigation items, headings and labels", when three or more such elements contain a character with `Emoji_Presentation` or a pictograph followed by U+FE0F. Body paragraphs are not counted. Fixtures: one that fires, one with emoji only in a paragraph (silent), one with `✓` and `©` in buttons (silent).
6. **Endless motion.** `motion.infinite` lists the selectors in `animatedOnLoad` whose iteration count is infinite. The catalogue row "Perpetual idle motion" then names the field in place of "check the CSS".
7. **unslop starter ramp.** Add the graphite, warm and ink ramps (dark and light) to the default-ramp table. The tell fires when three or more steps of one ramp match exactly.

### WP2: references

1. `references/augment/a11y-cognition-ethics-i18n.md`: add the rules from D5, each fetched, cited and tagged with its source's strength word. Topics: isolating opposite-direction text (`bdi`, `dir="auto"`), signed numbers and percentages in right-to-left text, letter spacing and cursive scripts, one digit system per view through `Intl`, `lang` on Han text, which icons mirror. Replace the `(unverified)` mark on the `line-break: strict` line with a citation or delete the line.
2. `references/checks/`: one new line, `accessibility.script-direction` (web, max Major, Research), covering what WP1 measures plus mirrored icons. `accessibility.lang` keeps its wording and now gets a measured finding to cite. If the packet builder can leave a check out when no non-Latin script or `dir="rtl"` is present, do that; if not, accept the cost and check the 32,768-token run.
3. `references/slop-catalog.md`: extend the second-layer row with "graphite near-black, an off-white primary button, mono meta text and a generated scene behind the hero with a coded product window rising from the bottom edge". Extend the generic-imagery row with "a hero image redrawn in glyphs, halftone or dither with no committed constraint". Update the motion row per WP1.6. Source column: `unslop@7b01aa9`, Taste.
4. `references/augment/distinctiveness.md`, "Taste skills: process only": name unslop beside the two skills already listed. Its fixed ramps, font table and scene-hero recipe are a tell source; nothing in it is a fix.

### WP3: documents

1. `docs/comparison.md`: one bullet under "Pick something else when" (you want the agent to restyle the screen, not review it), one table row, and one sentence giving the three failing token pairs with their ratios.
2. `CHANGELOG.md` under 3.2.0, with a "Not better" section. State that `lang-script-mismatch` is a new failing rule, so a baseline may show it as new.
3. README counts that `test/readme.test.mjs` checks, after the new check line.
4. Version bump in the five files `npm test` compares.

## Evals and gates

- `npm test`.
- `npm run eval:act`: no caught case lost and no new false alarm in the 125 passing cases. The `lang` rule is the risk. Check whether W3C has an ACT rule for a page language that does not match its content, and add its cases if so (not checked for this plan).
- `npm run eval:mutation`.
- Case I after the work, same model and run count as WP0.
- Cases A and C with and without the change, because the catalogue and a check line change (`CONTRIBUTING.md`).
- The open-weight run must still finish in 32,768 tokens.
- Development check, outside the repo: run the engine on unslop's three examples again and confirm each row of the miss table now reports. Say in the results file that this is a development check.
- Write down what the runs show, including where 3.2 is no better.

## Out of scope

Image generation, story video, live-site snapshots, hover-scale and off-grid spacing detectors, non-English copy lint, `agents/openai.yaml` (whether Codex reads it was not checked), a `CITATION.cff`.

## Not verified

- The cause of the glow miss comes from reading the code.
- unslop's right-to-left and CJK claims were not checked against primary sources, and no native reader has reviewed them. WP2.1 does that work.
- Only `measure` at 1440 px was run on the examples. The keyboard walk, stress modes and state driving were not.
- `story.mjs` was skimmed: it serves files on `127.0.0.1` and stamps a credit on every video. It was not audited.
- How common unslop's look is in shipped products is unknown. WP1.7 and WP2.3 rest on its install base, not on sightings.

## Addendum, 19 December 2026: what a real unslop audit adds

The user shared an unslop audit of one of their own production apps (private; no project detail is copied here). Read against loupe 3.1, it found four kinds of thing loupe misses, and its report is organised in a way loupe's is not.

**What it caught that loupe would not have.**

| Audit finding (kind) | Why loupe missed it | Taken as |
|---|---|---|
| Glyphs outside the brand font's range rendered by an OS fallback font next to the brand's own arrows | Nothing measures which face actually draws a character | E1: measured font fallback |
| A link in an email differing from its sentence by colour only, about 2:1 | 1.4.1 is judged only | E2: measured `link-color-only` (fail, WCAG 1.4.1, failure technique F73) |
| One role drawn at two weights, disabled drawn two ways, five icon stroke widths, five easing curves, a literal `999px` beside the pill token | Only font sizes are counted | E3: a drift summary of distinct values per property, with leads past a threshold |
| Result bars animating `width` and `height` | Motion records `transition: all` and running animations, not which properties move | E4: layout properties in transitions and keyframes |
| `h2` and `h3` with identical size and weight | Heading levels are read as structure, never compared as type | E5: flat heading steps |
| A text token that passes on white and fails on three tinted surfaces, because the contrast report declared only the white pair | `tokens.py` checks declared pairs only, by design | E6: `tokens.py --matrix <text prefix> <surface prefix>`, every text role on every surface role the team names |
| Breaches of the project's own brand book and specs | A finding's basis is WCAG, a platform, research or taste; a team's written rule has no place | R3: a House basis |

**How its report is organised that loupe's is not.**

| Report part | Taken as |
|---|---|
| "Zero hits repo-wide" for ten tells | R1: a Clean line listing the measured tells that were looked for and not found |
| "Owner calls": where a taste rule conflicts with the team's spec, a question, not a finding | R2: `owner_calls` in the red-team answer, printed as numbered questions |
| "Deliberate, left alone", each with its trace to a decision | R2: `kept` in the red-team answer, printed with the trace |
| An implementation plan in slices (defects, deletions, copy, craft, guardrails), each with its check | R4: a Fix order section generated from the ledger |

**Decisions.**

| # | Decision | Rejected | Why |
|---|---|---|---|
| D11 | Font fallback is a warning with the characters and the face that drew them, not a failure | Fail | No WCAG criterion covers it. It is a craft defect with a measured cause. |
| D12 | `link-color-only` fails only when all of these hold: the link sits in a block with other text, has no underline, border, outline, background or weight or style change, and its colour is under 3:1 against the text around it | Any link without an underline | That is the condition of WCAG failure F73 and sufficient technique G183; anything looser would flag nav links. |
| D13 | Drift is a data line for the model plus leads past fixed thresholds (5 or more font weights, 4 or more easing curves, 3 or more icon stroke widths, 4 or more icon sizes); never a measured failure | Fail on drift | Counts show inconsistency, not which value is wrong. Thresholds are ours (Taste). |
| D14 | House basis: a finding may cite a rule in a repo file (`"house": "docs/brand.md:28"`); the file must exist under `--source`, the impact caps at Major, and it sorts after Research | A profile list of rules | The audit's most actionable findings were breaches of the team's own documents. The file and line are the evidence. |
| D15 | Owner calls and kept items are reviewer fields, not engine output | Infer them | Only a reader of the team's documents can tell a decision from a default. |
| D16 | Not taken: dead CSS shipped, docs that contradict code, copy repetition counts | Take all | Dead CSS is performance (D8). Docs drift is not UI. Repetition needs a threshold with no source; the content step already judges it. |

## Status at release (3.2.0)

Built as planned, with these changes found on the way:

- W3C's ucwvc8 ("HTML page language subtag matches default language") exists but is Proposed. It runs in `eval:act` and is counted apart; b5c3f8 (page has `lang`) was added as an approved rule, with a new `lang-missing` failure.
- The letter-spacing warning is `cursive-letter-spacing` (Arabic, Syriac and other joined scripts), not Arabic only.
- From the addendum: E1 to E6 and R1 to R4 were built; D16's exclusions held.
- Case I led to three more changes, which made it a development case: physical sides and unmirrored arrows on a right-to-left page as leads, and a short report that keeps each finding on its own row.
- Results: `evals/results/2026-12-19-3.2.md`.
