# loupe 3.1: plan

Status: in progress, 18 December 2026. Target version 3.1.0. Nothing here breaks 3.0: no baseline change, no flag removed.

## Why

The README states five limits and sends readers to other tools for four jobs. This plan takes each one and either removes it, narrows it, or decides to keep it and says why.

| README says | 3.1 does |
|---|---|
| No score | Stays without a score. Adds a ledger: per WCAG criterion, how many elements were checked, failed, or could not be measured. A score hides partial coverage; a ledger shows it. |
| Far fewer rules than axe-core | Runs axe-core when the project already has it (`--axe`) and merges its violations with loupe's. Closes the ACT cases that are cheap to close. |
| Reviews vary between runs | Measures the variance first (never measured). Then: each step names the checks it judged clear, so silence stops looking like a pass; findings with one cause are grouped. |
| Found no more defects than the model alone | Drives the page: activates controls and records what appears (toast, dialog, error, loading state). A model reading a static page cannot see these. Image checks switch on when the model says it looked, not by a start flag most agents left off. |
| Judges preferred the review without loupe on good work | Read the judges' answers first. Fix follows from what they say. |
| Broad WCAG gate across many pages: use axe-core | `--axe` and `--sitemap`. loupe is then one gate with both rule sets. |
| One score for accessibility, performance and SEO: use Lighthouse | Not covered. Performance and SEO are not design review. Lighthouse stays the answer. |
| Agent steered while it builds: use Impeccable | `loupe brief <words>` prints the checks for what is about to be built, as a checklist. `loupe scan <dir>` checks source in under a second, no browser, for an agent's edit loop. |
| Agent steered toward native features: use MWG | `loupe scan` runs the 51 source rules with guide ids on its own, with exit codes for CI. |

## Decisions

| # | Decision | Rejected | Why |
|---|---|---|---|
| D1 | axe-core is found in the project (`node_modules` from the working directory), never bundled | Add it as a dependency | One dependency today, pinned. A missing axe-core is one clear line, not an error. |
| D2 | State driving runs in its own browser context with every request that is not GET or HEAD aborted and recorded | Click in the measuring context | A review must not change server data. The aborted request is itself evidence: what the page does when a save fails. |
| D3 | State driving is on by default for loopback addresses, off elsewhere and off whenever a storage state (a signed-in session) is given; `--states` and `--no-states` override | On everywhere; a flag only | Agents leave optional flags off (vision in 3.0). Loopback is a dev page. A production page or a signed-in account is the user's call: only non-GET requests are blocked, so a GET that changes data would act on that account. |
| D4 | Vision is declared per step: the packet lists image checks apart, and they count once the answer says `"saw_images": true`. `--vision` at start still works. Over MCP a `view_image` tool returns a screenshot as image content, and calling it counts | Return images in every packet | A text-only client must not get image blocks. A model that can see proves it by looking. |
| D5 | `clear` (check ids judged and passing) is asked for in full packets and optional in compact ones. A check neither found, cleared nor skipped is listed in the report as not answered | A verdict object per check | Compact reviews peak at 27,000 of 32,000 tokens. A list of ids is the cheapest form that makes silence visible. |
| D6 | Findings are grouped by cause in the report, not merged in the ledger | Delete duplicates | Ids stay stable for baselines and for "fix F3". The table shows one row per cause with the others under it. |
| D7 | SARIF is one more output of the measuring CLI (`--sarif`), and of `review report` | A converter tool | GitHub reads SARIF for pull-request annotations; one writer in `lib/findings.mjs` serves both. |
| D8 | No performance or SEO measurement | Core Web Vitals in lab | Lab vitals from one run on a dev machine mislead, and Lighthouse does it properly. |

## Work packages

Each is built on its own branch from `feat/loupe-3.1`, with tests, and merged there. No new dependency in any of them.

### WP1: the measuring CLI (bin/loupe.mjs, lib/runner.mjs, lib/findings.mjs, scripts/)

1. `--axe`: resolve `axe-core` from the working directory; inject its source into the page after loupe's own measuring; record each violation node as a finding with rule `axe-<id>`, severity fail for WCAG A/AA tagged rules with impact serious or critical, else warn; drop one that duplicates a loupe finding on the same element and criterion. Without axe-core installed: exit 2 with one line saying how to install it. Summary line says how many rules ran.
2. ACT misses: `<input type=image>` with no alt, empty `<summary>`, and the one field and one link in `evals/act/notes.md`. Zoomed text clipped by overflow only if a real browser zoom can be driven; otherwise leave it and say so in the notes. `npm run eval:act` must not lose a caught case or gain a false alarm.
3. `--sarif <file>`: SARIF 2.1.0, one rule per loupe rule, one result per finding, location the page URL with the selector in the message and `partialFingerprints` from the finding id.
4. `--sitemap <url>`: read a sitemap (and a sitemap index one level deep), same-origin URLs only, capped by `--max-pages` (default 25), then measure them as if listed.
5. `loupe scan <dir>`: run `web_scan.py` and, with Swift present, `swift_scan.py`; print findings as file:line with the guide id; `--json`; exit 1 on a finding rated Major or higher, 2 on a usage error or missing python3.
6. Ledger: in `--json` and the markdown summary, per WCAG criterion: checked, failed, not measurable. Counts come from what the runners already return; where a runner does not count what it checked, add the count there.

### WP2: state driving (new lib/states.mjs, a hook in lib/review.mjs)

1. After measuring, for each page: a fresh context (same storage state), requests other than GET and HEAD aborted and recorded. For up to 12 controls (buttons, links with `href="#"` or none, `[role=button]`, summary, form submit buttons), in document order, skipping names that match a destructive word list unless requests are blocked anyway: activate, wait for the page to go quiet (cap 1.5 s), and record what changed: nodes added or shown (role, text, position, whether it is a live region, how long it stayed), dialog opened, focus moved to, text that changed, request attempted. Then reload before the next control.
2. Forms: submit each form empty once, record validation messages and where focus went.
3. Evidence goes to `evidence.json` and into the interaction and content packets as lines with refs (`S1`, `S2`), inside `<page-data>`. Compact packets get a capped list.
4. New checks in `references/checks/` only where an existing check does not cover the state: read the check files first; expected candidates are a toast that vanishes in under 5 s with no way to recall it, a loading state with no text alternative, and focus lost after an action. Each check line follows the existing format and cites its source.
5. Leads: a state the driver saw that matches a measurable rule (focus on `body` after an action; a message outside a live region; a toast shown under 5 s) becomes a lead, never a measured failure.
6. D3 for the default. The run notes in the report say whether states were driven and how many requests were blocked.

### WP3: the review engine (lib/review.mjs, lib/mcp.mjs, lib/cli-review.mjs, references/checks/)

1. `clear` per D5; "not answered" list in the report's Coverage section.
2. Cause groups per D6: reuse `rootCauses`; group findings that share an element or a stated cause; the findings table prints the highest-impact row and "also: F4, F7" beneath.
3. Vision per D4, with the `view_image` MCP tool. Confine its path to the review folder.
4. `loupe review verify <dir>`: measure the same pages again, match measured findings by id, print fixed, still present and new; judged findings are listed as "not re-checked" with their element. Writes `verify.md`.
5. `loupe brief <words>`: the check lines (rule and what breaks it) matching a component or task, capped at about 1,500 tokens, phrased as things to get right. MCP: `brief`.
6. The ledger from WP1 in the report, replacing nothing.

## Evals, before and after

- Variance: five Sonnet runs of one page over MCP on 3.0.0, then on 3.1.0. Overlap is the share of findings (by element and check) that appear in at least four of five runs.
- State fixture: a new page whose ten planted defects exist only after an action. Same model with and without loupe, three runs each. Written before the driver is built; key committed with its sha256.
- The existing five Sonnet cases, the open-weight harness (must still finish in 32,768 tokens), `eval:act`, `eval:mutation`, `npm test`.
- What gets written in the README is what these show, including where 3.1 is no better.

## Out of scope

Performance and SEO (D8). A second full blind round with outside judges: the state fixture above is a development case, not a blind round, and the README must not call it one. Native live measurement. Non-Claude hosted models.
