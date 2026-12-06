import type { RowResult } from "@/lib/form/calculate";
import type { FormRow } from "@/lib/form/fields";
import { warningMessage } from "@/lib/form/messages";
import { positionLabel, systemOf } from "@/lib/form/order";
import { buildConfig } from "@/lib/form/settings";
import { cardSummary } from "@/lib/form/summary";
import type { Dictionary } from "@/lib/i18n";
import { colName, type XCell, type XSheet, type XStyle } from "@/lib/export/xlsx-writer";
import { reportSheets, type ReportInput } from "./export-report";
import { summaryText } from "./summaryText";

const straightKinds = new Set(["roundStraight", "rectStraight"]);
// kinds whose `length` is a run of duct, as the Kyiv spec fills its length column; a hood's height or a tap's stub is not
const lengthKinds = new Set([
  "roundStraight", "rectStraight", "roundDamper", "rectDamper", "roundCheckValve", "rectCheckValve",
  "roundReducer", "rectReducer", "rectToRoundReducer", "roundOffset", "rectOffset", "rectBox",
]);

/** Cell references as SUM arguments, neighbours joined into ranges: rows 4, 5, 6, 9 -> «G4:G6,G9». */
function refs(column: string, rows: number[]): string {
  const out: string[] = [];
  for (let i = 0; i < rows.length; i++) {
    let j = i;
    while (j + 1 < rows.length && rows[j + 1] === rows[j] + 1) j++;
    out.push(i === j ? `${column}${rows[i]}` : `${column}${rows[i]}:${column}${rows[j]}`);
    i = j;
  }
  return out.join(",") || "0";
}

/**
 * The fitting as a spec line names it, «КВд 90° Ø150», «ППК 400×200/Ø200», «КТ Ø150/Ø100»: the designation, the angle of
 * an elbow, then the main, small-end and branch sizes; an offset adds its shift. Length goes to its own column.
 */
export function specName(row: FormRow, dict: Dictionary): string {
  const v = (k: keyof FormRow["values"]) => row.values[k]?.trim() ?? "";
  const size = (d: string, w: string, h: string) => (d ? `Ø${d}` : w || h ? `${w || "–"}×${h || "–"}` : "");
  const parts = [
    size(v("diameter"), v("width"), v("height")),
    size(v("smallDiameter"), v("smallWidth"), v("smallHeight")),
    size(v("branchDiameter"), v("branchWidth"), v("branchHeight")),
  ].filter(Boolean);
  const angle = v("angle") ? ` ${v("angle")}°` : "";
  const offset = v("offset") ? `, ${dict.symbols.offset} ${v("offset")}` : "";
  return `${dict.kinds[row.kind].designation}${angle} ${parts.join("/")}${offset}`.trim();
}

/** The length of a line in mm: the fitting's own (a reducer left empty takes its default), none for kinds without one. */
const lengthOf = (r: RowResult): number | null => (lengthKinds.has(r.fitting.kind) && "length" in r.fitting && typeof r.fitting.length === "number" ? r.fitting.length : null);

/**
 * The «Специфікація» sheet laid out like the Kyiv apartment spec (ADR 0144): rows grouped by system (from the positions
 * «ПВ1-3»), № / name / length / quantity / thickness / area of one piece / area sum (a formula), the price per m² of the
 * line's metal and the cost (a formula) when prices are typed, a note; each system ends with its sum, straights and fittings
 * apart, then the total over all systems, the order margin and the area to order. The area is the metal consumption.
 */
export function specSheet(input: ReportInput, dict: Dictionary): XSheet {
  const { rows, outcome, calc, pricing, settings } = input;
  const d = dict.export.spec;
  const fmt3 = (n: number) => n.toLocaleString(dict.locale, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

  // price per m² of each sheet-list line (thickness and steel): its cost over its area to order
  const priceOf = (r: RowResult): number | undefined => {
    const i = calc.sheetList.findIndex((l) => l.thicknessMm === r.thicknessMm && (l.steel ?? "galvanized") === r.steel);
    const c = i < 0 ? undefined : pricing.metal[i];
    return c === undefined || !(calc.sheetList[i].orderArea > 0) ? undefined : c / calc.sheetList[i].orderArea;
  };
  const results = rows.map((row) => {
    const o = outcome(row.id);
    return o?.ok ? o.result : undefined;
  });
  const priced = results.some((r) => r && priceOf(r) !== undefined);
  const equipment = input.equipment ?? [];
  const eqOutcomes = new Map((calc.equipment ?? []).map((o) => [o.ok ? o.result.id : o.id, o]));
  const insulated = results.some((r) => r?.insulation) || [...eqOutcomes.values()].some((o) => o.ok && o.result.insulation);

  // columns
  const head = [d.number, d.name, d.length, d.quantity, d.thickness, d.area, d.areaTotal, ...(insulated ? [d.insulation] : []), ...(priced ? [d.price, d.cost] : []), d.note];
  const widths = [9, 34, 10, 8, 10, 11, 11, ...(insulated ? [12] : []), ...(priced ? [11, 12] : []), 30];
  const col = { qty: 3, area: 5, sum: 6, ins: 7, price: insulated ? 8 : 7, cost: insulated ? 9 : 8, note: head.length - 1 };
  const L = (i: number) => colName(i);
  const last = head.length - 1;

  const cell = (value: string | number | null, style: XStyle = {}, formula?: string): XCell => ({ value, formula, border: "thin", ...style });
  const blankRow = (style: XStyle = {}) => head.map(() => cell(null, style));
  const out: XCell[][] = [];
  const merges: string[] = [];
  const fullWidth = (text: string, style: XStyle) => {
    const r = blankRow(style);
    r[0] = cell(text, style);
    out.push(r);
    merges.push(`A${out.length}:${L(last)}${out.length}`);
  };

  fullWidth(`${dict.appTitle} · ${dict.export.date(input.date.toLocaleDateString(dict.locale))}`, { bold: true, align: "center", border: undefined });
  out.push(head.map((h) => cell(h, { align: "center", wrap: true, bold: true })));

  // systems in the order they first appear; rows without one form a group with no title when nothing has a system
  const groups: { system: string | undefined; idx: number[] }[] = [];
  rows.forEach((row, i) => {
    const s = systemOf(row.position);
    const g = groups.find((x) => x.system === s);
    if (g) g.idx.push(i);
    else groups.push({ system: s, idx: [i] });
  });
  const titled = groups.some((g) => g.system !== undefined);

  const itemRanges: string[] = []; // the item rows of every group, for the totals
  const unpriced: string[] = [];
  let straight = 0, fitting = 0;
  const allStraight: number[] = [], allFitting: number[] = [];
  // «прямі … · фасонні …» as a formula, so it follows a quantity changed in Excel; FIXED writes the local decimal mark
  const split = (s: number[], f: number[], sv: number, fv: number, style: XStyle) =>
    cell(d.split(fmt3(sv), fmt3(fv)), { ...style, align: "left", wrap: true }, d.splitFormula(`FIXED(SUM(${refs(L(col.sum), s)}),3)`, `FIXED(SUM(${refs(L(col.sum), f)}),3)`));
  for (const g of groups) {
    if (titled) fullWidth(g.system ?? d.noSystem, { bold: true, fill: true, align: "left" });
    const first = out.length + 1;
    let gStraight = 0, gFitting = 0;
    const sRows: number[] = [], fRows: number[] = [];
    for (const i of g.idx) {
      const row = rows[i], r = results[i], n = out.length + 1;
      const line = blankRow();
      line[0] = cell(positionLabel(row, i), { align: "center" });
      line[1] = cell(specName(row, dict), { align: "left", wrap: true });
      if (!r) {
        line[col.note] = cell(dict.export.notCounted, { align: "left", wrap: true });
        out.push(line);
        continue;
      }
      if (straightKinds.has(row.kind)) {
        gStraight += r.metalConsumptionTotal;
        sRows.push(n);
      } else {
        gFitting += r.metalConsumptionTotal;
        fRows.push(n);
      }
      const len = lengthOf(r);
      line[2] = cell(len, { align: "center", digits: 0 });
      line[col.qty] = cell(r.quantity, { align: "center", digits: 0 });
      line[4] = cell(r.thicknessMm, { align: "center", digits: 2 });
      line[col.area] = cell(r.metalConsumption, { align: "center", digits: 3 });
      line[col.sum] = cell(r.metalConsumptionTotal, { align: "center", digits: 3 }, `${L(col.qty)}${n}*${L(col.area)}${n}`);
      if (insulated) line[col.ins] = cell(r.insulation ? r.insulation.areaTotal : null, { align: "center", digits: 3 });
      if (priced) {
        const p = priceOf(r);
        if (p === undefined) unpriced.push(positionLabel(row, i));
        else {
          line[col.price] = cell(p, { align: "center", digits: 2 });
          line[col.cost] = cell(r.metalConsumptionTotal * p, { align: "center", digits: 2 }, `${L(col.sum)}${n}*${L(col.price)}${n}`);
        }
      }
      const notes = [
        ...r.warnings.map((w) => warningMessage(w, dict).replace(/\.$/, "")),
        ...(r.pieces ? [dict.results.pieces(String(r.pieces.full), (r.pieces.pieceMm / 1000).toLocaleString(dict.locale), r.pieces.restMm > 0 ? (r.pieces.restMm / 1000).toLocaleString(dict.locale) : null)] : []),
        ...cardSummary(row).map((s) => summaryText(s, dict)),
      ];
      line[col.note] = cell(notes.join("; ") || null, { align: "left", wrap: true });
      out.push(line);
    }
    const lastRow = out.length;
    straight += gStraight;
    fitting += gFitting;
    allStraight.push(...sRows);
    allFitting.push(...fRows);
    if (lastRow < first) continue;
    const range = (c: number) => `${L(c)}${first}:${L(c)}${lastRow}`;
    itemRanges.push(`${first}:${lastRow}`);
    if (!titled) continue;
    const sub = blankRow({ italic: true, fill: true });
    const sumOf = (pick: (r: RowResult) => number | undefined) =>
      g.idx.reduce((s, i) => s + (results[i] ? (pick(results[i]!) ?? 0) : 0), 0);
    sub[1] = cell(d.subtotal(g.system ?? d.noSystem), { italic: true, fill: true, align: "left", wrap: true });
    sub[col.note] = split(sRows, fRows, gStraight, gFitting, { italic: true, fill: true });
    sub[col.sum] = cell(gStraight + gFitting, { italic: true, fill: true, align: "center", digits: 3 }, `SUM(${range(col.sum)})`);
    if (insulated) sub[col.ins] = cell(sumOf((r) => r.insulation?.areaTotal), { italic: true, fill: true, align: "center", digits: 3 }, `SUM(${range(col.ins)})`);
    if (priced) sub[col.cost] = cell(sumOf((r) => { const p = priceOf(r); return p === undefined ? undefined : r.metalConsumptionTotal * p; }), { italic: true, fill: true, align: "center", digits: 2 }, `SUM(${range(col.cost)})`);
    out.push(sub);
  }

  // equipment (ADR 0126): no metal, only its insulation
  if (equipment.length > 0) {
    fullWidth(dict.equipment.title, { bold: true, fill: true, align: "left" });
    const first = out.length + 1;
    equipment.forEach((e, i) => {
      const o = eqOutcomes.get(e.id);
      const line = blankRow();
      const dims = [e.length, e.width, e.height].map((x) => x.trim());
      line[1] = cell(`${e.name.trim() || dict.equipment.namePlaceholder(i + 1)}${dims.every(Boolean) ? ` ${dims.join("×")}` : ""}`, { align: "left", wrap: true });
      if (!o?.ok) line[col.note] = cell(dict.export.notCounted, { align: "left", wrap: true });
      else {
        line[col.qty] = cell(o.result.quantity, { align: "center", digits: 0 });
        if (insulated) line[col.ins] = cell(o.result.insulation ? o.result.insulation.areaTotal : null, { align: "center", digits: 3 });
        line[col.note] = cell(d.equipmentNote, { align: "left", wrap: true });
      }
      out.push(line);
    });
    if (out.length >= first) itemRanges.push(`${first}:${out.length}`);
  }

  // the total over all systems, then the order margin and the area to order
  const sumAll = (c: number) => (itemRanges.length ? `SUM(${itemRanges.map((r) => { const [a, b] = r.split(":"); return `${L(c)}${a}:${L(c)}${b}`; }).join(",")})` : "0");
  const bold: XStyle = { bold: true, border: "medium", align: "center" };
  const total = head.map(() => cell(null, { border: "medium" }));
  const metal = straight + fitting;
  total[1] = cell(titled ? d.total : d.totalPlain, { ...bold, align: "left", wrap: true });
  total[col.note] = split(allStraight, allFitting, straight, fitting, { bold: true, border: "medium" });
  total[col.sum] = cell(metal, { ...bold, digits: 3 }, sumAll(col.sum));
  const insTotal = results.reduce((s, r) => s + (r?.insulation?.areaTotal ?? 0), 0) + [...eqOutcomes.values()].reduce((s, o) => s + (o.ok && o.result.insulation ? o.result.insulation.areaTotal : 0), 0);
  if (insulated) total[col.ins] = cell(insTotal, { ...bold, digits: 3 }, sumAll(col.ins));
  const cost = results.reduce((s, r) => { const p = r && priceOf(r); return s + (r && p !== undefined ? r.metalConsumptionTotal * p : 0); }, 0);
  if (priced) total[col.cost] = cell(cost, { ...bold, digits: 2 }, sumAll(col.cost));
  out.push(total);
  const totalRow = out.length;

  // the margin the calculation used: a bad or empty field keeps the default there (buildConfig)
  const margin = buildConfig(settings).config.order.marginPercent;
  const marginRow = blankRow();
  marginRow[1] = cell(dict.export.margin(String(margin).replace(".", dict.decimal)), { align: "left" });
  marginRow[col.sum] = cell((metal * margin) / 100, { align: "center", digits: 3 }, `${L(col.sum)}${totalRow}*${margin}/100`);
  if (priced) marginRow[col.cost] = cell((cost * margin) / 100, { align: "center", digits: 2 }, `${L(col.cost)}${totalRow}*${margin}/100`);
  out.push(marginRow);
  const order = blankRow({ bold: true });
  order[1] = cell(d.toOrder, { bold: true, align: "left" });
  order[col.sum] = cell(metal * (1 + margin / 100), { bold: true, align: "center", digits: 3 }, `${L(col.sum)}${totalRow}+${L(col.sum)}${totalRow + 1}`);
  if (priced) order[col.cost] = cell(cost * (1 + margin / 100), { bold: true, align: "center", digits: 2 }, `${L(col.cost)}${totalRow}+${L(col.cost)}${totalRow + 1}`);
  out.push(order);

  const note = (text: string) => out.push([null, { value: text }]);
  out.push([]);
  note(d.areaNote);
  if (priced) note(d.costNote);
  if (unpriced.length) note(d.unpriced(unpriced.join(", ")));
  const skipped = calc.skipped + (calc.equipmentSkipped ?? 0);
  if (skipped > 0) note(dict.results.skipped(skipped).replace(/:$/, "."));
  note(d.detailNote);

  return { name: dict.export.sheets.spec, rows: out, widths, merges, heights: { 1: 32 }, freezeRows: 2, landscape: true };
}

/** The export workbook (ADR 0144): the Kyiv-style spec first, then the detailed results (ADR 0102) as «Детально», the metal and insulation lists. */
export function exportSheets(input: ReportInput, dict: Dictionary): XSheet[] {
  const [detail, ...rest] = reportSheets(input, dict);
  return [specSheet(input, dict), { ...detail, name: dict.export.sheets.detail }, ...rest];
}

/** The sheets of the print / PDF (ADR 0145): those of the Excel file except «Детально», which repeats the spec in detail. */
export function printSheets(input: ReportInput, dict: Dictionary): XSheet[] {
  const [spec, , ...rest] = exportSheets(input, dict);
  // the note pointing to «Детально» has no sheet to point to in the PDF
  const rows = spec.rows.filter((r) => !r.some((c) => c && typeof c === 'object' && c.value === dict.export.spec.detailNote));
  return [{ ...spec, rows }, ...rest];
}
