import { describe, expect, it } from 'vitest';
import { sheetHtml, sheetsHtml } from '../sheet-html';

// ADR 0145: the print / PDF shows the export sheets with the same look as the .xlsx
describe('sheetHtml', () => {
  const sheet = {
    name: 'S',
    rows: [
      [{ value: 'Title <1>', bold: true, align: 'center' as const }],
      [{ value: '№', border: 'thin' as const }, { value: 'Сума', border: 'thin' as const }, null],
      [{ value: 'ПВ1-1', border: 'thin' as const }, { value: 1.5, formula: 'D3*F3', border: 'medium' as const, digits: 3 }, { value: 2, digits: 0, fill: true, italic: true }],
      [],
    ],
    merges: ['A1:C1'],
    widths: [10, 20, 10],
    freezeRows: 2,
  };
  const html = sheetHtml(sheet, 'uk-UA');

  it('the frozen rows are the repeated header, merges become colspan, text is escaped', () => {
    expect(html).toContain('<thead><tr><th colspan="3" style="font-weight:700;text-align:center">Title &lt;1&gt;</th></tr>');
    expect(html.match(/<tr>/g)).toHaveLength(4);
    expect(html).toContain('<col style="width:25.00%"><col style="width:50.00%">');
  });

  it('numbers in the locale with their decimals, a formula prints its value, borders, fill and italic', () => {
    expect(html).toContain('<td style="border:2px solid #000">1,500</td>');
    expect(html).toContain('<td style="font-style:italic;background:#f2f2f2">2</td>');
    expect(html).toContain('<td style="border:1px solid #000">ПВ1-1</td>');
    expect(html).not.toContain('D3*F3');
  });

  it('a short row is padded to the table width, a loose note runs over the empty cells', () => {
    const h = sheetHtml({ name: 'x', rows: [['a', 'b', 'c'], [{ value: 1, border: 'thin' }], [null, 'note', null]] }, 'uk-UA');
    expect(h).toContain('<td style="border:1px solid #000">1,000</td><td colspan="2"></td>');
    expect(h).toContain('<tr><td></td><td colspan="2">note</td></tr>');
  });

  it('an empty row keeps its place; sheets follow each other', () => {
    expect(html).toContain('<tr><td colspan="3">&nbsp;</td></tr>');
    expect(sheetsHtml([sheet, sheet], 'en-US').match(/<section class="xsheet">/g)).toHaveLength(2);
  });
});
