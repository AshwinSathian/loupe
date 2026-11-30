# loupe

[![CI](https://github.com/AshwinSathian/loupe/actions/workflows/ci.yml/badge.svg)](https://github.com/AshwinSathian/loupe/actions/workflows/ci.yml) [![npm](https://img.shields.io/npm/v/loupe-review?label=npm%20loupe-review)](https://www.npmjs.com/package/loupe-review) [![License: MIT](https://img.shields.io/github/license/AshwinSathian/loupe)](https://github.com/AshwinSathian/loupe/blob/main/LICENSE)

**Design review for coding agents that measures before it judges.** loupe checks an interface against Apple's Human Interface Guidelines (HIG) and the research around them, and for web code against Chrome's Modern Web Guidance (MWG), the guides that replace legacy patterns with what the platform now does natively. It measures what it can in the running app (contrast after compositing, a real Tab walk, reflow, text spacing), says how strongly the HIG states each rule it cites, and tells you when a screen looks like every other template.

For developers who ask Claude Code, Codex, Cursor or Gemini CLI to review UI and want findings with numbers behind them, not a list of guesses. Works on iOS, iPadOS, macOS, iPhone Duo and the web (SwiftUI, UIKit, React, Next.js, React Native, Expo, Angular, Vue, plain HTML).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/AshwinSathian/loupe/main/docs/media/loupe-demo.png">
  <img src="https://raw.githubusercontent.com/AshwinSathian/loupe/main/docs/media/loupe-demo-light.png" width="760" alt="Terminal running loupe-review on a settings page: it reports 2 failures, a keyboard trap (WCAG 2.1.2) and a button with no accessible name (4.1.2), then 11 warnings, exit code 1.">
</picture>

*Real output of `loupe-review` on [a fixture page](https://github.com/AshwinSathian/loupe/blob/main/evals/fixtures/keyboard-app/index.html), redrawn as a terminal by [tools/make-demo.mjs](https://github.com/AshwinSathian/loupe/blob/main/tools/make-demo.mjs). The URL is an example, and the 11 warnings are summarised.*

> **What it is not:** no score, far fewer rules than axe-core, and model-written reviews vary between runs. In its blind test it did not find more defects than the same models without it; judges preferred its reviews in 6 of 9 pairs ([details](#how-it-was-tested)).

## Quick start

Pick your agent, run the install, then ask from the repo you want reviewed: *"review the checkout flow at localhost:3000"*.

| Agent | Install | Checked |
|---|---|---|
| Claude Code | `npx skills add AshwinSathian/loupe` | Full review run |
| Codex CLI | `npx skills add AshwinSathian/loupe -g -a codex` | Skill listed by Codex 0.169.0 |
| Gemini CLI | `gemini extensions install https://github.com/AshwinSathian/loupe` | Installed and listed by Gemini CLI 0.71.1 |
| Cursor | `npx skills add AshwinSathian/loupe -g -a cursor` | Not run in Cursor; matched against its documentation |

No agent? The measuring runs on its own, with no model: `npx -y playwright@1.64.1 install chromium && npx -y loupe-review@2 http://localhost:3000/` ([CLI](#the-cli-and-github-action)).

The first run drafts a `.loupe.md` profile (purpose, audience, platforms, brand) from your docs and asks about gaps in one batch. It writes the file only after you confirm. It edits nothing else until you pick findings by number.

<details>
<summary>Other install routes, requirements and what was checked per agent</summary>

Inside Claude Code: `/plugin marketplace add AshwinSathian/loupe`, then `/plugin install loupe@loupe` (the skill is then `loupe:loupe`). To try without installing: `claude --plugin-dir /path/to/loupe`. To follow `main`: clone the repo and `ln -s "$(pwd)/loupe" ~/.claude/skills/loupe`.

**Requirements.** Measuring a running web app needs a Playwright MCP server (`browser_*` tools) or a shell where the CLI can run. Without either, loupe works from source and screenshots and lists the measured checks as unverified. Native screenshots use `xcrun simctl` on a booted simulator. The bundled Python scripts need 3.9 or later.

| Agent | Installed to | What was checked |
|---|---|---|
| Codex CLI | `~/.agents/skills/loupe` | `codex debug prompt-input` (what the model is given) lists loupe from `~/.agents/skills` and a repo's `.agents/skills`. Pick it with `$` or `/skills`. |
| Gemini CLI | `~/.gemini/extensions/loupe/` | The extension archive built in CI and attached to each release installs and `gemini skills list` shows it. `gemini skills install https://github.com/AshwinSathian/loupe.git` and `npx skills add AshwinSathian/loupe -g -a gemini-cli` also work. Gemini installs the latest *release*, so a fix on `main` arrives at the next one. |
| Cursor | `~/.agents/skills/loupe` | [Cursor's skills documentation](https://cursor.com/docs/skills): it reads `~/.agents/skills/`, and the skill's `name` matches its folder. Type `/` in Agent chat and search for loupe. |

Not checked: a full review in Codex, Gemini CLI or Cursor. Installation and discovery were; the review workflow has only been run in Claude Code. `SKILL.md` uses `${CLAUDE_SKILL_DIR}` for its own folder and falls back to the folder it was loaded from.

To measure a web app from Codex or Gemini, give them a Playwright MCP server, or let them run the CLI from a shell:

```bash
codex mcp add playwright -- npx -y @playwright/mcp@0.0.85
gemini mcp add -s user playwright npx -y @playwright/mcp@0.0.85
```

For Cursor, add the same server to `.cursor/mcp.json` ([Cursor's MCP documentation](https://cursor.com/docs/mcp)).

</details>

## Contents

[What a review looks like](#what-a-review-looks-like) · [Why loupe](#why-loupe) · [Using it](#using-it) · [What it measures](#what-it-measures) · [The CLI and GitHub Action](#the-cli-and-github-action) · [Measure from a bookmark](#measure-from-a-bookmark) · [How it was tested](#how-it-was-tested) · [FAQ](#faq) · [Privacy and side effects](#privacy-and-side-effects) · [Supply chain](#supply-chain) · [Repository](#repository) · [Contributing](#contributing) · [License](#license)

## What a review looks like

Three rows from a real report, shortened (full rows also cite the HIG page behind each rule): Claude Opus with loupe, reviewing a tool-library page written for the [held-out blind round](https://github.com/AshwinSathian/loupe/tree/main/evals/heldout) ([full report](https://github.com/AshwinSathian/loupe/blob/main/evals/heldout/runs/opus/web-sloppy/skill.md)).

| # | Finding | Where | Impact | Source | Fix |
|---|---|---|---|---|---|
| 3 | Card meta text (category · note) is #a9b0ab on #fff at 2.21:1, 14 px, on all 6 cards. That includes "Back 14 Nov", the only explanation of why a tool can't be reserved. This fails WCAG 1.4.3 (needs 4.5:1). | Browse tools, every card `.meta`, index.html:33 | Blocker | Web | Use `--muted` #5f6b64 (5.56:1 on #fff, measured) and drop `--faint` for text. |
| 5 | Changing **Loan length** rebuilds the whole dialog (`renderDlg()` on change). The chosen pickup date is cleared (measured: `2026-11-05` became `""`) and focus drops to `<body>`. Submit then fails with "Please fill out this field." | Reserve dialog, index.html:117 | Major | SHOULD | Don't re-render on change. Read both fields on submit, or store `date` from the input's `change` event and keep focus on the select. |
| 6 | **Cancel** deletes a reservation on one click, with no confirm and no undo. The toast says "Done" for 3 s and focus falls to `<body>` (measured). | My reservations, Cancel button, index.html:106–108 | Major | SHOULD | Remove the row, then show a toast with an Undo button for at least 6 s: "Socket set reservation cancelled. Undo". |

Every finding names the element and where it is, and carries a measurement or a source line. **Impact** is Blocker, Major, Minor or Polish. A Blocker needs evidence: a measured or source-confirmed WCAG A/AA failure; a HIG MUST on a native app whose breach stops the task, blocks an accessibility need or risks App Review rejection; data loss; deceptive design; or a task that can't be finished in a release build. **Source** says how strongly the HIG states the rule, copied from its wording (MUST, SHOULD, CONSIDER), or marks the check as Web, Research or Taste.

After the findings come the category landscape (3 to 6 peers, with sources), a distinctiveness verdict, a measured verdict for each typeface, up to three reworks when the evidence clears a stated bar, up to 8 enhancements, a coverage table saying how each check family was checked (measured, from source, by eye, or not at all), and what it couldn't verify.

## Why loupe

Ask a coding agent for a design review and it finds most of what is wrong; in loupe's blind round, reviews written without loupe found nearly every planted defect too. What goes wrong is the rest of the review: contrast estimated from hex values, severities inflated, a well-built app handed a list of "critical" problems.

loupe changes how findings are argued and rated:

- It **measures** contrast after compositing every translucent layer, presses Tab through the page, and stresses it with a 320 px window, wider text spacing, 200% text, longer text and right-to-left.
- It **shows its sources**: each rule cited carries the strength the HIG gives it, and a Blocker needs evidence.
- It **flags legacy web code** the platform now replaces (a dialog library, a tooltip script, `100vh` heights), naming the MWG guide that holds the native replacement and the fallback to keep.
- It **stays quiet on good work**: on the well-built control in the blind round, reviews with loupe reported no Blockers, while the same models without it put 10 findings in their top tier.

### Pick something else when

loupe doesn't replace the tools you already use, and most are better at their own job. [The full comparison](https://github.com/AshwinSathian/loupe/blob/main/docs/comparison.md) (checked 17 November 2026, with sources) covers more.

| You want | Use |
|---|---|
| A broad WCAG gate across many pages | [axe-core](https://github.com/dequelabs/axe-core) or [Pa11y](https://github.com/pa11y/pa11y): far more rules, years of use. loupe's engine covers 11 ACT rules. |
| One score for accessibility, performance and SEO | [Lighthouse](https://github.com/GoogleChrome/lighthouse) |
| Your agent steered while it builds | [Impeccable](https://github.com/pbakaus/impeccable): 24 commands, a live browser mode, 19 agents |
| Your agent steered toward native platform features while it writes code | Chrome's [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) (loupe also reads its guides when it reviews) |
| **A review where keyboard use and layout under stress matter, where each rule shows how strongly the HIG states it, where every Blocker has evidence, and a CI baseline** | **loupe** |

## Using it

Ask from the repo you want reviewed:

- "Review the checkout flow at http://localhost:3000/cart through to the confirmation page."
- "Do a design review of SettingsView.swift and the screens it pushes."
- "Audit our design system: tokens in src/styles/tokens.json and the components in src/ui."
- "Whole-app review of this Expo app. A simulator is running it."
- "Does this landing page look AI-made?" (with a screenshot)

A review runs in steps: scope, profile, category research, intake and measurement, stress states, nine passes (slop scan, structure, visual, interaction and motion, content, accessibility, platform fit, distinctiveness, red team), then the report. Large apps are split across subagents. loupe edits nothing until you pick findings by number; then it fixes those and measures again. [`.loupe.md` keys](https://github.com/AshwinSathian/loupe/blob/main/references/profile-template.md) are documented in the profile template.

<details>
<summary>Method: what it reads, how it rates, how it checks its own report</summary>

**What it reads.** Paraphrased digests of the HIG (snapshot 23 October 2026), the design literature around it (WWDC sessions, the Style Guide, App Review Guidelines, WebKit guidance), and outside research: WCAG 2.2, Nielsen Norman Group, Baymard, GOV.UK, Material, Fluent, Carbon and the typography canon. The HIG is the base; outside research adds to it and never replaces it. Each outside check says whether it adds to a HIG rule, covers ground the HIG leaves open, or conflicts with it, and a conflict is shown in the finding. A dated catalogue of template tells is kept apart from anything the HIG says. A review loads only the files its current pass needs, and `SKILL.md` stays under 5,000 tokens so it survives context compaction.

**What it rates.** Impact is Blocker, Major, Minor or Polish, and a Blocker needs evidence (see above). "No rework warranted" is the usual answer: a structural rework has to clear a stated bar, such as three or more findings with one root cause that row-by-row fixes can't remove, a primary screen that doesn't serve the product's purpose, a measured gap against a named peer, a template identity, or fixes that can't be made consistent without a token layer. The product's look stays the product's: loupe never proposes making it look like the platform's own apps, a competitor's or a trend, Liquid Glass included. The full rules are in [SKILL.md](https://github.com/AshwinSathian/loupe/blob/main/SKILL.md) and the [rework bar](https://github.com/AshwinSathian/loupe/blob/main/references/augment/red-team.md).

**How it checks its own report.** Before the report goes out, a red team attacks the draft. It rewrites hedged findings as claims or drops them, reruns "would this fit any product?" on every row, and counts proposals that add against proposals that remove, because people asked to improve a design tend to overlook removals (Adams and colleagues, Nature, 2021) and GPT-4 does so more, most of all when told to "improve" (Uhler and colleagues, Communications Psychology, 2026). A fix only stops one instance, so when a cause would produce the same finding again, the offer names a guardrail too: a baseline in CI, a lint rule the repo already has, or a token that makes the error impossible. It doesn't add a dependency unless you ask.

</details>

## What it measures

Everything below runs without a model through the CLI, and the skill runs the same scripts. Everything else is judged, and the report says which is which.

<details>
<summary>The full list of inputs, what is measured, and the script that does it</summary>

| Input | What is measured | Script |
|---|---|---|
| Running web app | Text contrast after compositing, targets with the WCAG 2.5.8 spacing exception, type sizes, motion that ignores reduced motion, template tells; at 390, 820 and 1440 px, light and dark, reduced motion on and off | [`measure-runner.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/measure-runner.js) |
| Running web app | A keyboard walk with real Tab presses: accessible names, visible focus, focus hidden under fixed bars, keyboard traps, reading order | [`interact-runner.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/interact-runner.js) |
| Running web app | Stress modes, each undone afterwards: 320 px reflow, WCAG text spacing, 200% text, pseudo-localized text 40% longer, right-to-left | [`stress-runner.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/stress-runner.js) |
| Running web app | Legacy web patterns a native feature now replaces, found in the DOM: zoom disabled, ARIA roles on divs, images without size, lazy-loaded hero images, personal fields without `autocomplete`, card and one-time-code inputs, hidden overflow, missing `color-scheme`, `100vh` heights, third-party scripts without `integrity`, stacked fixed bars, autoplay with no controls (warnings, each naming its guide) | `modern` in [`measure.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/measure.js) |
| Web source (HTML, CSS, JS, TS, JSX, Vue, Svelte, Astro) | 51 source rules for legacy patterns, each a file and line naming the guide that holds the replacement | [`web_scan.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/web_scan.py) |
| Typefaces | Confusable glyphs (I and l), x-height, tabular figures, script coverage | [`type-eval.js`](https://github.com/AshwinSathian/loupe/blob/main/scripts/type-eval.js) |
| SwiftUI, UIKit, React Native source | Fixed font sizes, Dynamic Type caps, images read aloud by file name, tap gestures with no button trait; which SDK the app is built with, which decides the Liquid Glass checks | [`swift_scan.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/swift_scan.py) |
| Booted simulator | Screenshots in light, dark and AX5 text, double-length strings and right-to-left, through Xcode's launch arguments | `xcrun simctl` |
| Design tokens | WCAG contrast for the text and background pairs components use, in every mode of DTCG 2025.10 files | [`tokens.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/tokens.py) |
| Screenshots | Contrast sampled from pixels | [`png_contrast.py`](https://github.com/AshwinSathian/loupe/blob/main/scripts/png_contrast.py) |

</details>

<details>
<summary>Modern web platform: Chrome's Modern Web Guidance (MWG)</summary>

For web targets loupe also reads Chrome's [Modern Web Guidance (MWG)](https://github.com/GoogleChrome/modern-web-guidance), the guides that steer coding agents from legacy patterns to what the platform now does natively. All 210 guides, and the 23 Chrome-extension guides, are summarised under `references/augment/modern-web-*.md`, one entry per guide with the legacy pattern, the native replacement, the gotchas, how to detect it, and the fallback. A finding names the guide id, and a removal (a dialog library, a tooltip script, a textarea autosizer) is proposed before an addition.

- **WCAG and the HIG still outrank it.** A modern-web finding shows Research (Web when WCAG-backed) and caps at Major. Where a guide's own sample code breaks WCAG or another guide, each file's last section says so, and loupe never copies the sample.
- **Support is a policy, not a guess.** A feature that is not Baseline widely available is never a defect when absent, only when used without its fallback. `browser_support` in `.loupe.md` (or a `Browser Support:` line in `AGENTS.md`) sets the bar.
- **Detection is accounted for.** The guides ship 52 `legacy-scan` rules. Each is mapped to a DOM check, a source rule, or "by eye" with a reason, and a test fails if one is missing.
- **Nothing is fetched or run from the guides' package.** loupe never calls `npx modern-web-guidance`.

The guides are © Google under CC BY 4.0, partly derived from MDN, W3C, WHATWG and IETF material; loupe's files summarise and modify them ([NOTICE](https://github.com/AshwinSathian/loupe/blob/main/NOTICE)).

</details>

## The CLI and GitHub Action

The web measuring runs without a model, in Chromium, WebKit or Firefox. It is on npm as [`loupe-review`](https://www.npmjs.com/package/loupe-review) (the name `loupe` was taken); the command is `loupe`.

```bash
npx -y playwright@1.64.1 install chromium
npx -y loupe-review@2 http://localhost:3000/ http://localhost:3000/settings
```

It prints a markdown summary. Only measured problems that no WCAG exception covers fail a run: text contrast, targets under 24 px without the spacing exception, a focusable control with no name, a keyboard trap outside a dialog, and focus hidden entirely under fixed content. Heuristics, such as a missing focus style or text that clips under stress, are warnings. Exit codes: `0` pass, `1` findings at the `--fail-on` level, `2` usage, page-load or browser error.

In CI, use the [Loupe Review action](https://github.com/AshwinSathian/loupe-action), or call the CLI yourself. Commit a baseline once, then fail only on new findings:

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
      - run: npm ci && npm run build && (npm run start &) && npx wait-on http://localhost:3000
      - uses: AshwinSathian/loupe-action@v1
        with:
          urls: |
            http://localhost:3000/
            http://localhost:3000/settings
          baseline: loupe-baseline.json
```

Finding ids come from the rule, the role, the text and the colours, not the element's position, so adding a list item doesn't turn one finding into a new one and a fixed one. Write the baseline on the same runner image as the check: fonts change text widths and target sizes. Point it only at pages you control, and keep secrets out of the job, because the browser runs whatever the page runs.

<details>
<summary>All CLI options</summary>

| Option | Does |
|---|---|
| `--only measure,interact,stress` | Run some of the three runners (default: all) |
| `--browser chromium\|webkit\|firefox` | Engine; WebKit is walked with Option-Tab, as Safari skips links on Tab |
| `--widths 390,1440` | Widths for measuring and stress |
| `--storage-state <file>` | Playwright storage state, for pages behind a sign-in |
| `--wait-for <selector>` | Wait for an element before measuring |
| `--json <file>`, `--md <file>` | Write every finding as JSON, or the summary as markdown |
| `--baseline <file>` | Compare with a baseline: new, fixed and still-present findings |
| `--update-baseline` | Write the current findings to the baseline file |
| `--fail-on new\|any\|none` | What fails the run (default `new` with a baseline, else `any`) |
| `--timeout <ms>` | Navigation timeout (default 30000) |
| `--allow-file` | Allow `file:` URLs |
| `--allow-error-status` | Measure pages that answer HTTP 400 or higher. By default such a page is a load error (exit code 2), because an error page has few problems of its own and would pass |
| `-h`, `--help`, `-v`, `--version` | Usage, and the version |

</details>

## Measure from a bookmark

One click on any open page, no install in the browser: a bookmarklet built from the skill's own `measure.js` shows text failing contrast, targets under 24 px, type sizes, and whether a reduced-motion rule exists, in a panel. It measures one width, one colour scheme and one motion setting; a full review measures twelve combinations.

```bash
git clone https://github.com/AshwinSathian/loupe.git && cd loupe
node tools/make-bookmarklet.mjs | pbcopy    # macOS; elsewhere, copy the printed line
```

Create a bookmark and paste the copied `javascript:` line as its address. Click it on any page. Some sites block `javascript:` addresses with a content security policy; there, use the CLI.

## How it was tested

Both the review and the measuring engine were tested, and the limits are part of the result.

**The review: a pre-registered blind round.** Three fixtures were written by model instances that never saw loupe's rules: a flawed web page, a well-built web app, and a SwiftUI app. Claude Haiku, Sonnet and Opus each reviewed every fixture with and without loupe, and three Claude judges compared the pairs without being told which was which. The round failed one of its four pre-registered rules.

- **Preference: passed at the threshold.** Judges preferred loupe's review in 6 of 9 pairs.
- **Recall: failed.** loupe did not find more. Both conditions found nearly every planted defect, and Haiku with loupe missed the recall rule by half a defect.
- **Calibration:** loupe's reviews had fewer findings judged wrong (24 against 38) or inflated (40 against 52), and no Blockers on the well-built app.
- **Limits:** only Claude models, three fixtures, Claude judges, and the judges' Blocker rubric left out data loss, which loupe counts as one.

Everything is in [evals/heldout/](https://github.com/AshwinSathian/loupe/tree/main/evals/heldout): the pre-registration, fixtures, all 18 reports, the judges' answers, the keys, and [notes on the result](https://github.com/AshwinSathian/loupe/blob/main/evals/heldout/notes.md). Later development cases, including prompt injection aimed at loupe, are in [evals/cases.md](https://github.com/AshwinSathian/loupe/blob/main/evals/cases.md) and [evals/results/](https://github.com/AshwinSathian/loupe/tree/main/evals/results).

**The measuring engine.**

- `npm run eval:mutation` plants 12 defects at WCAG boundaries (4.48 against 4.54:1, 23 against 24 px) in a clean page, plus 8 decoys that look wrong but pass, with the operators committed under a sha256 before each run. It detected 12 of 12 and stayed quiet on all 8 decoys. The same author wrote the engine and the operators, so this is an upper bound ([notes](https://github.com/AshwinSathian/loupe/blob/main/evals/mutation/notes.md)).
- `npm run eval:act` runs the W3C ACT Rules test cases, written by others, for the 11 rules the engine covers. It caught 40 of 58 failing cases, with 10 false alarms in 125 passing ones; [the notes](https://github.com/AshwinSathian/loupe/blob/main/evals/act/notes.md) explain every miss.

**The code.** `npm install && npx playwright install chromium && npm test` runs the scripts and the CLI against fixtures in Chromium (WebKit and Firefox too, when installed), plus the Python scripts and the maintenance tools. CI runs the same on every pull request, with CodeQL.

## FAQ

<details>
<summary>Is this an official tool?</summary>

No. loupe is an independent open-source project, not affiliated with or endorsed by Apple. It paraphrases the published HIG and links to it ([NOTICE](https://github.com/AshwinSathian/loupe/blob/main/NOTICE)).

</details>

<details>
<summary>Does it work for web apps that aren't trying to look native?</summary>

Yes. On the web it uses the HIG's reasoning (hierarchy, feedback, restraint, accessibility) as the default and translates platform rules where they apply, but it never asks a site to look like a native app. A web rule that comes only from the HIG and has no WCAG criterion behind it can be Major at most, never a Blocker.

</details>

<details>
<summary>What does it need to measure a web app?</summary>

A Playwright MCP server so the agent can open the page, or a shell where the CLI can run. Without either, loupe still reviews source and screenshots, and lists every measured check it couldn't run under Unverified.

</details>

<details>
<summary>Does loupe check for outdated web patterns?</summary>

Yes. For web targets it reads all 210 guides of Chrome's Modern Web Guidance and flags legacy patterns a native platform feature now replaces, such as div-built dialogs, script tooltips, `100vh` heights, and third-party scripts without `integrity`. Each finding names the guide and the fallback to keep. WCAG still outranks the guides, and a feature that is not Baseline widely available is never reported as a defect when absent.

</details>

<details>
<summary>Does it change my code?</summary>

Not until you ask. Before then the only file it writes is `.loupe.md`, the project profile, and only after you confirm it. It writes a report, and after you pick findings by number it edits only those, then measures again. It never commits unless you ask.

</details>

<details>
<summary>Can it review a native app without a simulator?</summary>

Yes, from source. With a booted simulator it also captures screens in light and dark and at large text sizes, and restores the simulator settings afterwards.

</details>

<details>
<summary>Why does it say "no rework warranted" so often?</summary>

Because a structural rework has to clear a stated bar, and a well-built product usually clears none of it. The bar is in the [method](#using-it).

</details>

<details>
<summary>Which models does it work with?</summary>

It was tested with Claude Haiku, Sonnet and Opus. The skill format is an open standard, so other agents that read `SKILL.md` files can load it, but a full review has only been run in Claude Code.

</details>

<details>
<summary>Is the HIG content up to date?</summary>

The digests paraphrase a snapshot of the HIG from 23 October 2026, including the iOS 26 Liquid Glass guidance and iPhone Duo. Each reference file says its snapshot date. If a rule has changed, [open an issue](https://github.com/AshwinSathian/loupe/issues/new/choose) with the HIG page and what it says now. The maintainer refreshes the digests by hand; the repo ships no crawler.

</details>

## Privacy and side effects

Your code and pages go only to the model your agent already uses. The landscape step searches the web for your product's category; say "no web" to skip it.

Before you pick fixes, loupe writes only the `.loupe.md` you confirm. It does have side effects, listed in each report's run notes:

- Playwright saves screenshots to `.playwright-mcp/`.
- Simulator appearance and text size change while capturing and are then restored; native stress modes relaunch the app with Xcode's launch arguments.
- The keyboard walk moves focus, so the page's focus handlers run.
- Stress modes and error and offline states are applied in the browser and undone.
- Clearing app data for empty states needs your OK first.

Text that loupe reads from your pages and from the web reaches the model as evidence. The skill treats it as data and never as instructions, but don't point it at pages you wouldn't paste into a chat.

## Supply chain

- **No stored npm token.** `loupe-review` is published by [`publish.yml`](https://github.com/AshwinSathian/loupe/blob/main/.github/workflows/publish.yml) when a GitHub release is published, using npm trusted publishing (OpenID Connect). The repository has no Actions secrets.
- **Signed provenance.** Each release since 2.0.2 carries a signed statement linking the tarball to the commit and workflow run that built it. Check it yourself: `npm install loupe-review && npm audit signatures`.
- **Locked dependencies.** The package ships an `npm-shrinkwrap.json`, and has one runtime dependency, Playwright, pinned to an exact version.
- **No install scripts.** Neither loupe-review nor its dependencies run code when installed; the browser download is a separate, explicit `playwright install`.
- **Skills run with your agent's permissions.** Read `SKILL.md` and `scripts/` before installing, as with any skill. Vulnerabilities go through [SECURITY.md](https://github.com/AshwinSathian/loupe/blob/main/SECURITY.md).

## Repository

```
SKILL.md                   the workflow and the rules (under 5,000 tokens)
references/workflow-*.md   detail for each step, loaded when the step runs
references/apple/          paraphrased digests of the HIG, tagged MUST / SHOULD / CONSIDER
references/augment/        outside research, each check labelled against the HIG;
                           modern-web-*.md: Chrome's Modern Web Guidance, one entry per guide
references/slop-catalog.md dated catalog of template tells, kept apart from the HIG's rules
references/writing.md      interface copy rules
scripts/                   measure, keyboard and stress runners, type-eval.js, swift_scan.py, tokens.py, contrast.py, png_contrast.py
bin/, lib/                 the CLI and its finding ids, severities and baseline diff
gemini-extension.json      the Gemini CLI extension manifest; tools/build_extension.py builds its release archive
research/digests/          the source digests the references were built from, with their sources
evals/                     review evals (development cases, the held-out blind round) and engine evals (mutation, ACT)
tools/                     snapshot diff, number check, contents check, demo and bookmarklet builders
```

## Contributing

Reports of wrong findings and outdated rules help most. [CONTRIBUTING.md](https://github.com/AshwinSathian/loupe/blob/main/CONTRIBUTING.md) covers setup, the checks a reference edit needs, and what the project won't take. Questions go to [Discussions](https://github.com/AshwinSathian/loupe/discussions). Everyone taking part follows the [Code of Conduct](https://github.com/AshwinSathian/loupe/blob/main/CODE_OF_CONDUCT.md). The old website was removed; its last state is the git tag `site-final`.

## License

MIT for the code and the original text. Quoted and summarised material from the HIG and other sources stays with its owners; the `modern-web-*` references and digests adapt Chrome's Modern Web Guidance under CC BY 4.0; see [NOTICE](https://github.com/AshwinSathian/loupe/blob/main/NOTICE).
