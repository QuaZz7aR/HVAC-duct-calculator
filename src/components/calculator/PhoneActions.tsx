import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { FittingKind } from "@/lib/form/fields";
import { quickKinds, searchKinds } from "@/lib/form/kind-groups";
import { useI18n } from "@/components/i18n";
import { Sheet } from "./KindPalette";
import { HelpButton } from "./HelpDialog";
import type { CardView } from "./useCardView";
import { scrollToTop } from "./scrollToTop";
import { useDismiss } from "./useDismiss";
import { FullIcon, MediumIcon, SketchesIcon, TilesIcon, UpIcon, ViewMenuIcon } from "./ViewIcons";

const round =
  "grid h-12 w-12 place-items-center rounded-full border border-line bg-panel text-accent shadow-lg shadow-black/30 hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-accent";

/** Where the buttons of the "+" menu sit: a fan of two arcs around the "+" button, angle 0 = straight left, 90 = straight up. Each arc has an even angular step and both end on the horizontal and vertical rays; buttons are 48 px, at least ~60 px apart centre to centre, so a thumb does not hit a neighbour. Items fill the inner arc first. */
const arcs = [
  { radius: 120, angles: [0, 30, 60, 90] },
  { radius: 200, angles: [0, 22.5, 45, 67.5, 90] },
];
const fanSlots = arcs.flatMap(({ radius, angles }) =>
  angles.map((deg) => ({ dx: -Math.round(radius * Math.cos((deg * Math.PI) / 180)), dy: -Math.round(radius * Math.sin((deg * Math.PI) / 180)) })),
);

/** Layouts of the view menu's buttons around its own button (ADR 0129): "arc" a quarter circle like the "+" fan (default), "column" straight up, "row" straight left; `?viewfan=column|row` shows the others for comparison. */
export type ViewFan = "arc" | "column" | "row";
const viewFans: Record<ViewFan, { dx: number; dy: number }[]> = {
  arc: [0, 30, 60, 90].map((deg) => ({ dx: -Math.round(110 * Math.cos((deg * Math.PI) / 180)), dy: -Math.round(110 * Math.sin((deg * Math.PI) / 180)) })),
  column: [1, 2, 3, 4].map((i) => ({ dx: 0, dy: -60 * i })),
  row: [1, 2, 3, 4].map((i) => ({ dx: -60 * i, dy: 0 })),
};
const toViewFan = (v: string | null): ViewFan => (v === "column" || v === "row" ? v : "arc");

interface Props {
  view: CardView;
  hasRows: boolean;
  /** how many rows of the kind the list already has */
  count: (kind: FittingKind) => number;
  onAdd: (kind: FittingKind) => void;
}

/** Phone: a column of small round buttons at the right edge, within reach of a thumb. Closed: «?» (help) and "to top" after a short scroll down, a gap, then one view button and "+" (ADRs 0106, 0129); the view button fans out full / medium / tiles and the sketches toggle. Opened by "+": the quick kinds and "..." (the sheet with every kind and a search) fan out along two arcs. The column sits 15 % of the screen height above the bottom edge. */
export function PhoneActions({ view, hasRows, count, onAdd }: Props) {
  const { dict } = useI18n();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [fan, setFan] = useState<ViewFan>("arc");
  const viewRef = useRef<HTMLDivElement>(null);
  useDismiss(viewRef, viewOpen, () => setViewOpen(false));
  const [sheet, setSheet] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(ref, open && !sheet, () => setOpen(false));
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 300);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const closeSheet = () => {
    setSheet(false);
    setQuery("");
    setOpen(false);
  };
  const items: { kind?: FittingKind; text: string; label: string }[] = [
    ...quickKinds.map((kind) => ({ kind, text: dict.kinds[kind].designation, label: dict.kinds[kind].name })),
    { text: "⋯", label: dict.palette.allKinds },
  ];
  const sketches = view.allSketchesOpen ? dict.hideAllSketches : dict.showAllSketches;
  const current = view.viewMode ?? (view.allFolded ? "tile" : "full");
  const pick = (run: () => void) => () => {
    run();
    setViewOpen(false);
  };
  // the view buttons stay in the page while closed (hidden, inert) so the fan can glide out of the view button
  const viewItems: { key: string; label: string; pressed?: boolean; icon: ReactNode; run: () => void }[] = [
    { key: "full", label: dict.medium.allFull, pressed: current === "full", icon: <FullIcon className="h-5 w-7" />, run: () => view.setAllFolded(false) },
    ...(view.setAllMedium ? [{ key: "medium", label: dict.medium.all, pressed: current === "medium", icon: <MediumIcon className="h-5 w-7" />, run: () => view.setAllMedium?.(true) }] : []),
    { key: "tile", label: dict.palette.collapseCards, pressed: current === "tile", icon: <TilesIcon className="h-5 w-7" />, run: () => view.setAllFolded(true) },
    { key: "sketches", label: sketches, icon: <SketchesIcon crossed={view.allSketchesOpen} className="h-5 w-7" />, run: () => view.setAllSketches(!view.allSketchesOpen) },
  ];
  return (
    <>
      {(open || viewOpen) && <div className="fixed inset-0 z-30 bg-black/30 lg:hidden" aria-hidden="true" />}
      <div
        ref={ref}
        className="fixed z-30 flex flex-col gap-2 lg:hidden"
        style={{ right: "max(1rem, env(safe-area-inset-right, 0px))", bottom: "max(1rem, calc(env(safe-area-inset-bottom, 0px) + 15svh))" }}
      >
        {/* help and «to top» stand apart from the list buttons below (ADR 0106) */}
        {!open && !viewOpen && (
          <div className="mb-4 flex flex-col gap-2">
            <HelpButton variant="round" />
            {scrolled && (
              <button type="button" onClick={scrollToTop} aria-label={dict.palette.toTop} title={dict.palette.toTop} className={round}>
                <UpIcon className="h-5 w-7" />
              </button>
            )}
          </div>
        )}
        {!open && hasRows && (
          <div ref={viewRef} className="relative h-12 w-12 self-end">
            <div role="toolbar" aria-label={dict.palette.viewTitle} inert={!viewOpen}>
              {viewItems.map((item, i) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={pick(item.run)}
                  aria-label={item.label}
                  title={item.label}
                  aria-pressed={item.pressed}
                  tabIndex={viewOpen ? undefined : -1}
                  className={`${round} absolute left-0 top-0 transition-[transform,opacity] duration-200 ease-out motion-reduce:transition-none ${item.pressed ? "!bg-accent-soft ring-2 ring-accent" : ""} ${viewOpen ? "opacity-100" : "pointer-events-none scale-50 opacity-0"}`}
                  style={viewOpen ? { transform: `translate(${viewFans[fan][i].dx}px, ${viewFans[fan][i].dy}px)` } : undefined}
                >
                  {item.icon}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setFan(toViewFan(new URLSearchParams(window.location.search).get("viewfan")));
                setViewOpen(!viewOpen);
              }}
              aria-expanded={viewOpen}
              aria-label={viewOpen ? dict.palette.closeMenu : dict.palette.viewTitle}
              title={viewOpen ? dict.palette.closeMenu : dict.palette.viewTitle}
              className={`${round} relative ${viewOpen ? "!bg-accent !text-background" : ""}`}
            >
              {viewOpen ? <span className="text-2xl font-light leading-none">×</span> : <ViewMenuIcon className="h-5 w-7" />}
            </button>
          </div>
        )}
        <div className="relative h-12 w-12 self-end">
          {open && (
            <div role="toolbar" aria-label={dict.palette.title}>
              {items.map((item, i) => (
                <button
                  key={item.kind ?? "all"}
                  type="button"
                  onClick={() => (item.kind ? (onAdd(item.kind), setOpen(false)) : setSheet(true))}
                  aria-label={item.label}
                  title={item.label}
                  aria-haspopup={item.kind ? undefined : "dialog"}
                  className={`${round} fan-item absolute left-0 top-0 font-mono text-sm font-semibold`}
                  style={{ "--dx": `${fanSlots[i].dx}px`, "--dy": `${fanSlots[i].dy}px` } as CSSProperties}
                >
                  {item.text}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => {
              setViewOpen(false);
              setOpen(!open);
            }}
            aria-expanded={open}
            aria-label={open ? dict.palette.closeMenu : dict.palette.addButton}
            title={open ? dict.palette.closeMenu : dict.palette.addButton}
            className="relative grid h-12 w-12 place-items-center rounded-full bg-accent text-2xl font-light leading-none text-background shadow-lg shadow-black/30 focus-visible:outline-2 focus-visible:outline-accent"
          >
            {open ? "×" : "+"}
          </button>
        </div>
      </div>
      {sheet && <Sheet found={searchKinds(query, dict)} query={query} setQuery={setQuery} count={count} onClose={closeSheet} onAdd={(k) => { onAdd(k); closeSheet(); }} />}
    </>
  );
}
