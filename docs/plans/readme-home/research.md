# README research for loupe

Fetched 2026-11-30. READMEs via `gh api repos/OWNER/REPO/readme`, docs via WebFetch or raw github/docs source. Line counts are of the raw README at fetch time. Items marked UNVERIFIED could not be fetched; nothing is filled from memory.

## 1. Guidance (what is actionable)

**GitHub README docs** (docs.github.com, About READMEs)
- Answer five things: what it does, why it is useful, how to get started, where to get help, who maintains it.
- Keep it to what people need to start using and contributing; longer docs go elsewhere.
- Shown file is the first found in `.github/`, then root, then `docs/`. Content past 500 KiB is truncated.
- Use relative links (`docs/X.md`, `/path` from repo root); link text must stay on one line. Absolute links can break in clones.
- Outline panel and heading anchors are generated automatically, so headings are the navigation.

**Standard Readme spec** (RichardLitt/standard-readme)
- Fixed order: Title, Banner, Badges, Short description, Long description, ToC, Security, Background, Install, Usage, API, Contributing, License (last).
- Short description: own line, no heading, under 120 characters, same text as the package `description` and the GitHub description.
- Install and Usage each need a code block; a CLI needs a CLI usage block. ToC required unless README is under 100 lines.
- Banner directly after title, linked to a local image. Badges newline-delimited, no heading.
- Contributing must say where to ask questions and whether PRs are accepted.

**Make a README** (makeareadme.com)
- Name that makes the purpose clear; description says what it does and how it differs from alternatives.
- Visuals (screenshot/GIF/video) to show usage; usage starts "with the smallest useful example" plus expected output.
- Installation explicit enough for beginners, with a Requirements subsection.
- Says "too long is better than too short"; if it grows, move detail to a wiki or site. (Disagrees with the GitHub advice to stay small; resolve by linking out.)
- Say project status at the top if development slowed.

**Diataxis** (diataxis.fr; the home page only names the four types, the compass page gives the rule)
- Two questions sort any page: action or cognition, acquisition or application. Do/learn = tutorial, do/work = how-to, think/work = reference, think/learn = explanation.
- A README is a front door, not all four. Lead with a how-to ("get it running") and point to tutorial/reference/explanation pages.
- Do not mix types in one section: install steps (how-to) should not stop to explain method (explanation). Put the explanation under its own heading or on the site.
- Reference (flags, exit codes, config) is lookup material; keep it as tables or link out.

**Google developer documentation style guide** (developers.google.com/style/highlights)
- Second person ("you"), active voice, friendly but not frivolous.
- Sentence-case headings; numbered lists for sequences, bullets otherwise.
- Descriptive link text (not "here"); code-related text in code font.
- Alt text on every image; vector or high-resolution images where practical.

**Write the Docs** (beginners-guide-to-docs; the only README-specific page I fetched)
- README is often the first contact, so it must be solid; `README.md` or `.rst` so hosts render it.
- Order: project name and purpose with a short code example of a common use, features, install (basic case, few lines, link out for caveats), contribute, support, license.
- Install: "keep it to a few lines" and link to a fuller page for caveats.

## 2. Excellent READMEs compared

"First screen" = what is visible before the first heading or first install command. "To success" = how far from the top the first runnable command is. "Cross-tool install" = how multiple platforms/agents are handled.

| Repo | Lines | First screen | To success | Cross-tool install | Images | Leaves out |
|---|---|---|---|---|---|---|
| ripgrep | 541 | Name, 8-line what/why paragraph, 3 badges, doc quick-links | install section after a screenshot and benchmark block (~line 45+) | Per-OS sections, binary releases | 1 screenshot, benchmark text | Tutorial (links GUIDE.md, FAQ.md) |
| uv | 326 | One-line tagline, badges, benchmark chart (picture dark/light), 11 highlights | Installation at ~line 44: `curl ... \| sh`, Windows PowerShell, pip, pipx | curl/PowerShell/pip/pipx, then Homebrew etc. | 1 benchmark SVG/PNG pair | Config detail (docs site) |
| ruff | 454 | 6 badges, Docs/Playground links, tagline, benchmark chart, emoji feature list | Install section after features (not measured) | pip, standalone, brew etc. | 1 chart pair | Rule list (links 900+ rules) |
| Biome | 194 | Banner (picture dark/light), badges, language-switch row, bolded claims with numbers ("97% compatibility", "750 rules") | Not on first screen; install is in docs | Defers to biomejs.dev | Banner, sponsors | Install, usage (docs site) |
| Playwright | 318 | Name, one-sentence what, docs links, **table of 5 entry paths with install command each** | Table row is the command: `npm init playwright@latest` (~line 12) | Table by use case (Test, CLI, MCP, Library, VS Code) | 2 | API reference |
| Vite | 66 | Logo (picture dark/light), 4 badges, one-line pitch, link list | None in README; points to docs | None | Logo only | Everything except pointers |
| htmx | 108 | Logo, 5 badges, "introduction" paragraph, size ("~14k min.gz"), motivation as 4 questions | Quick start at ~line 32: a `<script>` tag + an attribute | CDN tag, npm | Logo | API (docs site) |
| Starship | 402 | Logo, badges, nav (Website, Installation, Configuration) | Install 3 steps (install, shell init, configure) starting ~line 102 | Per-OS and per-shell blocks, big | 22 image refs (screenshots, badges) | Config reference |
| lazygit | 631 | Sponsor banner (above the product), logo, tagline, **demo video** | Install at ~line 240 after feature GIF tour | Many package managers | Video + per-feature GIFs | Keybinding list (separate doc) |
| bat | 949 | Logo, badges, nav row, feature sections with screenshots | Install at ~line 243; usage `bat file` earlier at "How to use" | ~25 per-distro sections | Screenshots | Config internals (links) |
| axe-core | 196 | 7 badges, one-line what, "finds on average 57% of WCAG issues automatically" | `npm install axe-core` at ~line 25 | Per-integration (npm, MCP server, linter) | Badges only | Rule docs (linked) |
| Lighthouse | 484 | Title, one-sentence quote, **link TOC** | "Using Lighthouse in Chrome DevTools" first, CLI after | 4 modes: DevTools, extension, Node CLI, Node module | 6 | Audit details |
| Pa11y | 998 | One-line what, then **two runnable snippets (CLI and JS) in the first 14 lines** | Line ~7: `pa11y https://example.com` | Node/OS requirements | Few | None (README is the full reference) |
| anthropics/skills | 96 | Note, skills.sh badge, "Skills are folders of instructions..." | Claude Code `/plugin marketplace add anthropics/skills` at ~line 33 | Claude Code, claude.ai, API as three sections | 0 | Per-skill docs (in each SKILL.md) |
| pbakaus/impeccable | 254 | Tagline, `npx impeccable install` (line ~6), agent list, **before/after image table** | Line 6-8: one command, then `/impeccable init` | One `npx` installer detects tools; plugin routes in a `<details>` | Before/after comparison | Per-tool detail (collapsed) |
| obra/superpowers | 400 | One-sentence pitch, TOC listing 16 tools | Claude Code first install at ~line 56 | One H3 per harness (Claude, Codex, Cursor, Gemini, Copilot, ...), each with its own commands | None | Skill reference |
| upstash/context7 | 160 | Cover image, Add-to badges, "Without Context7" / "With Context7" lists, prompt examples | `npx ctx7 setup` at ~line 44 | Single `npx ctx7 setup`, flags `--cursor --claude --opencode`; manual MCP URL link | Cover | Client matrix (linked page) |
| GoogleChrome/modern-web-guidance | 667 | Logo, one-line what, stewardship line, link row, **Quickstart: `npx modern-web-guidance@latest install`** | Line ~15; also "Try it out without installing" (`search`, `retrieve`) | Wizard first; `npx skills add`, `gh skill install`, others in 12 `<details>` blocks | Logo + icon per heading | Per-guide content (in the guides) |
| addyosmani/web-quality-skills (extra, closest peer) | 281 | Tagline, stack-agnostic claim, skills table with "use when" prompts | Not measured | Skills CLI | None | Per-skill detail |

Takeaways, one line each:
- ripgrep: lead with proof (benchmarks) and push install/guide to linked files.
- uv: a chart plus a bullet list of "replaces X, Y, Z" earns the claim; install at ~line 44.
- ruff: same pattern as uv; parity with named tools is the credibility line.
- Biome: numbers in bold sentences ("97%", "750 rules") do the selling; install lives in docs.
- Playwright: a table of entry paths with the install command per path is the best multi-surface pattern seen.
- Vite: a 66-line README is acceptable when a docs site exists and the README says so.
- htmx: motivation as questions plus a two-line quick start; size stated as a number.
- Starship: install is staged as steps (binary, shell hook, config); each step is checkable.
- lazygit: a real demo video does what prose cannot; sponsor-first is a mistake to avoid.
- bat: per-distro install sections work but run 700 lines; hide them behind a link or `<details>`.
- axe-core: an honest limit on the first screen ("57% of WCAG issues, rest needs manual review") builds trust; same applies to loupe.
- Lighthouse: lists every way to run it (DevTools, extension, CLI, module) up front; the CLI/module split mirrors loupe's skill/CLI/Action split.
- Pa11y: CLI and library snippets within 14 lines; fastest time to first run seen.
- anthropics/skills: minimal, spec-pointer README; plugin marketplace is the Claude Code install.
- impeccable: one-command installer + before/after image + plugin routes collapsed; best agent-skill pattern seen.
- superpowers: one heading per harness is clear but forces ~330 lines of install; no images.
- context7: "Without / With" framing and one setup command, flags per agent.
- Modern Web Guidance: Quickstart at the top, "try without installing" next, alternatives collapsed; a measurable eval snapshot is included.

## 3. GitHub rendering features

Source: docs.github.com basic-writing-and-formatting-syntax and creating-diagrams (fetched); items marked UNVERIFIED were not on the pages I fetched.

| Feature | Exact syntax | Gotcha |
|---|---|---|
| Outline | No syntax; the Outline icon (top right of the rendered file) lists headings | Built from headings, so heading text is navigation. |
| Alerts | `> [!NOTE]` then `> text`. Types: NOTE, TIP, IMPORTANT, WARNING, CAUTION | "Cannot be nested within other elements"; docs say 1-2 per article, not consecutive. Renders as a plain blockquote with literal `[!NOTE]` in other viewers (see section 4). |
| Collapsible | `<details><summary>Title</summary>` blank line, markdown, `</details>` | Page I fetched had no `<details>` section (the collapsed-sections doc 404s at that path), so syntax is UNVERIFIED against current docs. Used in practice by impeccable and modern-web-guidance READMEs (both fetched). Needs a blank line after `<summary>` for markdown inside to render. |
| Mermaid | Fenced block with identifier `mermaid` | Renders in files, issues, PRs, wikis, Discussions. Third-party Mermaid plugin syntax can error. `info` alone in a mermaid block prints GitHub's Mermaid version. Zero of the 18 READMEs fetched use it. |
| Dark/light image | `<picture><source media="(prefers-color-scheme: dark)" srcset="d.svg"><source media="(prefers-color-scheme: light)" srcset="l.svg"><img alt="..." src="l.svg"></picture>` | Docs say only "The `<picture>` element is supported." Pattern confirmed in uv, ruff, Biome and Vite READMEs. `#gh-dark-mode-only` / `#gh-light-mode-only` URL fragments: NOT in the current docs page (grep of the source found no mention); treat as legacy and use `<picture>`. |
| Heading anchors | `[text](#heading-text)`: lowercase, spaces to hyphens, punctuation removed; duplicates get `-1`, `-2` | Emoji or markup in headings changes the slug (Starship links `#🚀-installation`). Renaming a heading breaks inbound anchors. Custom anchor: `<a name="x"></a>` (not in outline). |
| Relative links/images | `docs/media/x.png`, `/docs/x.md` (repo root) | Resolved per branch on GitHub; npm and other viewers do not (section 4). |
| Social preview | Repo Settings > Social preview > Edit > Upload | PNG/JPG/GIF under 1 MB; 1280x640 recommended, 640x320 minimum. Docs mention no API. Verified: GraphQL exposes `usesCustomOpenGraphImage` and `openGraphImageUrl` read-only (loupe currently `usesCustomOpenGraphImage: false`). I found no REST or GraphQL mutation to set it. Treat as manual UI step. |
| Description / website / topics | Description and Website in the About gear ("Edit repository metadata"); topics there too | Topics: lowercase letters, digits, hyphens; 50 chars max; 20 max; admin only. Both settable by API (`gh repo edit --description --homepage --add-topic`); loupe's GraphQL result shows description, homepage and 20 topics already set (at the 20 cap). Standard Readme wants the description to equal the README short description. |

## 4. Rendering outside GitHub

**npm package page**
- Shows `README.md` from the package root; updates only when you publish a new version (docs.npmjs.com/about-package-readme-files). loupe-review's registry record carries a 26,862-character readme and `repository.url` = `git+https://github.com/AshwinSathian/loupe.git`.
- Could not fetch npmjs.com (Cloudflare 403 for WebFetch and for the Playwright browser), so rendered output is UNVERIFIED by observation.
- Relative links/images: npm's renderer is `npm/marky-markdown` (archived 2024-02, last push 2024-02-26; the live site may have changed). Its README states it "converts relative GitHub links to their absolute equivalents" and "converts relative GitHub images sources to their GitHub raw equivalents", and takes the npm `package` object (repository URL) for this. So the rewrite is documented, requires a GitHub `repository` field, and applies only to GitHub URLs. Current site behavior not confirmed.
- Sanitization: marky-markdown uses `sanitize-html` ("removes broken and malicious user input"). The exact allow-list for `<details>`, `<picture>`, alerts and mermaid was not verified. Safe assumptions: tables, fenced code, badges render; alerts degrade to blockquotes with a literal `[!NOTE]`; mermaid shows as a code block. Use absolute `https://raw.githubusercontent.com/...` image URLs if the image must work on npm without relying on the rewrite.

**Installers and directories**
- Claude plugin marketplace (`/plugin`): the details pane shows the plugin's description and a "Will install" component list, plus context-cost estimates for official-marketplace plugins (code.claude.com discover-plugins). No README rendering is mentioned. Description comes from the manifest/marketplace entry, so write it as the README short description.
- skills.sh (`skills.sh/anthropics/skills`): shows install command `npx skills add anthropics/skills`, skill count, install counts, and a per-skill list with links. The fetch did not show README or SKILL.md content; whether it renders either is UNVERIFIED.
- Gemini CLI extensions: gallery at geminicli.com/extensions/browse/; indexed by a crawler that looks for the `gemini-cli-extension` GitHub topic, 24-48h delay (docs/extensions/releasing.md in google-gemini/gemini-cli). What the gallery card shows of the README is UNVERIFIED (the gallery page was too large to fetch).
- Cursor: not fetched; UNVERIFIED.
- Consequence: only the GitHub page and (probably) npm show the README. Every other surface shows a short description. So the first sentence, the repo description, the npm `description` and the plugin/extension manifest description should be the same sentence (the Standard Readme rule).

## 5. Rubric for a skill + CLI + Action README

Each is pass/fail.
1. **First screen**: within the first ~25 rendered lines it states what it is, who for, why (the problem), and one piece of proof (a number, a result image or a named comparison).
2. **One-sentence match**: first README sentence, GitHub description, npm `description` and plugin manifest description are the same claim (Standard Readme rule), and under 120 characters for the short form.
3. **Time to first success**: one install command and one example prompt/command appear before the first H2 or within 15 lines of the title (Pa11y, impeccable, Modern Web Guidance do this).
4. **Install per tool**: every supported agent has a copy-pasteable command, in one table or one heading each, and the primary path fits in one command; the other routes are collapsed (`<details>`) or in a table, not inline prose.
5. **Expected output shown**: after the example, the README shows what the user will see (an image of real output or a fenced sample), and says it is real if it is.
6. **Three surfaces separated**: skill, CLI (`loupe-review`) and GitHub Action each have a named section with a runnable snippet (Lighthouse's four modes pattern), and CI exit-code behavior is stated.
7. **Honest limits on first read**: a "what it will and won't do" line is reachable from the first screen (axe-core's 57% statement), not buried at the bottom.
8. **Evidence not adjectives**: every superlative or number has a link to its source or method (Biome, uv link to benchmarks).
9. **Images**: at most 2-3 images above the fold, each with alt text that says what it shows; dark/light via `<picture>`; any image that matters on npm uses an absolute URL.
10. **Renders everywhere**: no feature required to understand the page is GitHub-only; `> [!NOTE]` and Mermaid are decorations with a readable fallback; `<details>` blocks contain only secondary material; relative links resolve (checked).
11. **Length discipline**: README under ~250 lines for a project with a site, with reference and method moved to the site or `docs/` (Vite 66, htmx 108, Modern Web Guidance 667 is the upper bound seen for agent-skill peers); ToC present if over 100 lines (Standard Readme).
12. **Maintenance and trust last**: contributing, license, supply-chain (provenance) and maintainer info appear after install/usage and are one line or a link each; status/version badges limited to 6.

Check method: items 1-3, 7, 11 by reading; item 2 by grep across README, `package.json`, `plugin.json`; items 4, 6, 12 by heading list; item 10 by viewing on npm and GitHub; item 9 by `grep -c '<img\|!\['`.

## Closest references to loupe
1. **pbakaus/impeccable** (254 lines): same shape (design skill + CLI detector + multi-agent install); learn the single `npx ... install`, collapsed plugin routes, and before/after image.
2. **GoogleChrome/modern-web-guidance** (667 lines): skill + CLI, Quickstart plus "try without installing", alternatives in `<details>`, eval results snapshot as proof. Loupe already cites it.
3. **GoogleChrome/lighthouse** (484 lines) with **axe-core** (196) as the measurement-honesty reference: Lighthouse for the multi-mode (DevTools/CLI/module) structure, axe-core for stating the automated-coverage limit on the first screen. addyosmani/web-quality-skills (281 lines, 3,150 stars) is the nearest agent-skill peer in the same space.

## Current loupe README (for the rewrite): 288 lines
Sections: What a review looks like, Why, How loupe compares, Install, Other agents, Using it, What it measures, Modern web platform, CLI and Action, How it was tested, What it will and won't do, What a review touches, Supply chain, Repository, Keeping Apple digests current, Contributing, License. First screen: 6 badges, claim sentence, `npx skills add AshwinSathian/loupe`, example prompt, one terminal image. It uses no `<details>`, alerts or Mermaid. Install is already within 10 lines; the gaps against the rubric are length (288 vs ~250 target), limits only at section 12, and non-first-screen install for Codex/Cursor/Gemini.
