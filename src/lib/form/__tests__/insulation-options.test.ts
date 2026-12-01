import { describe, expect, it } from 'vitest';
import { insulationThicknesses } from '../calculate';

describe('insulationThicknesses (ADR 0133)', () => {
  it('offers each ready thickness once, ascending', () => {
    expect(insulationThicknesses).toEqual(['8', '10', '13', '30', '50']);
  });
});
