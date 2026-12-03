/**
 * Reference values for the BETA exhaust hoods of ADR 0125 (rectHood, rectHoodRoundStub).
 * SOURCE OF TRUTH - do not edit expected values to make a test pass.
 *
 * - Sizes in mm, `area` in m2, pure geometry: no cutting-waste factor, Math.PI; `centerline` in m (the height).
 * - Rect stub: four trapezoids (W + w) sqrt(L^2 + ((H - h)/2)^2) + (H + h) sqrt(L^2 + ((W - w)/2)^2),
 *   allowance strips (ADR 0138): 1 (default) = the stub perimeter 2(w + h) x p, 2 = plus the bottom 2(W + H) x p; rim 2(W + H) x skirt.
 *   The bottom is open.
 * - Round stub: the rect-to-round layout of ADR 0035 (4 triangles + 4 corner cones, cones integrated numerically
 *   with 20000 midpoint steps in Python), allowance strips: 1 (default) = pi d x p, 2 = plus 2(W + H) x p; rim as above.
 * - Not checked against a real specification: the open formulas only (TODO(confirm) in docs/decisions.md).
 */
import type { Fitting } from '../types';

export interface HoodCase {
  id: string;
  input: Fitting;
  area: number;
  centerline: number;
  thicknessMm: number; // default ДБН table, by the larger side of the bottom
}

export const hoodCases: HoodCase[] = [
  {
    id: 'rect-hood-1000x800-300x200-l400',
    input: { kind: 'rectHood', width: 1000, height: 800, smallWidth: 300, smallHeight: 200, length: 400, skirt: 0, allowance: 50, allowanceCount: 2 },
    area: 1.411507291, // faces 1.181507291 + (1 + 0.8 + 0.3 + 0.2) * 2 * 0.05
    centerline: 0.4,
    thicknessMm: 0.7,
  },
  {
    id: 'rect-hood-skirt-100-one-allowance',
    input: { kind: 'rectHood', width: 1000, height: 800, smallWidth: 300, smallHeight: 200, length: 400, skirt: 100, allowance: 50, allowanceCount: 1 },
    area: 1.591507291, // 1.181507291 + 2 * (0.3 + 0.2) * 0.05 + 2 * (1 + 0.8) * 0.1 (one allowance = the stub only, ADR 0138)
    centerline: 0.4,
    thicknessMm: 0.7,
  },
  {
    id: 'rect-hood-square-600-200-l300-no-allowance',
    input: { kind: 'rectHood', width: 600, height: 600, smallWidth: 200, smallHeight: 200, length: 300, skirt: 0, allowance: 0 },
    area: 0.576888204, // regular frustum: 4 * (0.6 + 0.2) / 2 * sqrt(0.3^2 + 0.2^2)
    centerline: 0.3,
    thicknessMm: 0.7,
  },
  {
    id: 'round-stub-hood-1000x800-d250-l400',
    input: { kind: 'rectHoodRoundStub', width: 1000, height: 800, smallDiameter: 250, length: 400, skirt: 0, allowance: 50, allowanceCount: 2 },
    area: 1.379791553, // layout 1.160521645 + (2 * 1.8 + pi * 0.25) * 0.05
    centerline: 0.4,
    thicknessMm: 0.7,
  },
  {
    id: 'round-stub-hood-default-one-allowance',
    input: { kind: 'rectHoodRoundStub', width: 1000, height: 800, smallDiameter: 250, length: 400, skirt: 0, allowance: 50 },
    area: 1.199791553, // layout 1.160521645 + pi * 0.25 * 0.05 (default: the stub only, ADR 0138)
    centerline: 0.4,
    thicknessMm: 0.7,
  },
];
