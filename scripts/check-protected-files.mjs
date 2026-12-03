// CI step: fail a pull request when a commit not made by the owner changes a fixture
// or an existing test (ADR 0136). Env: BASE_SHA, HEAD_SHA, GITHUB_REPOSITORY, GITHUB_TOKEN,
// optional FIXTURE_OWNER (default QuaZz7aR).
import { execFileSync } from "node:child_process";
import { allowedCommit, protectedPaths } from "./protected-files.mjs";

const { BASE_SHA, HEAD_SHA, GITHUB_REPOSITORY, GITHUB_TOKEN } = process.env;
const owner = process.env.FIXTURE_OWNER || "QuaZz7aR";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });

const paths = protectedPaths(git("diff", "--name-status", "-M", `${BASE_SHA}...${HEAD_SHA}`));
if (paths.length === 0) {
  console.log("No fixture or existing test changed.");
  process.exit(0);
}
console.log(`Protected files changed:\n  ${paths.join("\n  ")}`);

const shas = git("log", "--format=%H", `${BASE_SHA}..${HEAD_SHA}`, "--", ...paths)
  .split("\n")
  .filter(Boolean);
if (shas.length === 0) {
  console.error("Protected files changed, but no commit of the branch shows the change.");
  process.exit(1);
}
const bad = [];
for (const sha of shas) {
  const res = await fetch(`https://api.github.com/repos/${GITHUB_REPOSITORY}/commits/${sha}`, {
    headers: {
      accept: "application/vnd.github+json",
      ...(GITHUB_TOKEN ? { authorization: `Bearer ${GITHUB_TOKEN}` } : {}),
    },
  });
  if (!res.ok) throw new Error(`GitHub API ${res.status} for ${sha}`);
  const data = await res.json();
  const commit = { login: data.author?.login, message: data.commit.message };
  if (!allowedCommit(commit, owner)) bad.push(`${sha.slice(0, 7)} by ${commit.login ?? data.commit.author.name}`);
}
if (bad.length > 0) {
  console.error(
    `Fixtures and existing tests may only be changed by ${owner}'s own commits (apply the .patch locally).\n` +
      `Commits that change them:\n  ${bad.join("\n  ")}`,
  );
  process.exit(1);
}
console.log(`All ${shas.length} commit(s) touching them are ${owner}'s.`);
