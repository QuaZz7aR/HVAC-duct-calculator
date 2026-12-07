---
name: adr
description: Record a decision in this repo - new ADR file, index line in docs/decisions.md, features / CLAUDE.md updates. Use for every change of behaviour, rule or workflow, before opening the PR.
---

# Record a decision (ADR)

1. Merge the latest `main` into the branch (`git fetch origin main && git merge --no-edit origin/main`).
2. Next free number: `ls docs/adr | tail -1` -> NNNN + 1, four digits. Parallel PRs collide: repeat steps 1-2 right before opening the PR and renumber if needed (file name, index line, every `ADR NNNN` you wrote in code, tests, docs).
3. Write `docs/adr/NNNN-kebab-title.md` in English:

   ```markdown
   # NNNN. Title in sentence case

   Status: Accepted
   Date: YYYY-MM-DD
   Source: owner / engineer (date, question number) / norm (ДБН, ДСТУ clause) / PR number

   ## Context
   Why a decision was needed, with numbers where there are any.

   ## Decision
   What we do now.

   ## Consequences
   What changes, what stays open (`TODO(confirm)`), what the next step would be.
   ```

   No personal names: "the owner", "the engineer", "the engineer's friend".
4. Add one line to the ADR index table in `docs/decisions.md`: `| [NNNN](adr/NNNN-kebab-title.md) | Decision in one line | YYYY-MM-DD | Accepted |`.
5. A changed decision: set the old ADR's `Status:` to `Superseded by NNNN` (or say which part) and update its index line. Never rewrite the old ADR's body; fix only links and typos.
6. Same PR, as they apply:
   - `docs/decisions.md`: new or resolved `TODO(confirm)` in the register, deviations from the Excel, deferred work.
   - `docs/features.md`: the section of the feature.
   - The folder's `CLAUDE.md` for a new or moved module; the root `CLAUDE.md` for a new rule, guardrail or open question.
   - `docs/engineer-answers.md` for new engineer answers.
   - `README.md` and `README.uk.md` together when the user-visible feature set changes; screenshots when the UI changes visibly.
