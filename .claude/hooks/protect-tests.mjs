// PreToolUse hook on file edits (ADR 0147): refuse an agent edit of a fixture or of a test
// that already exists on main. New tests stay writable. Changing an existing test or a
// fixture goes as a .patch the owner applies (skill owner-patch).
// Plain node on purpose: works the same under PowerShell, cmd and bash.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { protectedEdit, repoPath } from '../../scripts/agent-hooks.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  process.exit(0); // nothing to judge: leave it to the normal permission flow
}
const t = input.tool_input ?? {};
const rel = repoPath(root, t.file_path ?? t.notebook_path);
if (!rel) process.exit(0);

// The base is main as the remote has it, else the local main. No git or no base: allow,
// the CI step «Protected files» still catches it.
const git = (...args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });
const base = ['origin/main', 'main'].find((ref) => git('rev-parse', '--verify', '--quiet', ref).status === 0);
const existsOnBase = base ? git('cat-file', '-e', `${base}:${rel}`).status === 0 : false;

const what = protectedEdit(rel, existsOnBase);
if (!what) process.exit(0);

console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PreToolUse',
      permissionDecision: 'deny',
      permissionDecisionReason:
        `${rel} is a protected ${what} (CLAUDE.md, "The one rule"; ADR 0136, 0147). ` +
        'Agents do not edit fixtures or existing tests. A change the owner wants goes as a .patch ' +
        'in /mnt/project-files/<task>/ that the owner applies (skill owner-patch). New test files are allowed.',
    },
  }),
);
