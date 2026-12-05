import type { FittingKind } from "@/lib/form/fields";
import { uk as dict } from "@/lib/i18n/uk";
import { sketchSpecs, type SketchShape } from "./sketch-spec";

const sym = dict.symbols;

// Isometric sketch of a fitting as flat drawing items. Schematic proportions, never the user's sizes.
// World axes: x along the main duct (screen right-down), y depth (screen left-down), z up.

type V3 = [number, number, number];
export type V2 = [number, number];

/** face = wall, opening = an open end, plate = a cap's end plate, ghost = the duct a tap is cut into. */
export type IsoTone = "face" | "opening" | "plate" | "ghost" | "glass" | "blade";

export type IsoItem =
  | { type: "face"; points: V2[]; tone: IsoTone; stroke?: false }
  | { type: "outline"; points: V2[]; bold?: true }
  | { type: "rod"; a: V2; b: V2 }
  | { type: "flow"; a: V2; b: V2 }
  | { type: "edge"; a: V2; b: V2; hidden: boolean }
  | { type: "dim"; a: V2; b: V2; label: string; at: V2; anchor: "start" | "middle" | "end"; ext: [V2, V2][] }
  | { type: "radius"; center: V2; to: V2; label: string; at: V2 }
  | { type: "angle"; arc: V2[]; rays: [V2, V2][]; label: string; at: V2 }
  | { type: "axis"; points: V2[] };

export interface IsoDrawing {
  items: IsoItem[];
  /** x, y, width, height of the drawing with its labels, for the viewBox. */
  box: [number, number, number, number];
}

const cos30 = Math.cos(Math.PI / 6);
const view: V3 = [1, 1, 1];

/** Isometric projection, 100 px per world unit. */
function p([x, y, z]: V3): V2 {
  return [(x - y) * cos30 * 100, (x + y) * 50 - z * 100];
}

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const scale = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const faces = (n: V3) => dot(n, view) > 1e-9;

/** Circle of radius r around c in the plane spanned by the unit vectors u, v. */
function ring(c: V3, u: V3, v: V3, r: number, n = 48): V3[] {
  return Array.from({ length: n }, (_, k) => {
    const t = (2 * Math.PI * k) / n;
    return add(c, add(scale(u, r * Math.cos(t)), scale(v, r * Math.sin(t))));
  });
}

class Sketch {
  items: IsoItem[] = [];

  face(points: V3[], tone: IsoTone = "face") {
    this.items.push({ type: "face", points: points.map(p), tone });
  }

  edge(a: V3, b: V3, hidden = false) {
    this.items.push({ type: "edge", a: p(a), b: p(b), hidden });
  }

  /**
   * Dimension line between two points, with extension lines from the measured points `from` on the part,
   * running a little past the dimension line as in a drawing; the label is shifted by `shift` screen px from the middle.
   */
  dim(from: [V3, V3], a: V3, b: V3, label: string, shift: V2, anchor: "start" | "middle" | "end" = "middle") {
    const [pa, pb] = [p(a), p(b)];
    const ext = ([q, r]: [V2, V2]): [V2, V2][] => {
      const d = Math.hypot(r[0] - q[0], r[1] - q[1]);
      if (d < 1) return [];
      const k = (d + 5) / d;
      return [[q, [q[0] + (r[0] - q[0]) * k, q[1] + (r[1] - q[1]) * k]]];
    };
    this.items.push({
      type: "dim",
      a: pa,
      b: pb,
      label,
      at: [(pa[0] + pb[0]) / 2 + shift[0], (pa[1] + pb[1]) / 2 + shift[1]],
      anchor,
      ext: [...ext([p(from[0]), pa]), ...ext([p(from[1]), pb])],
    });
  }

  /** Radius leader from the centre; the label sits `shift` px from the point at `along` (0 = centre, 1 = end) of the leader. */
  radius(center: V3, to: V3, label: string, shift: V2 = [10, 5], along = 0) {
    const [c, t] = [p(center), p(to)];
    this.items.push({ type: "radius", center: c, to: t, label, at: [c[0] + (t[0] - c[0]) * along + shift[0], c[1] + (t[1] - c[1]) * along + shift[1]] });
  }

  /**
   * Angle of a bend in the horizontal plane at height z: thin rays from the centre to `ends` (a leg the radius already marks needs none), an arc of radius r
   * between their directions (from angle a0 to a1), the label shifted by `shift` px from the arc's middle.
   */
  angle(center: V3, ends: V3[], r: number, a0: number, a1: number, label: string, shift: V2) {
    const arc = Array.from({ length: 25 }, (_, k) => {
      const a = a0 + ((a1 - a0) * k) / 24;
      return p([center[0] + r * Math.cos(a), center[1] + r * Math.sin(a), center[2]]);
    });
    const [c, mid] = [p(center), arc[12]];
    this.items.push({ type: "angle", arc, rays: ends.map((e): [V2, V2] => [c, p(e)]), label, at: [mid[0] + shift[0], mid[1] + shift[1]] });
  }

  /** Where an allowance strip begins on a round wall: the half of the section ring turned to the viewer, as a thin line. */
  seamRound(c: V3, u: V3, v: V3, r: number) {
    const pts = ring(c, u, v, r, 72);
    const radial = (q: V3) => sub(q, c);
    const n = pts.length;
    const start = pts.findIndex((q, i) => dot(radial(q), view) > 0 && dot(radial(pts[(i - 1 + n) % n]), view) <= 0);
    const out: V3[] = [];
    for (let k = 0; k < n; k++) {
      const q = pts[(start + k) % n];
      if (dot(radial(q), view) <= 0) break;
      out.push(q);
    }
    this.items.push({ type: "outline", points: out.map(p) });
  }

  /** Where an allowance strip begins on a rect wall: the section rectangle, edges on the far walls dashed. */
  seamRect(corners: V3[], centre: V3) {
    corners.forEach((a, i) => {
      const b = corners[(i + 1) % corners.length];
      const mid = scale(add(a, b), 0.5);
      this.edge(a, b, dot(sub(mid, centre), view) <= 0);
    });
  }

  /** A spindle, lever or hinge: a thick dark bar. */
  rod(a: V3, b: V3) {
    this.items.push({ type: "rod", a: p(a), b: p(b) });
  }

  /** The air's direction: a line with an arrowhead at b. */
  flow(a: V3, b: V3) {
    this.items.push({ type: "flow", a: p(a), b: p(b) });
  }

  /** Centre line of a bent duct, dash-dot. */
  axis(points: V3[]) {
    this.items.push({ type: "axis", points: points.map(p) });
  }

  /**
   * Round tube along a path: each sample has a centre, two unit vectors across the path and a radius.
   * Outline = the extreme points of each section across the projected path; the ends are drawn as discs.
   */
  tube(centres: V3[], across: [V3, V3][], radii: number[], endTone: IsoTone = "opening", bodyTone: IsoTone = "face") {
    const sections = centres.map((c, k) => ring(c, across[k][0], across[k][1], radii[k], 72).map(p));
    const sides = centres.map((_, k) => {
      const [a, b] = [p(centres[Math.max(k - 1, 0)]), p(centres[Math.min(k + 1, centres.length - 1)])];
      const side = sections[k].map((q) => (b[0] - a[0]) * q[1] - (b[1] - a[1]) * q[0]);
      return [side.indexOf(Math.max(...side)), side.indexOf(Math.min(...side))];
    });
    const left = sides.map(([l], k) => sections[k][l]);
    const right = sides.map(([, r], k) => sections[k][r]);
    const last = centres.length - 1;
    const ends = [
      { k: 0, next: 1, out: sub(centres[0], centres[1]) },
      { k: last, next: last - 1, out: sub(centres[last], centres[last - 1]) },
    ];
    // the two halves of an end section between its outline points: towards the rest of the tube first, then away from it
    const halves = (k: number, next: number) => {
      const ring2 = sections[k];
      const n = ring2.length;
      const [l, r] = sides[k];
      const walk = (step: 1 | -1) => {
        const out: V2[] = [];
        for (let i = l; ; i = (i + step + n) % n) {
          out.push(ring2[i]);
          if (i === r) return out;
        }
      };
      const [c, d] = [p(centres[k]), p(centres[next])];
      const towards = (arc: V2[]) => {
        const q = arc[Math.floor(arc.length / 2)];
        return (q[0] - c[0]) * (d[0] - c[0]) + (q[1] - c[1]) * (d[1] - c[1]);
      };
      const [a, b] = [walk(1), walk(-1)];
      return towards(a) >= towards(b) ? [a, b] : [b, a];
    };
    const disc = (k: number, tone: IsoTone) => this.face(ring(centres[k], across[k][0], across[k][1], radii[k]), tone);
    // an end turned away is seen only by its far half, which closes the outline
    for (const e of ends) {
      if (faces(e.out)) continue;
      this.items.push({ type: "face", points: sections[e.k], tone: bodyTone, stroke: false }, { type: "outline", points: halves(e.k, e.next)[1] });
    }
    // the body: both outlines joined round the near half of each end, so no chord is drawn across an end
    const startArc = halves(0, 1)[0].reverse();
    const endArc = halves(last, last - 1)[0];
    this.items.push({ type: "face", points: [...startArc, ...left, ...endArc, ...[...right].reverse()], tone: bodyTone, stroke: false });
    this.items.push({ type: "outline", points: left }, { type: "outline", points: right });
    for (const e of ends) if (faces(e.out)) disc(e.k, endTone);
  }

  /** Straight round tube from a to b. */
  cylinder(a: V3, b: V3, r: number, endTone: IsoTone = "opening", bodyTone: IsoTone = "face", r2 = r) {
    const axis = sub(b, a);
    const len = Math.hypot(...axis);
    const t = scale(axis, 1 / len);
    const u: V3 = Math.abs(t[2]) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    const v = cross(t, u);
    const n = 12;
    const centres = Array.from({ length: n + 1 }, (_, k) => add(a, scale(axis, k / n)));
    const radii = centres.map((_, k) => r + ((r2 - r) * k) / n);
    this.tube(centres, centres.map(() => [u, v]), radii, endTone, bodyTone);
  }

  /**
   * Convex body given by its faces: the faces turned to the viewer are filled, the edges between two hidden faces are dashed.
   * `tones[i]` tones face i; `hiddenEdges: false` leaves out the dashed edges (a branch standing on a duct).
   */
  solid(faceList: V3[][], tones: IsoTone[], hiddenEdges = true) {
    const all = faceList.flat();
    const mid = scale(all.reduce(add, [0, 0, 0] as V3), 1 / all.length);
    const shown = faceList.map((f) => {
      let n = cross(sub(f[1], f[0]), sub(f[2], f[0]));
      const c = scale(f.reduce(add, [0, 0, 0] as V3), 1 / f.length);
      if (dot(n, sub(c, mid)) < 0) n = scale(n, -1);
      return faces(n);
    });
    faceList.forEach((f, i) => shown[i] && this.face(f, tones[i]));
    // hidden edges go over the faces, as seen through the wall
    if (hiddenEdges) {
      const key = (q: V3) => q.map((x) => x.toFixed(4)).join(",");
      const edgeKey = (a: V3, b: V3) => [key(a), key(b)].sort().join("|");
      const drawn = new Set<string>();
      faceList.forEach((f, i) => shown[i] && f.forEach((q, j) => drawn.add(edgeKey(q, f[(j + 1) % f.length]))));
      faceList.forEach((f, i) => {
        if (shown[i]) return;
        f.forEach((q, j) => {
          const r = f[(j + 1) % f.length];
          if (drawn.has(edgeKey(q, r))) return;
          drawn.add(edgeKey(q, r));
          this.edge(q, r, true);
        });
      });
    }
  }

  /** Box or frustum between two rectangles across the axis `along` (x or z), from `from` to `to`. */
  prism(along: "x" | "z", from: number, to: number, a0: number, b0: number, a1 = a0, b1 = b0, endTone: IsoTone = "opening", sideTone: IsoTone = "face", hiddenEdges = true) {
    const rect = (s: number, a: number, b: number): V3[] =>
      along === "x"
        ? [[s, -a / 2, -b / 2], [s, a / 2, -b / 2], [s, a / 2, b / 2], [s, -a / 2, b / 2]]
        : [[-a / 2, -b / 2, s], [a / 2, -b / 2, s], [a / 2, b / 2, s], [-a / 2, b / 2, s]];
    const r0 = rect(from, a0, b0);
    const r1 = rect(to, a1, b1);
    const sides = r0.map((q, i) => [q, r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]]);
    this.solid([r0, r1, ...sides], [endTone, endTone, sideTone, sideTone, sideTone, sideTone], hiddenEdges);
  }

  /** A round branch standing on the main duct, from its wall `foot(y)` up to `top`. */
  roundBranch(r: number, top: number, foot: (y: number) => number, dir: 1 | -1 = 1) {
    const n = 72;
    const t = Array.from({ length: n }, (_, k) => (2 * Math.PI * k) / n);
    const base: V3[] = t.map((a) => [r * Math.cos(a), r * Math.sin(a), dir * foot(r * Math.sin(a))]);
    const cap: V3[] = t.map((a) => [r * Math.cos(a), r * Math.sin(a), dir * top]);
    const capP = cap.map(p);
    const xs = capP.map((q) => q[0]);
    const iL = xs.indexOf(Math.min(...xs));
    const iR = xs.indexOf(Math.max(...xs));
    const walk = (step: 1 | -1) => {
      const out: V3[] = [];
      for (let k = iR; ; k = (k + step + n) % n) {
        out.push(base[k]);
        if (k === iL) return out;
      }
    };
    // the visible part of the foot is the half nearer the viewer (lower on screen)
    const a = walk(1);
    const b = walk(-1);
    const lowest = (path: V3[]) => Math.max(...path.map((q) => p(q)[1]));
    const front = lowest(a) >= lowest(b) ? a : b;
    this.items.push({ type: "face", points: [capP[iR], ...front.map(p), capP[iL]], tone: "face" });
    this.face(cap, "opening");
  }
}

// Schematic proportions in world units.
const mainR = 0.32;
const rectW = 0.72;
const rectH = 0.44;

/** Ends of a horizontal circle's diameter that runs level on screen, raised to height z, for its dimension line. */
function flatDiameter(r: number, z: number): [V3, V3] {
  const d = r * Math.SQRT1_2;
  return [[-d, d, z], [d, -d, z]];
}

/** A point on the lower near edge of a round duct along x, or `gap` outside it: its outline there runs at 45° between y and -z. */
function lower(x: number, r: number, gap = 0.16): V3 {
  const d = (r + gap) * Math.SQRT1_2;
  return [x, d, -d];
}

/** Both ends of a dimension `off` away from the measured points. */
function offset(from: [V3, V3], off: V3): [[V3, V3], V3, V3] {
  return [from, add(from[0], off), add(from[1], off)];
}

function straight(s: Sketch, round: boolean, cap: boolean, len = 1.5) {
  if (round) {
    s.cylinder([0, 0, 0], [len, 0, 0], mainR);
    if (cap) s.cylinder([len, 0, 0], [len + 0.06, 0, 0], mainR * 1.1, "plate", "plate");
    // a cap's plate is the outermost end, so the extension lines start on it
    const [x, rx] = cap ? [len + 0.06, mainR * 1.1] : [len, mainR];
    s.dim([[x, 0, -rx], [x, 0, rx]], [len, -mainR - 0.16, -mainR], [len, -mainR - 0.16, mainR], sym.diameter, [10, 5], "start");
    s.dim([lower(0, mainR, 0), lower(len, mainR, 0)], lower(0, mainR), lower(len, mainR), sym.length, [-8, 20]);
  } else {
    s.prism("x", 0, len, rectW, rectH);
    if (cap) s.prism("x", len, len + 0.06, rectW + 0.08, rectH + 0.08, rectW + 0.08, rectH + 0.08, "plate", "plate");
    s.dim(...offset([[0, -rectW / 2, rectH / 2], [0, rectW / 2, rectH / 2]], [-0.18, 0, 0]), sym.width, [-8, -8]);
    s.dim(...offset([[0, rectW / 2, -rectH / 2], [0, rectW / 2, rectH / 2]], [0, 0.14, 0]), sym.height, [-10, 5], "end");
    s.dim(...offset([[0, rectW / 2, -rectH / 2], [len, rectW / 2, -rectH / 2]], [0, 0, -0.16]), sym.length, [-8, 20]);
  }
}

/** How a valve sketch shows its blade (preview switch while the owner picks one, ADR 0141). */
export type ValveStyle = "glass" | "cut" | "contour";

const valveLen = 1.1;

/**
 * Damper or check valve: a short casing with the blade inside, drawn so the blade reads at a glance.
 * glass = see-through casing, solid blade; cut = the near half of the casing cut away; contour = opaque casing, blade as a bold outline.
 * Damper: one blade on a vertical spindle at mid-length, turned 40° open, with a lever on top that follows the blade.
 * Check valve: a flap hinged at the top edge, swung 35° open with the air, and a flow arrow.
 */
function valve(s: Sketch, round: boolean, check: boolean, style: ValveStyle) {
  const x0 = valveLen / 2;
  const [half, top] = round ? [mainR, mainR] : [rectW / 2, rectH / 2];
  // the casing
  const before = s.items.length;
  if (style === "cut") cutCasing(s, round);
  else straight(s, round, false, valveLen);
  if (style === "glass") for (const i of s.items.slice(before)) if (i.type === "face") i.tone = "glass";
  // the blade
  const blade: V3[] = (() => {
    if (check) {
      const phi = (35 * Math.PI) / 180;
      const d: V3 = [Math.sin(phi), 0, -Math.cos(phi)];
      const hinge: V3 = [x0 - 0.12, 0, top * 0.96];
      if (round) return ring(add(hinge, scale(d, mainR * 0.94)), [0, 1, 0], d, mainR * 0.94);
      const w = half * 0.94;
      const l = 2 * top * 0.94;
      return [add(hinge, [0, -w, 0]), add(hinge, [0, w, 0]), add(add(hinge, [0, w, 0]), scale(d, l)), add(add(hinge, [0, -w, 0]), scale(d, l))];
    }
    const th = (40 * Math.PI) / 180;
    const u: V3 = [-Math.sin(th), Math.cos(th), 0];
    if (round) return ring([x0, 0, 0], u, [0, 0, 1], mainR * 0.94);
    const [w, h] = [half * 0.94, top * 0.94];
    return [add([x0, 0, -h], scale(u, -w)), add([x0, 0, -h], scale(u, w)), add([x0, 0, h], scale(u, w)), add([x0, 0, h], scale(u, -w))];
  })();
  if (style === "contour") s.items.push({ type: "outline", points: [...blade, blade[0]].map(p), bold: true });
  else s.face(blade, "blade");
  if (check) {
    // hinge across the top, and the air's direction
    s.rod([x0 - 0.12, -half * 0.8, top * 0.96], [x0 - 0.12, half * 0.8, top * 0.96]);
    // over an opaque casing the arrow runs above it, else along the axis through it
    const z = style === "contour" ? top + 0.2 : 0;
    s.flow([-0.25, 0, z], [valveLen + 0.3, 0, z]);
  } else {
    // spindle through the blade and out of the top, the lever along the blade
    const th = (40 * Math.PI) / 180;
    const u: V3 = [-Math.sin(th), Math.cos(th), 0];
    if (style !== "contour") s.rod([x0, 0, -top * 0.94], [x0, 0, top]);
    const up: V3 = [x0, 0, top + 0.2];
    s.rod([x0, 0, top], up);
    s.rod(add(up, scale(u, -0.08)), add(up, scale(u, 0.32)));
  }
}

/** The casing with its near half cut away along the axis: the inside of the far half and the cut edges. */
function cutCasing(s: Sketch, round: boolean) {
  const l = valveLen;
  if (round) {
    const arc = (x: number) => Array.from({ length: 37 }, (_, k): V3 => {
      const t = (3 * Math.PI) / 4 + (Math.PI * k) / 36;
      return [x, mainR * Math.cos(t), mainR * Math.sin(t)];
    });
    s.face([...arc(0), ...arc(l).reverse()], "opening");
    s.items.push({ type: "outline", points: arc(0).map(p) }, { type: "outline", points: arc(l).map(p) });
    s.dim([[l, 0, -mainR], [l, 0, mainR]], [l, -mainR - 0.16, -mainR], [l, -mainR - 0.16, mainR], sym.diameter, [10, 5], "start");
    s.dim([lower(0, mainR, 0), lower(l, mainR, 0)], lower(0, mainR), lower(l, mainR), sym.length, [-8, 20]);
  } else {
    const [w, h] = [rectW / 2, rectH / 2];
    s.face([[0, -w, -h], [l, -w, -h], [l, -w, h], [0, -w, h]], "opening");
    s.face([[0, -w, -h], [l, -w, -h], [l, w, -h], [0, w, -h]], "opening");
    s.dim(...offset([[0, -w, h], [0, w, h]], [-0.18, 0, 0]), sym.width, [-8, -8]);
    s.dim(...offset([[0, w, -h], [0, w, h]], [0, 0.14, 0]), sym.height, [-10, 5], "end");
    s.dim(...offset([[0, w, -h], [l, w, -h]], [0, 0, -0.16]), sym.length, [-8, 20]);
    // the cut walls, as thin section lines at the ends
    s.edge([0, w, -h], [0, w, h], true);
    s.edge([l, w, -h], [l, w, h], true);
    s.edge([0, -w, h], [0, w, h], true);
    s.edge([l, -w, h], [l, w, h], true);
  }
}

function tap(s: Sketch, round: boolean) {
  const [mw, md, mh, l] = [1.5, 0.9, 0.4, 0.45];
  s.solid(
    (() => {
      const lo: V3[] = [[-mw / 2, -md / 2, -mh], [mw / 2, -md / 2, -mh], [mw / 2, md / 2, -mh], [-mw / 2, md / 2, -mh]];
      const hi = lo.map(([x, y]) => [x, y, 0] as V3);
      return [lo, hi, ...lo.map((q, i) => [q, lo[(i + 1) % 4], hi[(i + 1) % 4], hi[i]])];
    })(),
    ["ghost", "ghost", "ghost", "ghost", "ghost", "ghost"],
    false,
  );
  if (round) {
    s.roundBranch(0.22, l, () => 0);
    s.dim(...offset(flatDiameter(0.22, l), [0, 0, 0.24]), sym.diameter, [0, -8]);
    // the branch's right outline on screen, measured beside it
    const side = 0.22 * Math.SQRT1_2;
    s.dim([[side, -side, 0], [side, -side, l]], [0.22, -0.22 - 0.14, 0], [0.22, -0.22 - 0.14, l], sym.length, [10, 5], "start");
  } else {
    s.prism("z", 0, l, 0.5, 0.36, 0.5, 0.36, "opening", "face", false);
    s.dim(...offset([[-0.25, -0.18, l], [0.25, -0.18, l]], [0, -0.14, 0]), sym.width, [8, -8], "start");
    s.dim(...offset([[-0.25, -0.18, l], [-0.25, 0.18, l]], [-0.14, 0, 0]), sym.height, [-10, -6], "end");
    s.dim([[0.25, -0.18, 0], [0.25, -0.18, l]], [0.25, -0.18 - 0.14, 0], [0.25, -0.18 - 0.14, l - 0.02], sym.length, [10, 12], "start");
  }
}

function elbow(s: Sketch, round: boolean) {
  const n = 36;
  // a 90° bend in the horizontal plane around the z axis; both open ends face the viewer
  const t = Array.from({ length: n + 1 }, (_, k) => (-Math.PI / 2) - (Math.PI / 2) * (k / n));
  if (round) {
    // the bend is wide enough to leave room for α between the centre and the duct
    const rc = 1.05;
    const centres = t.map((a): V3 => [rc * Math.cos(a), rc * Math.sin(a), 0]);
    s.tube(centres, t.map((a): [V3, V3] => [[Math.cos(a), Math.sin(a), 0], [0, 0, 1]]), centres.map(() => mainR));
    s.axis(centres);
    // R runs along one leg to its axis, α spans both legs at the centre
    // R beside its leader, α just above the middle of its arc
    s.radius([0, 0, 0], centres[0], sym.radius, [6, 11], 0.3);
    s.angle([0, 0, 0], [centres[n]], 0.18, t[0], t[n], sym.angle, [-4, -4]);
    // straight allowance strips continue both legs: +x from the end at x = 0, +y from the end at y = 0
    s.cylinder([-rc, 0, 0], [-rc, P, 0], mainR);
    s.cylinder([0, -rc, 0], [P, -rc, 0], mainR);
    // the end at x = P faces right on screen: its diameter is measured beside it
    s.dim(...offset([[P, -rc, -mainR], [P, -rc, mainR]], [0, -mainR - 0.14, 0]), sym.diameter, [10, 5], "start");
    s.dim(...offset([[0, -rc, mainR], [P, -rc, mainR]], [0, 0, 0.2]), sym.allowance, [0, -8]);
  } else {
    const [ri, w, h] = [0.55, 0.55, 0.5];
    const ro = ri + w;
    const arc = (r: number, z: number) => t.map((a): V3 => [r * Math.cos(a), r * Math.sin(a), z]);
    const [ti, to, bi] = [arc(ri, h / 2), arc(ro, h / 2), arc(ri, -h / 2)];
    const bo = arc(ro, -h / 2);
    s.face([...ti, ...[...bi].reverse()]);
    s.face([...to, ...[...ti].reverse()]);
    for (const k of [0, n]) s.face([ti[k], to[k], bo[k], bi[k]], "opening");
    // R and α are drawn in the bottom plane, from the centre to the lower inner edge, so they stay off the walls
    s.radius([0, 0, -h / 2], bi[0], sym.radius, [6, 11], 0.3);
    s.angle([0, 0, -h / 2], [bi[n]], 0.18, t[0], t[n], sym.angle, [-4, -5]);
    // straight allowance strips continue both legs: +x from the end at x = 0, +y from the end at y = 0
    const strip = (r0: V3[], d: V3) => {
      const r1 = r0.map((q) => add(q, d));
      s.solid([r0, r1, ...r0.map((q, i) => [q, r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]])], ["opening", "opening", "face", "face", "face", "face"]);
    };
    strip([bi[n], bo[n], to[n], ti[n]], [0, P, 0]);
    strip([bi[0], bo[0], to[0], ti[0]], [P, 0, 0]);
    s.dim(...offset([[-ro, P, -h / 2], [-ri, P, -h / 2]], [0, 0, -0.16]), sym.width, [-8, 18]);
    s.dim(...offset([[-ro, P, -h / 2], [-ro, P, h / 2]], [-0.14, 0, 0]), sym.height, [-10, 5], "end");
    s.dim(...offset([[0, -ro, h / 2], [P, -ro, h / 2]], [0, 0, 0.2]), sym.allowance, [0, -8]);
  }
}

/** Length of the allowance strip on the sketches, world units (schematic). */
const P = 0.2;

/** Section rectangle across x at x, sizes w (y) x h (z). */
const rectAt = (x: number, w: number, h: number): V3[] => [[x, -w / 2, -h / 2], [x, w / 2, -h / 2], [x, w / 2, h / 2], [x, -w / 2, h / 2]];

function reducer(s: Sketch, roundMain: boolean, roundSmall: boolean) {
  const len2 = 1.3;
  const r1 = 0.22;
  const [w1, h1] = [0.5, 0.36];
  if (roundMain) {
    const R = mainR + 0.06;
    // straight allowance strips at both ends, the cone between them
    s.cylinder([0, 0, 0], [P, 0, 0], R);
    s.cylinder([P, 0, 0], [len2 - P, 0, 0], R, "opening", "face", r1);
    s.cylinder([len2 - P, 0, 0], [len2, 0, 0], r1);
    // the large end faces away: d₁ is taken across its outline, the extension lines carry the outline back past the end
    const d = R * Math.SQRT1_2;
    s.dim(...offset([[0, d, -d], [0, -d, d]], [-0.42, 0, 0]), sym.diameter, [-10, 5], "end");
    s.dim(...offset([[len2, 0, -r1], [len2, 0, r1]], [0, -r1 - 0.14, 0]), sym.smallDiameter, [10, 5], "start");
    s.dim([lower(0, R, 0), lower(len2, r1, 0)], lower(0, R), lower(len2, r1), sym.length, [-8, 20]);
    // allowance strips at both ends, p measured on the top line at the small end
    s.dim(...offset([[len2 - P, 0, r1], [len2, 0, r1]], [0, 0, 0.2]), sym.allowance, [0, -8]);
    return;
  }
  const [W, H] = [0.9, 0.62];
  if (roundSmall) {
    // rect end at x = 0 turning into a round end at x = len2: outline is the hull of both ends
    // straight rect strip 0..P, the transition P..len2 - P, a straight round strip to len2
    s.prism("x", 0, P, W, H);
    const rect = rectAt(P, W, H);
    const circle = ring([len2 - P, 0, 0], [0, 1, 0], [0, 0, 1], r1);
    s.items.push({ type: "face", points: hull([...rect, ...circle].map(p)), tone: "face" });
    // seams from the three visible corners of the rect end to the round end
    const seam = (corner: V3, angle: number) => s.edge(corner, [len2 - P, r1 * Math.cos(angle), r1 * Math.sin(angle)]);
    seam(rect[2], Math.PI / 4);
    seam(rect[1], -Math.PI / 4);
    seam(rect[3], (3 * Math.PI) / 4);
    s.edge(rect[2], rect[1]);
    s.edge(rect[2], rect[3]);
    s.cylinder([len2 - P, 0, 0], [len2, 0, 0], r1);
    rectEnd(s, W, H);
    s.dim(...offset([[len2, 0, -r1], [len2, 0, r1]], [0, -r1 - 0.14, 0]), sym.smallDiameter, [10, 5], "start");
    // vertical extension lines down to one level: from the rect end's near corner and the round end's lowest point on screen
    const foot: V3 = [len2, r1 * 0.447, -r1 * 0.894];
    s.dim([[0, W / 2, -H / 2], foot], [0, W / 2, -H / 2 - 0.16], [len2, foot[1], -H / 2 - 0.16], sym.length, [-8, 20]);
    s.dim(...offset([[len2 - P, 0, r1], [len2, 0, r1]], [0, 0, 0.3]), sym.allowance, [0, -8]);
    return;
  }
  s.prism("x", 0, P, W, H);
  s.prism("x", P, len2 - P, W, H, w1, h1);
  s.prism("x", len2 - P, len2, w1, h1);
  rectEnd(s, W, H);
  s.dim(...offset([[len2, -w1 / 2, -h1 / 2], [len2, w1 / 2, -h1 / 2]], [0.18, 0, 0]), sym.smallWidth, [10, 14], "start");
  s.dim(...offset([[len2, -w1 / 2, -h1 / 2], [len2, -w1 / 2, h1 / 2]], [0, -0.14, 0]), sym.smallHeight, [10, 5], "start");
  // vertical extension lines from both near lower corners down to one level
  s.dim([[0, W / 2, -H / 2], [len2, w1 / 2, -h1 / 2]], [0, W / 2, -H / 2 - 0.16], [len2, w1 / 2, -H / 2 - 0.16], sym.length, [-8, 20]);
  const top = (x: number): V3 => [x, -w1 / 2, h1 / 2];
  s.dim(...offset([top(len2 - P), top(len2)], [0, 0, 0.2]), sym.allowance, [0, -8]);
}

/**
 * Adapter / box (ADR 0114, 0140): a rect box; each closed end is drawn as a plate a little larger than the box, so a closed far end
 * shows its rim behind the box, an open end stays an opening; `openFace` leaves the top a₁ x L wall open (the slot under a diffuser).
 */
function box(s: Sketch, ends: 0 | 1 | 2, openFace: boolean) {
  const [W, H, L, T, E] = [0.72, 0.5, 1.3, 0.05, 0.08];
  const r = (x: number): V3[] => [[x, -W / 2, -H / 2], [x, W / 2, -H / 2], [x, W / 2, H / 2], [x, -W / 2, H / 2]];
  const [r0, r1] = [r(0), r(L)];
  const sides = r0.map((q, i) => [q, r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]]);
  // on screen x = 0 is the far end and x = L the near one; one closed end is the far one, so the open end faces the viewer
  const closedFar = ends >= 1;
  const closedNear = ends === 2;
  if (closedFar) s.prism("x", -T, 0, W + E, H + E, W + E, H + E, "plate", "plate");
  s.solid([r0, r1, ...sides], ["opening", "opening", "face", "face", openFace ? "opening" : "face", "face"]);
  if (closedNear) s.prism("x", L, L + T, W + E, H + E, W + E, H + E, "plate", "plate");
  const out = closedFar ? T : 0;
  s.dim(...offset([[0, -W / 2, H / 2], [0, W / 2, H / 2]], [-0.18 - out, 0, 0]), sym.width, [-8, -8]);
  s.dim(...offset([[0, W / 2, -H / 2], [0, W / 2, H / 2]], [-out, 0.14 + (closedFar ? E / 2 : 0), 0]), sym.height, [-10, 5], "end");
  s.dim(...offset([[0, W / 2, -H / 2], [L, W / 2, -H / 2]], [0, 0, -0.16 - E / 2]), sym.length, [-8, 20]);
}

/**
 * Offset («утка», ADR 0114): a straight slanted duct whose outlet is raised by `off` (the «підйом» of a spec), drawn upwards so the shift reads at once.
 * On a rect offset the raised side is a₁, so a₁ stands vertical here. L is the axial length, H the shift between the axes, measured at the inlet.
 */
function offsetDuct(s: Sketch, round: boolean) {
  // P: the allowance strip at each end, a straight stub on the axis of its end; p is dimensioned at the outlet, in a chain with L
  const [L, off, P] = [1.2, 0.8, 0.2];
  const at = (x: number, z: number): V3 => [x, 0, z];
  const X = L + P;
  // H: from the inlet axis up to the outlet axis level, beside the inlet
  const hDim = () => {
    s.axis([at(-P - 0.05, off), at(X, off)]);
    s.dim([at(-P, 0), at(-P - 0.05, off)], at(-P - 0.32, 0), at(-P - 0.32, off), sym.offset, [-10, 5], "end");
  };
  if (round) {
    s.cylinder([-P, 0, 0], [0, 0, 0], mainR);
    const n = 12;
    const centres = Array.from({ length: n + 1 }, (_, k) => at((L * k) / n, (off * k) / n));
    s.tube(centres, centres.map((): [V3, V3] => [[0, 1, 0], [0, 0, 1]]), centres.map(() => mainR));
    s.cylinder([L, 0, off], [X, 0, off], mainR);
    s.axis([at(-P, 0), at(0, 0), at(L, off), at(X, off)]);
    s.dim(...offset([[X, 0, off - mainR], [X, 0, off + mainR]], [0, -mainR - 0.14, 0]), sym.diameter, [10, 5], "start");
    const low = (x: number, z: number, gap: number): V3 => [x, (mainR + gap) * Math.SQRT1_2, z - (mainR + gap) * Math.SQRT1_2];
    s.dim([low(0, 0, 0), low(L, off, 0)], low(0, 0, 0.16), [L, (mainR + 0.16) * Math.SQRT1_2, -(mainR + 0.16) * Math.SQRT1_2], sym.length, [-8, 20]);
    s.dim([low(L, off, 0), low(X, off, 0)], [L, (mainR + 0.16) * Math.SQRT1_2, -(mainR + 0.16) * Math.SQRT1_2], [X, (mainR + 0.16) * Math.SQRT1_2, -(mainR + 0.16) * Math.SQRT1_2], sym.allowance, [22, 22], "start");
    hDim();
    return;
  }
  const [A, B] = [0.4, 0.55]; // a₁ vertical (the raised side), b₁ across
  const rect = (x: number, z: number): V3[] => [[x, -B / 2, z - A / 2], [x, B / 2, z - A / 2], [x, B / 2, z + A / 2], [x, -B / 2, z + A / 2]];
  const prism = (r0: V3[], r1: V3[]) => s.solid([r0, r1, ...r0.map((q, i) => [q, r0[(i + 1) % 4], r1[(i + 1) % 4], r1[i]])], ["opening", "opening", "face", "face", "face", "face"]);
  prism(rect(-P, 0), rect(0, 0));
  prism(rect(0, 0), rect(L, off));
  prism(rect(L, off), rect(X, off));
  s.axis([at(-P, 0), at(0, 0), at(L, off), at(X, off)]);
  s.dim(...offset([[X, -B / 2, off - A / 2], [X, -B / 2, off + A / 2]], [0, -0.14, 0]), sym.width, [10, 5], "start");
  s.dim(...offset([[X, -B / 2, off - A / 2], [X, B / 2, off - A / 2]], [0.18, 0, 0]), sym.height, [10, 14], "start");
  const z = -A / 2 - 0.16;
  s.dim([[0, B / 2, -A / 2], [L, B / 2, off - A / 2]], [0, B / 2, z], [L, B / 2, z], sym.length, [-8, 20]);
  s.dim([[L, B / 2, off - A / 2], [X, B / 2, off - A / 2]], [L, B / 2, z], [X, B / 2, z], sym.allowance, [22, 22], "start");
  hDim();
}

/** a₁ and b₁ of a reducer's large rect end at x = 0. */
function rectEnd(s: Sketch, W: number, H: number) {
  s.dim(...offset([[0, -W / 2, H / 2], [0, W / 2, H / 2]], [-0.18, 0, 0]), sym.width, [-8, -8]);
  s.dim(...offset([[0, W / 2, -H / 2], [0, W / 2, H / 2]], [0, 0.14, 0]), sym.height, [-10, 5], "end");
}

/**
 * Exhaust hood (ADR 0134): hangs wide end down, z up. Body of height L from z = 0 to L; the allowance strips p below the bottom edge
 * (open, a₁ × b₁) and on the stub (a₂ × b₂ or d₂); the rim h below the bottom strip when the card has one.
 */
function hood(s: Sketch, roundStub: boolean, rim: boolean) {
  const [W, D, L] = [0.9, 0.62, 0.8];
  const [w2, d2, r2] = [0.36, 0.26, 0.17];
  const S = rim ? 0.14 : 0;
  const top = L + P;
  const z0 = -P - S;
  if (rim) s.prism("z", z0, -P, W, D);
  s.prism("z", -P, 0, W, D);
  if (roundStub) {
    const rect: V3[] = [[-W / 2, -D / 2, 0], [W / 2, -D / 2, 0], [W / 2, D / 2, 0], [-W / 2, D / 2, 0]];
    const circle = ring([0, 0, L], [1, 0, 0], [0, 1, 0], r2);
    s.items.push({ type: "face", points: hull([...rect, ...circle].map(p)), tone: "face" });
    const seam = (corner: V3, a: number) => s.edge(corner, [r2 * Math.cos(a), r2 * Math.sin(a), L]);
    seam(rect[2], Math.PI / 4);
    seam(rect[1], -Math.PI / 4);
    seam(rect[3], (3 * Math.PI) / 4);
    s.edge(rect[2], rect[1]);
    s.edge(rect[2], rect[3]);
    s.cylinder([0, 0, L], [0, 0, top], r2);
  } else {
    s.prism("z", 0, L, W, D, w2, d2);
    s.prism("z", L, top, w2, d2);
  }
  // the bottom is open: its far edges show dashed through the walls; a₁ and b₁ on the near bottom edges, below them
  s.dim(...offset([[-W / 2, D / 2, z0], [W / 2, D / 2, z0]], [0, 0, -0.16]), sym.width, [10, 16]);
  s.dim(...offset([[W / 2, -D / 2, z0], [W / 2, D / 2, z0]], [0, 0, -0.16]), sym.height, [-10, 16]);
  if (roundStub) s.dim(...offset([[-r2 * Math.SQRT1_2, r2 * Math.SQRT1_2, top], [r2 * Math.SQRT1_2, -r2 * Math.SQRT1_2, top]], [0, 0, 0.18]), sym.smallDiameter, [0, -8]);
  else {
    s.dim(...offset([[-w2 / 2, -d2 / 2, top], [w2 / 2, -d2 / 2, top]], [0, -0.16, 0]), sym.smallWidth, [4, -10]);
    s.dim(...offset([[-w2 / 2, -d2 / 2, top], [-w2 / 2, d2 / 2, top]], [-0.16, 0, 0]), sym.smallHeight, [-4, -10], "end");
  }
  // a chain on the left, bottom to top: h, p, L, p
  const x = -W / 2 - 0.3;
  const at = (z: number): V3 => [x, D / 2, z];
  const left = (z: number): V3 => [-W / 2, D / 2, z];
  const stub = (z: number): V3 => (roundStub ? [-r2 * Math.SQRT1_2, r2 * Math.SQRT1_2, z] : [-w2 / 2, d2 / 2, z]);
  if (rim) s.dim([left(z0), left(-P)], at(z0), at(-P), sym.skirt, [-10, 10], "end");
  s.dim([left(-P), left(0)], at(-P), at(0), sym.allowance, [-10, 6], "end");
  s.dim([left(0), stub(L)], at(0), at(L), sym.length, [-10, 5], "end");
  s.dim([stub(L), stub(top)], at(L), at(top), sym.allowance, [-10, 6], "end");
}

function branchFitting(s: Sketch, roundMain: boolean, roundSmall: boolean, cross: boolean) {
  const half = 0.8;
  const top = 0.75;
  const [bw, bd] = [0.4, 0.3];
  const rb = 0.21;
  // the main duct's upper wall above the point (x, y); it does not depend on x
  const wall = (y: number) => (roundMain ? Math.sqrt(Math.max(mainR * mainR - y * y, 0)) : rectH / 2);
  if (cross) {
    // the lower branch goes first: the main duct covers where it starts
    if (roundSmall) s.cylinder([0, 0, 0], [0, 0, -top], rb, "opening");
    else s.prism("z", 0, -top, bw, bd, bw, bd, "opening", "face", false);
  }
  if (roundMain) s.cylinder([-half, 0, 0], [half, 0, 0], mainR);
  else s.prism("x", -half, half, rectW, rectH);
  if (roundSmall) s.roundBranch(rb, top, wall);
  else if (!roundMain) s.prism("z", wall(bd / 2), top, bw, bd, bw, bd, "opening", "face", false);
  else {
    // a rect branch on a round duct: its side across the duct follows the duct's curve, the side along it stands on a straight line
    const ys = Array.from({ length: 13 }, (_, k) => bd / 2 - (bd * k) / 12);
    s.face([[-bw / 2, bd / 2, top], [bw / 2, bd / 2, top], [bw / 2, bd / 2, wall(bd / 2)], [-bw / 2, bd / 2, wall(bd / 2)]]);
    s.face([[bw / 2, -bd / 2, top], [bw / 2, bd / 2, top], ...ys.map((y): V3 => [bw / 2, y, wall(y)])]);
    s.face([[-bw / 2, -bd / 2, top], [bw / 2, -bd / 2, top], [bw / 2, bd / 2, top], [-bw / 2, bd / 2, top]], "opening");
  }
  if (roundMain) {
    s.dim(...offset([[half, 0, -mainR], [half, 0, mainR]], [0, -mainR - 0.14, 0]), sym.diameter, [10, 5], "start");
  } else {
    s.dim(...offset([[half, -rectW / 2, -rectH / 2], [half, -rectW / 2, rectH / 2]], [0, -0.14, 0]), sym.height, [10, 5], "start");
    s.dim(...offset([[-half, -rectW / 2, rectH / 2], [-half, rectW / 2, rectH / 2]], [-0.18, 0, 0]), sym.width, [-8, -8]);
  }
  // allowance strips at both ends of the run, p on the top line at x = half
  for (const x of [-half + P, half - P]) {
    if (roundMain) s.seamRound([x, 0, 0], [0, 1, 0], [0, 0, 1], mainR);
    else s.seamRect(rectAt(x, rectW, rectH), [x, 0, 0]);
  }
  const runTop = (x: number): V3 => (roundMain ? [x, 0, mainR] : [x, -rectW / 2, rectH / 2]);
  s.dim(...offset([runTop(half - P), runTop(half)], [0, 0, 0.2]), sym.allowance, [0, -8]);
  if (roundSmall) {
    s.dim(...offset(flatDiameter(rb, top), [0, 0, 0.24]), sym.smallDiameter, [0, -8]);
  } else {
    s.dim(...offset([[-bw / 2, -bd / 2, top], [bw / 2, -bd / 2, top]], [0, -0.12, 0]), sym.smallWidth, [8, -6], "start");
    s.dim(...offset([[-bw / 2, -bd / 2, top], [-bw / 2, bd / 2, top]], [-0.12, 0, 0]), sym.smallHeight, [-8, -8], "end");
  }
}

/** Convex hull of screen points (monotone chain). */
function hull(points: V2[]): V2[] {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const turn = (o: V2, a: V2, b: V2) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (list: V2[]) => {
    const out: V2[] = [];
    for (const q of list) {
      while (out.length >= 2 && turn(out[out.length - 2], out[out.length - 1], q) <= 0) out.pop();
      out.push(q);
    }
    return out.slice(0, -1);
  };
  return [...half(pts), ...half([...pts].reverse())];
}

/** The isometric drawing of a fitting kind, with the box its viewBox needs. */
export interface IsoOptions {
  /** A hood's rim below the bottom edge is drawn only when the card has one. */
  rim?: boolean;
  /** An adapter / box's closed ends (0 / 1 / 2, absent = 2) and its open face under a diffuser (ADR 0140). */
  ends?: 0 | 1 | 2;
  openFace?: boolean;
  /** Preview switch for the valve sketch while the owner picks one (ADR 0141). */
  valveStyle?: ValveStyle;
}

export function isoDrawing(kind: FittingKind, options: IsoOptions = {}): IsoDrawing {
  const { shape, roundMain, roundSmall = false } = sketchSpecs[kind];
  const s = new Sketch();
  draw(s, shape, roundMain, roundSmall, options, kind === "roundCheckValve" || kind === "rectCheckValve");
  return frame(s);
}

function draw(s: Sketch, shape: SketchShape, roundMain: boolean, roundSmall: boolean, options: IsoOptions, check: boolean) {
  switch (shape) {
    case "hood":
      hood(s, roundSmall, options.rim ?? false);
      break;
    case "straight":
    case "cap":
      straight(s, roundMain, shape === "cap");
      break;
    case "valve":
      valve(s, roundMain, check, options.valveStyle ?? "glass");
      break;
    case "box":
      box(s, options.ends ?? 2, options.openFace ?? false);
      break;
    case "offset":
      offsetDuct(s, roundMain);
      break;
    case "tap":
      tap(s, roundMain);
      break;
    case "elbow":
      elbow(s, roundMain);
      break;
    case "reducer":
      reducer(s, roundMain, roundSmall);
      break;
    case "tee":
    case "cross":
      branchFitting(s, roundMain, roundSmall, shape === "cross");
      break;
  }
}

function frame(s: Sketch): IsoDrawing {
  const pts: V2[] = s.items.flatMap((i) => {
    if (i.type === "face" || i.type === "axis" || i.type === "outline") return i.points;
    if (i.type === "edge" || i.type === "rod" || i.type === "flow") return [i.a, i.b];
    // a label is about 16 px tall and 12 px wide per letter, drawn from its baseline
    const w = i.label.length * 12;
    const x0 = i.type === "dim" && i.anchor === "end" ? i.at[0] - w : i.type === "dim" && i.anchor === "middle" ? i.at[0] - w / 2 : i.at[0];
    const ends: V2[] = i.type === "dim" ? [i.a, i.b, ...i.ext.flat()] : i.type === "angle" ? [...i.arc, ...i.rays.flat()] : [i.center, i.to];
    return [...ends, [x0, i.at[1] - 14], [x0 + w, i.at[1] + 4]];
  });
  const pad = 8;
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const [x0, y0] = [Math.min(...xs) - pad, Math.min(...ys) - pad];
  return { items: s.items, box: [x0, y0, Math.max(...xs) + pad - x0, Math.max(...ys) + pad - y0] };
}
