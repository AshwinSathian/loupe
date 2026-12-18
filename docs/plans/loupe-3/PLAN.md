# loupe 3.0: one review engine that any agent and any model can drive

Status: built and released as 3.0.0 on 18 December 2026. What the release did and did not achieve is in `evals/results/2026-12-18.md`.

Goal: a design review whose measured half does not depend on the model at all, and whose judged half arrives in steps small enough for a 20B open-weight model with no vision, while a frontier model loses nothing.

## What the adversarial review found (18 December 2026)

Baseline with an open model (`gpt-oss:20b` through Ollama, 32k context, generic file and shell tools, loupe 2.4.3, `evals/fixtures/sloppy-app`): run 1 never opened SKILL.md and gave up with no findings. Runs 2 and 3, told by name to read the skill, pasted the CLI output and stopped: about 1.5 of 10 planted problems, none judged, and run 3 recommended `overflow-x: hidden`.

1. **Load.** One web-page review asks for about 235k tokens of reading and has the model retype about 9k tokens of runner JavaScript. 25.5k tokens are fixed cost before any evidence.
2. **False passes and false fails in the engine.** 20 reproduced: a page can override `getComputedStyle` and pass; text after item 400 and controls after Tab stop 80 are silently skipped; app content rendered after `load` is missed; contrast reads ancestors, not paint (pseudo-elements, siblings, dark canvas); SVG text, input values and placeholders are missed or misread; a shadow-DOM control in a sticky header is reported as hidden; crashes exit 1, the same code as findings.
3. **Rules the model is asked to police in itself.** Every remaining eval failure (seven-way Basis mapping, question cap, palette that matches a catalogued default, invented guide ids, Blockers on estimates) is a written rule that the same model must check on its own output.
4. **Outdated facts.** 12 of 46 checked claims, mostly Baseline status that changed this autumn; one unsourced threshold pair (16 px / 12 px).
5. **Distribution.** README still tells a new user to install Playwright 1.64.1's Chromium; loupe 2.4.3 needs 1.66.0's. On a clean machine the no-agent quick start fails.

## Decisions

| # | Decision | Rejected, and why |
|---|---|---|
| D1 | One engine in `lib/`, three doors: CLI (`loupe review`), stdio MCP server (`loupe mcp`), and SKILL.md, which drives the CLI or MCP | Per-agent forks of the skill: they drift. MCP prompts and resources: few clients surface them |
| D2 | The engine writes the measured findings. The model adds judged ones and may dispute a measured one with a reason | Asking the model to transcribe measurements: it drops or inflates them |
| D3 | Staged packets. Each step returns its checks (at most about 2,500 tokens), the slice of page evidence they need, and what to send back | One long prompt: instruction-following falls off sharply past about 100 rules, earliest in small models |
| D4 | A finding cites a **check id**. The engine looks up its Basis, source and highest allowed Impact | The seven-way Basis mapping done by the model |
| D5 | Findings are validated when submitted, with an error that says what to change: the element must exist in the evidence, no Blocker without a measurement or confirmed source, no hedged or generic finding | A lint at the end only: a small model cannot repair 20 errors at once |
| D6 | A text outline of the page (headings, landmarks, controls, strings, sizes, colours, boxes, each with a short ref such as `T12`) so a text-only model can judge structure and copy. Checks that need an image go to Unverified when the model has no vision | Screenshots as the only way to see the page |
| D7 | Contrast the DOM model cannot vouch for is settled by pixels: screenshot the text box with and without its text | Reporting it as unmeasurable and passing |
| D8 | Palettes are checked by script: every role, both appearances, every state pair, and distance from catalogued default palettes, in OKLCH | More prose; three runs in three showed it does not work |
| D9 | Baselines change format (ids are sturdier), so this is 3.0.0. A 2.x baseline stops with one line saying how to re-create it | Silently treating every finding as new |
| D10 | No new runtime dependency. axe-core stays a recommendation, not a bundle | Duplicating a better tool |
| D11 | No overall score, no pairwise "which is better" mode | Published agreement on both is too low to act on |

## Contracts

### Files
- `scripts/outline.js`, `scripts/ruler.js`: page functions, same rules as `measure.js` (no globals, revert everything, page strings clipped).
- `lib/pixels.mjs` (PNG decode with `node:zlib`, text-box contrast), `lib/palette.mjs`, `lib/checks.mjs` (parse `references/checks/*.md`), `lib/review.mjs` (state, packets, validation, report), `lib/mcp.mjs`.
- `references/checks/<step>.md`: the checks, readable by an agent that has only the files.

### Check line (one per line, parsed and tested)
```
- `content.error-cause` [all] [max Major] [Research] [text] An error says what happened and what to do next. Breaks: "Something went wrong" with no cause and no retry. Source: references/writing.md "Errors"
```
Fields in order: id (`step.slug`), targets (`all`, `web`, `apple`; comma-separated), highest Impact, Basis (`MUST SHOULD CONSIDER Web Research Taste`), what is needed to see it (`text`, `image`, `flow`, `source`), the rule with its breaking condition, `Source:`.

### Steps, in order
`purpose`, `structure`, `visual`, `interaction`, `content`, `accessibility`, `distinctiveness`, `redteam`.

### Finding (what a model submits)
```json
{ "check": "content.error-cause", "where": "T31", "problem": "…", "fix": "…", "impact": "Major", "evidence": "optional: M4, a file:line, or a quoted string" }
```
`where` is an outline ref, a selector from the evidence, or `path:line` that exists. `kind` is `fix` by default, `enhancement` or `rework` in the last two steps. A finding no check covers uses `"check": "other"`: Basis Taste, at most Major, marked "reviewer judgement".

### Review folder
`review.json` (state and ledger), `evidence.json` (full measurements), `shots/*.png`, `report.md`. Default location is the system temp directory; never the reviewed repo unless `--out` says so.

### CLI
- `loupe review start <url>... [--source <dir>] [--image <png>]... [--target web|apple] [--vision] [--out <dir>]`: measures, then prints the first packet.
- `loupe review step <dir> [--findings <file.json|->] [--skip <reason>]`: validates and records, then prints the next packet, or the errors.
- `loupe review report <dir>`: prints and writes the report.
- `loupe lookup <words>`: the matching reference sections, at most about 1,500 tokens.
- `loupe palette <sketch.json>`: the colour table and the default-palette check.
- `loupe mcp`: the same as tools `review_start`, `review_step`, `review_report`, `lookup`, `check_palette`.
- `loupe <url>...` keeps working as in 2.x.

## Slices

1. **Engine correctness** (`scripts/*.js`, `lib/runner.mjs`, `lib/findings.mjs`, `lib/pixels.mjs`, `bin/loupe.mjs`). Every reproduced defect gets a failing test first. ACT and mutation evals re-run; no ACT case caught in 2.x may be lost.
2. **Seeing without eyes** (`scripts/outline.js`, `scripts/ruler.js`, `lib/palette.mjs`, `web_scan.py`, `tokens.py`).
3. **Protocol** (`lib/checks.mjs`, `lib/review.mjs`, `lib/mcp.mjs`, CLI wiring).
4. **Knowledge** (`references/checks/*`, new expert practices from research, factual corrections, SKILL.md cut to about 7 KB, workflow files cut, web reviews no longer load Apple files).
5. **Proof** (open-model runs, Claude regression runs on the eval cases, README, comparison, release).

## Done when

- A clean machine can follow the README quick start.
- `gpt-oss:20b` at 32k context completes a review of `sloppy-app` and of a page it was not tuned on, with a valid report; recall and wrong findings are recorded next to the 2.4.3 baseline, whatever they are.
- Claude reviews on the same fixtures do not lose recall against the 17 December run, and the two failing cases (C, E1) pass or the reason is written down.
- A web-page review's fixed reading is under 15k tokens.
- ACT: more than 40 of 58 caught, and false alarms no higher than 10 of 125.
- 3.0.0 is on npm, the GitHub release carries the Gemini archive, and loupe-action runs it.
