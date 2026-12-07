---
name: owner-patch
description: Hand a new or changed fixture or existing test to the owner as a .patch with copy-paste PowerShell commands. Use whenever a change touches src/**/__fixtures__/ or an existing test file.
---

# Hand a fixture or test change to the owner

Agents never write fixtures or existing tests in the repository, not even through the shell; CI («Protected files», ADR 0136) fails any such commit that is not the owner's own. New test files are fine to add yourself.

The harness refuses these edits in the repository too (`Edit` deny rules and the `PreToolUse` hook `protect-tests.mjs`, ADR 0147). The throw-away worktree below is outside the repository, so the hook lets its edits through; if a deny rule still refuses one, make the edit there with a short script instead.

1. Make the change in a throw-away worktree outside the repository, not in the working copy:

   ```bash
   git worktree add /tmp/owner-patch HEAD
   # edit the fixture / test files under /tmp/owner-patch
   git -C /tmp/owner-patch diff > /mnt/project-files/<task>/<task>-fixtures.patch
   git worktree remove --force /tmp/owner-patch
   ```

2. Check it applies to the branch without writing anything: `git apply --check /mnt/project-files/<task>/<task>-fixtures.patch`.
3. To run the tests against it, apply it in a second throw-away worktree of the branch, run `npx vitest run <the tests>` there, and remove it.
4. Show the arithmetic for every expected value in the PR description or the thread (inputs, formula, result), so the owner can check it by hand.
5. Give the owner the commands, ready to paste into PowerShell on Windows, with the real branch, patch and file names filled in (no placeholders). The owner keeps the patch in `..\patch` next to the repository and has a local uncommitted change, so list the files explicitly and never use `git commit -a`:

   ```powershell
   cd G:\HVAC-duct-calculator
   git fetch origin
   git switch claude/example-branch
   git pull
   git apply ..\patch\example-fixtures.patch
   git add src/lib/calc/__fixtures__/example.fixtures.ts
   git commit -m "Example fixtures"
   git push
   ```

6. Until the owner pushes the patch, CI on the PR may be red; say so in the PR description.
