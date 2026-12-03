import type { BoxTap } from '../calc/types';
import { defaultValues } from './defaults';

/** One built-in tap of an adapter / box as typed (ADR 0139): `a` = the diameter or the rect width, `b` = the rect height. */
export interface BoxTapText {
  shape: BoxTap['shape'];
  a: string;
  b: string;
  /** stub length, mm */
  length: string;
  /** how many equal taps */
  count: string;
}

/** A new tap: the sizes and stub length of a new standalone tap card (defaults.ts, fields.ts; the stub is `TODO(confirm)` there). */
export function newBoxTap(shape: BoxTap['shape'] = 'round'): BoxTapText {
  const v = defaultValues(shape === 'round' ? 'roundTap' : 'rectTap');
  return { shape, a: (shape === 'round' ? v.diameter : v.width) ?? '', b: (shape === 'rect' ? v.height : '') ?? '', length: v.length ?? '', count: '1' };
}

/** The raw core value of the taps: numbers where typed, missing ones left for the validation to report. */
export function rawBoxTaps(taps: readonly BoxTapText[], parseNumber: (text: string) => number | undefined): Record<string, unknown>[] {
  return taps.map((t) => {
    const common = { length: parseNumber(t.length), count: parseNumber(t.count) };
    return t.shape === 'round'
      ? { shape: 'round', diameter: parseNumber(t.a), ...common }
      : { shape: 'rect', width: parseNumber(t.a), height: parseNumber(t.b), ...common };
  });
}

/** A saved tap, or undefined when it is not one (ADR 0101: broken data is skipped). */
export function toBoxTap(v: unknown): BoxTapText | undefined {
  if (typeof v !== 'object' || v === null) return undefined;
  const o = v as Record<string, unknown>;
  if (o.shape !== 'round' && o.shape !== 'rect') return undefined;
  const s = (k: string) => (typeof o[k] === 'string' ? (o[k] as string) : '');
  return { shape: o.shape, a: s('a'), b: s('b'), length: s('length'), count: s('count') };
}

/** A short language-free label of the taps: «2 × Ø150, 400×150» (sizes in mm). */
export function boxTapsLabel(taps: readonly BoxTapText[]): string {
  return taps
    .map((t) => {
      const size = t.shape === 'round' ? `Ø${t.a.trim()}` : `${t.a.trim()}×${t.b.trim()}`;
      const n = t.count.trim();
      return n !== '' && n !== '1' ? `${n} × ${size}` : size;
    })
    .join(', ');
}
