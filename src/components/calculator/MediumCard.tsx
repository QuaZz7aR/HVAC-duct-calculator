import { kindFields, type FieldKey, type FormRow } from "@/lib/form/fields";
import type { RowOutcome } from "@/lib/form/calculate";
import { defaultConfig } from "@/lib/calc/config";
import { useI18n } from "@/components/i18n";
import type { Dictionary } from "@/lib/i18n/uk";
import { kindTitle } from "./format";
import { FittingSketch } from "./FittingSketch";
import { CloneIcon, TrashIcon } from "./ViewIcons";
import { buttonClass, cardClass, dangerButtonClass } from "./styles";
import { subs } from "./subscripts";
import { cardSummary } from "@/lib/form/summary";
import { summaryText } from "./summaryText";

/** The size fields a medium tile shows, by the letter of the sketch; the rest (allowance, max piece, ends...) stay in the full card. */
const symbolOf: Partial<Record<FieldKey, keyof Dictionary["symbols"]>> = {
  diameter: "diameter", smallDiameter: "smallDiameter", width: "width", height: "height", smallWidth: "smallWidth", smallHeight: "smallHeight",
  length: "length", centerRadius: "radius", innerRadius: "radius", angle: "angle", branchDiameter: "smallDiameter", branchWidth: "smallWidth", branchHeight: "smallHeight", offset: "offset",
};

/** The fields of a kind shown on a medium tile, in the card's order. */
export function mediumFields(kind: FormRow["kind"]) {
  return kindFields[kind].filter((f) => symbolOf[f.key]);
}

interface Props {
  row: FormRow;
  position: string;
  first: boolean;
  last: boolean;
  outcome: RowOutcome | undefined;
  handle: React.ReactNode;
  justAdded: boolean;
  dragging?: boolean;
  dropTarget: { onDragOver: () => void };
  /** opens the full card */
  onExpand: () => void;
  onMove: (step: number) => void;
  onClone: () => void;
  onRemove: () => void;
  onValueChange: (key: FieldKey, value: string) => void;
  onQuantity: (value: string) => void;
}

/**
 * Medium view of a card (ADR 0128): a larger sketch, the name, the main size inputs and the quantity, editable in place;
 * buttons in two rows as on the open card. The full name of each input is its title.
 */
export function MediumCard({ row, position, first, last, outcome, handle, justAdded, dragging, dropTarget, onExpand, onMove, onClone, onRemove, onValueChange, onQuantity }: Props) {
  const { dict } = useI18n();
  const btn = "!h-8 !w-9 !p-0 inline-flex items-center justify-center";
  const input = (key: string, label: string, title: string, value: string, onChange: (v: string) => void, placeholder?: string) => (
    <label key={key} className="flex w-[4.5rem] flex-col sm:w-auto sm:min-w-[3.5rem] sm:max-w-[4.5rem] sm:flex-1" title={title}>
      <span className="mb-1 text-xs leading-4 text-muted">{subs(label)}</span>
      <input className="h-8 w-full rounded-md border border-line bg-background px-2 font-mono text-sm" inputMode="decimal" aria-label={title} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
  const thumb = (size: string) => (
    <button type="button" onClick={onExpand} className={`${size} shrink-0 rounded-md border border-line bg-background p-1 hover:border-accent`} aria-label={dict.expandCard} title={dict.expandCard}>
      <FittingSketch kind={row.kind} view="iso" thumb />
    </button>
  );
  const disabled = "disabled:cursor-default disabled:opacity-40";
  // two rows as on the open card (ADR 0080): move on top, clone and remove below; the view changes for all cards in the view bar
  const buttons = (
    <div className="grid shrink-0 grid-cols-4 gap-1 sm:grid-cols-2">
      <button type="button" className={`${buttonClass} ${btn} ${disabled}`} disabled={first} onClick={() => onMove(-1)} aria-label={dict.order.up} title={dict.order.up}>↑</button>
      <button type="button" className={`${buttonClass} ${btn} ${disabled}`} disabled={last} onClick={() => onMove(1)} aria-label={dict.order.down} title={dict.order.down}>↓</button>
      <button type="button" className={`${buttonClass} ${btn}`} onClick={onClone} aria-label={dict.cloneItem} title={dict.cloneItem}><CloneIcon /></button>
      <button type="button" className={`${dangerButtonClass} ${btn}`} onClick={onRemove} aria-label={dict.removeItem} title={dict.removeItem}><TrashIcon /></button>
    </div>
  );
  // one line of the settings that differ from the defaults (ADR 0131); a click opens the full card
  const items = cardSummary(row).map((i) => summaryText(i, dict));
  const variant = typeof window === "undefined" ? "a" : new URLSearchParams(window.location.search).get("summary") ?? "a";
  const summary = items.length === 0 ? null : variant === "b" ? (
    <button type="button" onClick={onExpand} title={dict.medium.summary.title} className="flex flex-wrap gap-1 text-left">
      {items.map((t) => <span key={t} className="rounded-full border border-line bg-background px-2 py-0.5 text-xs leading-4 text-muted hover:border-accent hover:text-accent">{t}</span>)}
    </button>
  ) : variant === "c" ? (
    <button type="button" onClick={onExpand} title={dict.medium.summary.title} className="flex min-w-0 items-center gap-1.5 text-left text-xs leading-4 text-accent hover:underline">
      <span aria-hidden className="text-sm leading-none">⚙</span><span className="truncate">{items.join(", ")}</span>
    </button>
  ) : (
    <button type="button" onClick={onExpand} title={dict.medium.summary.title} className="min-w-0 truncate text-left text-xs leading-4 text-muted hover:text-accent">
      {items.join(" · ")}
    </button>
  );
  const warn = "block truncate text-xs text-amber-700 dark:text-amber-400";
  return (
    <div id={`fitting-${row.id}`} {...dropTarget} className={`${cardClass} col-span-full flex gap-3 !p-3 scroll-mt-16 lg:scroll-mt-24 ${justAdded ? "flash-card" : ""} ${dragging ? "!border-2 !border-dashed !border-accent bg-accent-soft opacity-60 pointer-events-none" : ""}`}>
      <div className="hidden items-center gap-1 sm:flex">{handle}{thumb("h-20 w-28")}</div>
      {/* from sm: the name on top and the inputs at the bottom span exactly the sketch's height */}
      <div className="flex min-w-0 flex-1 flex-col gap-2 sm:min-h-20 sm:justify-between sm:gap-1 sm:self-center">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-2 sm:hidden">{handle}{thumb("h-16 w-24")}</span>
          <span className="min-w-0 flex-1 cursor-pointer text-sm font-medium leading-tight hover:text-accent" onClick={onExpand} title={dict.expandCard}>
            {outcome && !outcome.ok && <span className="mr-1 text-red-600 dark:text-red-400" aria-label={dict.cardHasErrors} title={dict.cardHasErrors}>⚠</span>}
            <span className="text-muted">{position}.</span> {kindTitle(row.kind, dict)}
            {row.noSizes && <span className={warn} title={dict.import.noSizes}>⚠ {dict.import.noSizesShort}</span>}
            {row.joinedLines && <span className={warn} title={dict.import.joined(row.joinedLines)}>⚠ {dict.import.joinedShort(row.joinedLines)}</span>}
            {row.sizeConflicts && row.sizeConflicts.length > 0 && <span className={warn}>⚠ {dict.import.conflictShort(row.sizeConflicts.length)}</span>}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {mediumFields(row.kind).map((f) =>
            input(f.key, dict.symbols[symbolOf[f.key]!] + (f.key === "angle" ? "°" : ""), dict.fields[f.key], row.values[f.key] ?? "", (v) => onValueChange(f.key, v), f.optional ? String(defaultConfig.reducerLengthMm) : undefined),
          )}
          {input("quantity", dict.medium.quantity, dict.quantity, row.quantity, onQuantity)}
        </div>
        {summary}
        <div className="flex justify-end sm:hidden">{buttons}</div>
      </div>
      <div className="hidden self-center sm:block">{buttons}</div>
    </div>
  );
}
