# 0146. Agent context split into topic files

Status: Accepted
Date: 2026-12-07
Source: owner, 2026-12-07, after Anthropic's «Effective context engineering for AI agents» and the Claude Code memory docs (target under 200 lines per `CLAUDE.md`; `@` imports do not save context; a folder's `CLAUDE.md` loads when a file there is opened).

## Context
The root `CLAUDE.md` had 124 lines but 50.8 KB: the «Status» paragraph alone was 24.7 KB (a log of every feature) and the code map about 15 KB. All of it loaded into every session, so the rules that matter most sat under 40 KB of detail. The owner asked to keep every rule visible: whatever an agent might fail to load stays in the root or gets another safeguard.

## Decision
- The root `CLAUDE.md` (about 14 KB) keeps every rule: the fixture rule, commands, units, all domain rules, guardrails, naming, open questions, workflow, docs-in-sync, plus the standing UI conventions and the rules that lived only in the project notes (ADR number from `main`, both READMEs, Ukrainian norms, Linux-only dependencies, stacked PRs).
- «Status» moved verbatim to `docs/features.md`, grouped by area; the root has a two-line summary and «Next».
- The code map moved verbatim to a `CLAUDE.md` in each folder (`src/lib/calc`, `form`, `i18n`, `import`, `export`, `feedback`, `validation`, `src/components`). They load when a file in the folder is opened; the root also tells the agent to read them (and the feature's section in `docs/features.md`) before a change, so a session that only greps still finds them.
- No path-scoped `.claude/rules/`: a rule there loads only when a matching file is opened with Read / Edit, so a rule could be missed; rules stay in the root.
- Two skills hold the procedures: `.claude/skills/adr` (record a decision) and `.claude/skills/owner-patch` (hand a fixture or test change to the owner as a patch). The rules themselves are also in the root.
- No personal names in the repository: the owner's name was replaced by «owner» in the `Source` lines of the ADRs (the only edit to their text). The owner's GitHub login stays in `scripts/check-protected-files.mjs`, where CI needs it.

## Consequences
- Every session loads about a quarter of the old text; a session in one folder adds only that folder's map.
- «Docs stay in sync» now names `docs/features.md` and the folder `CLAUDE.md` instead of the root «Status» and code map.
- Commit history and git author names still carry the old texts; they are not rewritten.
