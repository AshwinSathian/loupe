# ACT Rules eval: notes

The W3C ACT Rules Community Group publishes test cases for its accessibility rules, each marked passed, failed or inapplicable. They were written by other people for other tools, so they are the outside check on loupe's engine that the mutation eval (`evals/mutation/`) cannot be. `run.mjs` fetches the index from w3.org at run time (nothing is vendored), loads every approved test case for the 11 rules that map onto an engine rule, and scores it. A loupe review reads these rows as leads and rates them under SKILL.md; the scores here are for the engine alone.

## First run (2026-11-17)

`result-first-run.json`: caught 30 of 58 failed cases; false alarms on 9 of 125 passed or inapplicable cases.

Two engine gaps, fixed before the second run:

- A keyboard trap made with `onblur="setTimeout(() => this.focus(), 10)"` was missed: the walk read focus straight after the key press, before the timer pulled it back. The walk now waits 60 ms after each press.
- Unnamed controls outside the Tab order (a disabled input, a `div role=textbox` inside a label) were counted from the aria snapshot but never reported. They are now a warning (`name-unreached`), without a selector, because the snapshot has none.

## Second run

Caught 39 of 58; false alarms 9 of 125 (not kept as a file; the third run replaced `result.json`).

## Third run, after an independent code review

`result-third-run.json` (was `result.json`): caught 40 of 58; false alarms 10 of 125. The review found that a return to the first stop was always read as the end of the page, so two buttons passing focus back and forth from the first stop escaped; that is now a trap when tabbable elements remain unreached. The same test page appears twice in ACT: as a failure of a1b64e (traps under standard navigation, now caught) and as a pass of 80af7b (the composite rule, which also accepts escape by other means), so the fix adds one catch and one false alarm. The review's other fixes (focus inside shadow roots, autofocused fields, animation state) did not change any ACT result.

What it still misses, and why (not fixed, by choice):

- **Contrast over gradients and images (5 cases).** The engine reports these as unmeasurable instead of guessing. A review samples pixels with `scripts/png_contrast.py`; the engine alone does not.
- **Image buttons (3) and empty summary elements (3).** Chromium gives `<input type=image>` with no alt the name "Submit", and the aria snapshot does not list an empty `<summary>` as a control, so the engine sees a name or no control where ACT sees an empty name.
- **Zoomed text clipped by overflow (5).** The `text200` mode scales the root font size, which px-set text ignores; ACT's cases need browser zoom. Not emulated.
- **One form field and one link** whose names come from sources the snapshot resolves differently from ACT's expectation.

False alarms: 4 keyboard traps that ACT's composite rule passes (3 where the page tells the user how to leave, which the engine cannot read, and the back-and-forth page above); 4 contrast rows on text ACT does not test: 2 labels of disabled controls (the engine exempts only text inside the disabled element, not its label) and 2 runs of glyphs ACT treats as non-language (a string of symbols, an "X" on a button named "Close"); and 2 focus-visible rows where focus is shown by a separate indicator element elsewhere on the page, which a style diff of the element and its two ancestors cannot see. These are why the CLI marks trap and contrast as fail but a review confirms them first, and why focus-visible is only a warning.

## Fourth run, loupe 3.0 engine (2026-12-18)

`result-fourth-run.json` (was `result.json`): caught 45 of 58; false alarms 7 of 125. No case caught in the third run is missed now.

The engine changed in ways this eval was not written for: it evaluates in an isolated world, waits for the page to go quiet, checks contrast from screenshots where the DOM cannot decide, and walks more stops. `run.mjs` now calls `measurePage` from `lib/runner.mjs`, the same path the CLI takes, instead of the runners one by one.

Newly caught: 5 afw4f7 contrast cases over gradients and images (Failed 2, 3, 6, 7, 11). These were "unmeasurable" before; `lib/pixels.mjs` now screenshots the text as it is and with its text made transparent, and reads the background from the second picture.

False alarms gone: 3 afw4f7 rows. One was a run of symbols (text with no letter or digit is no longer measured). One was the label of a disabled control (labels of `:disabled` controls and elements named by an `aria-disabled` widget's `aria-labelledby` are now exempt). One was the label inside a `role=group aria-disabled=true` wrapper (group, application, row, columnheader, rowheader and separator now count as widgets for `aria-disabled`).

During this run two new afw4f7 false alarms appeared and were fixed before the final run: aria-hidden white-on-white text (Inapplicable 3) and the group wrapper above. Text under `aria-hidden` is still measured, since WCAG 1.4.3 is about what is seen, but a fail there is now its own warning, `contrast-hidden`, because only a reader can tell decoration from a mistake. That is a judgement made with this case in view; it would also hide a real fail on aria-hidden text from a CLI gate.

Still missed, unchanged: image buttons (3), empty summary elements (3), zoomed text clipped by overflow (5), one form field and one link. Still false alarms: the 4 keyboard traps and 2 focus-visible rows described above, and the "X" on a button named "Close" (afw4f7 Passed 7), a single letter the engine cannot tell from language text.

## Fifth run, loupe 3.1 work (2026-12-18)

`result.json`: caught 53 of 58; false alarms 7 of 125, the same 7 cases as the fourth run (now `result-fourth-run.json`). Run just before the change on the same machine: caught 45 of 58, false alarms 7 of 125. The file is from a second run of the eval after the two work branches were merged, by a different agent than the one that changed the engine; it gave the same totals.

Newly caught (8): the 3 image buttons, the 3 empty summaries, the form field and the link. One cause: the browser fills in or hides an empty author name. Chromium names an `<input type=image>` with no alt "Submit"; an image-map `<area>` and a `<summary>` have no line of their own in the aria snapshot; `menuitemcheckbox` and `menuitemradio` were not in the walk's list of roles that need a name. The walk now names these elements from the sources accname gives them and reports an empty result.

Still missed: zoomed text clipped by overflow (5). These need browser zoom, which halves the CSS viewport and scales every length, px text included. Playwright and CDP offer no page zoom; a narrower viewport changes layout but is emulation, not zoom, and `text200` scales only rem and em text. Left as it is.

`npm run eval:mutation` before and after: defects detected 12 of 12, decoys clean 8 of 8.

## Sixth run, loupe 3.2 work (2026-12-19)

Two rules added. b5c3f8 "HTML page has lang attribute" maps to the new `lang-missing` failure: caught 4 of 4, no false alarm in the 1 HTML inapplicable case. ucwvc8 "HTML page language subtag matches default language" maps to `lang-script-mismatch`; it is a Proposed rule, so `run.mjs` counts it apart from the approved totals.

Approved totals: caught 57 of 62, false alarms 7 of 126. The 53 of 58 and the 7 false alarms of the fifth run are unchanged; the new rows are b5c3f8's.

ucwvc8: caught 0 of 5, no false alarm in 9. All five failed cases tag one Latin-script language and write another (Danish or Dutch tagged, English written; English tagged, a Dutch quote). `lang-script-mismatch` compares the tag with the writing system, so it cannot tell Danish from English. Telling them apart needs language identification on the text, which the engine does not do. The check is for the case it can decide: a page tagged English and written in Arabic, Japanese or Hebrew.

Rerun on the final 3.2 engine, twice: approved totals 57 of 62 with 6 and then 7 false alarms. The difference is 80af7b Passed Example 6, a keyboard-trap case whose result depends on timing; the quoted figure is the worse one, 7.

Errors (3): the SVG and XML documents among the inapplicable cases. `measure.js` expects an HTML document; loupe reviews HTML pages, so these are left as errors and not counted as passes or false alarms.
