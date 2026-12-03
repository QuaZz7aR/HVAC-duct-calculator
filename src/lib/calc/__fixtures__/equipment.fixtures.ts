/**
 * Reference values for equipment insulation (ADR 0126): an air handling unit, a duct heater, fan or cooler.
 * SOURCE OF TRUTH - do not edit expected values to make a test pass.
 *
 * - Sizes in mm, `area` in m2 for ONE piece, Math.PI.
 * - Outer surface of the layer t mm thick: 2(lw + lh + wh) with each of l, w, h + 2t, minus the openings at their own size
 *   (round pi d^2 / 4, rect a x b). No metal, no cutting coefficient.
 * - Open formula, NOT the engineer's Excel: his «Шаблон» row 26 «Обладнання» has (A+2t)·L·2 + (A+2t)·B·2 + (B+2t)·L·2
 *   (no +2t on the length, B once without it, openings not subtracted): 4.84 m2 for 1000 x 500, L 1.1 m, t 50, ours 5.40.
 *   The owner keeps ours (ADR 0137).
 */
import type {Equipment} from '../equipment';

export interface EquipmentCase {
    id: string;
    input: Equipment;
    thicknessMm: number;
    area: number;
}

export const equipmentCases: EquipmentCase[] = [
    {
        id: 'ahu-1500x800x600-t30-2rect',
        input: {length: 1500, width: 800, height: 600, openings: [{shape: 'rect', width: 400, height: 300}, {shape: 'rect', width: 400, height: 300}]},
        thicknessMm: 30,
        area: 5.6376, // 2*(1.56*0.86 + 1.56*0.66 + 0.86*0.66) - 2*0.4*0.3 = 5.8776 - 0.24
    },
    {
        id: 'unit-1000x500x400-t13-4round',
        input: {length: 1000, width: 500, height: 400, openings: [200, 200, 200, 200].map((diameter) => ({shape: 'round' as const, diameter}))},
        thicknessMm: 13,
        area: 2.275992294, // 2*(1.026*0.526 + 1.026*0.426 + 0.526*0.426) - 4*pi*0.2^2/4 = 2.401656 - 0.125663706
    },
    {
        id: 'box-600x400x300-t10-no-openings',
        input: {length: 600, width: 400, height: 300, openings: []},
        thicknessMm: 10,
        area: 1.1864, // 2*(0.62*0.42 + 0.62*0.32 + 0.42*0.32)
    },
    {
        id: 'heater-800x500x500-t50-mixed',
        input: {length: 800, width: 500, height: 500, openings: [{shape: 'round', diameter: 315}, {shape: 'rect', width: 500, height: 300}]},
        thicknessMm: 50,
        area: 2.652068867, // 2*(0.9*0.6 + 0.9*0.6 + 0.6*0.6) - pi*0.315^2/4 - 0.5*0.3 = 2.88 - 0.077931133 - 0.15
    },
];
