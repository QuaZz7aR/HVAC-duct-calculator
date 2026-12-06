import { describe, expect, it } from 'vitest';
import { defaultConfig } from '@/lib/calc/config';
import { calculate, type RowOutcome } from '@/lib/form/calculate';
import { newRow, type FormRow } from '@/lib/form/fields';
import { pricing } from '@/lib/form/price';
import { defaultSettings } from '@/lib/form/settings';
import { dictionaries } from '@/lib/i18n';
import { printSheets } from '../export-spec';

// ADR 0145: the PDF prints the Excel sheets without «Детально» and without the note that points to it
describe('printSheets', () => {
  it('spec and metal, no detail sheet, no note about it', () => {
    const rows: FormRow[] = [{ ...newRow(1, 'roundStraight'), values: { diameter: '150', length: '1000' }, quantity: '1', flow: '1', position: 'ПВ1-1' }];
    const calc = calculate(rows, { temperatureC: '20', pressurePa: '101325' }, defaultConfig);
    const outcomes = new Map<number, RowOutcome>(calc.rows.map((r) => [r.ok ? r.result.id : r.id, r]));
    const sheets = printSheets({ rows, outcome: (id) => outcomes.get(id), calc, pricing: pricing(calc, { metal: {}, insulation: {} }), settings: defaultSettings(), date: new Date(2026, 11, 6) }, dictionaries.uk);
    expect(sheets.map((s) => s.name)).toEqual(['Специфікація', 'Метал']);
    expect(JSON.stringify(sheets[0].rows)).not.toContain(dictionaries.uk.export.spec.detailNote);
  });
});
