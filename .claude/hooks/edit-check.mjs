// PostToolUse hook on file edits (ADR 0147): quick checks of the edited file right away,
// so an error shows up at the edit, not at the end. ESLint on the file, tsc on the project
// (incremental), and the tests of that file (vitest related), all in parallel.
// The full typecheck, lint and test run stays in the Stop hook (stop-check.mjs).
// Plain node on purpose: works the same under PowerShell, cmd and bash.
import { spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checksFor, repoPath } from '../../scripts/agent-hooks.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const TAIL = 3000; // chars of output kept per failing check
const LIMIT = 100_000; // ms per check; the hook timeout in settings.json is above it

let input = {};
try {
  input = JSON.parse(readFileSync(0, 'utf8') || '{}');
} catch {
  process.exit(0);
}
const t = input.tool_input ?? {};
const rel = repoPath(root, t.file_path ?? t.notebook_path);
const plan = checksFor(rel);
const bin = (p) => join(root, 'node_modules', ...p.split('/'));
if (!existsSync(bin('typescript/bin/tsc'))) process.exit(0); // no npm ci yet: nothing to run

// node itself runs each tool: no shell, no npx, so no .cmd lookups on Windows.
const run = (name, script, args) =>
  new Promise((done) => {
    const p = spawn(process.execPath, [bin(script), ...args], { cwd: root, env: { ...process.env, FORCE_COLOR: '0' } });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    const timer = setTimeout(() => p.kill(), LIMIT);
    p.on('error', (e) => {
      clearTimeout(timer);
      done({ name, ok: false, out: e.message });
    });
    p.on('close', (status) => {
      clearTimeout(timer);
      done({ name, ok: status === 0, out });
    });
  });

const typecheck = async () => {
  // Route types come from `next typegen`; generate them once if they are missing.
  if (!existsSync(join(root, '.next', 'types'))) {
    const gen = await run('next typegen', 'next/dist/bin/next', ['typegen']);
    if (!gen.ok) return gen;
  }
  return run('tsc --noEmit', 'typescript/bin/tsc', ['--noEmit']);
};

const jobs = [];
if (plan.lint) jobs.push(run(`eslint ${rel}`, 'eslint/bin/eslint.js', [rel]));
if (plan.typecheck) jobs.push(typecheck());
if (plan.tests === 'self') jobs.push(run(`vitest ${rel}`, 'vitest/vitest.mjs', ['run', rel]));
if (plan.tests === 'related') {
  jobs.push(run(`vitest related ${rel}`, 'vitest/vitest.mjs', ['related', rel, '--run', '--passWithNoTests']));
}
if (jobs.length === 0) process.exit(0);

const failed = (await Promise.all(jobs)).filter((r) => !r.ok);
if (failed.length === 0) process.exit(0);

const report = failed.map((r) => `### ${r.name}\n${r.out.trim().slice(-TAIL)}`).join('\n\n');
console.log(
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'PostToolUse',
      additionalContext:
        `Quick checks after the edit of ${rel} failed (an intermediate state of a multi-file change can fail too; ` +
        `the Stop hook runs the full checks at the end).\n\n${report}`,
    },
  }),
);
