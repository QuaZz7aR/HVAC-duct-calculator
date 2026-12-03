import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../config';
import { consumptionArea, metalConsumption } from '../consumption';
import { insulationArea } from '../insulation';
import { centerlineLength, sheetArea } from '../sheet-area';
import { thickness, thicknessSize } from '../thickness';
import { metalArea } from '../waste-factor';
import type { Fitting } from '../types';
import { createSchemas } from '../../validation/schemas';
import { validate } from '../../validation';
import { boxTapCases } from '../__fixtures__/box-taps.fixtures';

describe('taps built into an adapter / box (BETA, ADR 0139)', () => {
  it.each(boxTapCases)('$id: actual area', ({ input, area }) => {
    expect(sheetArea(input)).toBeCloseTo(area, 6);
  });

  it.each(boxTapCases)('$id: metal = consumption with the rings, no waste factor', ({ input, metal }) => {
    expect(metalArea(input, defaultConfig)).toBeCloseTo(metal, 6);
    expect(consumptionArea(input, defaultConfig)).toBeCloseTo(metal, 6);
    expect(metalConsumption(input, defaultConfig)).toBeCloseTo(metal, 6);
  });

  it.each(boxTapCases.filter((c) => c.insulation10 !== undefined))('$id: insulation of the box and its stubs', ({ input, insulation10 }) => {
    expect(insulationArea(input, 10, defaultConfig)).toBeCloseTo(insulation10!, 6);
  });

  it.each(boxTapCases)('$id: thickness and centre line are those of the box', ({ input }) => {
    const bare = { ...input, taps: undefined } as Fitting;
    expect(thickness(thicknessSize(input), defaultConfig)).toBe(thickness(thicknessSize(bare), defaultConfig));
    expect(centerlineLength(input)).toBe(centerlineLength(bare));
  });

  it('a tap adds exactly what the standalone tap of its size adds', () => {
    const box: Fitting = { kind: 'rectBox', width: 400, height: 300, length: 600, ends: 2, partitions: 0 };
    const withTap: Fitting = { ...box, taps: [{ shape: 'rect', width: 200, height: 100, length: 100, count: 3 }] };
    const tap: Fitting = { kind: 'rectTap', width: 200, height: 100, length: 100 };
    expect(sheetArea(withTap) - sheetArea(box)).toBeCloseTo(3 * sheetArea(tap), 12);
    expect(metalArea(withTap, defaultConfig) - metalArea(box, defaultConfig)).toBeCloseTo(3 * metalArea(tap, defaultConfig), 12);
  });

  it('validates the taps: sizes above 0, a whole count from 1', () => {
    const { fitting } = createSchemas(defaultConfig);
    const box = { kind: 'rectBox', width: 400, height: 300, length: 600, ends: 2 };
    expect(validate(fitting, { ...box, taps: [{ shape: 'round', diameter: 150, length: 100, count: 2 }] }).ok).toBe(true);
    const bad = validate(fitting, { ...box, taps: [{ shape: 'round', diameter: 150, length: 100, count: 1.5 }, { shape: 'rect', width: 0, height: 100, length: 100, count: 1 }] });
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.issues).toContainEqual({ code: 'box.tapCount', path: ['taps', 0, 'count'] });
      expect(bad.issues).toContainEqual({ code: 'size.nonPositive', path: ['taps', 1, 'width'] });
    }
  });
});
