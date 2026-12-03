# 0136. Fixtures and existing tests are guarded in CI

- Status: Accepted
- Date: 2026-12-03
- Source: the owner (2026-12-03): a CI check that keeps threads from changing fixtures and existing tests

## Context
The fixtures in `src/**/__fixtures__/` are the source of truth and existing tests must not be bent to pass. Agents are kept off them only by `.claude/settings.json` (some files) and the written rule; a thread could still change them through the shell. The owner applies fixture patches himself and pushes them from his account `QuaZz7aR`. CODEOWNERS with a required code-owner review does not help: the PRs are opened under the owner's account and GitHub does not let an author approve his own PR.

## Decision
The CI job `check` (already the required status of `main`) gets a step «Protected files», on pull requests only, `scripts/check-protected-files.mjs` (pure rules in `scripts/protected-files.mjs`, tested):
- Protected: every change to a file under `__fixtures__/` (new ones too), and every change, delete or rename of a `*.test.*` file that exists on the base branch. New tests are free.
- Each commit of the PR that touches a protected path must have the GitHub author login `QuaZz7aR` (env `FIXTURE_OWNER`) and no agent trailer (`Claude-Session:`, `Co-Authored-By: Claude`). Otherwise the job fails and lists the commits.
- Merge commits are checked too (a conflict resolution can change a fixture); merging `main` in does not trip it, since the PR diff `base...head` holds only the branch's own changes.

## Consequences
- No branch protection change is needed: the step is inside `check`.
- The checkout fetches the full history (`fetch-depth: 0`).
- A deliberate agent could still fake an author; the check catches accidental and routine changes, which is the risk. A change the owner wants in a test is made as his own commit (apply the `.patch` locally, as for fixtures).
