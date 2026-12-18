# Whole app: splitting the work and the second pass

A screen, a flow or a design system runs in one context. A whole app with more than about five screens is split, because one context cannot hold every screen's evidence, and one reviewer finds about a third of the problems ("Unexamined ground" in `references/augment/red-team.md`).

## With subagents

1. **Main thread.** Settle scope and profile (`references/workflow-intake.md`). If web research is allowed, start one subagent on the landscape at once, with the profile and `references/augment/landscape.md`.
2. **One review per group of screens.** Group the URLs by flow (sign-up, core task, settings), up to five per group. Give each subagent: the profile or draft with its assumptions, its URLs (or images and source paths), SKILL.md, and the instruction to run the loop through the `distinctiveness` step and send `[]` for `redteam`. Each runs its own `review start` and returns its review folder.
3. **Second pass.** For a high-stakes review, start one more subagent per group on the same URLs that has not seen the first ledger. Same brief.
4. **Merge.** Read each folder's `review.json` ledger. Keep the union: findings on the same element with the same cause merge (higher Impact wins, Where combined); everything else stays. Renumber.
5. **Red team.** One fresh subagent that has not seen the passes' reasoning gets the merged ledger, the landscape, the screenshots and `references/augment/red-team.md`, and attacks the product and the draft: new findings, reworks with their bar, enhancements. Verify each returned item against the evidence; drop what cannot be verified.
6. **Report.** Write the merged report in the format of "By hand" in `references/report-template.md`, with the cap for an app (40).

## Without subagents

Run the same work in sequence, saving between parts so earlier evidence can leave the context:

1. Scope, profile, and the landscape, written to a scratch file.
2. One `review start` per group of screens, in turn, each run through the `distinctiveness` step. After each, note its folder and drop its packets from your working memory; the ledger is on disk.
3. For a second pass, start each group again in a fresh session (or after clearing the context) without opening the first ledger, then compare.
4. Merge the ledgers as in step 4 above, then do the red team yourself last, reading only the merged ledger, the landscape and the screenshots.
