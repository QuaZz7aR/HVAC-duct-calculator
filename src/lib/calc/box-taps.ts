import type { BoxTap, Fitting } from './types';

/** A tap built into an adapter / box as the standalone tap fitting of the same size (ADR 0139), with how many of it. */
export interface BoxTapPiece {
  fitting: Extract<Fitting, { kind: 'roundTap' | 'rectTap' }>;
  count: number;
}

/** One standalone tap per entry: its stub, ring and insulation are those of Квр / Пвр, never a second copy of the geometry. */
export function boxTapPieces(taps: readonly BoxTap[] | undefined): BoxTapPiece[] {
  return (taps ?? []).map((t) => ({
    fitting: t.shape === 'round'
      ? { kind: 'roundTap', diameter: t.diameter, length: t.length }
      : { kind: 'rectTap', width: t.width, height: t.height, length: t.length },
    count: t.count,
  }));
}

/** Sum of `area(tap) x count` over the taps of a box. */
export function sumBoxTaps(taps: readonly BoxTap[] | undefined, area: (f: BoxTapPiece['fitting']) => number): number {
  return boxTapPieces(taps).reduce((sum, p) => sum + p.count * area(p.fitting), 0);
}

/** The taps of a box with an insulation layer `t` mm thick: every stub size grows by 2t, the stub length stays. */
export function insulatedTaps(taps: readonly BoxTap[] | undefined, t: number): BoxTap[] | undefined {
  const d = 2 * t;
  return taps?.map((x) => (x.shape === 'round' ? { ...x, diameter: x.diameter + d } : { ...x, width: x.width + d, height: x.height + d }));
}
