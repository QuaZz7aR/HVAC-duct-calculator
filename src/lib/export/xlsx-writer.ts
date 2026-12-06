/**
 * A minimal .xlsx writer (ADR 0102): sheets of text and number cells, fonts, borders, fills, alignment, formulas with
 * their computed value, merged cells, column widths and a print setup (ADR 0144). No dependency: the parts are plain XML
 * packed into a ZIP with stored (uncompressed) entries.
 */

/** How a cell looks. Every field is optional; an empty style is the plain cell. */
export interface XStyle {
  bold?: boolean;
  italic?: boolean;
  digits?: number; // number format with 0..3 decimals (numbers only)
  align?: 'left' | 'center' | 'right';
  wrap?: boolean;
  border?: 'thin' | 'medium'; // all four sides
  fill?: boolean; // light grey background
}
/**
 * A cell: text, a number (shown with `digits` decimals) or empty. `formula` (without «=») is written with `value` as its
 * computed result, so the file shows the numbers before Excel recalculates. A styled cell may have an empty `value`.
 */
export type XCell = string | number | null | ({ value: string | number | null; formula?: string } & XStyle);
export interface XSheet {
  name: string;
  rows: XCell[][];
  widths?: number[]; // column widths in characters
  merges?: string[]; // merged ranges, «A1:J1»
  heights?: Record<number, number>; // row heights in points by 0-based row index
  freezeRows?: number; // rows kept on screen at the top
  landscape?: boolean; // print landscape, fit to the page width
}

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!)
    // characters XML 1.0 does not allow
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '');

export function colName(i: number): string {
  let s = '';
  for (let n = i + 1; n > 0; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s;
  return s;
}

/** The cell styles of a workbook: each distinct look gets one `cellXfs` id; 0 is the plain cell, 1 the bold one. */
class Styles {
  private keys = new Map<string, number>();
  readonly list: XStyle[] = [];
  constructor() {
    this.id({});
    this.id({ bold: true });
  }
  id(s: XStyle): number {
    const norm: XStyle = { bold: s.bold || undefined, italic: s.italic || undefined, digits: s.digits, align: s.align, wrap: s.wrap || undefined, border: s.border, fill: s.fill || undefined };
    const key = JSON.stringify(norm);
    let id = this.keys.get(key);
    if (id === undefined) {
      id = this.list.length;
      this.list.push(norm);
      this.keys.set(key, id);
    }
    return id;
  }
}

function cellXml(c: XCell, ref: string, styles: Styles): string {
  if (c === null || c === '') return '';
  const o = typeof c === 'object' ? c : { value: c };
  const v = o.value;
  // a number without `digits` shows 3 decimals, as before
  const s = styles.id({ ...o, digits: typeof v === 'number' ? (o.digits ?? 3) : undefined });
  const sa = s ? ` s="${s}"` : '';
  const f = o.formula ? `<f>${esc(o.formula)}</f>` : '';
  if (typeof v === 'number') {
    if (!Number.isFinite(v)) return f || s ? `<c r="${ref}"${sa}>${f}</c>` : '';
    return `<c r="${ref}"${sa}>${f}<v>${v}</v></c>`;
  }
  if (v === null || v === '') return f || s ? `<c r="${ref}"${sa}>${f}</c>` : '';
  if (f) return `<c r="${ref}"${sa} t="str">${f}<v>${esc(v)}</v></c>`;
  return `<c r="${ref}" t="inlineStr"${sa}><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
}

function sheetXml(sheet: XSheet, styles: Styles): string {
  const pr = sheet.landscape ? '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr>' : '';
  const freeze = sheet.freezeRows
    ? `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${sheet.freezeRows}" topLeftCell="A${sheet.freezeRows + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
    : '';
  const cols = sheet.widths?.length
    ? `<cols>${sheet.widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
    : '';
  const rows = sheet.rows
    .map((r, i) => {
      const h = sheet.heights?.[i];
      return `<row r="${i + 1}"${h ? ` ht="${h}" customHeight="1"` : ''}>${r.map((c, j) => cellXml(c, `${colName(j)}${i + 1}`, styles)).join('')}</row>`;
    })
    .join('');
  const merges = sheet.merges?.length ? `<mergeCells count="${sheet.merges.length}">${sheet.merges.map((m) => `<mergeCell ref="${m}"/>`).join('')}</mergeCells>` : '';
  const print = sheet.landscape
    ? '<pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/>'
    : '';
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pr}${freeze}${cols}<sheetData>${rows}</sheetData>${merges}${print}</worksheet>`;
}

const formats = ['0', '0.0', '0.00', '0.000'];
const fonts = [{}, { b: 1 }, { i: 1 }, { b: 1, i: 1 }] as const;
const fontId = (st: XStyle) => (st.bold ? 1 : 0) + (st.italic ? 2 : 0);

function stylesXml(styles: Styles): string {
  const xf = (st: XStyle) => {
    const num = st.digits === undefined ? 0 : 164 + Math.min(3, Math.max(0, st.digits));
    const font = fontId(st), fill = st.fill ? 2 : 0, border = st.border === 'thin' ? 1 : st.border === 'medium' ? 2 : 0;
    const align = st.align || st.wrap ? `<alignment${st.align ? ` horizontal="${st.align}"` : ''} vertical="center"${st.wrap ? ' wrapText="1"' : ''}/>` : '';
    const apply = `${num ? ' applyNumberFormat="1"' : ''}${font ? ' applyFont="1"' : ''}${fill ? ' applyFill="1"' : ''}${border ? ' applyBorder="1"' : ''}${align ? ' applyAlignment="1"' : ''}`;
    return `<xf numFmtId="${num}" fontId="${font}" fillId="${fill}" borderId="${border}" xfId="0"${apply}${align ? `>${align}</xf>` : '/>'}`;
  };
  const side = (w: string) => ['left', 'right', 'top', 'bottom'].map((s) => `<${s} style="${w}"><color auto="1"/></${s}>`).join('') + '<diagonal/>';
  return (
    '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    `<numFmts count="4">${formats.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${f}"/>`).join('')}</numFmts>` +
    `<fonts count="${fonts.length}">${fonts.map((f) => `<font>${'b' in f ? '<b/>' : ''}${'i' in f ? '<i/>' : ''}<sz val="11"/><name val="Calibri"/></font>`).join('')}</fonts>` +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF2F2F2"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    `<borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border><border>${side('thin')}</border><border>${side('medium')}</border></borders>` +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${styles.list.length}">${styles.list.map(xf).join('')}</cellXfs>` +
    '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>'
  );
}

/** Sheet names: at most 31 characters, none of []:*?/\ , unique. */
function sheetNames(sheets: XSheet[]): string[] {
  const used = new Set<string>();
  return sheets.map((s, i) => {
    let n = s.name.replace(/[[\]:*?/\\]/g, ' ').trim().slice(0, 31) || `Sheet${i + 1}`;
    while (used.has(n.toLowerCase())) n = `${n.slice(0, 28)} ${i + 1}`;
    used.add(n.toLowerCase());
    return n;
  });
}

/** The workbook parts by path. */
export function workbookParts(sheets: XSheet[]): Record<string, string> {
  const names = sheetNames(sheets);
  const styles = new Styles();
  // the sheets first: they register the styles that styles.xml then lists
  const sheetParts = sheets.map((s) => sheetXml(s, styles));
  const parts: Record<string, string> = {
    '[Content_Types].xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' +
      sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') +
      '</Types>',
    '_rels/.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    'xl/workbook.xml':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
      names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') +
      '</sheets><calcPr calcId="0" fullCalcOnLoad="1"/></workbook>',
    'xl/_rels/workbook.xml.rels':
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') +
      `<Relationship Id="rId${sheets.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': stylesXml(styles),
  };
  sheetParts.forEach((x, i) => (parts[`xl/worksheets/sheet${i + 1}.xml`] = x));
  return parts;
}

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (const b of data) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/** A ZIP archive with stored entries (method 0), UTF-8 names. */
export function zipStore(files: Record<string, Uint8Array>): Uint8Array {
  const enc = new TextEncoder();
  const local: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  const entries = Object.entries(files);
  for (const [name, data] of entries) {
    const n = enc.encode(name);
    const crc = crc32(data);
    const head = new Uint8Array(30 + n.length);
    const h = new DataView(head.buffer);
    h.setUint32(0, 0x04034b50, true);
    h.setUint16(4, 20, true);
    h.setUint16(6, 0x0800, true); // UTF-8 names
    h.setUint16(8, 0, true);
    h.setUint32(14, crc, true);
    h.setUint32(18, data.length, true);
    h.setUint32(22, data.length, true);
    h.setUint16(26, n.length, true);
    head.set(n, 30);
    const dir = new Uint8Array(46 + n.length);
    const d = new DataView(dir.buffer);
    d.setUint32(0, 0x02014b50, true);
    d.setUint16(4, 20, true);
    d.setUint16(6, 20, true);
    d.setUint16(8, 0x0800, true);
    d.setUint32(16, crc, true);
    d.setUint32(20, data.length, true);
    d.setUint32(24, data.length, true);
    d.setUint16(28, n.length, true);
    d.setUint32(42, offset, true);
    dir.set(n, 46);
    local.push(head, data);
    central.push(dir);
    offset += head.length + data.length;
  }
  const dirSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const e = new DataView(end.buffer);
  e.setUint32(0, 0x06054b50, true);
  e.setUint16(8, entries.length, true);
  e.setUint16(10, entries.length, true);
  e.setUint32(12, dirSize, true);
  e.setUint32(16, offset, true);
  const out = new Uint8Array(offset + dirSize + 22);
  let p = 0;
  for (const part of [...local, ...central, end]) {
    out.set(part, p);
    p += part.length;
  }
  return out;
}

/** The .xlsx file bytes. */
export function writeXlsx(sheets: XSheet[]): Uint8Array {
  const enc = new TextEncoder();
  return zipStore(Object.fromEntries(Object.entries(workbookParts(sheets)).map(([k, v]) => [k, enc.encode(v)])));
}
