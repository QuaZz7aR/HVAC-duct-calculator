import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../../calc/config';
import { metalArea } from '../../calc/waste-factor';
import { fittingWarnings } from '../../calc/warnings';
import type { Fitting } from '../../calc/types';
import { en } from '../../i18n/en';
import { uk } from '../../i18n/uk';
import { fittingSchema, validate } from '../../validation';
import { calculate } from '../calculate';
import { initialValues, newRow, type FormRow } from '../fields';
import { warningMessage } from '../messages';

// ADR 0142: a reducer shorter than 150 mm is counted with the typed length and gets a warning (engineer, 2026-12-05)
const air = { temperatureC: '22', pressurePa: '101308' };
const floor = defaultConfig.reducerMinLengthMm;

const reducers: Fitting[] = [
  { kind: 'roundReducer', diameter: 200, smallDiameter: 160, length: 100, allowance: 50 },
  { kind: 'rectReducer', width: 500, height: 300, smallWidth: 400, smallHeight: 200, length: 100, allowance: 50 },
  { kind: 'rectToRoundReducer', width: 400, height: 200, smallDiameter: 200, length: 100, allowance: 50 },
];

describe('reducer shorter than the floor (ADR 0142)', () => {
  it.each(reducers)('$kind validates and warns', (f) => {
    expect(validate(fittingSchema, f).ok).toBe(true);
    expect(fittingWarnings(f, defaultConfig)).toContainEqual({ code: 'reducer.short', level: 'warning', value: 100, limit: floor });
  });

  it.each(reducers)('$kind at the floor has no warning', (f) => {
    const at = { ...f, length: floor } as Fitting;
    expect(fittingWarnings(at, defaultConfig).map((w) => w.code)).not.toContain('reducer.short');
  });

  it('zero or negative length is still an error', () => {
    const r = validate(fittingSchema, { ...reducers[0], length: 0 });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.issues).toEqual([{ code: 'size.nonPositive', path: ['length'] }]);
  });

  it('a short reducer row is counted: actual area by the typed length, consumption at the minimum part length', () => {
    const row: FormRow = {
      ...newRow(1, 'roundReducer'),
      values: { ...initialValues('roundReducer'), diameter: '200', smallDiameter: '160', length: '100' },
      flow: '265',
    };
    const out = calculate([row], air).rows[0];
    expect(out.ok).toBe(true);
    if (!out.ok) return;
    const r = out.result;
    expect(r.warnings.map((w) => w.code)).toContain('reducer.short');
    const typed: Fitting = { kind: 'roundReducer', diameter: 200, smallDiameter: 160, length: 100, allowance: Number(initialValues('roundReducer').allowance) };
    expect(r.metalArea).toBeCloseTo(metalArea(typed, defaultConfig), 9);
    expect(r.consumptionDiffers).toBe(true);
    expect(r.metalConsumptionTotal).toBeGreaterThan(r.metalAreaTotal);
  });

  it('message names both lengths in uk and en', () => {
    const w = fittingWarnings(reducers[0], defaultConfig).find((x) => x.code === 'reducer.short');
    if (!w) throw new Error('expected a warning');
    expect(warningMessage(w, uk)).toBe('Перехід коротший за 150 мм (100 мм). Рекомендовано 300 мм.');
    expect(warningMessage(w, en)).toBe('The reducer is shorter than 150 mm (100 mm). 300 mm is recommended.');
  });

  it('a length just below the floor never reads as the floor itself', () => {
    const w = fittingWarnings({ ...reducers[0], length: 149.996 } as Fitting, defaultConfig).find((x) => x.code === 'reducer.short');
    if (!w) throw new Error('expected a warning');
    expect(warningMessage(w, uk)).toBe('Перехід коротший за 150 мм (149,99 мм). Рекомендовано 300 мм.');
  });
});
