# Adversarial reviews of README.md (2026-11-30)

Four fresh agents, four lenses, run on commit "README: name the HIG once..." Each did not edit the repo. Findings are grouped; each line is `finding N: status` for check C3.

## 1. First-time user (ran the commands in an isolated HOME)
Ran: playwright install (38 s), loupe-review@2 on a local page (16 s, 2 fails and 1 warn, exit 1), `skills add` for codex and cursor, the bookmarklet script, the Action YAML against the real action, every CLI option against `--help`.
- finding 1: fixed. No way to read CLI output (stdout is escaped markdown). Added `--md report.md` and a note.
- finding 2: fixed. "Commit a baseline once" had no command. Added the `--update-baseline` command.
- finding 3: fixed. Quick start was only half true without a Playwright MCP server. Requirement lines moved out of the collapsed block.
- finding 4: fixed. Bookmarklet: pbcopy was macOS only and the address is 58 KB. Added Linux and Windows commands, `--depth 1`, and the size and CSP caveat.
- finding 5: fixed. `-y` prompts and `-g` scope were unsaid. Verified without `-g` the skill lands in `./.claude/skills/loupe`. Stated both; noted Codex and Cursor share a folder.
- finding 6: fixed. Action example's build line is a placeholder; Node minimum was unsaid. Added a comment and "Node 20 or later" (package engines).
- finding 7: fixed. Options table lacked width defaults and the `--baseline` requirements. Added.
- finding 8: answered. The action's default `version` input is 2.3.0 while the CLI is 2.3.1: that file lives in loupe-action and pins on purpose; not a README matter.

## 2. Claims auditor (about 70 claims checked, 60 clean)
- finding 9: fixed. Impeccable "19 agents" stale: now 20 (README and comparison.md, star count updated, re-check dated).
- finding 10: fixed. "Your code and pages go only to the model" was false next to the web-search step. Rewritten.
- finding 11: fixed. "writes only `.loupe.md`" omitted `.playwright-mcp/` and the scratch folder. Rewritten in Privacy and FAQ, and the self-contradicting FAQ line removed.
- finding 12: fixed. "It never commits" and similar behaviour rules were stated as guarantees; now "the skill tells the agent..." (commit, MWG CLI, product look).
- finding 13: fixed. Side-effects list was incomplete: added the terminating relaunch, CLI output files, scratch folder.
- finding 14: fixed. "Everything below runs without a model through the CLI" was false: the CLI runs only the three web runners. Rewritten.
- finding 15: fixed. "Only measured problems that no WCAG exception covers fail a run" overstated: now names the five fail rules and says they can false-alarm.
- finding 16: fixed. "CI runs ... with CodeQL" was wrong (CodeQL is separate). Rewritten.
- finding 17: fixed. "one runtime dependency": now one direct dependency with playwright-core.

## 3. Prose and structure editor (humanizing-writing rules, rubric scored against impeccable, MWG, Lighthouse)
- finding 18: fixed. Announced points and "not X" constructions rewritten ("loupe changes how findings are argued", "the limits are part of the result", "What it is not", "not a list of guesses", "What goes wrong is the rest").
- finding 19: fixed. Cuts: four FAQ items that repeated other sections, the "no rework" FAQ pointer (wrong anchor), the Repository tree (now collapsed under Contributing and shortened), the Adams/Uhler citation and "Liquid Glass included", the site-final sentence, the License restatement. 358 to 347 lines; the lines removed went mostly into honesty fixes below.
- finding 20: fixed. Terms undefined at first use: Impact, Blocker and Source are now defined before the table, ACT is spelled in the engine section by "W3C ACT Rules", baseline is explained where first used.
- finding 21: fixed. Link text "details", "full report", "notes" replaced.
- finding 22: fixed. Table cell in the comparison was a 30-word bold sales line; now a plain phrase.
- finding 23: fixed. One-sentence match: package.json description now leads with the README's sentence. (Plugin and Gemini descriptions keep their longer text; they ship at the next release.)
- finding 24: answered. Still over the rubric's ~250 lines (347 lines, about 240 non-collapsed prose lines). The owner asked for the README to carry what the site carried; depth is collapsed, and each cut above was made where a section repeated another.
- finding 25: answered. No before/after image like impeccable's: loupe has no before/after fixture pair worth showing; not invented.

## 4. Sceptical outsider (staff engineer, axe-core maintainer, power user, journalist)
- finding 26: fixed. "stays quiet on good work" cited only Blockers; judges preferred the review without loupe in 2 of 3 control pairs. Bullet rewritten with that fact, and repeated in How it was tested.
- finding 27: fixed. ACT numbers given raw and presented as an outside check: now 69% caught, 8% false alarms, where the false alarms sit (8 of 10 in rules that fail a CLI run), and that the engine was fixed between runs so the cases are not held out.
- finding 28: fixed. Rule 2 counting was changed after the data arrived; README now states the deviation, and that the flawed-page fixture measured almost nothing about recall.
- finding 29: fixed. Stacking with Impeccable and MWG was never answered: added a short paragraph under the comparison and a FAQ item.
- finding 30: fixed. Why skill vs CLI vs axe-core was not on the first screen: added the three-ways-in paragraph under the limits note.
- finding 31: answered. Token and time cost of a review: not measured anywhere in the repo, so the README says nothing rather than guess.
- finding 32: answered. Variance between runs ("model-written reviews vary") was never measured; the README states it as a limit, not as a number.

## 5. Round 2 (fresh jig-reviewer on the fixes)
- finding 33: fixed. "10 false alarms" were blamed on the fail rules; 2 are focus-visible (a warning). Now "8 of the 10".
- finding 34: fixed. "The CLI runs the first three" missed the legacy-pattern check; now four.
- finding 35: fixed. MWG was named but not defined on the first screen; the lead sentence now defines it.
- finding 36: fixed. "125 passing cases" is "passed or inapplicable" in the ACT notes; wording matched.
- finding 37: fixed. "loupe edits nothing until you pick" restated as the skill's instruction to the agent.
