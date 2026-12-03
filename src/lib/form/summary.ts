import { defaultConfig } from '../calc/config';
import { defaultAllowanceCount, hasAllowance, isTap, kindFields, noInsulation, saddleKinds, type FieldKey, type FormRow } from './fields';
import { boxTapsLabel } from './box-taps';
import { toSteel, type SteelType } from './steel';

/**
 * One setting of a card that differs from its default, for the summary line of the medium view (ADR 0131).
 * Language-free: the UI turns each item into a short text.
 */
export type SummaryItem =
  | { key: 'insulation'; mm: string }
  | { key: 'cladding' }
  | { key: 'steel'; steel: Exclude<SteelType, 'galvanized'> }
  | { key: 'allowanceCount'; count: '0' | '1' | '2' }
  | { key: 'allowance' | 'maxPiece' | 'ends' | 'openFaces' | 'skirt'; value: string }
  | { key: 'saddle'; mainMm?: string }
  | { key: 'taps'; label: string };

/** Fields outside the size inputs whose value is compared with the kind's prefill. */
const extraFields = ['allowance', 'maxPiece', 'ends', 'openFaces', 'skirt'] as const satisfies readonly FieldKey[];

/** Most telling first: what the part is made of and wrapped in, then the allowances, then the kind's own extras. */
const order: SummaryItem['key'][] = ['insulation', 'cladding', 'steel', 'allowanceCount', 'allowance', 'maxPiece', 'ends', 'openFaces', 'taps', 'skirt', 'saddle'];

/** The card's settings that differ from the defaults, most telling first. Empty = nothing to say. */
export function cardSummary(row: FormRow): SummaryItem[] {
  const items: SummaryItem[] = [];
  for (const f of kindFields[row.kind]) {
    const key = extraFields.find((k) => k === f.key);
    if (!key) continue;
    const value = (row.values[key] ?? '').trim();
    if (value !== '' && value !== (f.initial ?? '')) items.push({ key, value });
  }
  // the taps built into an adapter (ADR 0139)
  if (row.kind === 'rectBox' && row.boxTaps?.length) items.push({ key: 'taps', label: boxTapsLabel(row.boxTaps) });
  const count = row.allowanceCount;
  if (hasAllowance(row.kind) && (count === '0' || count === '1' || count === '2') && count !== defaultAllowanceCount(row.kind)) items.push({ key: 'allowanceCount', count });
  const saddle = (row.saddle ?? '').trim();
  if (saddleKinds.has(row.kind) && saddle !== '' && saddle !== '0') items.push(isTap(row.kind) ? { key: 'saddle', mainMm: saddle } : { key: 'saddle' });
  if (!noInsulation.has(row.kind)) {
    const mm = insulationMm(row.insulation);
    if (mm) items.push({ key: 'insulation', mm });
    if (row.cladding === '1') items.push({ key: 'cladding' });
  }
  const steel = toSteel(row.steel);
  if (steel !== 'galvanized') items.push({ key: 'steel', steel });
  return items.sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key));
}

/** The typed insulation thickness, or the thickness of a saved legacy material code (ADR 0121). */
function insulationMm(value: string | undefined): string {
  const legacy = defaultConfig.insulation.materials.find((m) => m.code === value);
  return legacy ? String(legacy.thicknessMm) : (value ?? '').trim();
}
