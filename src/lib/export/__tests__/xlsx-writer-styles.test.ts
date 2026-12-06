import { describe, expect, it } from 'vitest';
import { readXlsx } from '../../import/xlsx';
import { colName, workbookParts, writeXlsx } from '../xlsx-writer';

// ADR 0144: borders, fills, alignment, formulas with their value, merged cells, frozen header, print setup
describe('writeXlsx styles', () => {
  const sheet = {
    name: 'S',
    rows: [
      [{ value: 'Title', bold: true, align: 'center' as const }],
      [{ value: 2, border: 'thin' as const, digits: 0 }, { value: 0.5, border: 'thin' as const }, { value: 1, formula: 'A2*B2', border: 'thin' as const, italic: true }],
      [{ value: null, border: 'medium' as const, fill: true }],
    ],
    merges: ['A1:C1'],
    heights: { 1: 30 },
    freezeRows: 2,
    landscape: true,
  };

  it('writes the formula with its value, the merges, the frozen rows and the page setup', () => {
    const parts = workbookParts([sheet]);
    const xml = parts['xl/worksheets/sheet1.xml'];
    expect(xml).toMatch(/<c r="C2" s="\d+"><f>A2\*B2<\/f><v>1<\/v><\/c>/);
    expect(xml).toContain('<mergeCell ref="A1:C1"/>');
    expect(xml).toContain('ySplit="2"');
    expect(xml).toContain('<row r="2" ht="30" customHeight="1">');
    expect(xml).toContain('orientation="landscape"');
    expect(xml).toMatch(/<c r="A3" s="\d+"\/>|<c r="A3" s="\d+"><\/c>/); // an empty cell keeps its border
    const styles = parts['xl/styles.xml'];
    expect(styles).toContain('style="thin"');
    expect(styles).toContain('style="medium"');
    expect(styles).toContain('<i/>');
    expect(styles).toContain('horizontal="center"');
    expect(parts['xl/workbook.xml']).toContain('fullCalcOnLoad="1"');
  });

  it('the plain and bold cells keep style ids 0 and 1', () => {
    const xml = workbookParts([{ name: 'x', rows: [['a', { value: 'b', bold: true }]] }])['xl/worksheets/sheet1.xml'];
    expect(xml).toContain('<c r="A1" t="inlineStr"><is>');
    expect(xml).toContain('<c r="B1" t="inlineStr" s="1">');
  });

  it('is still read back by the import reader', async () => {
    expect((await readXlsx(writeXlsx([sheet])))[1]).toEqual([2, 0.5, 1]);
  });

  it('names columns past Z', () => {
    expect([colName(0), colName(25), colName(26), colName(27)]).toEqual(['A', 'Z', 'AA', 'AB']);
  });
});
