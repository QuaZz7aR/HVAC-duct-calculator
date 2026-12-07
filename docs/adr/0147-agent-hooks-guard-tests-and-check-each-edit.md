# 0147. Agent hooks guard fixtures and existing tests and check each edit

- Status: Accepted
- Date: 2026-12-07
- Source: the owner (2026-12-07): forbid agents to edit fixtures and existing tests in `.claude/settings.json`, and run quick checks after every agent edit

## Context
Fixtures and existing tests were guarded for agents by four `Edit` / `Write` deny rules on a few files and by the CI step «Protected files» (ADR 0136), which only fails after a push. The Claude Code permission docs say a `Write(path)` rule never matches: file tools are checked against `Edit(path)` rules only, and an `Edit` rule covers every built-in tool that edits a file (Edit, Write, NotebookEdit). So the `Write(...)` lines did nothing. A static list cannot hold "existing tests" either: it has to name ~95 files, grows stale with every new test and would block new tests if written as a glob. Errors of typecheck, lint and tests showed up only at the end of a session (the `Stop` hook).

## Decision
In the committed `.claude/settings.json`:
- **Deny rules** `Edit(**/__fixtures__/**)` and `Edit(**/*.fixtures.ts)` (every fixture, new ones too, same as CI), and the two core tests `sheet-area.test.ts`, `aero.test.ts` as before. The `Write(...)` lines are removed.
- **`PreToolUse` hook** on `Edit|Write|MultiEdit|NotebookEdit`, `.claude/hooks/protect-tests.mjs`: refuses (`permissionDecision: deny`, with the patch procedure as the reason) an edit of a fixture, or of a `*.test.*` file that exists on `origin/main` (else local `main`). A test that is not on `main` yet, a new one or one written earlier in the same branch, stays writable. The rule is the one of the CI step: the regexes are shared from `scripts/protected-files.mjs`, the pure logic is `scripts/agent-hooks.mjs` (tested). No git or no `main`: the edit is allowed and CI still checks.
- **`PostToolUse` hook** on the same tools, `.claude/hooks/edit-check.mjs`: for a code file in the repo, in parallel, ESLint on that file, `tsc --noEmit` (incremental; `next typegen` once if `.next/types` is missing) for TypeScript, and the tests of the file (`vitest run` for a test, `vitest related` for a source file under `src/` or `scripts/`). Failures go back to the agent as `additionalContext` (not a block: a multi-file change is red in between). Docs and JSON are skipped. Measured on Linux: 2-3 s for a form file, about 7 s for a core file that most tests import.
- All three hooks run as `node ${CLAUDE_PROJECT_DIR}/.claude/hooks/<file>.mjs`, plain node, and start the tools through `process.execPath` with no shell and no `npx`, so the same settings work in the Linux cloud and on the owner's Windows.

## Consequences
- An agent cannot change a fixture or an existing test through its file tools even by accident. A change of an expected value the owner wants still goes as a `.patch` the owner applies and pushes (skill `owner-patch`); the owner's own edits are not affected.
- Shell writes (`sed -i`, a node script) can still bypass the hook; Claude Code applies `Edit` deny rules to the shell commands it can analyse, and the CI step «Protected files» stays the final guard.
- The `Stop` hook still runs the full typecheck, lint and test before the agent finishes.
