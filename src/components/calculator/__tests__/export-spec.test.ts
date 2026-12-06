import { describe, expect, it } from 'vitest';
import { defaultConfig } from '@/lib/calc/config';
import { calculate, type RowOutcome } from '@/lib/form/calculate';
import { newRow, type FittingKind, type FormRow } from '@/lib/form/fields';
import { pricing, type PriceText } from '@/lib/form/price';
import { defaultSettings } from '@/lib/form/settings';
import { dictionaries } from '@/lib/i18n';
import { readXlsx } from '@/lib/import/xlsx';
import { writeXlsx, type XCell } from '@/lib/export/xlsx-writer';
import { exportSheets, specName, specSheet } from '../export-spec';

const air = { temperatureC: '20', pressurePa: '101325' };
const row = (id: number, kind: FittingKind, values: FormRow['values'], quantity = '1', position?: string): FormRow => ({ ...newRow(id, kind), values, quantity, position, flow: '1' });

const rows = [
  row(1, 'roundStraight', { diameter: '150', length: '3000' }, '2', 'ПВ1-1'),
  row(2, 'roundElbow', { diameter: '150', centerRadius: '150', angle: '90', allowance: '50' }, '3', 'ПВ1-2'),
  row(3, 'roundStraight', { diameter: '100', length: '1000' }, '1', 'В1-1'),
  row(4, 'roundReducer', { diameter: '150', smallDiameter: '100', length: '', allowance: '50' }, '1', 'ПВ1-3'),
];

function input(list: FormRow[], prices: PriceText = { metal: {}, insulation: {} }) {
  const calc = calculate(list, air, defaultConfig);
  const outcomes = new Map<number, RowOutcome>(calc.rows.map((r) => [r.ok ? r.result.id : r.id, r]));
  return { rows: list, outcome: (id: number) => outcomes.get(id), calc, pricing: pricing(calc, prices), settings: defaultSettings(), date: new Date(2026, 11, 6) };
}
const value = (c: XCell) => (c && typeof c === 'object' ? c.value : c);
const formula = (c: XCell) => (c && typeof c === 'object' ? c.formula : undefined);
const text = (r: XCell[]) => r.map(value).filter((v) => v !== null && v !== '').join(' | ');

describe('specName', () => {
  it('names a line like the Kyiv spec: designation, angle, sizes main / small / branch', () => {
    const uk = dictionaries.uk;
    expect(specName(row(1, 'roundStraight', { diameter: '150', length: '1000' }), uk)).toBe('КПв Ø150');
    expect(specName(row(1, 'rectElbow', { width: '400', height: '150', innerRadius: '200', angle: '45' }), uk)).toBe('ПВд 45° 400×150');
    expect(specName(row(1, 'rectToRoundReducer', { width: '400', height: '200', smallDiameter: '200' }), uk)).toBe('ППК 400×200/Ø200');
    expect(specName(row(1, 'roundTee', { diameter: '150', branchDiameter: '100' }), uk)).toBe('КТ Ø150/Ø100');
    expect(specName(row(1, 'rectOffset', { width: '400', height: '200', length: '350', offset: '120' }), uk)).toBe('ПУ 400×200, H 120');
  });
});

describe('specSheet', () => {
  it('groups the rows by system in order of first appearance, with sums per system and the total', () => {
    const inp = input(rows);
    const sheet = specSheet(inp, dictionaries.uk);
    const lines = sheet.rows.map(text);
    expect(lines[1]).toBe('№ | Найменування | Довжина, мм | К-сть, шт | Товщина, мм | Площа 1 шт, м² | Сума, м² | Примітка');
    expect(lines[2]).toBe('ПВ1');
    expect(sheet.rows.slice(3, 6).map((r) => value(r[0]))).toEqual(['ПВ1-1', 'ПВ1-2', 'ПВ1-3']); // В1-1 stands between them in the list
    expect(lines[6]).toMatch(/^Разом ПВ1 \| .* \| прямі [\d,]+ · фасонні [\d,]+$/);
    expect(formula(sheet.rows[6].at(-1)!)).toBe('"прямі "&FIXED(SUM(G4),3)&" · фасонні "&FIXED(SUM(G5:G6),3)');
    expect(lines[7]).toBe('В1');
    expect(value(sheet.rows[8][0])).toBe('В1-1');
    expect(sheet.merges).toContain('A3:H3');

    const first = inp.calc.rows[0];
    if (!first.ok) throw new Error('row failed');
    expect(sheet.rows[3][2]).toMatchObject({ value: 3000, digits: 0 });
    expect(sheet.rows[3][3]).toMatchObject({ value: 2, digits: 0 });
    expect(sheet.rows[3][5]).toMatchObject({ value: first.result.metalConsumption });
    expect(sheet.rows[3][6]).toMatchObject({ value: first.result.metalConsumptionTotal, formula: 'D4*F4' });
    // a reducer left empty shows the default length the core counts
    expect(value(sheet.rows[5][2])).toBe(defaultConfig.reducerLengthMm);
    expect(formula(sheet.rows[6][6])).toBe('SUM(G4:G6)');

    const total = sheet.rows.findIndex((r) => String(value(r[1])).startsWith('Разом по всіх системах'));
    expect(formula(sheet.rows[total][6])).toBe('SUM(G4:G6,G9:G9)');
    expect(value(sheet.rows[total][6])).toBeCloseTo(inp.calc.totalMetalConsumption, 9);
    expect(value(sheet.rows[total + 1][1])).toBe('Запас на замовлення 10 %');
    expect(value(sheet.rows[total + 2][6])).toBeCloseTo(inp.calc.totalMetalAreaToOrder, 9);
  });

  it('without systems: no titles and no sums per system', () => {
    const sheet = specSheet(input(rows.map((r) => ({ ...r, position: undefined }))), dictionaries.uk);
    expect(sheet.rows.slice(2, 6).map((r) => value(r[0]))).toEqual(['1', '2', '3', '4']);
    expect(value(sheet.rows[6][1])).toBe('Разом');
    expect(formula(sheet.rows[6].at(-1)!)).toBe('"прямі "&FIXED(SUM(G3,G5),3)&" · фасонні "&FIXED(SUM(G4,G6),3)');
  });

  it('adds the price and cost columns when a price is typed; cost to order equals the metal cost of the page', () => {
    const inp = input(rows, { metal: { '0.5': '400' }, insulation: {} });
    const sheet = specSheet(inp, dictionaries.uk);
    expect(text(sheet.rows[1])).toContain('Ціна, грн/м² | Сума, грн');
    expect(sheet.rows[3][7]).toMatchObject({ value: 400 });
    expect(formula(sheet.rows[3][8])).toBe('G4*H4');
    const order = sheet.rows.findIndex((r) => value(r[1]) === 'Разом до замовлення');
    expect(value(sheet.rows[order][8])).toBeCloseTo(inp.pricing.metalTotal.total, 6);
  });

  it('a row with an error is listed as not counted', () => {
    const bad = row(5, 'roundStraight', { diameter: '', length: '1000' }, '1', 'ПВ1-4');
    const sheet = specSheet(input([...rows, bad]), dictionaries.uk);
    const line = sheet.rows.find((r) => value(r[0]) === 'ПВ1-4')!;
    expect(value(line.at(-1)!)).toBe(dictionaries.uk.export.notCounted);
    expect(value(line[6])).toBeNull();
  });
});

describe('specSheet edge cases', () => {
  it('the margin is the one the calculation used: a bad field keeps the default', () => {
    const inp = { ...input(rows), settings: { ...defaultSettings(), marginPercent: 'abc' } };
    const sheet = specSheet(inp, dictionaries.uk);
    const m = sheet.rows.find((r) => String(value(r[1])).startsWith('Запас на замовлення'))!;
    expect(value(m[1])).toBe(`Запас на замовлення ${defaultConfig.order.marginPercent} %`);
  });

  it('length only for kinds whose length is a run of duct: none for a tap or a hood', () => {
    const list = [
      row(1, 'roundTap', { diameter: '160', length: '100' }),
      row(2, 'rectHood', { width: '800', height: '600', smallWidth: '300', smallHeight: '200', length: '400', skirt: '0', allowance: '50' }),
    ];
    const sheet = specSheet(input(list), dictionaries.uk);
    expect(value(sheet.rows[2][2])).toBeNull();
    expect(value(sheet.rows[3][2])).toBeNull();
  });
});

describe('exportSheets', () => {
  it('the spec first, the detailed results as «Детально», then the metal list', async () => {
    const sheets = exportSheets(input(rows), dictionaries.uk);
    expect(sheets.map((s) => s.name)).toEqual(['Специфікація', 'Детально', 'Метал']);
    const read = await readXlsx(writeXlsx(sheets));
    expect(read[1][1]).toBe('Найменування');
  });
});
