import { describe, expect, it } from "vitest";
import { checksFor, protectedEdit, repoPath } from "../agent-hooks.mjs";

describe("repoPath", () => {
  it("makes paths repo-relative on Linux and Windows", () => {
    expect(repoPath("/home/u/repo", "/home/u/repo/src/a.ts")).toBe("src/a.ts");
    expect(repoPath("G:\\HVAC", "g:\\HVAC\\src\\lib\\a.test.ts")).toBe("src/lib/a.test.ts");
    expect(repoPath("/home/u/repo", "src/a.ts")).toBe("src/a.ts");
  });

  it("is null outside the repo", () => {
    expect(repoPath("/home/u/repo", "/tmp/a.test.ts")).toBeNull();
    expect(repoPath("/home/u/repo", "/home/u/repo2/a.ts")).toBeNull();
    expect(repoPath("G:\\HVAC", "C:\\x\\a.ts")).toBeNull();
    expect(repoPath("/home/u/repo", undefined)).toBeNull();
  });
});

describe("protectedEdit", () => {
  it("refuses every fixture, new ones too", () => {
    expect(protectedEdit("src/lib/calc/__fixtures__/hoods.fixtures.ts", true)).toBe("fixture");
    expect(protectedEdit("src/lib/calc/__fixtures__/new.fixtures.ts", false)).toBe("fixture");
  });

  it("refuses a test only when it exists on the base", () => {
    expect(protectedEdit("src/lib/calc/__tests__/hoods.test.ts", true)).toBe("existing test");
    expect(protectedEdit("src/lib/calc/__tests__/new.test.ts", false)).toBeNull();
    expect(protectedEdit("src/lib/calc/sheet-area.ts", true)).toBeNull();
  });
});

describe("checksFor", () => {
  it("lints, typechecks and runs related tests for a source file", () => {
    expect(checksFor("src/lib/calc/units.ts")).toEqual({ lint: true, typecheck: true, tests: "related" });
  });

  it("runs a test file itself", () => {
    expect(checksFor("src/lib/form/__tests__/order.test.ts")).toEqual({ lint: true, typecheck: true, tests: "self" });
    expect(checksFor("scripts/__tests__/x.test.mjs")).toEqual({ lint: true, typecheck: false, tests: "self" });
  });

  it("only lints JS outside src and scripts", () => {
    expect(checksFor(".claude/hooks/edit-check.mjs")).toEqual({ lint: true, typecheck: false, tests: null });
  });

  it("skips docs, config data and paths outside the repo", () => {
    const none = { lint: false, typecheck: false, tests: null };
    expect(checksFor("docs/features.md")).toEqual(none);
    expect(checksFor(".claude/settings.json")).toEqual(none);
    expect(checksFor(null)).toEqual(none);
  });
});
