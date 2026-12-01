import { describe, expect, it } from 'vitest';
import { newRow } from '../fields';
import { cardSummary } from '../summary';

describe('cardSummary (ADR 0131)', () => {
  it('is empty for a fresh row of every kind with defaults', () => {
    expect(cardSummary(newRow(1, 'roundElbow'))).toEqual([]);
    expect(cardSummary(newRow(1, 'rectBox'))).toEqual([]);
    expect(cardSummary(newRow(1, 'rectHood'))).toEqual([]);
    expect(cardSummary({ ...newRow(1, 'roundStraight'), allowanceCount: '2', steel: 'galvanized', cladding: '', saddle: '' })).toEqual([]);
  });

  it('lists insulation, steel and the allowance count first', () => {
    const row = { ...newRow(1, 'rectReducer'), insulation: '50', steel: 'stainless', allowanceCount: '1' };
    row.values = { ...row.values, allowance: '30' };
    expect(cardSummary(row)).toEqual([
      { key: 'insulation', mm: '50' },
      { key: 'steel', steel: 'stainless' },
      { key: 'allowanceCount', count: '1' },
      { key: 'allowance', value: '30' },
    ]);
  });

  it('shows the kind extras that differ from the prefill', () => {
    const box = newRow(1, 'rectBox');
    box.values = { ...box.values, ends: '1', openFaces: '1' };
    expect(cardSummary(box).map((i) => i.key)).toEqual(['ends', 'openFaces']);
    const straight = newRow(1, 'roundStraight');
    straight.values = { ...straight.values, maxPiece: '0' };
    expect(cardSummary(straight)).toEqual([{ key: 'maxPiece', value: '0' }]);
  });

  it('shows a saddle with the main diameter on taps', () => {
    expect(cardSummary({ ...newRow(1, 'roundTap'), saddle: '400' })).toEqual([{ key: 'saddle', mainMm: '400' }]);
    expect(cardSummary({ ...newRow(1, 'roundTee'), saddle: '1' })).toEqual([{ key: 'saddle' }]);
  });

  it('ignores insulation and cladding on hoods, which are never insulated', () => {
    expect(cardSummary({ ...newRow(1, 'rectHood'), insulation: '50', cladding: '1' })).toEqual([]);
  });

  it('maps a saved legacy insulation code to its thickness', () => {
    expect(cardSummary({ ...newRow(1, 'roundStraight'), insulation: 'kf30', cladding: '1' })).toEqual([{ key: 'insulation', mm: '30' }, { key: 'cladding' }]);
  });
});
