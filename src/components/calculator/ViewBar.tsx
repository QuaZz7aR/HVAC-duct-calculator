import type { ReactNode } from "react";
import { useI18n } from "@/components/i18n";
import { ColumnsIcon, FoldIcon, FullIcon, MediumIcon, SketchesIcon, TilesIcon } from "./ViewIcons";
import { buttonClass } from "./styles";
import type { CardView } from "./useCardView";

const action = `${buttonClass} inline-flex items-center gap-1.5`;

/**
 * Desktop: the view toggles in a sticky bar above the list (ADR 0088); the phone keeps its round buttons.
 * A framed tile as tall as the rail's «+ Додати деталь» block, level with it; the strip above it is painted
 * in the page colour, so the cards scroll away under it instead of showing through the gap.
 */
export function ViewBar({ view, twoColumns = false, onColumns, children }: { view: CardView; twoColumns?: boolean; onColumns?: (two: boolean) => void; children?: ReactNode }) {
  const { dict } = useI18n();
  const vb = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("vb") : null;
  if (vb) return <MockBlock vb={vb} view={view} twoColumns={twoColumns} onColumns={onColumns}>{children}</MockBlock>;
  return (
    <div className="sticky top-0 z-20 -mt-2 hidden bg-background pt-4 lg:block">
      <div role="group" aria-label={dict.palette.viewTitle} className="flex min-h-[68px] flex-wrap items-center gap-2 rounded-lg py-2 border-2 border-accent/60 bg-bar px-3 shadow-xl shadow-black/40">
        <button type="button" onClick={() => view.setAllSketches(!view.allSketchesOpen)} className={action}>
          <SketchesIcon crossed={view.allSketchesOpen} className="h-4 w-6 text-accent" />
          {view.allSketchesOpen ? dict.hideAllSketches : dict.showAllSketches}
        </button>
        <button type="button" onClick={() => view.setAllFolded(!view.allFolded)} className={action}>
          <FoldIcon folded={view.allFolded} className="h-4 w-6 text-accent" />
          {view.allFolded ? dict.palette.expandCards : dict.palette.collapseCards}
        </button>
        {view.setAllMedium && (
          <button type="button" onClick={() => view.setAllMedium?.(!view.allMedium)} aria-pressed={!!view.allMedium} className={action}>
            <MediumIcon className="h-4 w-6 text-accent" />
            {view.allMedium ? dict.medium.allFull : dict.medium.all}
          </button>
        )}
        {onColumns && (
          <button type="button" onClick={() => onColumns(!twoColumns)} aria-pressed={twoColumns} className={`${action} hidden xl:inline-flex`}>
            <ColumnsIcon two={!twoColumns} className="h-4 w-6 text-accent" />
            {twoColumns ? dict.palette.oneColumn : dict.palette.twoColumns}
          </button>
        )}
        {children}
      </div>
    </div>
  );
}

// MOCKUP: compact icon-only view block, ?vb=1|2|3
function MockBlock({ vb, view, twoColumns, onColumns, children }: { vb: string; view: CardView; twoColumns: boolean; onColumns?: (two: boolean) => void; children?: ReactNode }) {
  const mode = view.allMedium ? "medium" : view.allFolded ? "tile" : "full";
  const seg = (on: boolean) => `inline-flex h-9 w-10 items-center justify-center ${on ? "bg-accent text-white" : "text-accent hover:bg-accent-soft"}`;
  const ic = "h-4 w-6";
  const modes = (
    <div className="inline-flex overflow-hidden rounded-md border border-line">
      <button type="button" title="Повний вигляд" className={seg(mode === "full")} onClick={() => view.setAllFolded(false)}><FullIcon className={ic} /></button>
      <button type="button" title="Середній вигляд" className={`${seg(mode === "medium")} border-x border-line`} onClick={() => view.setAllMedium?.(true)}><MediumIcon className={ic} /></button>
      <button type="button" title="Плитки" className={seg(mode === "tile")} onClick={() => view.setAllFolded(true)}><TilesIcon className={ic} /></button>
    </div>
  );
  const cols = (
    <div className="inline-flex overflow-hidden rounded-md border border-line">
      <button type="button" title="Одна колонка" className={seg(!twoColumns)} onClick={() => onColumns?.(false)}><ColumnsIcon two={false} className={ic} /></button>
      <button type="button" title="Дві колонки" className={`${seg(twoColumns)} border-l border-line`} onClick={() => onColumns?.(true)}><ColumnsIcon two className={ic} /></button>
    </div>
  );
  const sketch = (
    <button type="button" title="Показати всі схеми" aria-pressed={view.allSketchesOpen} className={`${seg(view.allSketchesOpen)} rounded-md border border-line`} onClick={() => view.setAllSketches(!view.allSketchesOpen)}><SketchesIcon crossed={false} className={ic} /></button>
  );
  const cap = (t: string, node: ReactNode) => <div className="flex flex-col items-start gap-0.5"><span className="text-[11px] uppercase tracking-wide text-muted">{t}</span>{node}</div>;
  let block: ReactNode;
  if (vb === "1") block = <div className="flex items-center gap-2 rounded-lg border border-line bg-panel p-1.5">{modes}{cols}{sketch}</div>;
  else if (vb === "2") block = <div className="flex items-end gap-4 rounded-lg border border-line bg-panel px-3 py-1.5">{cap("Вигляд", modes)}{cap("Колонки", cols)}{cap("Схеми", sketch)}</div>;
  else block = (
    <div className="inline-flex items-center overflow-hidden rounded-lg border-2 border-accent/50 bg-panel">
      <span className="px-3 text-sm text-muted">Вигляд</span>
      {[["full", <FullIcon key="f" className={ic} />, () => view.setAllFolded(false), "Повний"], ["medium", <MediumIcon key="m" className={ic} />, () => view.setAllMedium?.(true), "Середній"], ["tile", <TilesIcon key="t" className={ic} />, () => view.setAllFolded(true), "Плитки"]].map(([k, icon, on, t]) => (
        <button key={k as string} type="button" title={t as string} onClick={on as () => void} className={`${seg(mode === k)} h-10 border-l border-line`}>{icon as ReactNode}</button>
      ))}
      <span className="mx-1 h-6 w-px bg-line" />
      <button type="button" title={twoColumns ? "Одна колонка" : "Дві колонки"} onClick={() => onColumns?.(!twoColumns)} className={`${seg(twoColumns)} h-10`}><ColumnsIcon two className={ic} /></button>
      <button type="button" title="Схеми" onClick={() => view.setAllSketches(!view.allSketchesOpen)} className={`${seg(view.allSketchesOpen)} h-10 border-l border-line`}><SketchesIcon crossed={false} className={ic} /></button>
    </div>
  );
  return (
    <div className="sticky top-0 z-20 -mt-2 hidden bg-background pt-4 lg:block">
      <div className="flex min-h-[68px] flex-wrap items-center gap-2 rounded-lg py-2 border-2 border-accent/60 bg-bar px-3 shadow-xl shadow-black/40">{block}{children}</div>
    </div>
  );
}
