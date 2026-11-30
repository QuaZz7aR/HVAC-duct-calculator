import type { CalcConfig } from './config';
import type { Fitting } from './types';

export type ThicknessSize =
  | { shape: 'round'; diameter: number }
  | { shape: 'rect'; width: number; height: number }; // mm

/** Sheet thickness in mm from the config table. Throws on a non-positive or non-finite size. */
export function thickness(size: ThicknessSize, config: CalcConfig): number {
  // round is keyed by diameter; rect by the larger side or the equivalent diameter 2AB/(A+B), as the table says
  const key =
    size.shape === 'round'
      ? size.diameter
      : config.thickness.rectKey === 'equivalentDiameter'
        ? (2 * size.width * size.height) / (size.width + size.height)
        : Math.max(size.width, size.height);
  if (!Number.isFinite(key) || key <= 0) {
    throw new Error(`invalid duct size for thickness: ${JSON.stringify(size)}`);
  }
  const rows = size.shape === 'round' ? config.thickness.round : config.thickness.rect;
  const exclusive = config.thickness.bandStart === 'exclusive';
  const row = rows.findLast((r) => (exclusive ? r.fromMm < key : r.fromMm <= key));
  if (!row) {
    throw new Error(`thickness table ${config.thickness.version} has no row for ${size.shape} size ${key}`);
  }
  return row.thicknessMm;
}

/**
 * Which size of a fitting keys the thickness lookup: the larger side over both ends of a reducer, the rect end of rect-to-round (as in the Excel).
 * TODO(confirm): Excel convention (columns C/D); handbooks may key on the larger of the two ends.
 */
export function thicknessSize(f: Fitting): ThicknessSize {
  switch (f.kind) {
    case 'roundStraight':
    case 'roundDamper':
    case 'roundCheckValve':
    case 'roundCap':
    case 'roundTap':
    case 'roundElbow':
    case 'roundOffset':
      return { shape: 'round', diameter: f.diameter };
    case 'roundReducer':
      // max over both ends: a mis-ordered "small" end must not pick a thinner sheet
      return { shape: 'round', diameter: Math.max(f.diameter, f.smallDiameter) };
    case 'rectReducer':
      // the larger side of either end decides, so a "small" end that is wider on one side still counts
      return { shape: 'rect', width: Math.max(f.width, f.smallWidth), height: Math.max(f.height, f.smallHeight) };
    case 'rectStraight':
    case 'rectDamper':
    case 'rectCheckValve':
    case 'rectCap':
    case 'rectTap':
    case 'rectElbow':
    case 'rectToRoundReducer':
    case 'rectBox':
    case 'rectOffset':
    case 'rectHood':
    case 'rectHoodRoundStub':
      // a hood: by its bottom, the larger end (TODO(confirm), as reducers by the larger end)
      return { shape: 'rect', width: f.width, height: f.height };
    case 'roundTee':
    case 'roundTeeRectBranch':
    case 'roundCross':
    case 'roundCrossRectBranches':
      // the main duct keys the thickness, never the branch
      return { shape: 'round', diameter: f.diameter };
    case 'rectTee':
    case 'rectTeeRoundBranch':
    case 'rectCross':
    case 'rectCrossRoundBranches':
      return { shape: 'rect', width: f.width, height: f.height };
    default:
      return assertNever(f);
  }
}

function assertNever(x: never): never {
  throw new Error(`unknown fitting: ${JSON.stringify(x)}`);
}
