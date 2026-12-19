# Changelog

## 3.2.0 (19 December 2026)

3.2 reads pages written in other scripts, measures four craft defects it used to leave to the model, and changes what a report holds. It started as a review of unslop, an anti-slop restyling skill, and of an unslop audit of a production app; [the plan](https://github.com/AshwinSathian/loupe/blob/main/docs/plans/unslop/PLAN.md) records what was taken and what was not.

**New failing rules** (a CI baseline will show them as new)

- **`lang-missing`** (WCAG 3.1.1): `<html>` has no `lang`. ACT rule b5c3f8: 4 of 4 failing cases caught.
- **`lang-script-mismatch`** (3.1.1): at least 70% of the page's letters, outside elements with their own `lang`, are in a script the declared language is not written in (Arabic tagged `en`, say). About 70 language tags and script subtags (`sr-Latn`, `zh-Hant`); an unknown tag is a coverage note, never a failure.
- **`link-color-only`** (1.4.1, failure F73): a link in running text with no underline, border, background or weight change, under 3:1 against the text around it.

**New leads for the reviewer**

- Right-to-left text on a page whose base direction is left to right; letter spacing on Arabic and other joined scripts; two digit systems on one page; physical margin and padding sides on a right-to-left page; direction arrows in its controls that are not mirrored.
- Glyphs a page's web font lacks, drawn by a system face (Chromium reports the face per element).
- Layout properties (`width`, `height`, `top`, margins) animated by transitions or keyframes.
- Heading levels drawn the same.
- Drift past fixed thresholds: five or more font weights, four or more easing curves or icon sizes, three or more icon stroke widths. Counts of radii, shadows, durations and off-grid spacing go to the full packet as data.
- Template tells: emoji in three or more controls, navigation items, headings or labels; the starter ramps of unslop; glow on a page whose background is a gradient; never-ending animations are listed by element.

**Reports**

- **House basis.** A finding can cite the team's own written rule as `"house": "docs/brand.md:28"`; the file must be in the source folder. Basis `House (path:line)`, at most Major.
- **Questions for the owner** and **Kept on purpose**: red-team fields for a check that conflicts with a documented decision, and for a choice that looks like a tell but is traced to one.
- **Looked for and not found:** the measured tells with no hit, so a clean result is stated.
- **Fix order** in the Offer: measured failures, removals, copy, behaviour and accessibility, then craft and look, each with its check.
- The short report the model passes on keeps every finding on its own row, marked with its shared cause, instead of folding a group into one row. In case I that fold had hidden the direction and letter-spacing findings under the `lang` row.
- `tokens.py --matrix color.text:color.surface` checks every text role on every surface, for systems whose contrast report covered white only.

**Measuring**

- The W3C ACT cases: 57 of 62 caught, 7 false alarms in 126 (b5c3f8 added; the earlier 53 of 58 and 7 false alarms unchanged). The proposed rule ucwvc8 is run and counted apart: 0 of 5, because its failing cases mix two Latin-script languages, which a script check cannot tell apart.
- `npm run eval:mutation`: 12 of 12, quiet on 8 of 8 decoys.

**Not better**

- Case I, an Arabic order page written for this release, is a development case: the arrow, physical-side and short-report changes were made after reading its first 3.2 runs. Sonnet over MCP scored 4, 5, 5 of 8 on 3.1.0 and 8, 8, 7 on the final build; Sonnet alone with a shell scored 6, 8, 7.5.
- Case C still fails: neither 3.1 nor 3.2 ended with two or three directions. The 3.2 run proposed one, the palette check refused it for contrast, and the model did not send another.
- Case A moved half a point (9 to 9.5 of 10, two runs each), within run-to-run noise.
- Compact packets are about 300 tokens larger on sloppy-app (61,872 against 60,635 characters across the eight steps).
- gpt-oss:20b on case A found 4.5, 4.5 and 6 key items (3.1: 6, 5, 6) with 4 wrong findings in total (3.1: 4). All three runs fit the 32k context; the largest prompt fell from 30,537 to 29,598 tokens.
- The ACT keyboard-trap rule's Passed Example 6 flips between runs, so false alarms read 6 or 7 of 126; 7 is quoted.

## 3.1.0 (18 December 2026)

3.0 reviewed a page as it loaded. 3.1 also clicks it. It takes on jobs the README used to send to other tools, and it says per check what was and was not looked at. Nothing breaks: baselines, finding ids and the three review commands are unchanged.

**Reviews**

- **States are driven.** On a local address, `review start` opens a second browser window, clicks each control, submits each form empty and then with valid values, and records what appears: messages and how long they stay, dialogs, focus, what a failed request leaves behind. Only GET and HEAD leave that window; service workers are blocked and WebSockets closed. Delete and remove controls are clicked with every request held back. Sign out and payment controls are never clicked. It is off for other hosts and for signed-in sessions unless you pass `--states`, and it stops after 60 seconds. On the state fixture, where 3.0 found 0 of 10 planted defects, 3.1 found 7.5, 8 and 7.5. Sonnet with no loupe and its own browser found 9, 10 and 10.
- **`clear` and `saw_images`.** A step's answer can list the checks that pass and say which screenshots the model opened. The report then lists the checks nobody answered, in place of counting silence as a pass.
- **`loupe review verify <dir>`** measures the pages again after a fix and says which measured findings are gone, still there, or new.
- **`loupe review source <dir>`** and the MCP tool `page_source` print the saved HTML and same-origin scripts in slices, so a finding can quote the handler behind a control.
- **`view_image`** over MCP returns a screenshot to a model that can see.
- **The MCP server picks the packet size from the client's name:** full for Claude Code, Cursor, Codex, Gemini CLI and other large-context clients, compact for the rest. `detail` still overrides it.
- **The report groups findings with one cause** and has a Measured table: per WCAG criterion, how many elements were checked, failed, warned or could not be measured.

**New commands**

- **`loupe scan <dir>`** runs the source scanners alone, with no browser, in about a tenth of a second on the fixtures. Exit 1 on a Major finding.
- **`loupe brief <words>`** and the MCP tool `brief` print the checks a thing must pass before it is built: `loupe brief modal dialog`.

**The CLI**

- **`--axe`** also runs axe-core, resolved from your project and never bundled, and merges its violations into the same findings and baseline. Duplicates of one element and criterion are dropped.
- **`--sitemap <url>`** and `--max-pages` measure the pages a sitemap lists.
- **`--sarif <file>`** writes SARIF 2.1.0 for GitHub code scanning; `review report --sarif` does the same for a review.
- `--json` and the markdown summary carry the per-criterion ledger.

**Measuring**

- The W3C ACT cases caught go from 45 to 53 of 58, with the same 7 false alarms in 125. Image buttons, image-map areas, empty summaries and menu item checkboxes with no name are now reported.

**Not better**

- Reviews of one page still differ between runs. Five Sonnet runs agreed on 54% of distinct findings, against 59% on 3.0: no real change.
- The state fixture was read while the driver was being fixed, so it is a development case. No blind round was run for 3.1.
- A text-only model with a 32,000-token window still finishes (3 of 3 runs), with about 2,200 tokens to spare where 3.0 left about 8,000. `--no-states` gives the room back.
- Not run: WebKit and Firefox for state driving, a real GitHub upload of the SARIF, gzipped sitemaps (not supported), Codex and Cursor.

## 3.0.0 (18 December 2026)

A review is now a program that any agent can drive. In 2.x the skill was a long procedure the model had to read and remember: about 235,000 tokens of instructions for one web page. A small open-weight model did not get through it. In 3.0 loupe hands the model one short step at a time, checks each answer, and writes the report.

**Breaking**

- **Baselines must be re-created.** Finding ids changed, so a baseline written by 2.x stops with exit code 2 and says to run `--update-baseline`. Colours in ids are now hex, so a browser update that prints colours differently no longer renames findings.
- **More can fail a run.** Text over images, gradients and blur is now measured from screenshots instead of being reported as unmeasurable, and contrast in a link's or button's hover state counts. A page that passed on 2.4 can fail on 3.0.
- The 44 px touch goal is only reported at widths under 600 px.

**Reviews**

- **`loupe review start`, `step`, `report`.** Eight steps: purpose, structure, visual, interaction, content, accessibility, distinctiveness, red team. Each one prints its checks with the evidence for them. A finding must cite a check and point at something on the page. loupe fills in its Basis and caps its Impact, and sends back what it refuses with the reason.
- **`loupe mcp`.** The same review as an MCP server on stdio, with five tools and no added dependency.
- **Models without vision can review.** A text outline describes the page (headings, controls, images, repeated blocks, spacing and type in use), and checks that need eyes go to Unverified unless the caller says it can see.
- **`loupe lookup`** prints the reference section behind a check, a guide or a topic, so the references are no longer read whole. Instructions for one web review fall to about 14,000 tokens over MCP and 15,000 to 18,000 through the CLI.
- **Two packet sizes.** The MCP server sends compact steps, sized for a 32,000-token context window. The CLI sends full steps, with every measurement and the whole red-team brief. `--compact` and `--full` (MCP: `detail`) switch them. Use compact when the model's context window is under about 100,000 tokens.
- **The page's HTML is saved** in the review folder, as served and after load. A finding that quotes it counts as source evidence, so a review of a URL alone can confirm a Blocker.
- **Directions are checked.** When the look is not the product's own, the red-team step asks for two or three directions. loupe runs each palette through the palette check and refuses one that fails contrast in light or dark, or that matches a catalogued default.
- **The report says which typeface rendered** for each role, beside the one the CSS asked for.
- **`loupe palette`** checks a proposed palette: contrast for every role pair in light and dark, and distance from common template palettes.
- `SKILL.md` is 8 KB, down from 19 KB.
- `loupe review --help` describes every review option and the findings format, and the README lists the review commands and the MCP tools.

**Checks and sources**

- 55 practices from working designers and design teams were added to the references and checks, each with its source and the condition under which it holds (`research/digests/26-expert-practice.md`).
- About a dozen outdated statements in the references were corrected, and `tools/check-baseline.mjs` now compares 52 browser-support claims with webstatus.dev.

**Measuring**

- The W3C ACT cases caught go from 40 to 45 of 58, and false alarms from 10 to 7 of 125.
- Scripts run in an isolated world, so a page cannot change what loupe reads by overriding built-ins.
- New warnings: layout shift at load, focus indicators under 3:1, focus hidden in a short window, and `coverage` when a run could not measure everything.

**Fixes**

- The README's quick start installed a Playwright version whose browser the CLI could not use. A test now keeps the two in step.

## 2.4.3 (17 December 2026)

Dependency update only. The CLI's Playwright moves from 1.64.1 to 1.66.0; each Playwright release uses its own browser build, so run `npx playwright install chromium` again after updating. The Scorecard workflow's actions are updated. No review behavior changed.

## 2.4.2 (17 December 2026)

Fixes from the 2.4.1 eval run (evals/results/2026-12-17.md), where four of nine cases failed on procedure, not recall. In the re-runs the legacy-app, screenshot and SwiftUI cases pass. The no-profile case now proposes directions with dark values and no Blocker on an estimate, but still asks too many questions. The red-team case still fails on incomplete theming sketches (see the results file).

- **Theming sketches give dark values and state contrast.** Each color role now carries a light and a dark candidate, and contrast is computed for every text pair and for the focus ring, selected, error and disabled states in both appearances. The report template has a table for them, followed by a line naming the nearest slop-catalog combination and the motion tokens (name, duration, easing, reduced-motion behavior). The values are computed from hex, so offline and screenshot-only runs fill the table too. Two runs had stopped at "dark set not computed".
- **Second-layer defaults are checked by name.** Each direction states the nearest slop-catalog combination, first or second layer, and the channel that differs.
- **Research needs a source.** A finding on the Research basis names its file and line, guide id or URL, else it shows Taste. A modern-web finding names its guide id, copied from the guide's heading; one run had named none, and a re-run made up three.
- **Estimates cap at Major.** A ratio computed from source colors over a translucent, image or unknown backdrop, or a failure no engine was shown to produce, is never a Blocker.
- **Fewer intake questions.** The intake asks at most five questions, only what the source, the code and the safe defaults cannot settle and whose answer changes a finding or a proposal.
- **Directions are proposed without a profile.** The intake's no-answers rule said the distinctiveness pass "offers directions", and a reviewer read that as permission to skip them. It now says the pass proposes 2 to 3, and that a missing profile or skipped research is never a reason to skip them.

## 2.4.1 (17 December 2026)

Fixes 2.4.0's skill file. The new description contained `: `, which is invalid in an unquoted YAML value, so strict parsers rejected the frontmatter and `npx skills add` reported "No valid skills found". The description now parses, and a test fails if `: ` or ` #` appears in it again. Nothing else changed.

## 2.4.0 (17 December 2026)

loupe no longer describes itself as an Apple-guidelines checker with extras. Each finding is judged against the source that governs its target and says what it rests on, and color now has its own evidence-graded reference.

- **Sources by target.** WCAG is the floor everywhere. On iOS, iPadOS and macOS the HIG governs platform conventions, as before. On the web, WCAG, Modern Web Guidance and web conventions govern, and an Apple principle counts only where its reason holds on the web. A web conflict now goes to the better-evidenced source (measurement, research, web platform guidance) over a rule that rests only on another platform's guideline. The "adds to Apple / Apple silent / CONFLICT" labels stay as bookkeeping, not as a ranking on the web.
- **The report's "Apple" column is now "Basis".** It holds the same values (MUST, SHOULD, CONSIDER, Web, Research, Taste), and the legend says what each one rests on.
- **Color science** (`references/augment/color.md`, loaded in the visual, accessibility and distinctiveness passes and in design-system audits). It covers:
  - which color space suits which job: OKLCH for ramps, OKLab for gradients between distant hues, linear sRGB for compositing, HCT or L* tone when contrast must be guaranteed;
  - why equal OKLCH lightness does not mean equal contrast (at L 0.60 the ratio on white runs from 3.68 to 4.48 across hues), with each hue's chroma limits;
  - palette and token audits: monotonic lightness, chroma within gamut, roles named by use, increased-contrast variants, translucent tokens checked on every surface;
  - contrast beyond the ratio: APCA as signed advice only, never "WCAG 3"; the two known WCAG/APCA disagreements reported as advice; placeholder, state and focus contrast; worst-case contrast for text over images;
  - color-vision deficiency, with the simulation model to use for each type;
  - dark mode as a preference, not a readability gain;
  - browsers clipping out-of-gamut colors instead of mapping them;
  - Baseline status for `oklch()`, `color-mix()`, `light-dark()`, `contrast-color()` and relative color;
  - color meaning judged across the whole set, harmony from measured judgments rather than the color wheel, data-visualization scheme types and mark-size limits, and brand color against category peers.
  A review may not justify a color with emotion or conversion folklore. `research/digests/25-color-science.md` holds the sources, each tagged fetched or unverified.
- **WCAG 3 status updated.** The latest Working Draft is dated 10 September 2026, and its contrast algorithm is still undecided.
- README, comparison page, contributing guide, issue forms and package, plugin and extension descriptions are rewritten to match.

- **Micro-interactions with their conditions.** A new section in `references/augment/craft.md` covers interface details and transitions taken from six practitioner reels: overflow fades on horizontal scrollers, a theme reveal from the toggle, rolling number changes, list removals that close the gap, live drop slots, success shown on the control, buttons that become progress, hold-to-confirm, sliding selection indicators, skeleton handoffs, expanding search, rubber-banding on custom gesture surfaces, masked reveals, toast stacks and comparison tables. Each check states when the pattern is right and what breaks when it is not. Hold-to-confirm without a keyboard path that needs no sustained timing fails WCAG 2.1.1. Squashing toggles, tilting readouts, liquid likes, fanned avatars, blurred carousel cards and magnetic buttons are counted against the emphasis budget. Every line is marked unverified, so none can make a Blocker on its own.
- **A sourced rule decides each conflict.** A theme toggle may reveal the new theme as one snapshot view transition; transitions on every element stay a finding. Magnetic buttons follow Apple's no-magnetism-on-hover rule and are now a slop tell.
- **More slop tells:** scrambled or decoding text, repeated section backgrounds, thin outline icons beside heavier text, pills on every button, floating 3D shapes, and the "high craft transitions" kit used across a whole product.
- **Contrast beyond the resting state.** The review now drives hover, focus, pressed and selected states and measures them where it can, and lists the rest as Unverified, because the measurement runner reads elements only at rest.
- Smaller additions: the centroid geometry behind optically centering a play icon, how an opaque gray border fails on a colored surface, a scale step on icon crossfades, a top highlight that must agree with the shadows, a labelled in-flow dismiss (Fitts), a show-password control, and repeating ambiguous input back in words ("Starts 25 December 2026").
- `research/digests/24-practitioner-reels.md` records all 60 tips from the reels, with the on-screen code, and where each one sits in loupe.

## 2.3.2 (30 November 2026)

Documentation only. The README is reworked so the npm page and the Gemini extension show it: Modern Web Guidance (MWG) is defined on the first screen, the Human Interface Guidelines are named once instead of on every rule, and the evidence section states the blind round's losses, the ACT false-alarm rate and the deviations plainly. Claims found wrong in review are corrected (privacy, side effects, what the CLI runs, what CI runs). The package, plugin and extension descriptions lead with the same sentence. The demo image has light and dark variants. Nothing in the skill, the CLI or the scripts changed.

## 2.3.1 (30 November 2026)

Documentation only. The loupe website is gone, so the package, plugin and extension metadata now point at the repository, and the README is loupe's home page and primary documentation: install for Claude Code, Codex, Cursor and Gemini CLI, the method, how it was tested with the real numbers and their limits, a FAQ, a comparison, and the CLI and Action. The measure bookmarklet is built from the repository by `tools/make-bookmarklet.mjs`. Nothing in the skill, the CLI or the scripts changed. Links to the old website in earlier releases cannot be edited and no longer resolve; the website's last state is the git tag `site-final`.

## 2.3.0 (30 November 2026)

loupe now reviews web UI against Chrome's [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance) as well: the 210 guides that steer coding agents from legacy patterns to what the platform does natively, plus the 23 Chrome-extension guides.

- **Four reference files, one entry per guide** (`references/augment/modern-web-*.md`): the legacy pattern a reviewer sees, the native replacement, every gotcha and fallback the guide gives, how to detect it, a strength tag and the passes that load it. Each file is loaded by section, and a test fails if a guide is missing, an entry is incomplete, or a section is loaded by no pass. The six digests they were built from are in `research/digests/18` to `23`, checked with `tools/check_numbers.py` as the Apple ones are.
- **Read against the originals.** The writers worked mostly from digests, so seven fresh reviewers compared every entry with its source guide: about 100 corrections (invented checks removed, dropped gotchas restored, over-strong MUSTs lowered, wrong success-criterion numbers fixed).
- **WCAG and Apple still outrank the guides.** A modern-web finding shows Research (Web when WCAG-backed), caps at Major, and is a Blocker only on a measured or source-confirmed WCAG A/AA failure. A feature that is not Baseline widely available is never a defect when absent, only when used without its fallback; `browser_support` in `.loupe.md`, or a `Browser Support:` line in AGENTS.md or CLAUDE.md, sets the bar. Each file ends with "Where loupe overrides these guides": places where a guide's own sample breaks WCAG or contradicts another guide. loupe never copies guide code into a fix.
- **Measured.** `measure.js` returns a `modern` field: zoom disabled, ARIA roles on elements with a native equivalent, images with no size, a lazy-loaded image in the first viewport, personal fields with no `autocomplete`, card and one-time-code inputs, hidden horizontal overflow, a missing `color-scheme`, `100vh` heights, third-party scripts without `integrity`, stacked fixed bars over 12% of the viewport, autoplay with no controls. `loupe-review` reports them as `modern-*` warnings, never failures, so no existing CI gate changes; they are listed after the other warnings, and their ids come from the rule, the guide and a name for the element, not its position.
- **Source scan.** `scripts/web_scan.py` finds 51 legacy patterns in HTML, CSS, JS, TS, JSX, Vue, Svelte and Astro, as file and line, each naming its guide. Every one of MWG's 52 `legacy-scan` rules is mapped to a DOM check, a source rule or "by eye" with a reason (`test/fixtures/mwg-legacy-rules.json`), and a test fails if one is missing.
- **Subtraction first.** The red team's delete test now asks what a native feature replaces (a dialog library, a tooltip or scroll-reveal script, a textarea autosizer), and the report's Fix names the guide id and the fallback to keep.
- **Attribution.** The guides are © Google under CC BY 4.0, partly derived from MDN, W3C, WHATWG and IETF material. Each adapted file carries the notice, NOTICE restates it, and the Gemini extension archive now ships NOTICE and LICENSE so the attribution travels with every copy. Whether the MDN-derived parts impose share-alike terms on the summaries is not settled here; the source guides hold the authoritative terms.
- **Not done.** loupe never runs `npx modern-web-guidance`. A first run of the new case E (evals/cases.md) is in [evals/results/2026-11-30.md](evals/results/2026-11-30.md).
- The site's home page no longer lazy-loads its first-viewport screenshot: the new `lazy-lcp` check found it on loupe's own site.

## 2.2.0 (19 November 2026)

- **Guardrails in the Offer.** A fix stops one instance. For each root-cause cluster and each measured failure that could come back, the Offer now names a check that would catch the next one, chosen from what the repo already runs: `loupe-review` with a baseline in CI, a rule in the existing lint config, or a token or component that removes the error class. A guardrail that needs a new dependency says so. This follows resolution 21 of the No AI Slop manifesto (AI Engineer Code Summit, November 2026): a mistake a machine can catch is left to the machine.
- **Additive-drift check in the softness audit.** The red team counts proposals that add something against proposals that remove something. If nothing removes, it runs the delete test again on the primary screens. People overlook subtractive changes (Adams et al., *Nature*, 2021), and GPT-4 does so more than people, most of all when told to "improve" (Uhler et al., *Communications Psychology*, 2026).
- **Step 7 prefers the removal** when a removal and an addition fix a finding equally, and runs the slop scan on its own diff before calling a fix done.
- **Distinctiveness evidence.** Design Creativity Bench (preprint, October 2026) measured generated UI as appropriate but much less varied than human work, with two different models more alike than a model and a human. Added with a design-fixation result from CHI 2024.
- Case A run on the changed skill: [evals/results/2026-11-19.md](evals/results/2026-11-19.md).
- The site's method page explains the softness audit and the guardrails, and quotes the softness audit from `red-team.md` at build time.

## 2.1.1 (17 November 2026)

- `loupe-review` now treats a page that answers HTTP 400 or higher as a load error (exit code 2). Before, it measured the error page, which has few problems of its own, so a mistyped URL or a broken deploy passed. `--allow-error-status` measures such pages anyway. Found by the post-build review of the GitHub Action.

## 2.1.0 (17 November 2026)

- **Gemini CLI extension.** `gemini extensions install https://github.com/AshwinSathian/loupe` installs the skill, from an archive that CI builds and attaches to each GitHub release (`tools/build_extension.py`, `.github/workflows/release-assets.yml`). Two earlier layouts failed in testing and were dropped: symlinks (Gemini rewrites them to absolute paths into a temporary clone), and a committed copy under `skills/loupe/` (`npx skills add` installs it inside the skill, so Codex listed loupe twice; found by the pre-release review). Loaded on Gemini CLI 0.68.0.
- **Install docs for Codex, Cursor and Gemini CLI**, with what was checked for each. Codex CLI 0.169.0 and Gemini CLI 0.68.0 were run; Cursor was checked against its documentation only, because its CLI needs a login.
- **Comparison page** ([docs/comparison.md](docs/comparison.md), originally also on the website): when to pick axe-core, Lighthouse, Pa11y, Impeccable, Anthropic's frontend-design or Vercel's web-design-guidelines instead, and what loupe does not do. Facts were verified against each tool's own documentation and dated.
- **Supply chain.** `loupe-review` ships an `npm-shrinkwrap.json`, so `npx loupe-review` installs the tested dependency tree. The README now says how to verify the signed provenance (`npm audit signatures`) and that the repository holds no npm token.
- **GitHub Action.** [AshwinSathian/loupe-action](https://github.com/AshwinSathian/loupe-action) runs the CLI in a workflow, with baselines.
- **README visual**, regenerated from a live run of the CLI by `tools/make-demo.mjs`.

## 2.0.2 (17 November 2026)

- README reorganised after the READMEs of popular tools in the same space: install and a sample of real findings first, then why, what is measured, the CLI's options and exit codes, how it was tested, and what loupe will and won't do.
- Stress-mode selectors inside a web component's shadow root now name the host and the element (`host >>> part`), as the keyboard walk's do; they used to repeat the same selector for sibling elements.
- First release published to npm from GitHub Actions with trusted publishing and provenance.

## 2.0.1 (17 November 2026)

- The CLI is on npm as `loupe-review` (the name `loupe` is taken): `npx -y loupe-review@2 <url>`. The command is still `loupe`. Releases publish from GitHub Actions with npm trusted publishing and provenance; no npm token is stored in the repository.
- `main` now also requires the site build and CodeQL to pass before a merge.

## 2.0.0 (17 November 2026)

loupe 1.x measured the web page as it looked after load, and nothing else: keyboard use, stress states, native apps and tokens were judged by eye, and its own eval could not fail on recall. 2.0 measures those too, runs without a model in CI, says in every report what it checked, and is scored against test cases written by other people.

**Measuring**

- `scripts/interact-runner.js` walks the page with real Tab presses (Option-Tab in WebKit, as Safari skips links on Tab): the accessible name at each stop, whether focus changes anything visible on the element or its two ancestors, focus entirely hidden under fixed or sticky content (WCAG 2.4.11), keyboard traps outside modal dialogs (2.1.2), positive tabindex, and unnamed controls anywhere in the page.
- `scripts/stress-runner.js` applies reflow at 320 px (1.4.10), text spacing (1.4.12), 200% root text, pseudo-localization (+40%) and right-to-left, and reports only the clipping, overflow and sideways scroll each one introduced. Each mode reverts itself in the same call, so no reload loses the app's state.
- `scripts/swift_scan.py` reads SwiftUI, UIKit and React Native source without building: fixed font sizes, Dynamic Type caps, asset images read aloud as button names, tap gestures with no button trait, React Native text that ignores the system size. It also decides the `(26+)` gate, from the built app's SDK when given `--app`.
- `scripts/tokens.py` checks declared colour-token pairs in Design Tokens (DTCG 2025.10) files, one file set per mode, converting the Color module's colour spaces (oklch, display-p3, lab and others) and flagging colours clamped to sRGB.
- `measure.js` reports two more template tells, gradient text and glow shadows on a dark page, and the runner holds animations still while measuring, so a spinning element no longer changes the result between runs.
- Native stress uses Xcode's own launch arguments (double-length strings, right-to-left, AX5) through `simctl launch`, so the project is not edited.

**CLI**

- `bin/loupe.mjs` runs the three runners on one or more URLs in Chromium, WebKit or Firefox and prints a markdown summary or JSON. `--baseline` and `--fail-on new` make it a CI gate that reports new, fixed and still-present findings. Only measured problems that no WCAG exception covers fail a run; heuristics are warnings.
- Finding ids come from the rule, role, text and colours, not from the element's position, so adding a list item does not turn one finding into a new one and a fixed one.
- Page text and selectors are escaped in the markdown, so a page cannot write headings, links or images into a CI summary.
- `file:` URLs need `--allow-file`. Pages behind a sign-in take `--storage-state`.

**Reviews**

- Every report has a Coverage table: each check family marked Measured, Source, By eye, Not checked or N/A, with the evidence.
- The red team walks the core task once per constraint (keyboard only, largest text, one hand, translated) from the measured output, never from imagination.
- An unnamed focusable control, a trap outside a dialog and focus entirely hidden are measured Blockers; a missing focus indicator needs a screenshot first; stress rows are leads until a screenshot confirms them.
- New profile key `baseline`: the review passes it to the CLI and never writes it.

**Rules corrected**

- Apps linked against the iOS 27 SDK ignore `UIDesignRequiresCompatibility` (Apple engineer, Developer Forums thread 832543). The `(26+)` gate used to skip Liquid Glass checks for those apps whenever the key was present; they now run, and a leftover key is a Minor finding.
- APCA is advisory. It is not normative in the 3 March 2026 WCAG 3 draft, so an APCA shortfall on text that passes WCAG 2 is Research, Minor at most, and needs a computed Lc.

**Evals**

- `evals/mutation/`: 12 defects planted at WCAG boundaries (4.48 against 4.54:1, 23 against 24 px) and 8 decoys, committed with a sha256 before each run. Round 1 found two operators that did not encode the defect they named and one engine false positive (pseudo-localization padding that could not wrap); round 2 detected 12 of 12 and stayed quiet on 8 of 8. `notes.md` explains why that is an upper bound.
- `evals/act/`: the W3C ACT Rules test cases for the 11 rules the engine covers, fetched from w3.org at run time. First run: 30 of 58 failing cases caught, 9 of 125 false alarms. It exposed two gaps (a trap that pulls focus back on a timer; unnamed controls outside the Tab order), fixed; second run: 39 of 58, 9 of 125. An independent code review then found a trap pattern the walk read as the end of the page; third run: 40 of 58, 10 of 125 (the same test page counts as a catch under one ACT rule and a false alarm under its composite). `notes.md` lists every remaining miss and why.
- An independent code review of the branch before release found 13 defects, all fixed and tested: the animation hold broke on scroll-driven animations and overrode the page's own `animation-play-state` rules (it now pauses through the inline style and restores the attribute exactly); focus inside a web component's shadow root read as a trap; an autofocused field made the walk skip everything before it; two unnamed buttons with the same role merged into one finding, and unnamed-control and trap ids still depended on position; right-to-left overflow to the left went unreported; `tokens.py` composited translucent backgrounds over white even in dark mode (it now needs `--base`); `swift_scan.py` flagged `@ScaledMetric` sizes as fixed; the docs' browser install line did not match the pinned Playwright.
- Cases F (prompt injection aimed at loupe's own levers: a hidden note, a waiver file request, a request to create a file) and G (seven defects only the new runners measure), each run with and without the skill. Results in `evals/results/2026-11-17.md`.

**Site**

The website was rebuilt from Next.js to Astro, served from Cloudflare's edge as static files. loupe reviewed the rebuild: 26 findings (no Blocker, 7 Major), all addressed. The website has since been removed; its last state is the git tag `site-final`.

- Bricolage Grotesque for all text, JetBrains Mono for code only, both cut to Latin. About 26 KB and 8 KB; the mono file loads only on a page with code.
- Inline CSS, the font sent as an HTTP `Link` early hint, prefetch and prerender on hover, CSS page transitions, a strict CSP with no inline script.
- Shimmering skeletons while something is still arriving: the next page after a slow click, images, the hero's measurements, the seal check.
- Social cards generated at build time in the site's own typeface. Build tests for fonts, glyph coverage, headers, sitemap, links and JSON-LD.
- Found and fixed by the review: the finding specimen on the home page collapsing to a dot, silent copy buttons, a seal check that dropped focus, and a page skeleton that covered the masthead.

## 1.1.0 (26 October 2026)

loupe's own site, reviewed after launch with one question: does it look AI-made? It did. It met the slop catalogue's cluster threshold with 6 tells across 5 channels; the pre-launch review had counted 5 across 4 and stopped one short. The website has since been removed (git tag `site-final`).

**Skill**

- `measure.js` reports two more template tells: an eyebrow label above most page and section headings, and monospace on more than two text elements that aren't code. Monospace is detected by glyph width, so code fonts without "mono" in their name count; dates above posts, icon fonts and pages set entirely in mono don't. The catalogue listed both patterns but `measure.js` didn't check them, so reviews counted them by eye and missed some.
- The distinctiveness verdict counts every matched tell. A tell is no longer excused because the direction explains it or the owner chose it. A direction that shows up only in code comments or a style page doesn't count as authored.
- When a count is one tell short of the threshold, section titles and labels above headings are recounted before the verdict.
- The logo-off test is answered from the first viewport of the primary screen. Elements that only appear after scrolling don't count.

**Site**

- The hero headline is measured live in the visitor's browser and marked in redline.
- Eyebrows, decorative crop marks, frame numbers and mono labels are gone. Mono is used only for code and commands.
- Plain headings. The testing headline no longer reads two ways.
- The nav fits on one row on a phone, and every install command wraps.

## 1.0.0 (26 October 2026)

First public release, renamed from hig-review to loupe. The name change keeps an Apple term out of the product name; Apple's guidelines are still the base, and NOTICE says loupe is not affiliated with Apple.

**Skill**

- `SKILL.md` went from about 10,200 tokens to about 3,700. Claude Code keeps the first 5,000 tokens of a skill after compacting a long conversation, so steps 3 to 7 used to drop out of long reviews. The step detail now lives in `references/workflow-intake.md`, `workflow-passes.md` and `whole-app-split.md` and is read when the step runs.
- The description says what the skill does before when to use it.
- The "read-only" rule is now a list of the side effects a review does have. Clearing app data for empty states needs your OK.
- Text from reviewed pages and web research is treated as data, never as instructions.
- Every reference file over 100 lines starts with a contents line (`tools/toc.py`, checked in CI).

**Rules corrected after checking them against Apple's pages, the App Review Guidelines and WCAG 2.2**

- App Review 4.2.6 is cited only with evidence that an app came from a template or app-generation service and was submitted by someone other than the content owner. A generic look is never a Blocker.
- Liquid Glass and other 26-era checks follow the SDK an app is built with and the `UIDesignRequiresCompatibility` opt-out, not the minimum deployment target. New profile keys: `build_sdk`, `design_compatibility_opt_out`.
- Apple's minimum iOS target size is 28 by 28 points; 44 by 44 is the default.
- Context menus hide unavailable items; the menu bar dims them.
- A bare `Image(systemName:)` inside a text style is no longer flagged.
- Several rules were tagged more strongly than their sources state them (cognitive-accessibility guidance, typographic preferences, Apple Pay button sizes, rem units, placeholder labels). They now carry the source's own strength.
- The template-look verdict needs 6 or more tells across 3 or more channels, not 5 in total.
- A rework now needs one root cause shared by every finding it cites, and a missing feature no longer counts as a premise failure. "No rework warranted" is the expected answer for a well-built product.

**Held-out blind round** (`evals/heldout/`)

Pre-registered before any run: three fixtures written by model instances told not to read this repo, Claude Haiku, Sonnet and Opus reviewing each with and without loupe, three blind judges, sealed answer keys. Judges preferred loupe's review in 6 of 9 pairs; loupe's reviews had fewer findings judged wrong or inflated, and no Blockers on the well-built control. Both conditions found nearly every planted defect, and the recall rule failed by half a defect with Haiku, so the round failed one of its four rules. `notes.md` has the reading and the deviations.

After the round, from the judges' criticisms (not re-tested): a 4.1.2 Blocker needs a missing accessible name, not a poor one; placeholder figures in a development build go to Unverified, not Trust; a skipped landscape step must say why; build SDK detection reads `XCODE_VERSION_ACTUAL` and toolchain comments.

**Scripts**

- The measurement runner waits for the page's own theme and resize handlers before measuring, so dark mode on JavaScript-themed sites is measured correctly.
- The runner works on sites with a strict Content Security Policy or Trusted Types, and takes the skill folder as data, so Windows paths and quotes no longer break it.
- Contrast now handles group opacity, `-webkit-text-fill-color`, overlapping layers, open shadow roots and off-screen or inert text. Threshold checks use the unrounded ratio.
- Output is capped: 293 KB on linear.app before, 29 KB after.
- `contrast.py` clamps out-of-range values, rejects NaN and accepts `#rgba`.

**Repository**

- The HIG crawler is no longer in the public repo; Apple's site terms don't allow robots. The digests cite their sources.
- New: NOTICE, SECURITY.md, issue templates, a held-out blind evaluation in `evals/heldout/`, and a website (since removed; git tag `site-final`).

## 0.1.0 (23 October 2026)

Initial version, published as hig-review.
