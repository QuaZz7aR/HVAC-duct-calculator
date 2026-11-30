import { describe, expect, it } from 'vitest';
import { hoodCases } from '../__fixtures__/hoods.fixtures';
import { defaultConfig } from '../config';
import { consumptionArea } from '../consumption';
import { insulationArea } from '../insulation';
import { centerlineLength, sheetArea } from '../sheet-area';
import { thickness, thicknessSize } from '../thickness';

describe('exhaust hoods (BETA, ADR 0120)', () => {
  for (const c of hoodCases) {
    it(c.id, () => {
      expect(sheetArea(c.input)).toBeCloseTo(c.area, 6);
      expect(centerlineLength(c.input)).toBeCloseTo(c.centerline, 9);
      expect(thickness(thicknessSize(c.input), defaultConfig)).toBe(c.thicknessMm);
      // no minimum length or cut-out rule: the consumption is the actual area
      expect(consumptionArea(c.input, defaultConfig)).toBeCloseTo(c.area, 6);
    });
  }

  it('is never insulated', () => {
    expect(() => insulationArea(hoodCases[0].input, 50, defaultConfig)).toThrow();
  });
});
