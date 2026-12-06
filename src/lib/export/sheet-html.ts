/**
 * The export sheets as HTML tables for the print / PDF (ADR 0145): the same rows, numbers, borders, fills, alignment and
 * merges as the .xlsx, so the PDF looks like the Excel file. A formula prints its computed value. Plain TS, no DOM.
 */
import type { XCell, XSheet } from './xlsx-writer';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** «B3» -> [row 2, column 1], 0-based. */
function cellIndex(ref: string): [number, number] {
  const m = /^([A-Z]+)(\d+)$/.exec(ref);
  if (!m) return [-1, -1];
  const col = [...m[1]].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0) - 1;
  return [Number(m[2]) - 1, col];
}

function cellHtml(c: XCell, locale: string, tag: 'td' | 'th', span: number): string {
  const o = c === null || typeof c !== 'object' ? { value: c } : c;
  const v = o.value;
  const style: string[] = [];
  let text = '';
  if (typeof v === 'number') {
    if (Number.isFinite(v)) {
      const digits = 'digits' in o && o.digits !== undefined ? o.digits : 3;
      text = v.toLocaleString(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    }
  } else if (typeof v === 'string') text = esc(v);
  if (typeof c === 'object' && c) {
    if (c.bold) style.push('font-weight:700');
    if (c.italic) style.push('font-style:italic');
    if (c.align) style.push(`text-align:${c.align}`);
    if (c.border) style.push(`border:${c.border === 'medium' ? 2 : 1}px solid #000`);
    if (c.fill) style.push('background:#f2f2f2');
  }
  const attrs = `${span > 1 ? ` colspan="${span}"` : ''}${style.length ? ` style="${style.join(';')}"` : ''}`;
  return `<${tag}${attrs}>${text}</${tag}>`;
}

const isEmpty = (c: XCell | undefined) => c == null || c === '' || (typeof c === 'object' && (c.value === null || c.value === '') && !c.border && !c.fill);
const isLooseText = (c: XCell | undefined) => typeof c === 'string' || (typeof c === 'object' && c !== null && typeof c.value === 'string' && !c.border && !c.fill);

/** One sheet as a `<table>`: the frozen rows as the header repeated on every printed page, the column widths kept in proportion. */
export function sheetHtml(sheet: XSheet, locale: string): string {
  const width = Math.max(0, ...sheet.rows.map((r) => r.length), sheet.widths?.length ?? 0);
  // horizontal merges become colspan; the cells they cover are skipped
  const spans = new Map<string, number>();
  const covered = new Set<string>();
  for (const m of sheet.merges ?? []) {
    const [a, b] = m.split(':');
    const [r1, c1] = cellIndex(a), [r2, c2] = cellIndex(b ?? a);
    if (r1 < 0 || r2 !== r1) continue;
    spans.set(`${r1}:${c1}`, c2 - c1 + 1);
    for (let c = c1 + 1; c <= c2; c++) covered.add(`${r1}:${c}`);
  }
  const widths = sheet.widths ?? [];
  const total = widths.reduce((s, w) => s + w, 0);
  const cols = total > 0 ? `<colgroup>${widths.map((w) => `<col style="width:${((w / total) * 100).toFixed(2)}%">`).join('')}</colgroup>` : '';
  const row = (r: XCell[], i: number, tag: 'td' | 'th') => {
    // an empty row keeps its height
    if (!r.length) return `<tr><td colspan="${width || 1}">&nbsp;</td></tr>`;
    const cells: string[] = [];
    let col = 0; // columns taken so far
    for (let j = 0; j < r.length; j++) {
      if (covered.has(`${i}:${j}`)) continue;
      let span = spans.get(`${i}:${j}`) ?? 1;
      // a note without a border runs over the empty cells to its right, as text does in Excel
      const runs = span === 1 && isLooseText(r[j]) && r.slice(j + 1).every(isEmpty);
      if (runs) span = Math.max(1, width - j);
      cells.push(cellHtml(r[j] ?? null, locale, tag, span));
      col = j + span;
      if (runs) break;
    }
    // a short row is padded to the table width
    if (col < width) cells.push(`<${tag} colspan="${width - col}"></${tag}>`);
    return `<tr>${cells.join('')}</tr>`;
  };
  const head = sheet.freezeRows ?? 0;
  const thead = head ? `<thead>${sheet.rows.slice(0, head).map((r, i) => row(r, i, 'th')).join('')}</thead>` : '';
  const tbody = `<tbody>${sheet.rows.slice(head).map((r, i) => row(r, i + head, 'td')).join('')}</tbody>`;
  return `<section class="xsheet"><table>${cols}${thead}${tbody}</table></section>`;
}

/** The sheets one after another, each from a new page. */
export const sheetsHtml = (sheets: XSheet[], locale: string) => sheets.map((s) => sheetHtml(s, locale)).join('');
