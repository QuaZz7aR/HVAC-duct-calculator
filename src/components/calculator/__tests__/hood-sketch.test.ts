import { describe, expect, it } from "vitest";
import { isoDrawing } from "../iso-sketch";
import { isoLegend, sketchSpecs } from "../sketch-spec";
import { en } from "@/lib/i18n/en";

const labels = (kind: "rectHood" | "rectHoodRoundStub", rim: boolean) =>
  isoDrawing(kind, { rim }).items.flatMap((i) => (i.type === "dim" ? [i.label] : []));

describe("hood sketch (ADR 0134)", () => {
  it("hoods have their own shape, not the reducer's", () => {
    expect(sketchSpecs.rectHood.shape).toBe("hood");
    expect(sketchSpecs.rectHoodRoundStub.shape).toBe("hood");
  });

  it("the rim h is drawn and named only when the card has one", () => {
    expect(labels("rectHood", false)).not.toContain("h");
    expect(labels("rectHood", true)).toContain("h");
    expect(isoLegend("rectHood", en, false).some((l) => l.startsWith("h "))).toBe(false);
    expect(isoLegend("rectHood", en, true).some((l) => l.startsWith("h "))).toBe(true);
  });

  it("dimensions: bottom a₁ × b₁, the stub, height L and p on both ends", () => {
    expect(labels("rectHood", false).sort()).toEqual(["L", "a₁", "a₂", "b₁", "b₂", "p", "p"].sort());
    expect(labels("rectHoodRoundStub", false).sort()).toEqual(["L", "a₁", "b₁", "d₂", "p", "p"].sort());
  });

  it("hangs wide end down: the stub is drawn above the bottom", () => {
    const { items } = isoDrawing("rectHood");
    const y = (l: string) => items.flatMap((i) => (i.type === "dim" && i.label === l ? [i.a[1]] : []))[0];
    expect(y("a₂")).toBeLessThan(y("a₁"));
  });
});
