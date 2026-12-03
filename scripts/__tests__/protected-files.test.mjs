import { describe, expect, it } from "vitest";
import { allowedCommit, protectedPaths } from "../protected-files.mjs";

describe("protectedPaths", () => {
  it("protects every fixture change and only existing tests", () => {
    const diff = [
      "M\tsrc/lib/calc/__fixtures__/hoods.fixtures.ts",
      "A\tsrc/lib/calc/__fixtures__/new.fixtures.ts",
      "M\tsrc/lib/calc/__tests__/hoods.test.ts",
      "A\tsrc/lib/calc/__tests__/new.test.ts",
      "D\tsrc/lib/form/__tests__/old.test.tsx",
      "R100\tsrc/a.test.ts\tsrc/b.test.ts",
      "M\tsrc/lib/calc/sheet-area.ts",
    ].join("\n");
    expect(protectedPaths(diff)).toEqual([
      "src/a.test.ts",
      "src/b.test.ts",
      "src/lib/calc/__fixtures__/hoods.fixtures.ts",
      "src/lib/calc/__fixtures__/new.fixtures.ts",
      "src/lib/calc/__tests__/hoods.test.ts",
      "src/lib/form/__tests__/old.test.tsx",
    ]);
  });

  it("is empty when nothing protected changed", () => {
    expect(protectedPaths("M\tsrc/app/page.tsx\n")).toEqual([]);
  });
});

describe("allowedCommit", () => {
  it("allows the owner's own commit", () => {
    expect(allowedCommit({ login: "QuaZz7aR", message: "Hood fixtures" }, "QuaZz7aR")).toBe(true);
  });
  it("refuses another author or no linked account", () => {
    expect(allowedCommit({ login: "someone", message: "x" }, "QuaZz7aR")).toBe(false);
    expect(allowedCommit({ login: undefined, message: "x" }, "QuaZz7aR")).toBe(false);
  });
  it("refuses an agent commit under the owner's account", () => {
    const message = "Fix\n\nCo-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>";
    expect(allowedCommit({ login: "QuaZz7aR", message }, "QuaZz7aR")).toBe(false);
    expect(allowedCommit({ login: "QuaZz7aR", message: "x\n\nClaude-Session: https://a" }, "QuaZz7aR")).toBe(false);
  });
});
