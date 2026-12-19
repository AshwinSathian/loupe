# How loupe compares

Checked 17 November 2026; Impeccable's command and agent counts and star count re-checked 30 November 2026; unslop added 19 December 2026 (commit 7b01aa9). What this page says about other tools comes from their own READMEs and documentation, linked at the end, and the star counts are from that day. If something here is out of date, [open an issue](https://github.com/AshwinSathian/loupe/issues/new/choose).

loupe is two things: a design review for coding agents, as a skill or an MCP server (full reviews have been run in Claude Code, and over MCP with the open-weight `gpt-oss:20b`; installs for Codex and Gemini CLI were checked by running those tools, Cursor's against its documentation), and `loupe-review`, a CLI that runs the skill's browser measurements without a model. It doesn't replace the tools below. Most of them do the job they were built for better than loupe would.

## Pick something else when

- **You want only axe-core's rules, inside tests you already have.** Use [axe-core](https://github.com/dequelabs/axe-core) (through `@axe-core/playwright`) or [Pa11y](https://github.com/pa11y/pa11y). axe-core's rule list has a hundred or so rules, about 65 of them mapped to WCAG A and AA criteria, and years of production use; its README says it "returns zero false positives (bugs notwithstanding)". loupe's own engine covers 12 ACT rules. On the W3C's own ACT test cases for those rules it caught 57 of 62 failing cases and raised 7 false alarms in 126 passing ones. From 3.1, `loupe-review --axe` also runs the axe-core in your project and merges its violations with loupe's, so one run and one baseline hold both; loupe does not bundle axe-core, and its false alarms remain its own.
- **You want one score for accessibility, performance and SEO in the same run.** Use [Lighthouse](https://github.com/GoogleChrome/lighthouse). Its accessibility score is weighted from axe-core's audits.
- **You want your agent steered while it builds.** Use [Impeccable](https://github.com/pbakaus/impeccable): 24 commands such as `polish`, `bolder` and `critique`, a live browser mode, a Chrome extension, support for 20 agents, and 62 deterministic rules that need no model. Its README says rules for low contrast and tiny text run on a rendered page when you scan a URL.
- **You want your agent steered toward native platform features while it writes code.** Use Chrome's [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) skill: it searches and retrieves guides at the start of a task, and its `legacy-scan` command finds legacy patterns in a repo. loupe folds the same guides into its reviews (from 2.3.0), so a review flags what the guides replace and names the guide, but it does not run that skill's CLI or retrieve guides while you build.
- **You want the agent to restyle the screen, not review it.** Use [unslop](https://github.com/heydamir/unslop): it finds a direction from the product, then fixes spacing, colour, icons, copy, type, layout and motion in that order, and can generate a hero image. It measures nothing in a browser, and its starter tokens fail WCAG AA in places: muted text on raised surfaces at 3.92 to 4.33:1, its green `#16a34a` on white at 3.30:1 and its red `#e5484d` on the dark raised surfaces at 3.95 to 4.26:1. loupe counts an untouched copy of its ramps as a template tell.
- **You're building a new page and want guidance.** Use Anthropic's [frontend-design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design). It builds; it measures nothing.
- **You want a quick source-level lint with `file:line` output.** Use Vercel's [web-design-guidelines skill](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines), which checks code against a fixed web checklist. It fetches its rules from the network on each run and doesn't open a browser.

## Pick loupe when

- **Keyboard use matters.** loupe presses Tab through the page and reports focusable controls with no accessible name, keyboard traps outside dialogs, and focus hidden under a fixed bar. I found no equivalent in the other tools' documentation: Impeccable's README doesn't mention a keyboard walk, and axe-core's rule list has no keyboard-trap rule. That is absence from documentation, not proof that they can't.
- **Layout under stress matters.** It applies a 320 px window, WCAG text spacing, 200% text, text 40% longer and right-to-left, keeps only what each one broke, and undoes each one.
- **You ship for iOS, iPadOS or macOS.** Each rule it cites shows how strongly the HIG states it (MUST, SHOULD or CONSIDER, copied from the guidelines' wording), and a source scan covers SwiftUI, UIKit and React Native. Impeccable also covers native iOS, from the HIG; its README doesn't say it tags rule strength.
- **You want each finding's basis stated.** A finding says what it rests on: a WCAG criterion, a platform guideline's own strength, a research source, or taste. The governing source depends on the target, so a web app is judged by WCAG, web platform guidance and research, not by another platform's rules.
- **Color is in question.** Palettes are checked in perceptual color spaces, in each state and appearance the review can drive, for color-vision deficiency and for what the colors mean, with common design folklore (color-wheel harmony schemes, "red buttons convert") left out.
- **You want a review, not a list.** Findings carry an Impact (Blocker, Major, Minor, Polish) that needs evidence, a table says which checks were measured and which were judged, and "no rework warranted" is a normal answer.
- **You want to know what happens after a click.** On a local page a review activates each kind of control and submits each form in a second browser with writes blocked, and records what appeared, for how long, whether it was announced, where focus went, and whether a dialog took focus and closes with Escape. I found no equivalent in the other tools' documentation.
- **You want a check while the agent builds, without a second tool.** `loupe brief <what you are building>` lists the checks it must pass, and `loupe scan <dir>` checks source without a browser. Impeccable's commands steer more closely.
- **You want CI baselines.** `loupe-review --baseline` reports new, fixed and still-present findings with ids that don't change when an element moves.

## Side by side

| Tool | What it is | Where it checks | Needs a model | Real Tab walk | Judges design | Platforms | Licence | Stars |
|---|---|---|---|---|---|---|---|---|
| loupe | Skill, MCP server and CLI | A real browser; native source scan | Review: yes. Measuring: no | Yes | Yes (skill) | Web, iOS, iPadOS, macOS | MIT | 0 |
| Impeccable | Skill, CLI, Chrome extension | Source files; a rendered page for some rules | Not for its 62 rules | Not in its docs | Yes (`critique`, `audit`) | Web; native from HIG and Material references | Apache-2.0 | 119k |
| unslop | Skill | Source files and screenshots | Yes | No | Restyles (fixes in a fixed order) | Web | CC BY 4.0 | 32k |
| frontend-design | Skill | Nothing | Yes | No | Build guidance | Web | Apache-2.0 | 197k (whole repo) |
| web-design-guidelines | Skill | Reads your source | Yes | No | Checklist | Web | Not stated on the repo | 34k (whole repo) |
| axe-core | Library | A real DOM, in your test | No | Not in its docs | No | Web | MPL-2.0 | 7.8k |
| Lighthouse | CLI | Chrome | No | Not in its docs | No | Web | Apache-2.0 | 31k |
| Pa11y | CLI | Headless Chrome | No | Not in its docs | No | Web | LGPL-3.0 | 4.6k |

## What loupe doesn't do

- It gives no score, and checks no performance or SEO.
- Its engine has far fewer rules than axe-core. It is not a WCAG audit, and automated checks find part of what a manual audit finds: in Deque's own (vendor-measured) study, automated tests found 57% of issues by count.
- Reviews are written by a model, so they vary from run to run. Only the measuring (`loupe-review <url>`) is deterministic.
- In loupe's blind test, judges preferred its reviews in 6 of 9 pairs, but it did not find more defects than the same models without it, and only Claude models were tested.
- Measuring a web app needs the agent to have a shell or MCP, since loupe starts its own browser. Without either, measured checks are listed as unverified.
- State driving is on by default only for `localhost` addresses, works within a time cap, and cannot reach a state that needs real data or several steps.
- Native apps get a source scan and simulator screenshots, not live measurement.
- It is new. It had no stars when this was written, against thousands for every tool above.

## Using them together

- axe-core in your unit and end-to-end tests for broad WCAG coverage, `loupe-review` in CI for the keyboard walk and stress modes, and Lighthouse for a performance budget.
- Impeccable while you build, loupe before you ship. Both flag AI-template patterns, so expect some duplicate findings.

## Sources

All checked 17 November 2026.

- [loupe's evals](https://github.com/AshwinSathian/loupe#how-it-was-tested) for every loupe number on this page.
- [Impeccable README](https://github.com/pbakaus/impeccable#readme): commands, the 62 rules, rendered-page rules, 20 agents, native support.
- [anthropics/skills, frontend-design](https://github.com/anthropics/skills/tree/main/skills/frontend-design).
- [axe-core README](https://github.com/dequelabs/axe-core#readme) and its [rule descriptions](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md); [Deque's coverage report](https://www.deque.com/automated-accessibility-coverage-report/) (vendor-measured).
- [Lighthouse accessibility scoring](https://developer.chrome.com/docs/lighthouse/accessibility/scoring) and [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci).
- [Pa11y](https://github.com/pa11y/pa11y).
- [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) (README and `skills/modern-web-guidance/SKILL.md`, skill version 2026_11_16-268fb9ea).
- [Vercel web-design-guidelines](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines).
- [unslop](https://github.com/heydamir/unslop) at commit 7b01aa9, checked 19 December 2026: README, `skills/unslop/SKILL.md` and `references/tokens.md`. The token ratios were computed by loupe's `scripts/contrast.py` from the values in that file.
