import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../../calc/config';
import { setFieldValue } from '../../form/auto-defaults';
import { importRows, toFormRows, withKind, type Mapping } from '../mapping';
import { hoodByName, parseName, recognizeKind } from '../recognize';
import type { Table } from '../xlsx';

// ADR 0149: a «зонт» named without a hood code is an exhaust hood, chosen by its sizes, and marked «перевірте»
describe('«зонт» without a code (ADR 0149)', () => {
  const k = (name: string, code?: string) => recognizeKind(code, name, parseName(name).sizes);

  it('is a hood with a round stub when the name has a round size, under any code but a hood code', () => {
    expect(k('Зонт острівний 810х350х300н +  врізка д200')).toBe('rectHoodRoundStub');
    expect(k('Зонт острівний 810х350х300н +  врізка д200', 'ПП')).toBe('rectHoodRoundStub');
    expect(k('Вытяжной зонт Д250 / 1000х800')).toBe('rectHoodRoundStub');
  });

  it('is a hood with a rect stub when the sizes are rect only, in any case or form of the word', () => {
    expect(k('витяжний зонт 1000х800/300х200')).toBe('rectHood');
    expect(k('ЗОНТА 1200х900')).toBe('rectHood');
    expect(k('Exhaust hood 1000x800')).toBe('rectHood');
  });

  it('stays a round cap when it has a round size only', () => {
    expect(k('Зонт Д400')).toBe('roundCap');
  });

  it('reads a hood written with three sizes as bottom A x B and height', () => {
    const p = parseName('Зонт острівний 810х350х300н +  врізка д200');
    expect(p.sizes).toEqual([{ w: 810, h: 350 }, { d: 200 }]);
    expect(p.length).toBe(300);
    // a box keeps its longest size as the length (ADR 0115)
    expect(parseName('Короб 3010х95х220Н').length).toBe(3010);
  });

  it('is flagged only without a hood code', () => {
    expect(hoodByName(undefined, 'Зонт 1000х800')).toBe(true);
    expect(hoodByName('ПП', 'Зонт 1000х800')).toBe(true);
    expect(hoodByName('ЗнП', 'Зонт 1000х800')).toBe(false);
    expect(hoodByName('ЗНК', 'Зонт 1000х800 + Д250')).toBe(false);
    expect(hoodByName(undefined, 'Заглушка 400х200')).toBe(false);
  });

  const table: Table = [
    ['Найменування', 'Код', 'Ширина', 'Висота', 'Довжина, мм', 'Кількість'],
    ['Зонт острівний 810х350х300н + врізка д200', 'ПП', 810, 350, 300, 2],
    ['Зонт 1000х800/300х200', 'ЗнП', '', '', 400, 1],
  ];
  const mapping: Mapping = { header: 0, columns: { name: 0, code: 1, A: 2, B: 3, L: 4, quantity: 5 }, lengthUnit: 'mm' };

  it('imports the sizes, height and stub, and carries the mark to the card until an edit', () => {
    const [byName, byCode] = importRows(table, mapping);
    expect(byName).toMatchObject({ status: 'ok', kind: 'rectHoodRoundStub', hoodByName: true });
    expect(byName.values).toMatchObject({ width: '810', height: '350', smallDiameter: '200', length: '300' });
    expect(byCode.hoodByName).toBeUndefined();
    expect(byCode.values).toMatchObject({ width: '1000', height: '800', smallWidth: '300', smallHeight: '200', length: '400' });
    const [card, coded] = toFormRows([byName, byCode], 1, defaultConfig);
    expect(card.hoodByName).toBe(true);
    expect(coded.hoodByName).toBeUndefined();
    expect(setFieldValue(card, 'length', '350', defaultConfig).hoodByName).toBeUndefined();
  });

  it('drops the mark when the kind is chosen by hand', () => {
    const [byName] = importRows(table, mapping);
    expect(withKind(byName, 'rectCap').hoodByName).toBeUndefined();
  });
});

// review of PR: word start, a hood code with three sizes, sizes in any order, the bottom in the columns
describe('«зонт» edge cases (ADR 0149)', () => {
  const k = (name: string, code?: string) => recognizeKind(code, name, parseName(name).sizes);
  const mapping: Mapping = { header: 0, columns: { name: 0, code: 1, A: 2, B: 3, quantity: 4 }, lengthUnit: 'mm' };
  const one = (name: string, code = '', A: number | '' = '', B: number | '' = '') =>
    importRows([['Найменування', 'Код', 'Ширина', 'Висота', 'Кількість'], [name, code, A, B, 1]], mapping)[0];

  it('does not take «горизонтальний» for a hood', () => {
    expect(k('Відвід горизонтальний 400х200 90')).toBe('rectElbow');
    expect(parseName('Короб горизонтальний 3010х95х220').length).toBe(3010);
  });

  it('reads three sizes of a hood with its code as bottom and height, without the mark', () => {
    const r = one('ЗнП 1000х800х400');
    expect(r).toMatchObject({ kind: 'rectHood', values: { width: '1000', height: '800', length: '400' } });
    expect(r.hoodByName).toBeUndefined();
    const named = one('ЗнК Зонт 1000х800 Д250');
    expect(named.kind).toBe('rectHoodRoundStub');
    expect(named.hoodByName).toBeUndefined();
  });

  it('takes the larger rect size as the bottom in any order', () => {
    expect(one('Зонт 300х200/1000х800').values).toMatchObject({ width: '1000', height: '800', smallWidth: '300', smallHeight: '200' });
  });

  it('takes the bottom from the columns when the name gives the stub only', () => {
    const r = one('Зонт витяжний Д250', '', 1000, 800);
    expect(r).toMatchObject({ kind: 'rectHoodRoundStub', hoodByName: true, values: { width: '1000', height: '800', smallDiameter: '250' } });
    expect(r.conflicts).toBeUndefined();
  });

  it('leaves a round «зонт» a cap without the mark', () => {
    const r = one('Зонт Д400');
    expect(r.kind).toBe('roundCap');
    expect(r.hoodByName).toBeUndefined();
  });
});
