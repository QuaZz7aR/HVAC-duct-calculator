import { describe, expect, it } from 'vitest';
import { defaultConfig } from '../../calc/config';
import { guessMapping, importRows, toFormRows, withKind } from '../mapping';
import { parseName } from '../recognize';
import type { Table } from '../xlsx';

describe('taps in the name of an adapter or box (ADR 0139)', () => {
  it('reads the count and the size of each tap, and keeps them out of the box sizes', () => {
    const p = parseName('Приточный адаптер 660х153, 2 врезки Д150');
    expect(p.sizes).toEqual([{ w: 660, h: 153 }]);
    expect(p.taps).toEqual([{ size: { d: 150 }, count: 2 }]);
    const q = parseName('Короб 350х500h, 1 врезка - 400х150h и 1 врезка 350х250h');
    expect(q.sizes).toEqual([{ w: 350, h: 500 }]);
    expect(q.taps).toEqual([{ size: { w: 400, h: 150 }, count: 1 }, { size: { w: 350, h: 250 }, count: 1 }]);
  });

  it('leaves a standalone tap and other parts alone', () => {
    expect(parseName('Врезка Д150').taps).toBeUndefined();
    expect(parseName('Врезка Д150').sizes).toEqual([{ d: 150 }]);
    expect(parseName('Зонт острівний 810х350х300н +  врізка д200').taps).toBeUndefined();
    // a tap that names the duct it goes into is still a standalone tap
    expect(parseName('Врезка Д150 в короб').sizes).toEqual([{ d: 150 }]);
  });

  it('never takes the end of the box size for the tap count', () => {
    const p = parseName('Адаптер 660х153 врезка Д150');
    expect(p.sizes).toEqual([{ w: 660, h: 153 }]);
    expect(p.taps).toEqual([{ size: { d: 150 }, count: 1 }]);
    expect(parseName('Адаптер 660 х 153 врезка Д150').taps).toEqual([{ size: { d: 150 }, count: 1 }]);
  });

  it('gives the tap sizes back when the row is changed to another kind', () => {
    const table: Table = [['№', 'Наименование', 'Кол-во, шт'], [1, 'Адаптер 660х153, врезка Д150', 1]];
    const [row] = importRows(table, guessMapping(table));
    expect(withKind(row, 'rectToRoundReducer').values).toMatchObject({ width: '660', height: '153', smallDiameter: '150' });
  });

  it('adds the taps to the imported card with the 100 mm stub', () => {
    const table: Table = [['№', 'Наименование', 'Длина, мм', 'Кол-во, шт'], [1, 'Приточный адаптер 660х153 L400, 2 врезки Д150', '', 1]];
    const rows = importRows(table, guessMapping(table));
    const [row] = toFormRows(rows, 1, defaultConfig);
    expect(row.kind).toBe('rectBox');
    expect(row.values).toMatchObject({ width: '660', height: '153', length: '400' });
    expect(row.boxTaps).toEqual([{ shape: 'round', a: '150', b: '', length: '100', count: '2' }]);
  });
});
