// Which changes in a pull request touch protected files, and who may make them (ADR 0136).
// Plain functions, no git or network, so they can be tested.

/** Fixture files: every change is protected, new files too. */
export const fixturePath = /(^|\/)__fixtures__\//;
/** Test files: protected when they already exist on the base (changed, deleted or renamed). */
export const testPath = /\.test\.(ts|tsx|mts|js|mjs)$/;

/**
 * Protected paths from `git diff --name-status -M base...head` lines.
 * A rename or delete protects the old path, since the old file is what changed.
 */
export function protectedPaths(nameStatus) {
  const paths = new Set();
  for (const line of nameStatus.split("\n")) {
    if (!line.trim()) continue;
    const [status, ...files] = line.split("\t");
    const code = status[0];
    const before = files[0];
    const after = files[files.length - 1];
    for (const path of files) if (fixturePath.test(path)) paths.add(path);
    if (code !== "A" && testPath.test(before)) paths.add(before);
    if (code === "R" && testPath.test(before)) paths.add(after);
  }
  return [...paths].sort();
}

/** A commit may touch protected files only if the owner authored it and no agent trailer is in it. */
export function allowedCommit({ login, message }, owner) {
  if (!login || login.toLowerCase() !== owner.toLowerCase()) return false;
  return !/^(Claude-Session:|Co-Authored-By: Claude)/im.test(message);
}
