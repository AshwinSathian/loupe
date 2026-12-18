# Mutation eval: notes

What this measures: whether loupe's measurement engine (the measure, interact and stress runners, scored through `lib/findings.mjs`) reports a defect planted at a known threshold, and stays quiet on decoys that look wrong but pass. It does not measure the quality of a review. The engine and the operators were written by the same author in the same week, so these numbers are an upper bound on what the engine does on real pages; the W3C ACT test cases (`evals/act/`) are the outside check.

## Round 1 (2026-11-17)

Operators committed in `6ffe983` with `operators.sha256` before the first run. Result: `result-round1.json`. Base page not clean; defects detected 10 of 12; decoys clean 7 of 8.

Every miss, read before changing anything:

- **target-23 (operator error).** Two 23 px buttons 2 px apart pass WCAG 2.5.8: their centres are 25 px apart, so 24 px circles centred on them do not intersect each other or the other target. The engine was right. Round 2 puts them edge to edge (centres 23 px apart).
- **decoy-contrast-4.54 (operator error).** `#767676` passes on white but the operator applied it in dark mode too, where it fails on the dark background. The engine was right. Round 2 scopes the colour to light mode.
- **fixed-height (miss as specified).** The box was already clipped at 390 px before text spacing was applied, so `spacing`, which reports only problems a mode introduces, did not report it; `reflow` reported it as `reflow-clipped`. Round 2 makes the box fit until spacing is applied.
- **Base page (engine bug and fixture gap).** Pseudo-localization padded text with one unbreakable run of tildes, which overflowed a narrow card that real translated text would wrap in: an engine false positive, fixed in `scripts/stress.js` (padding now wraps every 5 characters). The base page's standalone "Data sources" link was 18 px tall, a real warning against Apple's 44 pt goal: fixed in the base page.

## Round 2

Operators and base re-committed in `2acfc67` with a new `operators.sha256` before the run. Result: `result-round2.json` (was `result.json`). Base page clean; defects detected 12 of 12; decoys clean 8 of 8.

Round 2 passing everything is the expected outcome of fixing round 1's operator errors, not evidence of an engine that cannot miss: every operator here was written knowing how the engine works. Heuristic rules (focus-visible, the stress rows) are warnings in the CLI and leads in a review for that reason.

## Round 3, loupe 3.0 engine (2026-12-18)

Operators and base unchanged (same `operators.sha256`). `run.mjs` now calls `measurePage` from `lib/runner.mjs`, the CLI's path, so the isolated world, the quiet wait, pixel checks, the hover pass and the 640 px short-window check all run. Result: `result.json`. Base page clean; defects detected 12 of 12; decoys clean 8 of 8.

The first round 3 run had 7 of 8 decoys clean. `decoy-partly-covered` became a `focus-obscured` fail from the new short-window check. That check resizes the walk's window to 640 px; it does not reload the page. The decoy's bar is sized by a script at load for a 900 px window, so at 640 px it hid other footer links entirely, which a page loaded at 640 px would not do. The operator was not changed. The engine was: the short window now re-checks only stops the walk found uncovered, and what it finds is a warning (`focus-obscured-short`), not a fail, because a resized window is an approximation. Stripe.com showed the same rule on two controls, which is why it stays as a lead and not a gate.

New warnings on clean operators are expected from the new checks (`focus-contrast` on decoy-focus-within, `focus-obscured-short`); the score counts only the absent rule.
