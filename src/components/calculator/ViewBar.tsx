import type { ReactNode } from "react";
import { useI18n } from "@/components/i18n";
import { ColumnsIcon, FullIcon, MediumIcon, SketchesIcon, TilesIcon } from "./ViewIcons";
import type { CardView } from "./useCardView";


/**
 * Desktop: the view toggles in a sticky bar above the list (ADR 0088); the phone keeps its round buttons.
 * A framed tile as tall as the rail's «+ Додати деталь» block, level with it; the strip above it is painted
 * in the page colour, so the cards scroll away under it instead of showing through the gap.
 */
export function ViewBar({ view, twoColumns = false, onColumns, children }: { view: CardView; twoColumns?: boolean; onColumns?: (two: boolean) => void; children?: ReactNode }) {
  const { dict } = useI18n();
  const mode = view.viewMode ?? (view.allMedium ? "medium" : view.allFolded ? "tile" : "full");
  const ic = "h-4 w-6";
  const seg = (on: boolean, label: string, onClick: () => void, icon: ReactNode, extra = "") => (
    <button type="button" aria-label={label} title={label} aria-pressed={on} onClick={onClick} className={`inline-flex h-9 w-10 items-center justify-center ${extra} ${on ? "bg-accent text-white" : "text-accent hover:bg-accent-soft"}`}>{icon}</button>
  );
  const modeSeg = (
    <div className="inline-flex overflow-hidden rounded-md border border-line">
      {seg(mode === "full", dict.palette.expandCards, () => view.setAllFolded(false), <FullIcon className={ic} />)}
      {seg(mode === "medium", dict.medium.all, () => (view.setAllMedium ? view.setAllMedium(true) : view.setAllFolded(true)), <MediumIcon className={ic} />, "border-x border-line")}
      {seg(mode === "tile", dict.palette.collapseCards, () => view.setAllFolded(true), <TilesIcon className={ic} />)}
    </div>
  );
  const labelled = (text: string, node: ReactNode) => <span className="inline-flex items-center gap-2"><span className="text-sm text-muted">{text}</span>{node}</span>;
  // short dividers between the view groups; a full-height line like the rail's group borders before numbering and clear-all
  const divider = <span aria-hidden="true" className="h-6 w-px bg-line" />;
  const bigDivider = <span aria-hidden="true" className="-my-2 w-px self-stretch bg-line" />;
  // one thin bar: labelled icon groups split by dividers, then numbering and clear-all a little apart (ADR 0128)
  return (
    <div className="sticky top-0 z-20 -mt-2 hidden bg-background pt-3 pb-1 lg:block">
      <div role="group" aria-label={dict.palette.viewTitle} className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-bar px-3 py-2 shadow-md shadow-black/20">
        {labelled(dict.view.mode, modeSeg)}
        {onColumns && (
          <span className="hidden items-center gap-4 xl:inline-flex">
            {divider}
            {labelled(dict.view.columns, (
              <div className="inline-flex overflow-hidden rounded-md border border-line">
                {seg(!twoColumns, dict.palette.oneColumn, () => onColumns(false), <ColumnsIcon two={false} className={ic} />)}
                {seg(twoColumns, dict.palette.twoColumns, () => onColumns(true), <ColumnsIcon two className={ic} />, "border-l border-line")}
              </div>
            ))}
          </span>
        )}
        {divider}
        {labelled(dict.view.sketches, (
          <div className="inline-flex overflow-hidden rounded-md border border-line">
            {seg(view.allSketchesOpen, view.allSketchesOpen ? dict.hideAllSketches : dict.showAllSketches, () => view.setAllSketches(!view.allSketchesOpen), <SketchesIcon crossed={false} className={ic} />)}
          </div>
        ))}
        {children && <>{bigDivider}<span className="flex items-center gap-2">{children}</span></>}
      </div>
    </div>
  );
}
