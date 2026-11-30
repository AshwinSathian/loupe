# Remove the website; README becomes loupe's home and primary docs

Status: shipped · Tier: full · Baseline: c5e13df · Updated: 2026-11-30
Now: shipped.

## Outcome
The repo has no website: no `site/`, no reference to loupe.ashwinsathian.com, and the Cloudflare Worker `loupe-site` and its custom domain are gone. README.md is the one place a reader needs: what loupe is, proof, install for four agents, method, tests with real numbers, FAQ, comparison, privacy, CLI and Action.
Done when:
- `node --test test/no-site.test.mjs` passes: no tracked file mentions the domain, `loupe-site` or `site/` (C1)
- `npm test` and `jig verify` pass (C2, C3, C9, C10)
- README cold-read by three fresh agents, each answering six questions (what is it, who for, how to install for my agent, what happens in the first run, what will it not do, how do I know it works) with no misses against the answer key in `cold-read.md`: three lines `misses: 0` (C5)
- `curl -sI https://loupe.ashwinsathian.com` fails and the zone's other 18 bindings are unchanged (C7)
- offline: every README link and image maps to an existing file, every quoted number matches its source file (C4, in `npm test`); live: `node tools/check-readme-links.mjs` fetches every URL after merge (C12)

## Decisions
- [one-way] Delete Worker `loupe-site` (tag 350270d3ebe34105a77497938a1dd8d7) and its custom-domain binding 7da58f241f2ddd08c508475f81c9150ba716789f, after the PR merges. Reason: owner said "completely". Rollback: tag `site-final` redeploys. Decided: owner 2026-11-30
- [one-way] No redirect from the old domain. Reason: owner said "completely". Already-published npm 2.0.x-2.3.0 pages, GitHub releases and the loupe-action README keep a dead link. Decided: owner 2026-11-30
- [one-way] Cut 2.3.1, docs-only, so npm and plugin metadata point at the repo. Reason: the npm page is the first place a reader meets the dead link. Decided: owner 2026-11-30
- Port the bookmarklet as `tools/make-bookmarklet.mjs` + `tools/bookmarklet/panel.js`; the script builds the `javascript:` URL from `scripts/measure.js`, as the site did. Drop llms.txt, contrast checker, specimen, cases pages, OG images, fonts. Reason: the bookmarklet is the only feature with a user; the rest duplicates README or the repo. Decided: owner 2026-11-30
- Remove the "Site builds" required check in the same step as the CI change: edit ruleset 25868418 to drop it before pushing the PR, re-add nothing. Reason: a required check that no job emits blocks every merge.
- Guard test `test/no-site.test.mjs` scans `git ls-files`. Reason: one rule keeps it from returning. Two exemptions: the test file (it holds the banned patterns) and `docs/plans/readme-home/` (this plan must name what it removed). History in CHANGELOG and shipped plans is rewritten to "the former website (tag `site-final`)", not exempted.
- README uses `<details>` for depth and links SKILL.md and `references/` by absolute URL instead of copying the rules into `docs/`. Reason: duplication drifts.
- Every README link and image uses an absolute `https://github.com/AshwinSathian/loupe/blob/main/...` or `raw.githubusercontent.com` URL where a reader must reach it. Reason: npm and Gemini render README outside the repo (verified in research.md).
- Numbers in README come from files; `test/readme.test.mjs` asserts each quoted eval number against `evals/` results. Reason: honest by construction.

- [one-way] Order: S4 release before S5 teardown. Reason: the npm page and the repo homepage field keep a dead link otherwise. Account for every Cloudflare call: `5e8cabf1f94e15e681dfe58d4164a8ed` only. Decided: agent per owner's order (delete after merge)

## Out of scope
- Redirect, parked page, or a new site. Owner said completely.
- Touching the loupe-action repo (published README keeps the dead link; listed in the report).
- Any other Worker, record, or the ashwinsathian.com zone; the chattermeter account.
- Changing loupe's behaviour or evals.

## Questions
- None.

## Assumptions
- FAQ and method prose were hard-coded in the site (`site-final:site/src/lib/faqs.ts`, `.../pages/method.astro`); README ports them from the tag. The testing page and rules were read from repo files, so README links those.
- Social preview image can only be set in the GitHub UI (no API); I generate the 1280x640 PNG and tell the owner to upload it.
- Gemini CLI re-verification for 2.3.1 is not needed (docs-only); existing 2.3.0 run stands.

## Slices

### S1: Remove the site, keep the bookmarklet, guard against return [done]
Goal: repo has no site (`site/` and `.gitattributes` deleted); CI, dependabot, ignore files, metadata and history are clean; bookmarklet works from the repo; the ruleset no longer requires "Site builds".
Touch: `README.md` (link scrub only), `.github/workflows/ci.yml`, `.github/dependabot.yml`, `.gitignore`, `package.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/comparison.md`, `docs/plans/**` (history lines), `test/modern-web.test.mjs`, `tools/make-bookmarklet.mjs (new)`, `tools/bookmarklet/panel.js (new)`, `test/no-site.test.mjs (new)`, `test/bookmarklet.test.mjs (new)`
Checks: C1, C2, C6, C15
- Risk: ruleset edit blocks the PR if done in the wrong order. Detect: `gh api` shows required contexts. Fallback: owner bypass actor exists (repo admin).
- Risk: modern-web test loses its method.astro assertion. Detect: test diff. Fallback: README already asserted in the same test; keep that.

### S2: README rewrite [done]
Goal: README is the home page and primary doc and passes the 12-point rubric in `docs/plans/readme-home/research.md` (section 5); proof on first screen; install for four agents; progressive disclosure; absolute URLs; images with alt text and a 100 KB budget (the one image is a dark terminal capture, fine in both themes).
Touch: `README.md`, `docs/media/*` (new/optimised), `tools/make-demo.mjs` (only if the demo needs regenerating), `test/readme.test.mjs (new)`, `tools/check-readme-links.mjs (new)`, `docs/plans/readme-home/cold-read.md (new)`
Checks: C4, C5, C9
- Risk: a number in the README drifts from evals. Detect: `test/readme.test.mjs`. Fallback: remove the number.
- Risk: npm strips `<details>`/`<picture>`. Detect: render check in research.md and `npm pack --dry-run`. Fallback: plain headings.

### S3: Review, PR, merge [done]
Goal: jig:jig-reviewer diff review clean, PR merged with Test and CodeQL green.
Touch: `README.md`
Checks: C3
- Risk: CI green only after ruleset edit. Detect: PR status. Fallback: see S1.

### S4: Release 2.3.1 and repo settings [done]
Goal: npm 2.3.1 with provenance, v2.3.1 and v2 tags, GitHub release, repo homepage field cleared, description and topics updated, memory file updated.
Touch: `package.json`, `npm-shrinkwrap.json`, `.claude-plugin/*.json`, `gemini-extension.json`, `CHANGELOG.md`
Checks: C8, C10, C12
- Risk: version test disagrees across files. Detect: `npm test`. Fallback: fix the file named.

### S5: Cloudflare teardown [done]
Goal: only after PR #N is MERGED and 2.3.1 is out: Worker and binding deleted in account 5e8cabf1f94e15e681dfe58d4164a8ed (never bb100a1b…); DNS gone; the other 18 bindings identical to `cf-domains-before.json` (saved in this folder).
Touch: `docs/plans/readme-home/PLAN.md`
Checks: C13, C7, C11, C14
- Risk: delete removes a wrong binding. Detect: before/after diff of `workers/domains` list (19 bindings before, 18 after, the 18 identical). Fallback: redeploy from `site-final` only for loupe; others were never touched.

## Log
- 2026-11-30: Plan started at c5e13df.
- 2026-11-30: `site-final` tag pushed (f6890ba) before any deletion. Owner approved: delete after merge, port bookmarklet, cut 2.3.1.
- 2026-11-30: jig-reviewer plan review found 10 issues, all taken: exemptions named, README link scrub into S1, FAQ/method source corrected, C5 needs 3 clean lines, offline vs live link checks split, teardown gated on merge + before/after diff, S4/S5 swapped, ruleset check added.
- 2026-11-30: S1 and S2 built. Cold read: 3 agents, misses 0. jig-reviewer diff review found 9 (4 important): history path rewritten as prose and `former-site` banned, guard swallow fixed, lead-sentence test now checks counts, C5 backed by recorded answers, C7/C11 positive, before-list saved, `[!NOTE]` and static provenance badge dropped, CLI options and two repo-tree lines restored. Social preview image at docs/media/social-preview.png (owner uploads it: no API).
- 2026-11-30: PR #22 merged, 2.3.1 released (PR #25, npm with attestation, loupe.tar.gz attached). Deleted in account 5e8cabf1…: custom-domain binding 7da58f241f2ddd08c508475f81c9150ba716789f, then Worker loupe-site (350270d3ebe34105a77497938a1dd8d7). The 18 other bindings match cf-domains-before.json (cf-domains-after.json). dig on the zone's own nameserver returns nothing; https fails.
