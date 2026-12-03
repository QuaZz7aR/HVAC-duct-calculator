import { describe, expect, it } from 'vitest';
import { calculate } from '../calculate';
import { newBoxTap } from '../box-taps';
import { newRow, type FormRow } from '../fields';
import { parseProject, serializeProject } from '../project-store';
import { defaultSettings } from '../settings';
import { cardSummary } from '../summary';

const air = { temperatureC: '22', pressurePa: '101308' };
const box = (patch: Partial<FormRow> = {}): FormRow => ({
  ...newRow(1, 'rectBox'),
  values: { width: '660', height: '153', length: '400', ends: '2', openFaces: '0' },
  flow: '1000',
  ...patch,
});

describe('taps of an adapter in the form (ADR 0139)', () => {
  it('a box without taps is the box alone; the taps add their stubs to the area', () => {
    const plain = calculate([box()], air);
    const tapped = calculate([box({ boxTaps: [{ ...newBoxTap('round'), a: '150', count: '2' }] })], air);
    const area = (c: typeof plain) => (c.rows[0].ok ? c.rows[0].result.metalArea : NaN);
    expect(area(plain)).toBeCloseTo(0.85236, 6);
    // 2 x (pi 0.15 x 0.1 + the 50 mm ring pi (0.125^2 - 0.075^2))
    expect(area(tapped) - area(plain)).toBeCloseTo(2 * (Math.PI * 0.015 + Math.PI * 0.01), 6);
  });

  it('reports a bad tap on its own path, the row is not counted', () => {
    const c = calculate([box({ boxTaps: [{ ...newBoxTap('rect'), b: '', count: '0' }] })], air);
    expect(c.rows[0].ok).toBe(false);
    if (!c.rows[0].ok) {
      expect(c.rows[0].issues).toContainEqual({ code: 'field.required', path: ['taps', 0, 'height'] });
      expect(c.rows[0].issues).toContainEqual({ code: 'box.tapCount', path: ['taps', 0, 'count'] });
    }
  });

  it('ignores taps left on a row whose kind is no longer a box', () => {
    const straight: FormRow = { ...newRow(1, 'rectStraight'), values: { width: '400', height: '200', length: '1000' }, flow: '1000', boxTaps: [newBoxTap()] };
    expect(calculate([straight], air).rows[0].ok).toBe(true);
  });

  it('saves and reads the taps back, broken ones skipped', () => {
    const taps = [newBoxTap('round'), { ...newBoxTap('rect'), count: '3' }];
    const text = serializeProject({ rows: [box({ boxTaps: taps })], settings: defaultSettings(), prices: { metal: {}, insulation: {} } });
    expect(parseProject(text)?.rows[0].boxTaps).toEqual(taps);
    const broken = text.replace('"shape":"round"', '"shape":"oval"');
    expect(parseProject(broken)?.rows[0].boxTaps).toEqual([taps[1]]);
  });

  it('shows the taps in the medium view summary', () => {
    expect(cardSummary(box({ boxTaps: [{ ...newBoxTap('round'), a: '150', count: '2' }, { ...newBoxTap('rect'), a: '400', b: '150' }] }))).toContainEqual({ key: 'taps', label: '2 × Ø150, 400×150' });
    expect(cardSummary(box()).some((i) => i.key === 'taps')).toBe(false);
  });
});
