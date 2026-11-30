# README review: fewer Apple mentions, MWG named, dead links fixed in other repos

Status: approved · Tier: brief · Baseline: 1310c91 · Updated: 2026-11-30
Now: S1 done (two review rounds), S2 done; PR, merge.

## Outcome
README names Apple once for the HIG and once in the non-affiliation line, names Modern Web Guidance (MWG) on the first screen, and survives a hostile review by readers with different goals. No repo the owner controls links the dead domain: loupe-action README and ashwin-portfolio are fixed.
Done when:
- `node --test test/readme.test.mjs` passes, including new asserts: "Apple" at most 3 times, "HIG" and "Modern Web Guidance (MWG)" present (C1)
- `npm test` passes (C2)
- every adversarial-review finding is fixed or answered in the Log (C3)
- loupe-action and ashwin-portfolio contain no `loupe.ashwinsathian.com` and the portfolio loupe page is live and correct (C4)

## Decisions
- "For documentation" means README, `docs/comparison.md`, package, plugin and Gemini descriptions. `SKILL.md`, `references/` and CONTRIBUTING's contributor rules keep "Apple" because the agent follows them and tests quote them. Reason: rewording what the skill obeys risks its behaviour and evals. Decided: owner 2026-11-30
- [one-way] No 2.3.2 release. README changes ship on main only; npm shows 2.3.1's README until the next release. Reason: owner's call. Decided: owner 2026-11-30
- [one-way] Deploy ashwin-portfolio to production (Worker `ashwin-portfolio`, account 5e8cabf1f94e15e681dfe58d4164a8ed) after its PR merges. Reason: the fix does not reach the live site otherwise. Decided: owner 2026-11-30
- Adversarial review by four fresh agents with different goals (first-time user running the commands, claims auditor, prose editor, sceptical competitor), not one generic reviewer. Reason: one reviewer shares one blind spot.

## Out of scope
- Editing SKILL.md or references/ for Apple mentions.
- A new release.
- Rewriting the portfolio's other projects.

## Questions
- None.

## Assumptions
- loupe-action's tagged releases keep the dead link; only its default-branch README changes.
- The portfolio's loupe page keeps its structure; only dead link, screenshot, release fact and the stale tagline change.

## Slices

### S1: README review and rewrite [done]
Goal: Apple/MWG wording changed, four reviews run, findings fixed, tests guard the wording.
Touch: `README.md`, `docs/comparison.md`, `package.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `gemini-extension.json`, `test/readme.test.mjs`, `docs/media/loupe-demo-light.png (new)`
Checks: C1, C2, C3
- Risk: rewording a rule name breaks a test that quotes it. Detect: `npm test`. Fallback: restore the quoted string.

### S2: Dead links in loupe-action and ashwin-portfolio [done]
Goal: both repos clean, portfolio deployed.
Touch: `docs/plans/readme-review/PLAN.md`
Checks: C4
- Risk: portfolio build or its crawler tests fail on the removed link or new image. Detect: `npm test` in the portfolio. Fallback: keep the old image until a new one passes.

## Log
- 2026-11-30: Plan started at 1310c91. Owner answered: portfolio PR+merge+deploy, no 2.3.2, user docs only for Apple.
- 2026-11-30: loupe-action PR #3 and ashwin-portfolio PR #34 merged; portfolio deployed (Worker version 84afbbae-577e-4028-a344-2758100fe2aa); live page 200, no old domain, new image. README: four-lens review (31 findings) then a round-2 review (5 more); all fixed or answered in reviews.md. Apple appears twice in README.md.
