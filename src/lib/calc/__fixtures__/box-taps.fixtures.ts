/**
 * Reference values for the taps built into an adapter / box (ADR 0139, BETA, TODO(confirm)).
 * SOURCE OF TRUTH - do not edit expected values to make a test pass.
 *
 * - Sizes in mm, areas in m2, Math.PI, no cutting-waste factor (a box has none by default).
 * - `area`: the actual sheet area = the box (ADR 0113, 0116) + each tap's stub as a standalone tap: round pi d l, rect 2(a + b) l.
 *   The hole in the box wall is not subtracted.
 * - `metal`: the metal consumption = `area` + the flat ring around each stub, 50 mm wide (config.tap.ringWidthMm, ADRs 0043, 0044):
 *   round pi((r + 0.05)^2 - r^2), rect (a + 0.1)(b + 0.1) - ab.
 * - `insulation10`: 10 mm external insulation: the box with each size + 20 mm, each stub with its size + 20 mm, length unchanged, no ring.
 * - `specM2`: the engineer's figure for the whole adapter in his Kyiv spec (Лист1), for comparison only, tests assert the values above.
 */
import type {Fitting} from '../types';

export interface BoxTapCase {
    id: string;
    input: Fitting;
    area: number;
    metal: number;
    insulation10?: number;
    specM2?: number;
}

export const boxTapCases: BoxTapCase[] = [
    {
        // «Приточный адаптер 660х153», L 400, 2 врезки Д150 (Kyiv pos. 57, 62, 70, 79)
        id: 'box-660x153-l400-2-taps-d150',
        input: {kind: 'rectBox', width: 660, height: 153, length: 400, ends: 2, partitions: 0, taps: [{shape: 'round', diameter: 150, length: 100, count: 2}]},
        area: 0.94660778, // 2*(0.66 + 0.153)*0.4 + 2*0.66*0.153 + 2*pi*0.15*0.1 = 0.6504 + 0.20196 + 0.094247780
        metal: 1.009439633, // area + 2*pi*(0.125^2 - 0.075^2) = area + 0.062831853
        insulation10: 1.02449415, // 2*(0.68 + 0.173)*0.4 + 2*0.68*0.173 + 2*pi*0.17*0.1
        specM2: 0.8,
    },
    {
        // «Короб 350х500h, 1 врезка - 400х150h и 1 врезка 350х250h» (Kyiv Лист1 row 34), length taken as 1000
        id: 'box-350x500-l1000-rect-taps',
        input: {kind: 'rectBox', width: 350, height: 500, length: 1000, ends: 2, partitions: 0, taps: [{shape: 'rect', width: 400, height: 150, length: 100, count: 1}, {shape: 'rect', width: 350, height: 250, length: 100, count: 1}]},
        area: 2.28, // 2*(0.35 + 0.5)*1 + 2*0.35*0.5 + 2*(0.4 + 0.15)*0.1 + 2*(0.35 + 0.25)*0.1 = 1.7 + 0.35 + 0.11 + 0.12
        metal: 2.415, // area + (0.5*0.25 - 0.4*0.15) + (0.45*0.35 - 0.35*0.25) = area + 0.065 + 0.07
        insulation10: 2.4108, // 2*(0.37 + 0.52)*1 + 2*0.37*0.52 + 2*(0.42 + 0.17)*0.1 + 2*(0.37 + 0.27)*0.1
    },
    {
        // slot adapter 3010х95х220, one open face, 2 врезки Д150 (Kyiv pos. 32 type)
        id: 'slot-box-95x220-l3010-open-2-taps-d150',
        input: {kind: 'rectBox', width: 95, height: 220, length: 3010, ends: 2, partitions: 0, openFaces: 1, taps: [{shape: 'round', diameter: 150, length: 100, count: 2}]},
        area: 1.74639778, // (2*(0.095 + 0.22) - 0.095)*3.01 + 2*0.095*0.22 + 2*pi*0.15*0.1 = 1.61035 + 0.0418 + 0.094247780
        metal: 1.809229633, // area + 2*pi*(0.125^2 - 0.075^2)
    },
    {
        // no taps: the box alone, the same as before ADR 0139
        id: 'box-660x153-l400-no-taps',
        input: {kind: 'rectBox', width: 660, height: 153, length: 400, ends: 2, partitions: 0, taps: []},
        area: 0.85236,
        metal: 0.85236,
    },
];
