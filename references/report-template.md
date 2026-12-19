# Report: what you write by hand

`loupe review report` renders the report from the ledger: findings with Impact and Basis taken from each check, Trust, Coverage, Unverified and the Offer. This file covers only what a reviewer writes, plus the whole format for a review run without the engine.

## Sent in the redteam step

The `redteam` packet accepts these fields beside `findings`. The engine checks their shape; their content is yours.

- **summary**: one sentence of verdict, then the one thing to do first (the top rework if one cleared the bar, else the one or two findings that matter most). Name the product's job; a summary that fits any product is rewritten.
- **distinctiveness**: `authored`, `partly authored` or `default-assembled`, then the reason: which of the nine channels (type, colour, shape, motion, icons, imagery, sound and haptics, layout, voice) are authored and which are platform, library or trend defaults, and the tells counted. Two authored channels are needed for `authored`; the slop-cluster check forces `default-assembled`. With vision, add the logo-off and competitor-swap results ("The procedure" in `references/augment/distinctiveness.md`).
- **landscape**: one row per product studied, `{product, url, date, point}`, only for pages opened in this review. The point is what that product does that bears on this one.
- **reworks**: at most three, each `{what, bar, findings, cost, unlocks, experiment}`. `bar` is one of cluster, premise, peer gap, identity, system ("The rework bar" in `references/augment/red-team.md`). A cluster needs one stated root cause shared by every cited finding; a missing feature is not a premise failure; a rework that adds a feature and costs one screen or less is an enhancement. Send none when nothing clears the bar.
- **directions**: two or three, when the look is not the product's own and the profile has no `direction`; see "Directions" below. The engine checks each palette and renders the section. Send **directions_skipped** with the reason when you propose none.
- **assumptions**: what you assumed where nobody could answer.
- **questions**: where a check and the team's own documented decision disagree (a brand book, a spec, an ADR), the question for the owner. Not a finding: the reviewer does not overrule a written decision.
- **kept**: what looks like a tell but is deliberate, each naming where it is decided. A choice with no such trace is not kept; it is judged.
- **landscape_skipped**: why there is no landscape (no web access, say).
- **rejected** and **rejected_leads**: measured findings or leads you dispute, as `"M2: reason"`.
- **enhancements**: at most 8, fewer when the evidence is thin. Each names something only this product has (its subject, core object, users or a gap among peers) and the mechanism, never "add dark mode" or "add micro-interactions". Check each against `references/slop-catalog.md`: one that matches a tell or would fit any product is rewritten or cut.

## Added after the report

Edit `report.md` in the review folder after `review report` has written it; the engine does not re-render these sections. Only an agent that did this extra work adds them; a text-only or small model passes the report on unchanged.

- **Type**, under the engine's Type facts: one verdict block per face the product ships, in the format at the end of `references/augment/typography.md`, from `scripts/type-eval.js` and magnified specimens. Skip it when type-eval did not run and say so in Unverified. Type defects also go in the findings.
- **Profile**: when `.loupe.md` is missing, the drafted file and the offer to write it.

## Directions

Two or three directions derived from the product's subject, audience and landscape, each differing from the others on at least two channels. Each direction has:

1. One line of idea and one line per studied peer saying how it differs.
2. The theming sketch, following "Theming and identity proposals" in `references/augment/distinctiveness.md`: every value traced to a brand asset, the subject, the audience or a gap among peers.
3. The colour roles, which the engine checks when the direction is sent and refuses on a contrast failure or a catalog match. To test a palette first, write the roles as JSON inside a `roles` object, `{"name": "Direction 1", "roles": {"base": {"light": "#fbfaf7", "dark": "#14130f"}, ...}}`, with `base`, `surface`, `text`, `accent`, `onAccent`, `focus`, `selected`, `error` and `disabled`, each `{light, dark}` in hex, `rgb()` or `oklch()`, or `"none"` for a state the product lacks (the header of `lib/palette.mjs` has the full shape) and run `loupe palette <file.json>` (MCP: `check_palette`). A pair marked **fail** or a catalog **match** means the palette is not ready: change it and run again. In a review by hand, paste its whole output, including the "Nearest catalog combination" line.
4. Type candidates (open-licensed unless the profile lists licensed faces) with their role, shape (radii, hairlines), motion tokens (name, duration, easing, reduced-motion behaviour), iconography, one signature element, and three voice samples.

## By hand

For a review run without the engine (ways 3 and 4 in SKILL.md). Sections in this order:

1. **Summary**: what was reviewed (unit, input, profile), the verdict sentence, the first thing to do, assumptions, and Run notes (tools used, evidence paths).
2. **Findings**: `| # | Finding | Where | Impact | Basis | Fix |`. Number them F1, F2 and so on. Basis is the bracketed basis of the check line you cite (`MUST`, `SHOULD`, `CONSIDER`, `Web`, `Research`, `Taste`), followed by the check id; a finding that breaks the team's own written rule (a brand book, a spec) is `House` with the path:line of that rule, at most Major, sorted after Research; a finding no check covers is Taste, says "reviewer judgement" and is at most Major. Impact never exceeds the check's `max` and follows "Evidence decides Impact" in SKILL.md. Sort by Impact, then Basis in the order above, then reach (core task and first run before the rest). Caps: screen 15, flow 25, app 40, design system 30; merge duplicates first and group extra Polish into one row.
3. **Trust**: deceptive patterns with element, screen and honest rewrite, or "No trust check was failed in what was seen." (written only when the structure and content steps ran) Placeholder figures in a development build go to Unverified.
4. **Questions for the owner** and **Kept on purpose**, when there are any.
5. **Landscape**, **Distinctiveness**, **Type**, **Directions**, **Reworks** ("No rework warranted:" and the reason when the reviewer judged none is needed; "No rework proposed." when the reviewer sent none), **Enhancements**, as above.
6. **Coverage**: one row each for text contrast (1.4.3), non-text contrast (1.4.11), target size (2.5.8), names and roles (4.1.2), keyboard reach and traps (2.1.1, 2.1.2), focus visible and not obscured (2.4.7, 2.4.11), reflow (1.4.10), text spacing (1.4.12), text size (1.4.4), dark mode and increased contrast, reduced motion, long text and RTL, empty, loading, error and offline states, reading order, template tells, modern platform. Status: Measured (script and widths), Source (file and line), By eye, Not checked, or N/A with the reason. Under it: automated checks find only part of what an accessibility audit finds.
7. **Unverified**: one line per state, platform, flow or check not seen, with what would verify it.
8. **Offer**: the fix order, findings in slices that ship and are checked one at a time: measured failures, removals, copy, behaviour and accessibility, craft and look; which need a design decision; one guardrail per root cause the repo can already run; and, as optional, what more input (source, a running URL, a booted simulator) would let the review verify more. Ask which to fix.
