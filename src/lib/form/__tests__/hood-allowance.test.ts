import { describe, expect, it } from 'vitest';
import { defaultAllowanceCount, newRow } from '../fields';
import { cardSummary } from '../summary';
import { calculate } from '../calculate';

// ADR 0138: a hood's connection is at the stub only, so one allowance is its default
describe('hood allowance default', () => {
  it('is 1 for hoods and 2 elsewhere', () => {
    expect(defaultAllowanceCount('rectHood')).toBe('1');
    expect(defaultAllowanceCount('rectHoodRoundStub')).toBe('1');
    expect(defaultAllowanceCount('rectElbow')).toBe('2');
  });

  it('shows a chip only when the count differs from the kind default', () => {
    expect(cardSummary({ ...newRow(1, 'rectHood'), allowanceCount: '1' })).toEqual([]);
    expect(cardSummary({ ...newRow(1, 'rectHood'), allowanceCount: '2' })).toEqual([{ key: 'allowanceCount', count: '2' }]);
    expect(cardSummary({ ...newRow(1, 'rectElbow'), allowanceCount: '2' })).toEqual([]);
  });

  it('a new hood card counts the stub strip only', () => {
    const row = { ...newRow(1, 'rectHood'), values: { width: '1000', height: '800', smallWidth: '300', smallHeight: '200', length: '400', skirt: '0', allowance: '50' }, flow: '1' };
    const two = { ...row, id: 2, allowanceCount: '2' };
    const c = calculate([row, two], { temperatureC: '20', pressurePa: '101325' });
    const area = (i: number) => { const o = c.rows[i]; return o.ok ? o.result.metalArea : NaN; };
    // faces 1.181507291 + stub 2 * (0.3 + 0.2) * 0.05; with 2 also the bottom 2 * (1 + 0.8) * 0.05
    expect(area(0)).toBeCloseTo(1.231507291, 6);
    expect(area(1)).toBeCloseTo(1.411507291, 6);
  });
});
