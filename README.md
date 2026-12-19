# loupe

[![CI](https://github.com/AshwinSathian/loupe/actions/workflows/ci.yml/badge.svg)](https://github.com/AshwinSathian/loupe/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/loupe-review?label=npm%20loupe-review)](https://www.npmjs.com/package/loupe-review) [![License: MIT](https://img.shields.io/github/license/AshwinSathian/loupe)](https://github.com/AshwinSathian/loupe/blob/main/LICENSE)

**Design review for coding agents that measures before it judges.** loupe measures what it can in the running app (contrast after compositing, a real Tab walk, reflow, text spacing, longer and right-to-left text), then judges the rest against the source that governs each target, and every finding says what it rests on. WCAG is the floor everywhere. On iOS, iPadOS and macOS, Apple's Human Interface Guidelines (HIG) govern platform conventions. On the web, Modern Web Guidance (MWG), Chrome's guides to the native features that replace legacy patterns such as dialog libraries and tooltip scripts, and web conventions do; no HIG rule outranks them there. UX research, craft, typography, motion and color science add evidence on both. It also flags template-made and AI-made screens, and proposes fixes that keep your product's look its own.

For developers who ask a coding agent to review UI and want findings that carry measurements. loupe runs the review as eight short steps and checks each answer, so it works from any agent that has a shell or MCP, and with models that cannot see images. It works on iOS, iPadOS, macOS, iPhone Duo and the web (SwiftUI, UIKit, React, Next.js, React Native, Expo, Angular, Vue, plain HTML).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/AshwinSathian/loupe/main/docs/media/loupe-demo.png">
  <img src="https://raw.githubusercontent.com/AshwinSathian/loupe/main/docs/media/loupe-demo-light.png" width="760" alt="Terminal running loupe-review on a settings page: it reports 2 failures, a keyboard trap (WCAG 2.1.2) and a button with no accessible name (4.1.2), then 9 warnings, exit code 1.">
</picture>

*Real output of `loupe-review` on [a fixture page](https://github.com/AshwinSathian/loupe/blob/main/evals/fixtures/keyboard-app/index.html), redrawn as a terminal by [tools/make-demo.mjs](https://github.com/AshwinSathian/loupe/blob/main/tools/make-demo.mjs). The URL is an example, and the 9 warnings are summarised.*

> **Limits:** it gives no score, its own engine checks far fewer rules than axe-core (`--axe` adds axe-core's from your project), and its model-written reviews vary between runs: five runs on one page agreed on about half their findings. It clicks controls and submits forms only on a local address unless told to. In its blind test it did not find more defects than the same models without it; three Claude judges preferred its reviews in 6 of 9 pairs ([how it was tested](#how-it-was-tested)).

Four ways in: the **skill** for a judged review inside your agent, the **MCP server** (`loupe mcp`) for the same review in agents without skills, the **CLI** (`loupe-review`) to fail CI on measured problems, the **bookmarklet** for a quick look at any open page. For a wide WCAG gate across many pages, add `--sitemap` and `--axe`, which runs [axe-core](https://github.com/dequelabs/axe-core) from your project ([comparison](#pick-something-else-when)).

## Quick start

Pick your agent, run the install, then ask from the repo you want reviewed: *"review the checkout flow at localhost:3000"*.

| Agent | Install | Checked |
|---|---|---|
| Claude Code | `npx skills add AshwinSathian/loupe` | Full review run |
| Codex CLI | `npx skills add AshwinSathian/loupe -g -a codex` | Skill listed by Codex 0.169.0 |
| Gemini CLI | `gemini extensions install https://github.com/AshwinSathian/loupe` | Installed and listed by Gemini CLI 0.74.1 |
| Cursor | `npx skills add AshwinSathian/loupe -g -a cursor` | Not run in Cursor; matched against its documentation |
| Any agent with MCP | Add the server below | One full review in Claude Code 2.1.330; `gpt-oss:20b` finished 6 of 6 through a test harness. No other MCP client was run |
| Any agent with a shell | `npx -y loupe-review@3 review start <url>` and follow what it prints | Same steps as the MCP server |

`npx skills` asks questions as it goes; add `-y` to accept the defaults. Without `-g` it installs into the current project, with `-g` for every project.

The MCP server needs no API key and talks to no model itself. Most agents take this entry in their MCP settings:

```json
{ "mcpServers": { "loupe": { "command": "npx", "args": ["-y", "loupe-review@3", "mcp"] } } }
```

The server reads source folders and sign-in files only inside the folder it was started in (screenshots may also be in the system temp directory). If your agent starts servers somewhere else, add `"cwd": "/path/to/your/project"` to the entry.

Measuring needs a browser once: `npx -y playwright@1.66.0 install chromium`. Node 20 or later, and Python 3.9 or later for the source scans. An agent with neither a shell nor MCP can still review source and screenshots; the measured checks are then listed as unverified.

Without an agent, the measuring runs alone (about a minute to first result, most of it a 100 MB browser download): `npx -y playwright@1.66.0 install chromium && npx -y loupe-review@3 http://localhost:3000/ --md report.md`. Exit code 1 means findings ([CLI](#the-cli-and-github-action)).

The first skill run drafts a `.loupe.md` profile (purpose, audience, platforms, brand) from your docs and asks about gaps in one batch. It writes the file after you confirm. The skill tells the agent to edit nothing else until you pick findings by number.

<details>
<summary>Other install routes, and what was checked per agent</summary>

Inside Claude Code: `/plugin marketplace add AshwinSathian/loupe`, then `/plugin install loupe@loupe` (the skill is then `loupe:loupe`). To try without installing: `claude --plugin-dir /path/to/loupe`. To follow `main`: clone the repo and `ln -s "$(pwd)/loupe" ~/.claude/skills/loupe`.

| Agent | Installed to | What was checked |
|---|---|---|
| Codex CLI | `~/.agents/skills/loupe` (shared with Cursor) | `codex debug prompt-input` (what the model is given) lists loupe from `~/.agents/skills` and a repo's `.agents/skills`. Pick it with `$` or `/skills`. |
| Gemini CLI | `~/.gemini/extensions/loupe/` | The extension archive built in CI and attached to each release installs and `gemini skills list` shows it. `gemini skills install https://github.com/AshwinSathian/loupe.git` and `npx skills add AshwinSathian/loupe -g -a gemini-cli` also work. Gemini installs the latest *release*, so a fix on `main` arrives at the next one. |
| Cursor | `~/.agents/skills/loupe` | [Cursor's skills documentation](https://cursor.com/docs/skills): it reads `~/.agents/skills/`, and the skill's `name` matches its folder. Type `/` in Agent chat and search for loupe. |

Not checked: a full review in Codex, Gemini CLI or Cursor. Installation and discovery were. Full reviews have been run in Claude Code (the skill, and once over MCP), and over MCP with an open-weight model ([results](#how-it-was-tested)). `SKILL.md` uses `${CLAUDE_SKILL_DIR}` for its own folder and falls back to the folder it was loaded from. Aider reads neither skills nor MCP: run `loupe review start <url>` in a shell and paste its steps.

To add the MCP server from a command line:

```bash
claude mcp add loupe -- npx -y loupe-review@3 mcp
codex mcp add loupe -- npx -y loupe-review@3 mcp
gemini mcp add -s user loupe npx -y loupe-review@3 mcp
```

The Claude Code review above used the JSON entry. The `gemini` line was run in Gemini CLI 0.74.1, which then listed the server as connected. The other two follow each CLI's documentation and were not run.

For Cursor, put the JSON entry above in `.cursor/mcp.json` ([Cursor's MCP documentation](https://cursor.com/docs/mcp)). On a local address loupe clicks controls and submits forms itself ([what it drives](#what-it-measures)). For flows behind several steps, give the agent a Playwright MCP server as well.

</details>

## Contents

[What a review looks like](#what-a-review-looks-like) · [Why loupe](#why-loupe) · [Using it](#using-it) · [What it measures](#what-it-measures) · [CLI and Action](#the-cli-and-github-action) · [Bookmarklet](#measure-from-a-bookmark) · [How it was tested](#how-it-was-tested) · [FAQ](#faq) · [Privacy](#privacy-and-side-effects) · [Supply chain](#supply-chain) · [Contributing](#contributing)

## What a review looks like

A report is a table of findings. Each has an **Impact**: Blocker, Major, Minor or Polish. A Blocker needs evidence: a measured or source-confirmed WCAG A/AA failure; a HIG MUST on a native app whose breach stops the task, blocks an accessibility need or risks App Review rejection; data loss; deceptive design; or a task that can't be finished in a release build. **Basis** says what the finding rests on: MUST, SHOULD or CONSIDER copied from the platform guideline's own wording (the HIG on iOS, iPadOS and macOS), Web for a WCAG-backed rule, Research for research, craft, color science or web platform guidance, House for a rule the team wrote down (a brand book or spec line, cited as path:line), or Taste.

Three rows from a real report, shortened (full rows also cite the source behind each rule): Claude Opus with loupe, reviewing a tool-library page written for the [held-out blind round](https://github.com/AshwinSathian/loupe/tree/main/evals/heldout) ([the whole report](https://github.com/AshwinSathian/loupe/blob/main/evals/heldout/runs/opus/web-sloppy/skill.md)).

| # | Finding | Where | Impact | Basis | Fix |
|---|---|---|---|---|---|
| 3 | Card meta text (category · note) is #a9b0ab on #fff at 2.21:1, 14 px, on all 6 cards. That includes "Back 14 Nov", the only explanation of why a tool can't be reserved. This fails WCAG 1.4.3 (needs 4.5:1). | Browse tools, every card `.meta`, index.html:33 | Blocker | Web | Use `--muted` #5f6b64 (5.56:1 on #fff, measured) and drop `--faint` for text. |
| 5 | Changing **Loan length** rebuilds the whole dialog (`renderDlg()` on change). The chosen pickup date is cleared (measured: `2026-11-05` became `""`) and focus drops to `<body>`. Submit then fails with "Please fill out this field." | Reserve dialog, index.html:117 | Major | SHOULD | Don't re-render on change. Read both fields on submit, or store `date` from the input's `change` event and keep focus on the select. |
| 6 | **Cancel** deletes a reservation on one click, with no confirm and no undo. The toast says "Done" for 3 s and focus falls to `<body>` (measured). | My reservations, Cancel button, index.html:106–108 | Major | SHOULD | Remove the row, then show a toast with an Undo button for at least 6 s: "Socket set reservation cancelled. Undo". |

Every finding names the element and where it is, and carries a measurement or a source line. After the findings come the category landscape (3 to 6 peers, with sources), a distinctiveness verdict, a measured verdict for each typeface, up to three reworks when the evidence clears a stated bar, up to 8 enhancements, a coverage table saying how each check family was checked (measured, from source, by eye, or not at all), and what it couldn't verify.

## Why loupe

Agents find the defects in a UI. Their reviews go wrong elsewhere: contrast estimated from hex values, severities inflated, a well-built app handed a list of "critical" problems. In loupe's blind round, reviews written without loupe found nearly every planted defect too.

- It **measures** contrast after compositing every translucent layer, presses Tab through the page, and stresses it with a 320 px window, wider text spacing, 200% text, longer text and right-to-left.
- It **grades its evidence**: each finding names its basis (a WCAG criterion, a platform guideline's own MUST, SHOULD or CONSIDER, a research source, or taste), and a Blocker needs a measurement or a confirmed source.
- It **judges color with color science**: palettes built and checked in perceptual spaces, contrast checked in each state and appearance it can drive, color-vision deficiency, meaning and data-visualization color, with design folklore kept out.
- It **rates less severely on good work**: on the well-built control, reviews with loupe reported no Blockers, while the same models without it put 10 findings in their top tier. Judges still preferred the review without loupe in 2 of the 3 control pairs.
- It **flags legacy web code** the platform now replaces (a dialog library, a tooltip script, `100vh` heights), naming the MWG guide that holds the native replacement and the fallback to keep.

### Pick something else when

[The full comparison](https://github.com/AshwinSathian/loupe/blob/main/docs/comparison.md) has the sources (checked 17 November 2026; Impeccable's counts re-checked 30 November).

| You want | Use |
|---|---|
| One score for accessibility, performance and SEO | [Lighthouse](https://github.com/GoogleChrome/lighthouse). loupe gives no score and measures neither performance nor SEO |
| Only axe-core's rules, inside the tests you already have | [axe-core](https://github.com/dequelabs/axe-core) itself or [Pa11y](https://github.com/pa11y/pa11y): years of use, and no second tool to run. loupe's own engine covers 12 ACT rules |
| Your agent steered by commands while it builds (`polish`, `bolder`), with a live browser mode | [Impeccable](https://github.com/pbakaus/impeccable): 24 commands, 20 agents |
| Guides fetched for the agent at the start of every coding task | [MWG](https://github.com/GoogleChrome/modern-web-guidance) itself. loupe reads the same guides when it reviews, scans or briefs, and does not run MWG's CLI |

And where loupe is now a fair choice for a job the table used to send elsewhere:

| You want | With loupe |
|---|---|
| A WCAG gate across many pages | `loupe-review --sitemap <url> --axe`: loupe's keyboard walk, stress modes and contrast, plus axe-core's rules from your own `node_modules`, in one baseline. Duplicates of the same element and criterion are merged. `--sarif` puts the result in GitHub code scanning |
| A check while the agent builds | `loupe brief modal dialog` prints the checks that thing must pass before it is written. `loupe scan src/` checks source in about a second, with no browser, for an edit loop or a pre-commit hook |
| Legacy web patterns caught in source | `loupe scan` runs the 51 source rules alone, each naming the MWG guide with the native replacement, and exits 1 on a Major one |
| Keyboard use and layout under stress, what happens after a click, a stated basis for every finding, evidence for every Blocker, a CI baseline | A review, or `loupe-review` in CI |

They still stack. Impeccable and MWG steer more closely than a checklist does, and overlap with loupe's template and legacy-pattern findings, so expect some duplicates.

## Using it

Ask from the repo you want reviewed:

- "Review the checkout flow at http://localhost:3000/cart through to the confirmation page."
- "Do a design review of SettingsView.swift and the screens it pushes."
- "Audit our design system: tokens in src/styles/tokens.json and the components in src/ui."
- "Whole-app review of this Expo app. A simulator is running it."
- "Does this landing page look AI-made?" (with a screenshot)

`loupe review start` measures the page and records what it measured. The model then works through eight steps: purpose, structure, visual, interaction, content, accessibility, distinctiveness and red team. Each step hands it that step's checks with the evidence for them, including a text outline of the page for models that cannot see. loupe checks every finding as it comes in. The finding must cite a check, point at something on the page and name a specific change, and loupe sets the highest Impact it may carry. A refused finding comes back with what to fix. `loupe review report` writes the result. Large apps can be split across subagents. The skill tells the agent to edit nothing until you pick findings by number; then it fixes those and measures again. [`.loupe.md` keys](https://github.com/AshwinSathian/loupe/blob/main/references/profile-template.md) are documented in the profile template.

<details>
<summary>The review commands, the findings format and the MCP tools</summary>

An agent runs these for you. They are listed so you can see what it does, or drive a review by hand.

```bash
loupe review start http://localhost:3000/cart --source . --out ./review   # measures, then prints step 1 of 8
loupe review step ./review --findings step1.json                          # checks the findings, prints the next step
loupe review report ./review                                              # writes ./review/report.md
```

| `review start` option | Does |
|---|---|
| `<url>...` | Pages to open and measure. Give urls, `--source`, `--image`, or any mix |
| `--source <dir>` | Scan a project folder: `web_scan.py`, and `swift_scan.py` when it holds Swift (needs Python). Findings can then cite `path:line` |
| `--image <png>` | A screenshot to review when there is no running page; repeat for more |
| `--target web\|apple` | Which rules apply. Default `web`; `apple` when the source holds Swift and no url is given |
| `--vision` | The model can open image files. Without it, checks that need an image are listed as unverified |
| `--compact`, `--full` | Step size. Full (the CLI default) gives every check's whole rule and all the evidence. Compact (the MCP default) fits a 32,000-token context window; use it under about 100,000 |
| `--out <dir>` | The review folder. Default: a new folder in the system temp directory |
| `--states`, `--no-states` | Drive the page: activate each kind of control and submit each form, empty and filled, in a separate browser, and record what appears. On by default for `localhost` addresses, off elsewhere and for signed-in sessions. Requests that would write are blocked ([Privacy](#privacy-and-side-effects)) |
| `--storage-state`, `--wait-for`, `--timeout`, `--allow-file` | As in [CLI options](#the-cli-and-github-action) |

`review step <dir>` takes `--findings <file.json>` (`-` reads stdin), or `--skip <reason>` to skip the step, which the report then lists as unverified. With neither, it prints the current step again. The file is a list of findings, `[]` when nothing is wrong:

```json
[{ "check": "content.error-cause", "where": "B7", "problem": "The toast says \"Done\" after a reservation is cancelled.",
   "fix": "Say what happened: \"Socket set reservation cancelled. Undo\".", "impact": "Major" }]
```

`check` is an id from the step (or `other`), and `where` is a ref from the step's outline such as `B7`, a selector, a `path:line`, or the element's exact text. Optional keys: `lead` confirms a hint the engine raised (`L2`), and `evidence` carries a measurement or a quoted string. The last step also takes a verdict, reworks, enhancements, a landscape and up to three directions; its packet lists the keys. Exit code `1` means a finding was refused, and the output says what to change.

A Blocker needs a measurement on that element, a `path:line` in the `--source` folder, or 8 or more characters quoted from the page HTML, which loupe saves in the review folder's `html/`.

The MCP server has eight tools: `review_start`, `review_step` and `review_report` for the three calls above, `page_source` and `view_image` to read the page's scripts and screenshots, and `lookup`, `brief` and `check_palette`. A client loupe knows to have a large context (Claude Code, Cursor, Codex, Gemini CLI and a few more, matched by the name the client sends) gets full steps; any other gets compact ones. Option names use underscores (`storage_state`, `wait_for`), `detail` is `compact` or `full`, and `review` is the folder `review_start` returned, or `"latest"`.

After the steps: `loupe review report <dir> --sarif out.sarif` also writes the findings as SARIF. `loupe review source <dir> --find toast` prints the page's saved HTML and scripts around a word, which is how a reviewer sees what a control does. Once you have fixed things, `loupe review verify <dir>` measures the same pages again and lists each measured finding as fixed, still present or new; judged findings are listed to check by eye.

In an answer, `"clear"` lists the checks judged and passing, so the report can tell a check that passed from one nobody looked at, and `"saw_images": true` says the screenshots were opened, which turns that step's image checks on.

Three commands work on their own: `loupe brief signup form` prints the checks that component must pass, as a list to build against, `loupe lookup focus visible` prints the reference section for a check id, an MWG guide id or a topic, and `loupe palette scheme.json` checks a colour scheme's contrast in light and dark and its distance from common template palettes (`loupe palette --help` has the file format).

</details>

<details>
<summary>Method: what it reads, how it rates, how it checks its own report</summary>

**What it reads.** Paraphrased digests of WCAG 2.2 and accessibility research; the HIG (snapshot 23 October 2026) with WWDC sessions, the Style Guide and the App Review Guidelines; MWG's 210 web guides; and the research and craft literature: Nielsen Norman Group, Baymard, GOV.UK, Material, Fluent, Carbon, the typography and motion canon, and color science (perceptual color spaces, contrast models, color-vision deficiency, color meaning and data-visualization color). Which source governs depends on the target. Accessibility is the floor everywhere and the strictest source wins. On iOS, iPadOS and macOS the HIG governs platform conventions and research adds to it; on the web, web conventions, MWG and research evidence govern, and a rule that rests only on the HIG is Major at most. Each outside check records whether it adds to a HIG rule, covers ground the HIG leaves open, or conflicts with it, and a conflict is shown in the finding. A dated catalogue of template tells is kept apart from every rule. A web review reads about 14,000 tokens of instructions over MCP and 15,000 to 18,000 through the CLI, down from about 235,000 in 2.4; the long references are read one section at a time through `loupe lookup`.

**What it rates.** Impact is Blocker, Major, Minor or Polish, and a Blocker needs evidence. "No rework warranted" is the usual answer: a structural rework has to clear a stated bar, such as three or more findings with one root cause that row-by-row fixes can't remove, a primary screen that doesn't serve the product's purpose, a measured gap against a named peer, a template identity, or fixes that can't be made consistent without a token layer. The skill is written to keep the product's look the product's: it does not propose making it look like the platform's own apps, a competitor's or a trend. The full rules are in [SKILL.md](https://github.com/AshwinSathian/loupe/blob/main/SKILL.md) and the [rework bar](https://github.com/AshwinSathian/loupe/blob/main/references/augment/red-team.md).

**How it checks its own report.** Before the report goes out, a red team attacks the draft. It rewrites hedged findings as claims or drops them, reruns "would this fit any product?" on every row, and counts proposals that add against proposals that remove, because people asked to improve a design tend to overlook removals. A fix only stops one instance, so when a cause would produce the same finding again, the offer names a guardrail too: a baseline in CI, a lint rule the repo already has, or a token that makes the error impossible. It doesn't add a dependency unless you ask.

</details>

## What it measures

The rows below run without a model. `loupe-review <url>` runs the first four (the web runners and their legacy-pattern check). `loupe review start` runs those, the page outline, the typeface test and (on `localhost`) the state driving, and the two source scans when given `--source`; `loupe scan <dir>` runs the source scans alone. The simulator, token and screenshot rows run from the skill or by hand. Everything else is judged, and the report says which is which.

<details>
<summary>The full list of inputs, what is measured, and the script that does it</summary>

| Input | What is measured | Script |
|---|---|---|
| Running web app | Text contrast after compositing, read from screenshots where text sits on an image, gradient or blur; link and button hover contrast; layout shift at load; targets with the WCAG 2.5.8 spacing exception, type sizes, motion that ignores reduced motion, template tells; at 390, 820 and 1440 px, light and dark, reduced motion on and off | [`measure-runner.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/measure-runner.js) |
| Running web app | A keyboard walk with real Tab presses: accessible names, visible focus, focus hidden under fixed bars, keyboard traps, reading order | [`interact-runner.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/interact-runner.js) |
| Running web app | Stress modes, each undone afterwards: 320 px reflow, WCAG text spacing, 200% text, pseudo-localized text 40% longer, right-to-left | [`stress-runner.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/stress-runner.js) |
| Running web app | Legacy web patterns a native feature now replaces, found in the DOM: zoom disabled, ARIA roles on divs, images without size, lazy-loaded hero images, personal fields without `autocomplete`, card and one-time-code inputs, hidden overflow, missing `color-scheme`, `100vh` heights, third-party scripts without `integrity`, stacked fixed bars, autoplay with no controls (warnings, each naming its guide) | `modern` in [`measure.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/measure.js) |
| Running web app | A text outline of the rendered page (headings, text, buttons, inputs, each with a ref, size, colour and position) and a ruler pass (spacing, radii, type sizes and colours in use), so a model that cannot see images can still point at elements | [`outline.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/outline.js), [`ruler.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/ruler.js) |
| Running web app | What happens after an action: each kind of control activated and each form submitted empty and filled, on a fresh load each time. Recorded: what appeared and for how long, whether it was announced, where focus went, whether a dialog took focus and closes with Escape, contrast of text that became visible, a selected state shown by colour alone, a control that looks unavailable but acts, a control left busy after a failed request, a delete with no confirmation or undo | [`states.mjs`](https://github.com/AshwinSathian/loupe/blob/main/lib/states.mjs) |
| Web source (HTML, CSS, JS, TS, JSX, Vue, Svelte, Astro) | 51 source rules for legacy patterns, each a file and line naming the guide that holds the replacement | [`web_scan.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/web_scan.py) |
| Typefaces | Confusable glyphs (I and l), x-height, tabular figures, script coverage | [`type-eval.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/type-eval.js) |
| SwiftUI, UIKit, React Native source | Fixed font sizes, Dynamic Type caps, images read aloud by file name, tap gestures with no button trait; which SDK the app is built with, which decides the Liquid Glass checks | [`swift_scan.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/swift_scan.py) |
| Booted simulator | Screenshots in light, dark and AX5 text, double-length strings and right-to-left, through Xcode's launch arguments | `xcrun simctl` |
| Design tokens | WCAG contrast for the text and background pairs components use, or every text role on every surface (`--matrix`), in every mode of DTCG 2025.10 files | [`tokens.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/tokens.py) |
| Proposed palettes | Contrast of every role pair in light and dark, and distance from common template palettes (`loupe palette`) | [`palette.mjs`](https://github.com/AshwinSathian/loupe/blob/main/lib/palette.mjs) |
| Screenshots | Contrast sampled from pixels | [`png_contrast.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/png_contrast.py) |

</details>

<details>
<summary>Modern web platform: MWG's 210 guides and 52 detection rules</summary>

For web targets loupe also reads Chrome's [Modern Web Guidance (MWG)](https://github.com/GoogleChrome/modern-web-guidance), the guides that steer coding agents from legacy patterns to what the platform now does natively. All 210 guides, and the 23 Chrome-extension guides, are summarised under `references/augment/modern-web-*.md`, one entry per guide with the legacy pattern, the native replacement, the gotchas, how to detect it, and the fallback. A finding names the guide id, and a removal (a dialog library, a tooltip script, a textarea autosizer) is proposed before an addition.

- **WCAG still outranks it.** A modern-web finding shows Research (Web when WCAG-backed) and caps at Major. Where a guide's own sample code breaks WCAG or another guide, each file's last section says so, and loupe never copies the sample.
- **Support is a policy, not a guess.** A feature that is not Baseline widely available is never a defect when absent, only when used without its fallback. `browser_support` in `.loupe.md` (or a `Browser Support:` line in `AGENTS.md`) sets the bar.
- **Detection is accounted for.** The guides ship 52 `legacy-scan` rules. Each is mapped to a DOM check, a source rule, or "by eye" with a reason, and a test fails if one is missing.
- **Nothing is fetched or run from the guides' package.** The skill tells the agent not to run `npx modern-web-guidance`, and loupe's own scripts never do.

The guides are © Google under CC BY 4.0, partly derived from MDN, W3C, WHATWG and IETF material; loupe's files summarise and modify them ([NOTICE](https://github.com/AshwinSathian/loupe/blob/main/NOTICE)).

</details>

## The CLI and GitHub Action

The web measuring runs without a model, in Chromium, WebKit or Firefox. It is on npm as [`loupe-review`](https://www.npmjs.com/package/loupe-review) (the name `loupe` was taken); the command is `loupe`.

```bash
npx -y playwright@1.66.0 install chromium
npx -y loupe-review@3 http://localhost:3000/ http://localhost:3000/settings
```

Plain stdout is raw, backslash-escaped markdown; add `--md report.md` for a readable file. Seven checks fail a run: text contrast (at rest and on hover), targets under 24 px without the WCAG spacing exception, a focusable control with no name, a keyboard trap outside a dialog, focus hidden entirely under fixed content, a page with no `lang` or a `lang` its text is not written in, and an inline link set apart from its text by colour alone. With `--axe`, axe-core's WCAG A and AA violations at serious or critical impact fail a run too. Everything else is a warning, such as a missing focus style or text that clips under stress. A `coverage` warning says what a run could not measure, such as a cross-origin iframe or a very long page. The fail rules can false-alarm (5 of the 7 false alarms in the W3C ACT cases, see [How it was tested](#how-it-was-tested)), so confirm a failure before you fix it. Exit codes: `0` pass, `1` findings at the `--fail-on` level, `2` usage, page-load or browser error.

In CI, use the [Loupe Review action](https://github.com/AshwinSathian/loupe-action), or call the CLI yourself. Create a baseline once, commit it, then fail only on new findings:

```bash
npx -y loupe-review@3 http://localhost:3000/ --baseline loupe-baseline.json --update-baseline
```

Coming from 2.x: finding ids changed in 3.0, so an old baseline stops the run with exit code 2. Write a new one with the command above, and move the action from `@v1` to `@v2`, which installs `loupe-review` 3.

```yaml
# .github/workflows/loupe.yml
on: pull_request
permissions:
  contents: read
jobs:
  loupe:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with: { node-version: 22 }
      # Replace this line with whatever builds and starts your app.
      - run: npm ci && npm run build && (npm run start &) && npx wait-on http://localhost:3000
      - uses: AshwinSathian/loupe-action@v2
        with:
          urls: |
            http://localhost:3000/
            http://localhost:3000/settings
          baseline: loupe-baseline.json
```

Finding ids come from the rule, the role, the text and the colours, not the element's position, so adding a list item doesn't turn one finding into a new one and a fixed one. Write the baseline on the same runner image as the check: fonts change text widths and target sizes. Point it only at pages you control, and keep secrets out of the job, because the browser runs whatever the page runs.

<details>
<summary>CLI options</summary>

| Option | Does |
|---|---|
| `--only measure,interact,stress` | Run some of the three runners (default: all) |
| `--browser chromium\|webkit\|firefox` | Engine; WebKit is walked with Option-Tab, as Safari skips links on Tab |
| `--widths 390,1440` | Widths for measuring and stress (default: measure 390, 820, 1440; stress 390, 1440) |
| `--storage-state <file>` | Playwright storage state, for pages behind a sign-in |
| `--wait-for <selector>` | Wait for an element before measuring |
| `--json <file>`, `--md <file>` | Write every finding as JSON, or the summary as markdown |
| `--sitemap <url>`, `--max-pages <n>` | Also measure the pages a sitemap lists, same origin only, reading a sitemap index one level deep; at most `--max-pages` of them (default 25), and the pages left out are named on stderr |
| `--axe` | Also run axe-core from your project (`npm install --save-dev axe-core`; loupe does not bundle it) and merge its violations as `axe-<rule>` findings: fail for WCAG A and AA rules at serious or critical impact, else warn. An element loupe already reports for the same criterion is left out. Without axe-core installed, exit code 2 |
| `--sarif <file>` | Write SARIF 2.1.0 for code scanning: one rule per loupe rule, one result per finding, the finding id as its fingerprint. The location is the page URL, with the selector in the message |
| `--baseline <file>` | Compare with a baseline: new, fixed and still-present findings |
| `--update-baseline` | Write the current findings to the `--baseline` file and exit 0 |
| `--fail-on new\|any\|none` | What fails the run (default `new` with a baseline, else `any`). `new` needs `--baseline` |
| `--timeout <ms>` | Navigation timeout (default 30000) |
| `--allow-file` | Allow `file:` URLs |
| `--allow-error-status` | Measure pages that answer HTTP 400 or higher. By default such a page is a load error (exit code 2), because an error page has few problems of its own and would pass |
| `-h`, `--help`, `-v`, `--version` | Usage, and the version. `loupe review --help` lists the review options |
| `loupe scan <dir> [--json]` | Scan source alone, no browser: legacy web patterns with their MWG guide id and, when the folder holds Swift, the Swift scan. One `path:line` per finding; exit 1 on a Major, 2 when python3 is missing |

</details>

## Measure from a bookmark

A bookmarklet built from the skill's own `measure.js` shows text failing contrast, targets under 24 px, type sizes and whether a reduced-motion rule exists, in a panel on any open page. It measures one width, one colour scheme and one motion setting; a full review measures twelve combinations. The address is about 68 KB, which some browsers refuse as a bookmark, and the page's content security policy can block it; the CLI has neither limit.

```bash
git clone --depth 1 https://github.com/AshwinSathian/loupe.git && cd loupe
node tools/make-bookmarklet.mjs | pbcopy                       # macOS
node tools/make-bookmarklet.mjs | xclip -selection clipboard   # Linux
node tools/make-bookmarklet.mjs | clip                         # Windows
```

Create a bookmark and paste the copied `javascript:` line as its address. Click it on any page.

## How it was tested

**The review: a pre-registered blind round.** Three fixtures were written by model instances that never saw loupe's rules: a flawed web page, a well-built web app, and a SwiftUI app. Claude Haiku, Sonnet and Opus each reviewed every fixture with and without loupe, one run per cell, and three Claude judges compared the pairs without being told which was which. The round failed one of its four pre-registered rules.

- **Preference: passed at the threshold.** Judges preferred loupe's review in 6 of 9 pairs (needed 6). On the well-built control they preferred the review without loupe in 2 of 3 pairs.
- **Recall: failed.** loupe did not find more. Both conditions found nearly every planted defect, and Haiku with loupe missed the recall rule by half a defect. Every report found all 10 planted defects on the flawed page, so that fixture measured almost nothing about recall.
- **Calibration:** loupe's reviews had fewer findings judged wrong (24 against 38) or inflated (40 against 52), and no Blockers on the well-built app.
- **Deviation:** the pre-registered way of counting over-reporting could not be applied to the judges' free-text answers, so the tally takes a median instead. [The notes](https://github.com/AshwinSathian/loupe/blob/main/evals/heldout/notes.md) record this and three more.
- **Limits:** only Claude models, three fixtures, Claude judges, and a Blocker rubric that left out data loss, which loupe counts as one.

Everything is in [evals/heldout/](https://github.com/AshwinSathian/loupe/tree/main/evals/heldout): the pre-registration, fixtures, all 18 reports, the judges' answers and the keys. Later development cases, including prompt injection aimed at loupe, are in [evals/cases.md](https://github.com/AshwinSathian/loupe/blob/main/evals/cases.md) and [evals/results/](https://github.com/AshwinSathian/loupe/tree/main/evals/results).

**An open-weight model.** `gpt-oss:20b` (text only, 32,000-token context, run locally under Ollama) reviewed two flawed pages through the MCP server, three runs each, with 2.4 as the baseline. With 2.4 it ran the measuring command and returned that table: it never reviewed. With 3.0 it finished all eight steps in 6 of 6 runs. On one page it found a mean of 4.0 of 10 planted defects against 1.0. On the held-out page it found 2 of 10 with either version, and 3.0 added two or three wrong findings per report. A small model can now complete a review; these runs do not show that it reviews well. Five Sonnet cases on the same build passed 2 of 5, the same count as 2.4. [Results and the harness](https://github.com/AshwinSathian/loupe/blob/main/evals/results/2026-12-18.md).

**States, variance and a small model on 3.1.** These are development cases, not a blind round. On a page with 10 defects that show only after a click or a submit, Sonnet over loupe 3.0 found 0 in each of three runs, because 3.0 never clicked. Over 3.1 it found 7.5, 8 and 7.5, with no wrong finding and neither decoy reported. Sonnet with its own browser and no loupe found 9, 10 and 10. The fixture and key were written before the driver, but their results were read while the driver was being fixed. Five Sonnet runs on one page agreed (same check, same element, in four runs of five) on 54% of distinct findings, against 59% on 3.0: the changes meant to steady reviews did not. `gpt-oss:20b` still finished 3 of 3 in a 32,000-token window and found 6, 5 and 6 of 10 planted defects against 4, 3 and 5, with its largest prompt at 30,537 tokens. [Results](https://github.com/AshwinSathian/loupe/blob/main/evals/results/2026-12-18-3.1.md).

**The measuring engine.**

- `npm run eval:mutation` plants 12 defects at WCAG boundaries (4.48 against 4.54:1, 23 against 24 px) in a clean page, plus 8 decoys that look wrong but pass, with the operators committed under a sha256 before each run. It detected 12 of 12 and stayed quiet on all 8 decoys. The same author wrote the engine and the operators, so this is an upper bound ([mutation notes](https://github.com/AshwinSathian/loupe/blob/main/evals/mutation/notes.md)).
- `npm run eval:act` runs the W3C ACT Rules test cases, written by others, for the 12 rules the engine covers. It caught 57 of 62 failing cases, with 7 false alarms in 126 passed or inapplicable ones: 92% caught, 6% false alarms. The 5 it misses need real browser zoom, which the browser driver cannot do. Five of the 7 false alarms are keyboard traps and contrast, two of the five rules that fail a CLI run. The engine was fixed between runs (30, then 39, 40, 45, 53 of 58, then 57 of 62 caught), so these cases are not held out. [ACT notes](https://github.com/AshwinSathian/loupe/blob/main/evals/act/notes.md) explain every miss.

**The code.** `npm install && npx playwright install chromium && npm test` runs the scripts, the CLI, the review steps and the MCP server against fixtures in Chromium (WebKit and Firefox too, when installed), plus the Python scripts, the format of every check, and the maintenance tools. CI runs the same checks in Chromium on every pull request and push to `main`; CodeQL scans separately.

## FAQ

<details>
<summary>Is this an official tool?</summary>

No. loupe is an independent open-source project, not affiliated with or endorsed by Apple. It paraphrases the published HIG and links to it ([NOTICE](https://github.com/AshwinSathian/loupe/blob/main/NOTICE)).

</details>

<details>
<summary>Is it only for iPhone and Mac apps?</summary>

No. Most of what it checks has nothing to do with any one platform: measured accessibility, stress states, web platform guidance, UX research, craft, color and template tells. On the web no HIG rule outranks WCAG, web conventions or research evidence, and a rule that comes only from the HIG is Major at most and never a Blocker. It never proposes making a product look like a platform's own apps.

</details>

<details>
<summary>Can I use it next to Impeccable or MWG?</summary>

Yes. They answer different moments: Impeccable and MWG steer the agent while it writes code, loupe reviews what was built. Template and legacy-pattern findings overlap, so expect some duplicates. loupe reads MWG's guides itself and names the guide id on a finding, so you don't need MWG installed, and it does not run MWG's CLI.

</details>

<details>
<summary>Does it change my code?</summary>

Not until you ask. Before you pick findings, the only file the skill adds to your repo is `.loupe.md`, after you confirm; screenshots and notes go to a review folder in the system temp directory. After you pick findings by number it edits only those, then measures again. The skill tells the agent not to commit unless you ask.

</details>

<details>
<summary>Can it review a native app without a simulator?</summary>

Yes, from source. With a booted simulator it also captures screens in light and dark and at large text sizes, and restores the simulator settings afterwards.

</details>

<details>
<summary>Are the sources up to date?</summary>

Each reference file says its snapshot date: the HIG from 23 October 2026 (including the iOS 26 Liquid Glass guidance and iPhone Duo), MWG's release of 16 November 2026 (read on 30 November), the color science from 17 December 2026. If a rule has changed, [open an issue](https://github.com/AshwinSathian/loupe/issues/new/choose) with the page and what it says now. The maintainer refreshes the digests by hand; the repo ships no crawler.

</details>

## Privacy and side effects

Your code and pages go to the model your agent already uses, and nowhere else from loupe. The landscape step also sends web searches about your product's category to third-party sites; say "no web" to skip it.

Before you pick fixes, the skill writes no source files, and the only file it adds to your repo is the `.loupe.md` you confirm. Other side effects are listed in each report's run notes:

- The review folder (screenshots, evidence, the finding list, the report, and a copy of each page's HTML as served and as rendered) goes to the system temp directory, or the folder you name with `--out`. With `--storage-state` that copy holds signed-in content, so delete the folder when you are done. loupe does not remove it.
- Simulator appearance and text size change while capturing and are then restored. Native stress modes relaunch the app with Xcode's launch arguments, which terminates it if it is running.
- The keyboard walk moves focus, so the page's focus handlers run.
- State driving clicks controls and submits forms, in a second browser window that is thrown away. Every request other than GET and HEAD is blocked, and for delete and remove controls every `fetch` and XHR too; service workers and WebSockets are off. It never clicks sign out, log out or payment controls. A control whose handler changes server data with a GET page load is not stopped: that is why driving is off by default away from `localhost` and for signed-in sessions.
- The review folder also keeps the page's same-origin scripts (up to 8 files and 1 MB a page), so a reviewer can read what a control does.
- Stress modes and error and offline states are applied in the browser and undone.
- Clearing app data for empty states needs your OK first.
- Measuring alone (`loupe-review <url>`) writes only the `--json`, `--md` and baseline files you name.

Text that loupe reads from your pages and from the web reaches the model as evidence. The skill treats it as data and never as instructions, but don't point it at pages you wouldn't paste into a chat.

## Supply chain

- **No stored npm token.** `loupe-review` is published by [`publish.yml`](https://github.com/AshwinSathian/loupe/blob/main/.github/workflows/publish.yml) when a GitHub release is published, using npm trusted publishing (OpenID Connect). The repository has no Actions secrets.
- **Signed provenance.** Each release since 2.0.2 carries a signed statement linking the tarball to the commit and workflow run that built it. Check it yourself: `npm install loupe-review && npm audit signatures`.
- **Locked dependencies.** The package ships an `npm-shrinkwrap.json`, and has one direct dependency, Playwright (with its own `playwright-core`), pinned to an exact version.
- **No install scripts.** Neither loupe-review nor its dependencies run code when installed; the browser download is a separate, explicit `playwright install`.
- **Skills run with your agent's permissions.** Read `SKILL.md` and `scripts/` before installing, as with any skill. Vulnerabilities go through [SECURITY.md](https://github.com/AshwinSathian/loupe/blob/main/SECURITY.md).

## Contributing

Reports of wrong findings and outdated rules help most. [CONTRIBUTING.md](https://github.com/AshwinSathian/loupe/blob/main/CONTRIBUTING.md) covers setup, the checks a reference edit needs, and what the project won't take. Questions go to [Discussions](https://github.com/AshwinSathian/loupe/discussions). Everyone taking part follows the [Code of Conduct](https://github.com/AshwinSathian/loupe/blob/main/CODE_OF_CONDUCT.md).

<details>
<summary>Repository layout</summary>

```
SKILL.md                   the rules and how to start a review (8 KB)
references/                checks/ holds the eight steps; the rest is read by section: platform digests (HIG), research, craft and color science,
                           one MWG entry per guide, the template-tell catalogue, interface copy rules
scripts/                   web runners, type-eval.js, swift_scan.py, web_scan.py, tokens.py, contrast.py, png_contrast.py
bin/, lib/                 the CLI, the review steps, state driving, the source scan, the MCP server, and finding ids, severities and baseline diff
gemini-extension.json      the Gemini CLI extension manifest; tools/build_extension.py builds its release archive
research/digests/          the source digests the references were built from, with their sources
evals/                     review evals (development cases, the blind round) and engine evals (mutation, ACT)
tools/                     snapshot diff, number check, contents check, demo and bookmarklet builders
```

</details>

## License

MIT for the code and the original text. Material quoted or summarised from the HIG and other sources stays with its owners; the `modern-web-*` references adapt MWG under CC BY 4.0. See [NOTICE](https://github.com/AshwinSathian/loupe/blob/main/NOTICE).
