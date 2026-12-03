import { sumBoxTaps } from './box-taps';
import type { AllowanceCount, Fitting } from './types';
import { branchLayout } from './branch';
import { rectSaddle, roundSaddle } from './saddle';
import { degToRad, mmToM } from './units';

/** Wall length along the surface, computed once per fitting and shared by metal and insulation. */
export function developedLength(f: Fitting): number {
  switch (f.kind) {
    case 'roundStraight':
    case 'roundDamper':
    case 'roundCheckValve':
    case 'rectStraight':
    case 'rectDamper':
    case 'rectCheckValve':
    case 'roundCap':
    case 'rectCap':
    case 'roundTap':
    case 'rectTap':
      return mmToM(f.length);
    case 'roundElbow':
      // bend arc along the center radius plus the connection allowance at each counted end
      return centerlineLength(f) + allowanceLength(f);
    case 'rectElbow':
      // bend arc along the center radius plus the connection allowance at each counted end
      return centerlineLength(f) + allowanceLength(f);
    case 'rectToRoundReducer':
      // Area-equivalent length (transition area / mean perimeter), like rectReducer; allowance strips at the counted ends.
      return rectToRoundArea(f) / rectToRoundMeanPerimeter(f) + allowanceLength(f);
    case 'rectHoodRoundStub':
      // BETA, ADR 0125 / 0138: the rect-to-round transition; area-equivalent length of the whole sheet (strips and rim in sheetArea)
      return sheetArea(f) / rectToRoundMeanPerimeter(f);
    case 'rectReducer':
      // Area-equivalent length (total face area / mean perimeter), NOT a physical edge length: there is no single slant.
      // Top/bottom trapezoids slope by (H - h) / 2, side trapezoids by (W - w) / 2; allowance strips at the counted ends.
      return rectFrustumArea(f) / rectFrustumPerimeter(f) + allowanceLength(f);
    case 'rectHood':
      // BETA, ADR 0125 / 0138: the pyramid frustum on its open bottom; area-equivalent length of the whole sheet (strips and rim in sheetArea)
      return sheetArea(f) / rectFrustumPerimeter(f);
    case 'roundReducer': {
      // cone generatrix (slant height) plus the connection allowance at each counted end
      const slant = Math.sqrt(mmToM(f.length) ** 2 + ((mmToM(f.diameter) - mmToM(f.smallDiameter)) / 2) ** 2);
      return slant + allowanceLength(f);
    }
    case 'roundTee':
    case 'roundTeeRectBranch':
    case 'rectTee':
    case 'rectTeeRoundBranch':
    case 'roundCross':
    case 'roundCrossRectBranches':
    case 'rectCross':
    case 'rectCrossRoundBranches':
      // main run along the axis: branch size plus the connection allowance at both ends
      return branchLayout(f).runLength;
    case 'rectBox':
      // BETA, ADR 0113: the box length; the end plates and partitions are added in sheetArea
      return mmToM(f.length);
    case 'roundOffset':
      // BETA, ADR 0113: straight slanted offset, the wall runs along the slant sqrt(L^2 + H^2); allowance strips at the counted ends
      return offsetSlant(f) + allowanceLength(f);
    case 'rectOffset':
      // BETA, ADR 0113: area-equivalent length (wall area / perimeter): the two walls in the offset plane are flat parallelograms (width x L),
      // the other two run along the slant sqrt(L^2 + H^2); allowance strips at the counted ends
      return (
        (mmToM(f.width) * mmToM(f.length) + mmToM(f.height) * offsetSlant(f)) / (mmToM(f.width) + mmToM(f.height)) + allowanceLength(f)
      );
    default:
      return assertNever(f);
  }
}

/** Sheet-metal area in m2: pure geometry, no cutting waste. */
export function sheetArea(f: Fitting): number {
  switch (f.kind) {
    case 'roundStraight':
    case 'roundDamper':
    case 'roundCheckValve':
      // cylinder wall: circumference x developed length
      return Math.PI * mmToM(f.diameter) * developedLength(f);
    case 'roundTap':
      // the stub wall (its cut-out in the main duct is not subtracted), plus its saddle on a round main (ADR 0118)
      return Math.PI * mmToM(f.diameter) * developedLength(f)
        + (f.mainDiameter ? roundSaddle(mmToM(f.mainDiameter) / 2, mmToM(f.diameter) / 2) : 0);
    case 'rectStraight':
    case 'rectDamper':
    case 'rectCheckValve':
      // four walls: perimeter x developed length
      return 2 * (mmToM(f.width) + mmToM(f.height)) * developedLength(f);
    case 'rectTap':
      // four stub walls, plus the saddle on a round main (width along the main, ADR 0118)
      return 2 * (mmToM(f.width) + mmToM(f.height)) * developedLength(f)
        + (f.mainDiameter ? rectSaddle(mmToM(f.mainDiameter) / 2, mmToM(f.width), mmToM(f.height)) : 0);
    case 'roundCap':
      // end disc + cylindrical skirt
      return (Math.PI * mmToM(f.diameter) ** 2) / 4 + Math.PI * mmToM(f.diameter) * developedLength(f);
    case 'rectCap':
      // end plate + four skirt walls
      return mmToM(f.width) * mmToM(f.height) + 2 * (mmToM(f.width) + mmToM(f.height)) * developedLength(f);
    case 'roundElbow':
      // torus segment unrolled: circumference x developed length
      return Math.PI * mmToM(f.diameter) * developedLength(f);
    case 'rectElbow':
      // four walls (two cheeks + inner and outer curved walls) unrolled: perimeter x developed length
      return 2 * (mmToM(f.width) + mmToM(f.height)) * developedLength(f);
    case 'rectToRoundReducer':
      // transition surface + allowance strips: mean of rect and round perimeters x area-equivalent developed length
      return rectToRoundMeanPerimeter(f) * developedLength(f);
    case 'rectReducer':
      // four trapezoid faces + allowance strips: mean perimeter x area-equivalent developed length
      return rectFrustumPerimeter(f) * developedLength(f);
    case 'rectHood':
      // BETA, ADR 0125: four trapezoid faces + allowance strips, plus the vertical rim: bottom perimeter x skirt (the bottom stays open)
      // allowance strips: the stub always first, the open bottom only with 2 (ADR 0138)
      return rectFrustumArea(f) + hoodStrips(f, 2 * (mmToM(f.smallWidth) + mmToM(f.smallHeight))) + hoodRim(f);
    case 'rectHoodRoundStub':
      // BETA, ADR 0125: rect-to-round transition + allowance strips, plus the vertical rim (the bottom stays open)
      return rectToRoundArea(f) + hoodStrips(f, Math.PI * mmToM(f.smallDiameter)) + hoodRim(f);
    case 'roundReducer':
      // frustum surface: mean circumference x developed length (cone wall + allowance strips at both ends)
      return (Math.PI * (mmToM(f.diameter) + mmToM(f.smallDiameter)) / 2) * developedLength(f);
    case 'roundTee':
    case 'roundTeeRectBranch':
    case 'rectTee':
    case 'rectTeeRoundBranch':
    case 'roundCross':
    case 'roundCrossRectBranches':
    case 'rectCross':
    case 'rectCrossRoundBranches':
      {
        // main run wall + collar of each branch (+ its saddle on a round main when chosen, ADR 0118) - cut-out of each branch (flat cross-section)
        const b = branchLayout(f);
        return b.mainPerimeter * b.runLength + b.count * (b.branchPerimeter * b.collar + b.saddle - b.branchArea);
      }
    case 'rectBox':
      // BETA, ADR 0113 (engineer's template «Адаптор» 2(AB + AL + BL)): four walls + closed end plates + inner partitions, each plate width x height
      // an open face (ADR 0116, TODO(confirm)) is one a x L wall left out, e.g. the slot under a slot diffuser
      // built-in taps (ADR 0139): each stub as the standalone tap of its size, the hole in the box wall not subtracted (TODO(confirm))
      return (2 * (mmToM(f.width) + mmToM(f.height)) - (f.openFaces ?? 0) * mmToM(f.width)) * developedLength(f)
        + (f.ends + f.partitions) * mmToM(f.width) * mmToM(f.height)
        + sumBoxTaps(f.taps, sheetArea);
    case 'roundOffset':
      // BETA, ADR 0113: slanted cylinder wall: circumference x developed length (the oblique end cuts are ignored)
      return Math.PI * mmToM(f.diameter) * developedLength(f);
    case 'rectOffset':
      // BETA, ADR 0113: four walls: perimeter x area-equivalent developed length
      return 2 * (mmToM(f.width) + mmToM(f.height)) * developedLength(f);
    default:
      return assertNever(f);
  }
}

/** Flow path length in m: pure geometry, independent of allowance, waste and area. */
export function centerlineLength(f: Fitting): number {
  switch (f.kind) {
    case 'roundStraight':
    case 'roundDamper':
    case 'roundCheckValve':
    case 'rectStraight':
    case 'rectDamper':
    case 'rectCheckValve':
      return mmToM(f.length);
    case 'roundCap':
    case 'rectCap':
      // TODO(confirm): cap centerline = 0 (not in CLAUDE.md)
      return 0;
    case 'roundTap':
    case 'rectTap':
      // TODO(confirm): a tap is a stub off the main flow, so no flow path of its own
      return 0;
    case 'roundElbow':
      // arc of the bend along the center radius
      return mmToM(f.centerRadius) * degToRad(f.angle);
    case 'rectElbow':
      // innerRadius is the INNER radius (confirmed) and width is the bend-plane side (confirmed by the engineer 2026-10-16); center radius = innerRadius + width / 2
      return (mmToM(f.innerRadius) + mmToM(f.width) / 2) * degToRad(f.angle);
    case 'rectToRoundReducer':
    case 'rectReducer':
      // TODO(confirm): reducer centerline = axial length (not in CLAUDE.md, no fixture covers it)
      return mmToM(f.length);
    case 'roundReducer':
      // TODO(confirm): reducer centerline = axial length (not in CLAUDE.md, no fixture covers it)
      return mmToM(f.length);
    case 'roundTee':
    case 'roundTeeRectBranch':
    case 'rectTee':
    case 'rectTeeRoundBranch':
    case 'roundCross':
    case 'roundCrossRectBranches':
    case 'rectCross':
    case 'rectCrossRoundBranches':
      // TODO(confirm): flow path through the main run = the branch size along the axis, no allowance (the Excel has only the run length with allowance)
      return branchLayout(f).along;
    case 'rectBox':
      // TODO(confirm): a box is a chamber, the flow path is taken as its length
      return mmToM(f.length);
    case 'roundOffset':
    case 'rectOffset':
      // straight slanted axis
      return offsetSlant(f);
    case 'rectHood':
    case 'rectHoodRoundStub':
      // TODO(confirm): air path through a hood = its height, the rim left out
      return mmToM(f.length);
    default:
      return assertNever(f);
  }
}

/** Slanted length of an offset, m: sqrt(L^2 + H^2). */
function offsetSlant(f: { length: number; offset: number }): number {
  return Math.hypot(mmToM(f.length), mmToM(f.offset));
}

/** A rect end to a round end over the axial length `length` (rect-to-round reducer, hood with a round stub). */
type RectToRound = { width: number; height: number; smallDiameter: number; length: number };
/** A rect end to a smaller rect end over the axial length `length` (rect reducer, hood). */
type RectFrustum = { width: number; height: number; smallWidth: number; smallHeight: number; length: number };

/** Mean perimeter of a rect frustum (half the sum of both end perimeters), m. */
function rectFrustumPerimeter(f: RectFrustum): number {
  return mmToM(f.width) + mmToM(f.height) + mmToM(f.smallWidth) + mmToM(f.smallHeight);
}

/** Four trapezoid faces of a rect frustum without allowance, m2: each face = (sum of its parallel sides) / 2 x its own slant height. */
function rectFrustumArea(f: RectFrustum): number {
  const W = mmToM(f.width);
  const H = mmToM(f.height);
  const w = mmToM(f.smallWidth);
  const h = mmToM(f.smallHeight);
  const L = mmToM(f.length);
  return (W + w) * Math.sqrt(L ** 2 + ((H - h) / 2) ** 2) + (H + h) * Math.sqrt(L ** 2 + ((W - w) / 2) ** 2);
}

/** Vertical rim of a hood, m2: bottom perimeter x rim height. */
function hoodRim(f: { width: number; height: number; skirt: number }): number {
  return 2 * (mmToM(f.width) + mmToM(f.height)) * mmToM(f.skirt);
}

/**
 * Allowance strips of a hood (ADR 0138): the stub end carries the connection, the open bottom has none, so the default
 * is 1 strip (the stub perimeter); 2 adds the bottom perimeter, 0 none.
 */
function hoodStrips(f: { width: number; height: number; allowance: number; allowanceCount?: AllowanceCount }, stubPerimeter: number): number {
  const count = f.allowanceCount ?? 1;
  const p = mmToM(f.allowance);
  return (count >= 1 ? stubPerimeter * p : 0) + (count === 2 ? 2 * (mmToM(f.width) + mmToM(f.height)) * p : 0);
}

/** Mean of the rect and round end perimeters, m. */
function rectToRoundMeanPerimeter(f: RectToRound): number {
  return (2 * (mmToM(f.width) + mmToM(f.height)) + Math.PI * mmToM(f.smallDiameter)) / 2;
}

/** Simpson intervals for the corner cone; the integrand is smooth, 64 keeps the error far below 1e-9 m2. */
const coneSteps = 64;

/**
 * Concentric rect-to-round transition as a sheet-metal layout (ADR 0035), without allowance, m2:
 * four flat triangles from each rect side to the circle point facing it, four cones from each rect corner to a quarter of the circle.
 */
function rectToRoundArea(f: RectToRound): number {
  const a = mmToM(f.width) / 2;
  const b = mmToM(f.height) / 2;
  const r = mmToM(f.smallDiameter) / 2;
  const L = mmToM(f.length);
  // triangle on a side of length 2a: base x height / 2, height = distance from the facing circle point to that side
  const triangles = 2 * a * Math.sqrt(L ** 2 + (b - r) ** 2) + 2 * b * Math.sqrt(L ** 2 + (a - r) ** 2);
  // cone from the corner (a, b, 0) to the arc (r cos t, r sin t, L): dA = r / 2 * sqrt(L^2 + (r - a cos t - b sin t)^2) dt, t in [0, pi/2]
  const slant = (t: number) => Math.sqrt(L ** 2 + (r - a * Math.cos(t) - b * Math.sin(t)) ** 2);
  const h = Math.PI / 2 / coneSteps;
  let sum = slant(0) + slant(Math.PI / 2);
  for (let i = 1; i < coneSteps; i++) sum += (i % 2 ? 4 : 2) * slant(i * h);
  const cone = (r / 2) * (h / 3) * sum;
  return triangles + 4 * cone;
}

function assertNever(x: never): never {
  throw new Error(`unknown fitting: ${JSON.stringify(x)}`);
}

/** Allowance strips along the developed length, m: the allowance at each counted connection end (`allowanceCount`, default 2). */
export function allowanceLength(f: { allowance: number; allowanceCount?: AllowanceCount }): number {
  return (f.allowanceCount ?? 2) * mmToM(f.allowance);
}
