import type { FittingKind } from "@/lib/form/fields";
import { useI18n } from "@/components/i18n";
import { kindTitle } from "./format";
import type { FormRow } from "@/lib/form/fields";
import { parseNumber } from "@/lib/form/calculate";
import { isoDrawing, type IsoOptions, type IsoTone, type ValveStyle } from "./iso-sketch";
import { sketchSpecs } from "./sketch-spec";

export type SketchView = "side" | "profile" | "iso";

const body = "fill-zinc-100 stroke-zinc-500 dark:fill-zinc-800 dark:stroke-zinc-400";
const hidden = "fill-none stroke-zinc-400 dark:stroke-zinc-500";
const dim = "stroke-blue-600 dark:stroke-blue-400";
const txt = "fill-blue-700 dark:fill-blue-300";

/** Horizontal dimension line with end ticks; the label sits below it (or above), never on the drawing. */
function DimH({ x1, x2, y, label, above = false }: { x1: number; x2: number; y: number; label: string; above?: boolean }) {
  return (
    <g>
      <g className={dim} strokeWidth={1.2}>
        <line x1={x1} y1={y} x2={x2} y2={y} />
        <line x1={x1} y1={y - 4} x2={x1} y2={y + 4} />
        <line x1={x2} y1={y - 4} x2={x2} y2={y + 4} />
      </g>
      <text x={(x1 + x2) / 2} y={above ? y - 8 : y + 18} textAnchor="middle" fontSize={15} fontWeight={600} className={txt}>{label}</text>
    </g>
  );
}

/** Vertical dimension line; the label sits beside it, on the side away from the drawing. */
function DimV({ x, y1, y2, label, side }: { x: number; y1: number; y2: number; label: string; side: "left" | "right" }) {
  return (
    <g>
      <g className={dim} strokeWidth={1.2}>
        <line x1={x} y1={y1} x2={x} y2={y2} />
        <line x1={x - 4} y1={y1} x2={x + 4} y2={y1} />
        <line x1={x - 4} y1={y2} x2={x + 4} y2={y2} />
      </g>
      <text x={side === "left" ? x - 9 : x + 9} y={(y1 + y2) / 2 + 5} textAnchor={side === "left" ? "end" : "start"} fontSize={15} fontWeight={600} className={txt}>{label}</text>
    </g>
  );
}

function Text({ x, y, children, anchor = "middle" }: { x: number; y: number; children: string; anchor?: "start" | "middle" | "end" }) {
  return <text x={x} y={y} textAnchor={anchor} fontSize={15} fontWeight={600} className={txt}>{children}</text>;
}

/** Elbow: centre C, bend over 90 degrees, the radius line ends on the centre line (round) or the inner edge (rect). */
function Elbow({ round, main }: { round: boolean; main: string }) {
  const cx = 70, cy = 124, inner = 34, outer = 74;
  const r = round ? (inner + outer) / 2 : inner;
  const k = Math.SQRT1_2;
  return (
    <>
      <path d={`M ${cx + inner} ${cy} L ${cx + outer} ${cy} A ${outer} ${outer} 0 0 0 ${cx} ${cy - outer} L ${cx} ${cy - inner} A ${inner} ${inner} 0 0 1 ${cx + inner} ${cy} Z`} className={body} strokeWidth={1.6} />
      <g className={dim} strokeWidth={1.4}>
        <line x1={cx} y1={cy} x2={cx + r * k} y2={cy - r * k} />
        <circle cx={cx} cy={cy} r={2.5} className="fill-blue-600 dark:fill-blue-400" />
        <circle cx={cx + r * k} cy={cy - r * k} r={2.5} className="fill-blue-600 dark:fill-blue-400" />
        {/* the angle, drawn outside the body */}
        <path d={`M ${cx + 88} ${cy} A 88 88 0 0 0 ${cx} ${cy - 88}`} fill="none" />
      </g>
      <Text x={cx - 8} y={cy - 28} anchor="end">R</Text>
      <Text x={cx + 100 * k + 6} y={cy - 100 * k + 4} anchor="start">α</Text>
      <DimH x1={cx + inner} x2={cx + outer} y={cy + 16} label={main} />
    </>
  );
}

function Side({ kind }: { kind: FittingKind }) {
  const { dict } = useI18n();
  const { shape, roundMain, roundSmall } = sketchSpecs[kind];
  const main = roundMain ? dict.sketch.diameter : dict.sketch.rect;
  const small = roundSmall ? dict.sketch.smallDiameter : dict.sketch.smallRect;
  switch (shape) {
    case "straight":
    case "cap":
    case "box":
    case "offset":
      return (
        <>
          <rect x={70} y={30} width={180} height={50} className={body} strokeWidth={1.6} />
          {shape === "cap" && <line x1={250} y1={30} x2={250} y2={80} className="stroke-zinc-700 dark:stroke-zinc-200" strokeWidth={5} />}
          <DimV x={60} y1={30} y2={80} label={main} side="left" />
          <DimH x1={70} x2={250} y={104} label="L" />
        </>
      );
    case "tap":
      return (
        <>
          <rect x={70} y={86} width={180} height={50} strokeDasharray="5 4" className={hidden} strokeWidth={1.4} />
          <rect x={130} y={34} width={60} height={52} className={body} strokeWidth={1.6} />
          <DimH x1={130} x2={190} y={24} label={main} above />
          <DimV x={206} y1={34} y2={86} label="l" side="right" />
        </>
      );
    case "elbow":
      return <Elbow round={roundMain} main={main} />;
    case "reducer":
      return (
        <>
          <polygon points="80,20 230,50 230,90 80,120" className={body} strokeWidth={1.6} />
          <DimV x={70} y1={20} y2={120} label={main} side="left" />
          <DimV x={236} y1={50} y2={90} label={small} side="right" />
          <DimH x1={80} x2={230} y={140} label="L" />
        </>
      );
    case "tee":
      return (
        <>
          <path d="M 70 84 H 130 V 34 H 190 V 84 H 250 V 124 H 70 Z" className={body} strokeWidth={1.6} />
          <DimH x1={130} x2={190} y={24} label={small} above />
          <DimV x={60} y1={84} y2={124} label={main} side="left" />
        </>
      );
    case "cross":
      return (
        <>
          <path d="M 70 84 H 130 V 34 H 190 V 84 H 250 V 120 H 190 V 168 H 130 V 120 H 70 Z" className={body} strokeWidth={1.6} />
          <DimH x1={130} x2={190} y={24} label={small} above />
          <DimV x={60} y1={84} y2={120} label={main} side="left" />
        </>
      );
  }
}

/** Cross-section of the main duct; tees, crosses and reducers add the branch or small end as a dashed outline with its own dimensions. */
function Profile({ kind }: { kind: FittingKind }) {
  const { dict } = useI18n();
  const { shape, roundMain, roundSmall } = sketchSpecs[kind];
  const main = roundMain ? dict.sketch.diameter : dict.sketch.rect;
  const hasSmall = shape === "reducer" || shape === "tee" || shape === "cross";
  // the main size is measured below and on the left, the small end or branch above and on the right, so no two dimensions share a row
  const cy = 76;
  return (
    <>
      {roundMain ? (
        <>
          <circle cx={150} cy={cy} r={44} className={body} strokeWidth={1.6} />
          <DimH x1={106} x2={194} y={134} label={main} />
        </>
      ) : (
        <>
          <rect x={100} y={44} width={100} height={64} className={body} strokeWidth={1.6} />
          <DimH x1={100} x2={200} y={134} label="Ш" />
          <DimV x={88} y1={44} y2={108} label="В" side="left" />
        </>
      )}
      {hasSmall && roundSmall && (
        <>
          <circle cx={150} cy={cy} r={roundMain ? 26 : 22} strokeDasharray="5 4" className={hidden} strokeWidth={1.4} />
          <DimH x1={roundMain ? 124 : 128} x2={roundMain ? 176 : 172} y={22} label="д" above />
        </>
      )}
      {hasSmall && !roundSmall && (
        <>
          <rect x={126} y={60} width={48} height={32} strokeDasharray="5 4" className={hidden} strokeWidth={1.4} />
          <DimH x1={126} x2={174} y={22} label="ш" above />
          <DimV x={214} y1={60} y2={92} label="в" side="right" />
        </>
      )}
    </>
  );
}

const tones: Record<IsoTone, string> = {
  face: body,
  opening: "fill-zinc-200 stroke-zinc-500 dark:fill-zinc-700 dark:stroke-zinc-400",
  plate: "fill-zinc-400 stroke-zinc-600 dark:fill-zinc-500 dark:stroke-zinc-300",
  ghost: hidden,
  glass: "fill-zinc-100/40 stroke-zinc-500 dark:fill-zinc-800/40 dark:stroke-zinc-400",
  blade: "fill-zinc-400 stroke-zinc-700 dark:fill-zinc-500 dark:stroke-zinc-200",
};

/** Screen px per drawing unit of the isometric view. */
const isoScale = 1.5;

/** Arrowhead at `tip`, pointing away from `from`, as on a hand drawing. */
function arrow(tip: [number, number], from: [number, number]) {
  const d = Math.hypot(tip[0] - from[0], tip[1] - from[1]) || 1;
  const [ux, uy] = [(tip[0] - from[0]) / d, (tip[1] - from[1]) / d];
  const [bx, by] = [tip[0] - ux * 7, tip[1] - uy * 7];
  return [tip, [bx - uy * 2.4, by + ux * 2.4], [bx + uy * 2.4, by - ux * 2.4]] as [number, number][];
}

/** Bounding box of the lines without the letters, padded a little: the thumbnail hides the letters, so it centres the lines alone. */
function lineBox(items: ReturnType<typeof isoDrawing>["items"]): [number, number, number, number] {
  const pts: [number, number][] = [];
  const add = (v: unknown): void => {
    if (!Array.isArray(v)) return;
    if (v.length === 2 && typeof v[0] === "number" && typeof v[1] === "number") pts.push([v[0], v[1]]);
    else v.forEach(add);
  };
  for (const i of items) for (const [k, v] of Object.entries(i)) if (k !== "at") add(v);
  const xs = pts.map((q) => q[0]);
  const ys = pts.map((q) => q[1]);
  const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  const pad = 0.04 * Math.max(x1 - x0, y1 - y0);
  return [x0 - pad, y0 - pad, x1 - x0 + 2 * pad, y1 - y0 + 2 * pad];
}

/** Isometric view: faces turned to the viewer, hidden edges dashed, dimension lines with extension lines and arrows, the letter beside them. */
function Iso({ kind, label, thumb = false, options = {} }: { kind: FittingKind; label: string; thumb?: boolean; options?: IsoOptions }) {
  const { items, box: full } = isoDrawing(kind, options);
  const box = thumb ? lineBox(items) : full;
  const pts = (q: [number, number][]) => q.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  return (
    // one scale for every kind: the width follows the drawing, so letters stay the same size
    <svg viewBox={box.map((v) => v.toFixed(1)).join(" ")} role="img" aria-label={label} className={thumb ? "h-full w-full [&_text]:hidden" : "mx-auto h-auto max-w-full"} style={thumb ? undefined : { width: `${(box[2] * isoScale).toFixed(0)}px` }}>
      {items.map((i, k) => {
        switch (i.type) {
          case "face":
            return <polygon key={k} points={pts(i.points)} className={tones[i.tone]} strokeWidth={i.stroke === false ? 0 : 1.6} strokeLinejoin="round" strokeDasharray={i.tone === "ghost" ? "5 4" : undefined} />;
          case "outline":
            return <polyline key={k} points={pts(i.points)} fill="none" className={i.bold ? "stroke-zinc-800 dark:stroke-zinc-100" : "stroke-zinc-500 dark:stroke-zinc-400"} strokeWidth={i.bold ? 2.6 : 1.6} strokeLinejoin="round" />;
          case "rod":
            return <line key={k} x1={i.a[0]} y1={i.a[1]} x2={i.b[0]} y2={i.b[1]} className="stroke-zinc-800 dark:stroke-zinc-100" strokeWidth={3.2} strokeLinecap="round" />;
          case "flow": {
            const head = arrow(i.b, i.a).map(([x, y]) => [i.b[0] + (x - i.b[0]) * 1.8, i.b[1] + (y - i.b[1]) * 1.8] as [number, number]);
            return (
              <g key={k}>
                <line x1={i.a[0]} y1={i.a[1]} x2={i.b[0]} y2={i.b[1]} className="stroke-zinc-700 dark:stroke-zinc-200" strokeWidth={1.6} />
                <polygon points={pts(head)} className="fill-zinc-700 dark:fill-zinc-200" />
              </g>
            );
          }
          case "edge":
            return <line key={k} x1={i.a[0]} y1={i.a[1]} x2={i.b[0]} y2={i.b[1]} className={i.hidden ? hidden : "stroke-zinc-500 dark:stroke-zinc-400"} strokeWidth={i.hidden ? 1.1 : 1.6} strokeDasharray={i.hidden ? "4 3" : undefined} />;
          case "axis":
            return <polyline key={k} points={pts(i.points)} fill="none" className={dim} strokeWidth={1} strokeDasharray="10 3 2 3" />;
          case "angle": {
            const [n, m] = [i.arc.length - 1, i.arc.length - 2];
            return (
              <g key={k}>
                {i.rays.map(([q, r], j) => <line key={`r${j}`} x1={q[0]} y1={q[1]} x2={r[0]} y2={r[1]} className={dim} strokeWidth={0.8} />)}
                <polyline points={pts(i.arc)} fill="none" className={dim} strokeWidth={1.2} />
                {[arrow(i.arc[0], i.arc[1]), arrow(i.arc[n], i.arc[m])].map((q, j) => <polygon key={`a${j}`} points={pts(q)} className="fill-blue-600 dark:fill-blue-400" />)}
                <text x={i.at[0]} y={i.at[1]} fontSize={12} fontWeight={600} className={txt}>{i.label}</text>
              </g>
            );
          }
          case "dim":
          case "radius": {
            const [a, b] = i.type === "dim" ? [i.a, i.b] : [i.center, i.to];
            return (
              <g key={k}>
                {i.type === "dim" && i.ext.map(([q, r], j) => <line key={`e${j}`} x1={q[0]} y1={q[1]} x2={r[0]} y2={r[1]} className={dim} strokeWidth={0.8} />)}
                <line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} className={dim} strokeWidth={1.2} strokeDasharray={i.type === "radius" ? "5 3" : undefined} />
                {i.type === "radius" && <circle cx={a[0]} cy={a[1]} r={2.5} className="fill-blue-600 dark:fill-blue-400" />}
                {(i.type === "dim" ? [arrow(a, b), arrow(b, a)] : [arrow(b, a)]).map((q, j) => <polygon key={`a${j}`} points={pts(q)} className="fill-blue-600 dark:fill-blue-400" />)}
                <text x={i.at[0]} y={i.at[1]} textAnchor={i.type === "dim" ? i.anchor : "start"} fontSize={12} fontWeight={600} className={txt}>{i.label}</text>
              </g>
            );
          }
        }
      })}
    </svg>
  );
}

/** Schematic of a fitting (`thumb`: the isometric view as a small preview without letters, fills its box): isometric, side view or cross-section ("в профіль"). Not to scale; labels sit beside the drawing, never on it. */
/** `options`: what the card's values change in the drawing (a hood's rim, ADR 0134; a box's ends and open face, ADR 0140), from `sketchOptions`. */
export function FittingSketch({ kind, view = "side", thumb = false, options }: { kind: FittingKind; view?: SketchView; thumb?: boolean; options?: IsoOptions }) {
  const { dict } = useI18n();
  const viewTitle = { side: dict.sketch.sideTitle, profile: dict.sketch.profileTitle, iso: dict.sketch.isoTitle };
  const label = `${kindTitle(kind, dict)}: ${viewTitle[view]}`;
  if (view === "iso") return <Iso kind={kind} label={label} thumb={thumb} options={options} />;
  return (
    <svg viewBox="0 0 300 184" role="img" aria-label={label} className="mx-auto h-auto w-full max-w-sm">
      {view === "side" ? <Side kind={kind} /> : <Profile kind={kind} />}
    </svg>
  );
}

/** A hood row has a rim when its «Борт знизу» is a positive number. */
export function hasRim(row: FormRow): boolean {
  return (parseNumber(row.values.skirt) ?? 0) > 0;
}

/** The drawing options a row's values give: a hood's rim, a box's closed ends and open face. */
export function sketchOptions(row: FormRow): IsoOptions {
  const ends = row.values.ends?.trim();
  return {
    rim: hasRim(row),
    ends: ends === "0" ? 0 : ends === "1" ? 1 : 2,
    openFace: row.values.openFaces?.trim() === "1",
    valveStyle: previewValveStyle(),
  };
}

/** `?valve=glass|cut|contour` on the preview picks the valve sketch while the owner chooses (ADR 0141). */
function previewValveStyle(): ValveStyle | undefined {
  if (typeof window === "undefined") return undefined;
  const v = new URLSearchParams(window.location.search).get("valve");
  return v === "glass" || v === "cut" || v === "contour" ? v : undefined;
}
