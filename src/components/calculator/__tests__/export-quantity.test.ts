import { describe, expect, it } from 'vitest';
import { defaultConfig } from '@/lib/calc/config';
import { calculate, type RowOutcome } from '@/lib/form/calculate';
import { addEquipment, newEquipment } from '@/lib/form/equipment';
import { pricing } from '@/lib/form/price';
import { sampleRows } from '@/lib/form/sample-rows';
import { defaultSettings } from '@/lib/form/settings';
import { dictionaries } from '@/lib/i18n';
import { reportSheets } from '../export-report';

// the quantity is a whole number of pieces: the export shows it without decimals («32», not «32.000»)
describe('export quantity', () => {
  it('fittings and equipment quantities have 0 decimals', () => {
    const rows = sampleRows(defaultConfig).map((r) => ({ ...r, flow: '1', quantity: '32' }));
    const equipment = [{ ...newEquipment(1), quantity: '2' }];
    const calc = addEquipment(calculate(rows, { temperatureC: '20', pressurePa: '101325' }, defaultConfig), equipment, defaultConfig);
    const outcomes = new Map<number, RowOutcome>(calc.rows.map((r) => [r.ok ? r.result.id : r.id, r]));
    const costs = pricing(calc, { metal: {}, insulation: {} });
    const [spec] = reportSheets(
      { rows, equipment, outcome: (id) => outcomes.get(id), calc, pricing: costs, settings: defaultSettings(), date: new Date(2026, 11, 5) },
      dictionaries.uk,
    );
    expect(spec.rows[4][3]).toEqual({ value: 32, digits: 0 });
    const eq = spec.rows.find((r) => r[3] && typeof r[3] === 'object' && 'value' in r[3] && r[3].value === 2);
    expect(eq?.[3]).toEqual({ value: 2, digits: 0 });
  });
});
