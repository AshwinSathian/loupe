# Cold read of README.md

Three fresh agents were given README.md alone (a copy outside the repo, no tools beyond reading it) and asked six questions. Answer key, written before the run:

1. What: design review for coding agents that measures before it judges (HIG, contrast, Tab walk, reflow, template tells), skill plus CLI plus Action.
2. Who: developers asking Claude Code, Codex, Cursor or Gemini CLI to review UI (iOS, iPadOS, macOS, web).
3. Install: the exact command for the agent asked about (Codex `npx skills add AshwinSathian/loupe -g -a codex`; Gemini `gemini extensions install https://github.com/AshwinSathian/loupe`; Cursor `npx skills add AshwinSathian/loupe -g -a cursor`, not run in Cursor).
4. First run: drafts `.loupe.md` from docs, asks gaps in one batch, writes only after confirm, edits nothing until findings are picked.
5. Will not: no score, fewer rules than axe-core, no more defects found than baseline, varies between runs, not Apple's, full review only run in Claude Code.
6. Works: blind round 6 of 9 (failed recall, 1 of 4 rules), 24 v 38 wrong, 40 v 52 inflated, mutation 12/12 and 8/8, ACT 40/58 with 10/125 false alarms.

Scored 2026-11-30 against the key:

Per-agent scores are the three `misses:` lines at the end of this file.

Weak spot, not a miss: no agent mentioned the bookmarklet or the CLI's exit codes, which the questions did not ask for.

## Raw answers (verbatim, trimmed to the six answers)

Each agent was a fresh subagent given the README copy and no other file. They were asked about one agent's install each; they did not run Codex, Gemini CLI or Cursor.

**Agent 1 (asked: install for Codex)**
1. loupe is design review for coding agents that measures before it judges. It checks UI against Apple's HIG and related research. It measures in the running app (contrast after compositing, a real Tab walk, reflow, text spacing), states how strongly Apple states each cited rule, and flags template-looking screens.
2. Developers who ask Claude Code, Codex, Cursor or Gemini CLI to review UI and want findings backed by numbers. iOS, iPadOS, macOS, iPhone Duo and web.
3. `npx skills add AshwinSathian/loupe -g -a codex` (checked: skill listed by Codex 0.169.0).
4. It drafts a `.loupe.md` profile (purpose, audience, platforms, brand) from your docs and asks about gaps in one batch. It writes the file only after you confirm, and edits nothing else until you pick findings by number.
5. No score. Far fewer rules than axe-core. Model-written reviews vary between runs. In its blind test it did not find more defects than the same models without it. Not affiliated with Apple. Won't change code or commit unless you ask. Full reviews only run in Claude Code.
6. Judges preferred its reviews in 6 of 9 pairs. Recall test failed (one of four pre-registered rules). Fewer findings judged wrong (24 vs 38) or inflated (40 vs 52). No Blockers on the well-built app, where non-loupe reviews put 10 findings in their top tier. Mutation eval 12 of 12 planted defects, quiet on all 8 decoys (author-written, so an upper bound). ACT: 40 of 58 failing cases caught, 10 false alarms in 125.

**Agent 2 (asked: install for Gemini CLI)**
1. Design review for coding agents that measures before it judges; HIG and related research; measures contrast after compositing, a real Tab walk, reflow and text spacing; says how strongly Apple states each cited rule; flags template-looking screens. Also ships as the `loupe-review` CLI and a GitHub Action.
2. Developers who ask Claude Code, Codex, Cursor or Gemini CLI to review UI and want findings backed by numbers.
3. `gemini extensions install https://github.com/AshwinSathian/loupe`
4. Drafts a `.loupe.md` profile from your docs, asks about gaps in one batch, writes it only after you confirm, edits nothing else until you pick findings by number, never commits unless you ask.
5. No score; far fewer rules than axe-core; model-written reviews vary; does not find more defects than the same models without it; not affiliated with Apple; never asks a product to look like Apple's; full review only run in Claude Code.
6. Blind round: 3 fixtures, Haiku, Sonnet, Opus, 3 Claude judges, failed 1 of 4 pre-registered rules. 6 of 9 preferred. Recall failed. Wrong 24 against 38; inflated 40 against 52. No Blockers on the well-built app. Mutation 12 of 12, 8 decoys quiet, upper bound. ACT 40 of 58, 10 false alarms in 125. Limits: only Claude models, 3 fixtures, Claude judges. Gemini install checked on 0.71.1 only.

**Agent 3 (asked: install for Cursor, verified?)**
1. Design review for coding agents that measures before it judges (as above).
2. Developers who ask Claude Code, Codex, Cursor or Gemini CLI to review UI and want numbers; iOS, iPadOS, macOS, iPhone Duo, web.
3. `npx skills add AshwinSathian/loupe -g -a cursor`. Verified: no ("Not run in Cursor; matched against its documentation"). Installs to `~/.agents/skills/loupe`. A Playwright MCP server goes in `.cursor/mcp.json`.
4. Drafts `.loupe.md` from your docs, asks gaps in one batch, writes after you confirm, edits nothing until you pick findings by number.
5. No score; 11 ACT rules, far fewer than axe-core; reviews vary between runs; not affiliated with Apple; blind test found no more defects; full review only in Claude Code; Claude models only, 3 fixtures, Claude judges.
6. 6 of 9 pairs; wrong 24 v 38; inflated 40 v 52; no Blockers on the well-built app; mutation 12 of 12 and 8 of 8; ACT 40 of 58 with 10 in 125; blind round failed 1 of 4 rules (recall).

## Scores

misses: 0 (agent 1)
misses: 0 (agent 2)
misses: 0 (agent 3)
