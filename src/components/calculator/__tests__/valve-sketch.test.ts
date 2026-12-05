import { describe, expect, it } from "vitest";
import { isoDrawing } from "../iso-sketch";
import { isoLegend } from "../sketch-spec";
import { uk } from "@/lib/i18n/uk";

// ADR 0141: the blade sits inside a see-through casing, drawn before the casing walls.
describe("valve sketch", () => {
  const firstIndex = (kind: Parameters<typeof isoDrawing>[0], test: (t: string, tone?: string) => boolean) =>
    isoDrawing(kind).items.findIndex((i) => test(i.type, "tone" in i ? i.tone : undefined));

  for (const kind of ["roundDamper", "rectDamper", "roundCheckValve", "rectCheckValve"] as const) {
    it(`${kind}: the blade is drawn before the glass casing walls`, () => {
      const blade = firstIndex(kind, (t, tone) => t === "face" && tone === "blade");
      const glass = firstIndex(kind, (t, tone) => t === "face" && tone === "glass");
      expect(blade).toBeGreaterThanOrEqual(0);
      expect(glass).toBeGreaterThan(blade);
      expect(isoDrawing(kind).items.some((i) => i.type === "face" && i.tone === "face")).toBe(false);
    });
  }

  it("a damper has a spindle and a lever outside, no flow arrow", () => {
    const items = isoDrawing("roundDamper").items;
    expect(items.filter((i) => i.type === "rod").length).toBe(3);
    expect(items.some((i) => i.type === "flow")).toBe(false);
  });

  it("a check valve has a hinge and a flow arrow", () => {
    const items = isoDrawing("rectCheckValve").items;
    expect(items.filter((i) => i.type === "rod").length).toBe(1);
    expect(items.some((i) => i.type === "flow")).toBe(true);
  });

  it("the legend names the blade or the flap", () => {
    expect(isoLegend("roundDamper", uk)).toContain(uk.sketch.legend.damperBlade);
    expect(isoLegend("rectCheckValve", uk)).toContain(uk.sketch.legend.checkFlap);
  });
});
