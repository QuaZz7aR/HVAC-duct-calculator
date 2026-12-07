// Pure logic of the agent hooks in .claude/hooks (ADR 0147): which edits are refused and
// which quick checks follow an edit. No git, no processes, so it can be tested.
import { fixturePath, testPath } from "./protected-files.mjs";

/** Repo-relative POSIX path of `file`, or null when it is outside the repo. */
export function repoPath(root, file) {
  if (!file) return null;
  const norm = (p) => p.replace(/\\/g, "/").replace(/\/+$/, "");
  const r = norm(root);
  const f = norm(file);
  const rel = f.toLowerCase().startsWith(`${r.toLowerCase()}/`) ? f.slice(r.length + 1) : f;
  if (/^([a-z]:)?\//i.test(rel) || rel.startsWith("../") || rel === "..") return null;
  return rel.replace(/^\.\//, "");
}

/**
 * Why an agent edit of `rel` is refused, or null. Fixtures: always (new ones too).
 * Tests: only when the file already exists on the base branch, so new tests stay writable.
 */
export function protectedEdit(rel, existsOnBase) {
  if (fixturePath.test(rel)) return "fixture";
  if (testPath.test(rel) && existsOnBase) return "existing test";
  return null;
}

const code = /\.(ts|tsx|mts|js|mjs|cjs)$/;

/** Quick checks after an edit of `rel`: lint the file, typecheck TS, run its tests. */
export function checksFor(rel) {
  if (!rel || !code.test(rel) || rel.startsWith("node_modules/") || rel.startsWith(".next/")) {
    return { lint: false, typecheck: false, tests: null };
  }
  const inSrc = rel.startsWith("src/") || rel.startsWith("scripts/");
  return {
    lint: true,
    typecheck: /\.(ts|tsx|mts)$/.test(rel),
    // A test file runs itself; another source file runs the tests that import it.
    tests: !inSrc ? null : testPath.test(rel) ? "self" : "related",
  };
}
