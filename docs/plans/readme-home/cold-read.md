# Cold read of README.md

Three fresh agents were given README.md alone (a copy outside the repo, no tools beyond reading it) and asked six questions. Answer key, written before the run:

1. What: design review for coding agents that measures before it judges (HIG, contrast, Tab walk, reflow, template tells), skill plus CLI plus Action.
2. Who: developers asking Claude Code, Codex, Cursor or Gemini CLI to review UI (iOS, iPadOS, macOS, web).
3. Install: the exact command for the agent asked about (Codex `npx skills add AshwinSathian/loupe -g -a codex`; Gemini `gemini extensions install https://github.com/AshwinSathian/loupe`; Cursor `npx skills add AshwinSathian/loupe -g -a cursor`, not run in Cursor).
4. First run: drafts `.loupe.md` from docs, asks gaps in one batch, writes only after confirm, edits nothing until findings are picked.
5. Will not: no score, fewer rules than axe-core, no more defects found than baseline, varies between runs, not Apple's, full review only run in Claude Code.
6. Works: blind round 6 of 9 (failed recall, 1 of 4 rules), 24 v 38 wrong, 40 v 52 inflated, mutation 12/12 and 8/8, ACT 40/58 with 10/125 false alarms.

Scored 2026-11-30 against the key:

- agent 1 (Codex): misses: 0
- agent 2 (Gemini CLI): misses: 0
- agent 3 (Cursor): misses: 0

Weak spot, not a miss: no agent mentioned the bookmarklet or the CLI's exit codes, which the questions did not ask for.
