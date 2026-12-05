import type { FittingKind } from "@/lib/form/fields";
import { uk, type Dictionary } from "@/lib/i18n/uk";

export type SketchShape = "straight" | "cap" | "tap" | "elbow" | "reducer" | "tee" | "cross" | "box" | "offset" | "valve" | "hood";

export interface SketchSpec {
  shape: SketchShape;
  /** The main duct (or the large end) is round; rect otherwise. */
  roundMain: boolean;
  /** The small end / branch is round; rect otherwise. Only for shapes that have one. */
  roundSmall?: boolean;
}

/** Which drawing each fitting kind uses and whether its ends are round or rectangular. */
export const sketchSpecs: Record<FittingKind, SketchSpec> = {
  roundStraight: { shape: "straight", roundMain: true },
  rectStraight: { shape: "straight", roundMain: false },
  roundCap: { shape: "cap", roundMain: true },
  rectCap: { shape: "cap", roundMain: false },
  roundTap: { shape: "tap", roundMain: true },
  rectTap: { shape: "tap", roundMain: false },
  // dampers and check valves: the see-through casing with the blade or flap inside (ADRs 0122, 0141)
  roundDamper: { shape: "valve", roundMain: true },
  rectDamper: { shape: "valve", roundMain: false },
  roundCheckValve: { shape: "valve", roundMain: true },
  rectCheckValve: { shape: "valve", roundMain: false },
  roundElbow: { shape: "elbow", roundMain: true },
  rectElbow: { shape: "elbow", roundMain: false },
  roundReducer: { shape: "reducer", roundMain: true, roundSmall: true },
  rectReducer: { shape: "reducer", roundMain: false, roundSmall: false },
  rectToRoundReducer: { shape: "reducer", roundMain: false, roundSmall: true },
  roundTee: { shape: "tee", roundMain: true, roundSmall: true },
  roundTeeRectBranch: { shape: "tee", roundMain: true, roundSmall: false },
  rectTee: { shape: "tee", roundMain: false, roundSmall: false },
  rectTeeRoundBranch: { shape: "tee", roundMain: false, roundSmall: true },
  roundCross: { shape: "cross", roundMain: true, roundSmall: true },
  roundCrossRectBranches: { shape: "cross", roundMain: true, roundSmall: false },
  rectCross: { shape: "cross", roundMain: false, roundSmall: false },
  rectCrossRoundBranches: { shape: "cross", roundMain: false, roundSmall: true },
  // BETA (ADR 0113, sketches ADR 0114)
  rectBox: { shape: "box", roundMain: false },
  roundOffset: { shape: "offset", roundMain: true },
  rectOffset: { shape: "offset", roundMain: false },
  // BETA (ADR 0125), own sketch ADR 0134: hangs wide end down, open bottom
  rectHood: { shape: "hood", roundMain: false, roundSmall: false },
  rectHoodRoundStub: { shape: "hood", roundMain: false, roundSmall: true },
};

/** The letters a sketch uses, each with what it stands for, in the wording of the input fields. */
export function sketchLegend(kind: FittingKind, dict: Dictionary = uk): string[] {
  const { shape, roundMain, roundSmall } = sketchSpecs[kind];
  const l = dict.sketch.legend;
  const main = roundMain ? l.diameter : l.rect;
  const small = roundSmall ? l.smallDiameter : l.smallRect;
  switch (shape) {
    case "straight":
    case "cap":
    case "valve":
    case "box":
      return [main, l.length];
    case "offset":
      return [main, l.length, l.offset];
    case "tap":
      return [main, l.tapLength];
    case "elbow":
      return [main, roundMain ? l.centerRadius : l.innerRadius, l.angle];
    case "reducer":
      return [main, roundSmall ? l.smallEndDiameter : l.smallEndRect, l.length];
    case "tee":
    case "cross":
      return [main, small];
    case "hood":
      return [main, roundSmall ? l.smallEndDiameter : l.smallEndRect, l.length];
  }
}

/** Legend of the cross-section: the main size, and the dashed outline of the small end or the branch. */
export function profileLegend(kind: FittingKind, dict: Dictionary = uk): string[] {
  const { shape, roundMain, roundSmall } = sketchSpecs[kind];
  const l = dict.sketch;
  const out = [roundMain ? l.profileDiameter : l.profileRect];
  if (shape === "reducer") out.push(l.dashedSmall, roundSmall ? l.legend.smallEndDiameter : l.legend.smallEndRect);
  if (shape === "tee" || shape === "cross") out.push(l.dashedBranch, roundSmall ? l.legend.smallDiameter : l.legend.smallRect);
  return out;
}

/** Legend of the isometric sketch: rect sizes are drawn on their own edges, so a₁ and b₁ (a₂ and b₂) are named separately. */
export function isoLegend(kind: FittingKind, dict: Dictionary = uk, rim = false): string[] {
  const { shape, roundMain, roundSmall } = sketchSpecs[kind];
  const l = dict.sketch.legend;
  const main = roundMain ? l.diameter : l.rectSides;
  switch (shape) {
    case "straight":
    case "cap":
      return [main, l.length];
    case "valve":
      return [main, l.length, kind === "roundCheckValve" || kind === "rectCheckValve" ? l.checkFlap : l.damperBlade];
    case "box":
      return [main, l.length, l.boxPlates];
    case "offset":
      return [main, l.length, l.offset, l.allowance];
    case "tap":
      return [main, l.tapLength, l.tapDuct];
    case "elbow":
      return [main, roundMain ? l.centerRadius : l.innerRadius, l.angleNote, l.allowance];
    case "reducer":
      return [main, roundSmall ? l.smallEndDiameter : l.smallEndSides, l.length, l.allowance];
    case "tee":
    case "cross":
      return [main, roundSmall ? l.branchDiameter : l.branchSides, l.allowance];
    case "hood":
      return [l.hoodBottom, roundSmall ? l.hoodStubDiameter : l.hoodStubSides, l.hoodHeight, l.allowance, ...(rim ? [l.skirt] : [])];
  }
}
