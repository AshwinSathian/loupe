---
paths:
  - "bin/**"
  - "lib/**"
  - "test/**"
  - "tools/**"
  - "evals/**"
  - "research/**"
  - "docs/**"
  - ".github/**"
  - "package.json"
  - "CHANGELOG.md"
  - "CONTRIBUTING.md"
---

# Changing loupe

For work on this repository. If loupe is only installed here as a skill, ignore this file.

## Checks

- CI runs `npm test` (several minutes, needs Chromium), `python3 -I tools/toc.py --check` and `python3 -I tools/build_extension.py --check`.
- One test file: `node --test test/skill.test.mjs`; one test in it: add `--test-name-pattern="..."`. One Python test: `python3 -I tools/test_tools.py`.
- CI is Linux, where fonts differ from a Mac. Don't assert an exact, ordered list of the texts that fail contrast.
- A test that starts the MCP server has to kill it in `t.after`. If the test fails first, the live child hangs the CI job.

## Traps

- `SKILL.md`, `references/` and `scripts/` are the product: a user's model reads or runs them. `SKILL.md` has about 10 bytes left below the 8,000-byte limit a test enforces, so adding a line means cutting one.
- The description in `SKILL.md` is unquoted YAML. A `: ` or ` #` inside it breaks strict parsers, and `npx skills add` then finds no skill.
- Don't add a copy of the skill under `skills/`: Codex would list loupe twice. `tools/build_extension.py` builds the Gemini layout.
- `evals/heldout/` is a finished blind round, so leave it as it is. Reviewers in an eval never get `evals/keys/` or the path of this repository, and a key is not a source of ideas for a rule.
- `test/no-site.test.mjs` fails if any tracked file mentions the old website. It was removed on purpose.
- Repository instructions live in this path-scoped file, not in a root `CLAUDE.md` or `AGENTS.md`. `SKILL.md` is at the root, so `npx skills add` copies the whole repository into the user's project, and a root file would load there each time their agent opened one of loupe's references.

## Shipping

Push branches, merge and release without asking. `main` takes changes only through pull requests: merge with a normal merge once Test and CodeQL are green. CONTRIBUTING.md has the release steps and the files that carry the version. After tagging `vX.Y.Z`, move the major tag with `git tag -fa v3 -m "v3" 'vX.Y.Z^{}'`; without `^{}` it becomes a tag of a tag. Publishing the GitHub release is what publishes to npm; `publish.yml` refuses a tag that is not on `main` or does not match `package.json`, and tests before it publishes.
