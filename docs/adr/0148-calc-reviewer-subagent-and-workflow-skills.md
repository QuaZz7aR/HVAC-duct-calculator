# 0148. Calc-reviewer subagent and skills for screenshots and a new fitting kind

- Status: Accepted
- Date: 2026-12-07
- Source: the owner (2026-12-07): take the remaining agent-setup items, a domain reviewer for core changes and two more skills, in one PR

## Context
After the context split (ADR 0146) and the hooks (ADR 0147) two parts of the agent workflow still lived only in the root `CLAUDE.md` as prose or in the memory of earlier threads:
- `/code-review` looks for generic bugs; nothing checked a core change against the domain rules (allowances, actual area vs consumption, slant height, units, ДБН thickness), recomputed a fixture case by hand or checked that the ADR and the `TODO(confirm)` register came with it.
- Retaking the README screenshots and adding a fitting kind are long procedures touching many files (a kind: about 20 files from `types.ts` to the import words, the export and the help), and threads missed steps (a dictionary, a README of one language, the screenshot date).

## Decision
- **Subagent `.claude/agents/calc-reviewer.md`**: read-only (tools Read, Grep, Glob, Bash for `git diff` and tests), reviews a diff that touches the core (`src/lib/calc/`, `src/lib/validation/`, fixtures, core tests, the form's calculation). It checks, in order: protected files (ADRs 0136, 0147), the formula against at least one fixture case recomputed by hand, the domain rules of the root `CLAUDE.md`, the source of every coefficient (ДБН В.2.5-67:2013, ДСТУ first; else `TODO(confirm)`), deviations from the Excel documented (ADR 0001), docs in the same PR, open questions not decided silently. It reports blockers / should fix / notes with the arithmetic, and never edits.
- **Workflow**: a PR that changes the core runs `calc-reviewer` alongside `/code-review` before it is opened (root `CLAUDE.md`, «Workflow»).
- **Skill `readme-shots`**: production build on port 3100, `scripts/readme-shots.cjs` (made-up seed, 1440 x 900 and 390 px phone, deviceScaleFactor 2), look at each picture, both READMEs in sync, the «last retaken» date in `docs/features.md`; help clips noted as a separate job.
- **Skill `new-fitting-kind`**: the checklist of a new kind from the sources and the type through the fixture (skill `owner-patch`), core, validation, form, sketch, uk + en dictionary, import, export, help, checks (`calc-reviewer`) and docs.

## Consequences
- The rules stay in the root `CLAUDE.md` (ADR 0146); the subagent and the skills only point to them and add the procedure, so a thread that does not load them still sees every rule.
- The subagent and the skills are docs only: no code, fixture or test changes. They have not been run in a live session yet; the first core PR is their test.
- Still not done: a skill for the help clips on their own.
