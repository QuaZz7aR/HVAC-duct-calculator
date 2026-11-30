import { describe, expect, it } from 'vitest';
import { equipmentCases } from '../__fixtures__/equipment.fixtures';
import { equipmentInsulationArea } from '../equipment';

describe('equipmentInsulationArea (ADR 0126)', () => {
  it.each(equipmentCases)('$id', (c) => {
    expect(equipmentInsulationArea(c.input, c.thicknessMm)).toBeCloseTo(c.area, 6);
  });

  it('rejects a non-positive thickness', () => {
    expect(() => equipmentInsulationArea(equipmentCases[0].input, 0)).toThrow();
  });
});
