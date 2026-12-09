import { insulationThicknesses } from "@/lib/form/calculate";
import { steelTypes, toSteel } from "@/lib/form/steel";
import { defaultConfig } from "@/lib/calc/config";
import { ChevronIcon, CloneIcon, TrashIcon } from "./ViewIcons";
import { autoKey, isAuto } from "@/lib/form/auto-defaults";
import { fieldColumns, isLongLabel } from "@/lib/form/layout";
import { defaultAllowanceCount, hasAllowance, isSelectField, isTap, selectFields, kindFields, noInsulation, saddleKinds, type FieldKey, type FittingKind, type FormRow } from "@/lib/form/fields";
import type { RowOutcome } from "@/lib/form/calculate";
import { useI18n } from "@/components/i18n";
import { kindTitle } from "./format";
import { FittingSketch, hasRim, sketchOptions } from "./FittingSketch";
import { isoLegend } from "./sketch-spec";
import { ErrorList, WarningList } from "./ErrorList";
import { KindMenu } from "./KindMenu";
import { buttonClass, cardClass, dangerButtonClass, foldButtonClass, labelClass, selectClass } from "./styles";
import { Info } from "./Info";
import { TextField } from "./TextField";
import { subs } from "./subscripts";
import { MediumCard } from "./MediumCard";
import { BoxTaps } from "./BoxTaps";

interface Props {
  row: FormRow;
  index: number;
  /** the label shown before the kind: the user's position or the list number */
  position: string;
  first: boolean;
  last: boolean;
  onMove: (step: number) => void;
  onDragStart: () => void;
  /** the drag ended, dropped or cancelled */
  onDragEnd: () => void;
  onDragOverHere: () => void;
  /** a touch or pen pressed the handle: the list drives the drag with pointer events */
  onTouchDrag: (e: React.PointerEvent) => void;
  /** this card is being dragged: shown as the drop place */
  dragging?: boolean;
  justAdded: boolean;
  /** two-column mode: the open card spans half the grid (2 of 4 columns) on xl screens */
  half?: boolean;
  showSketch: boolean;
  collapsed: boolean;
  /** folded to the medium view, not the small tile (ADR 0128) */
  medium?: boolean;
  /** the card was opened from a folded view: one button folds it back */
  canFold?: boolean;
  onMedium?: () => void;
  onTile?: () => void;
  onToggleSketch: () => void;
  onToggleCollapsed: () => void;
  outcome: RowOutcome | undefined;
  onKindChange: (kind: FittingKind) => void;
  onValueChange: (key: FieldKey, value: string) => void;
  onReset: (key: FieldKey) => void;
  onPatch: (patch: Partial<FormRow>) => void;
  onClone: () => void;
  onRemove: () => void;
}

/** One fitting: kind selector, the size fields that kind needs, quantity. */
/** Inputs the simple mode hides; their values stay and still count (ADR 0082). */
const advancedFields = new Set<string>(["allowance", "maxPiece"]);

export function FittingCard({ row, index, position, first, last, onMove, onDragStart, onDragEnd, onDragOverHere, onTouchDrag, dragging, justAdded, half, showSketch, collapsed, medium, canFold, onToggleSketch, onToggleCollapsed, outcome, onKindChange, onValueChange, onReset, onPatch, onClone, onRemove }: Props) {
  const { dict } = useI18n();
  // the card under the pointer becomes the drop place (the list takes the drop itself); only the handle starts a drag, so text in the inputs can still be selected
  const dropTarget = {
    onDragOver: onDragOverHere,
  };
  const handle = (
    <span
      draggable
      role="img"
      aria-label={dict.order.drag}
      title={dict.order.drag}
      className="shrink-0 cursor-grab touch-none select-none px-2 py-2 text-xl leading-none text-muted hover:text-foreground active:cursor-grabbing lg:px-1 lg:py-0 lg:text-lg"
      onPointerDown={(e) => {
        if (e.pointerType !== "mouse") onTouchDrag(e);
      }}
      onDragStart={(e) => {
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", String(row.id));
        const card = document.getElementById(`fitting-${row.id}`);
        if (card) e.dataTransfer.setDragImage(card, 20, 20);
        // after the browser has taken the drag image, so the image is the card as it looks now
        setTimeout(onDragStart, 0);
      }}
      onDragEnd={onDragEnd}
    >
      ⠿
    </span>
  );
  // open card: every button one size, so the two rows line up (icon buttons, ADR 0098)
  const cardBtn = "!h-9 !w-10 sm:!w-11 !p-0 inline-flex items-center justify-center";
  const moveButtons = (size: string) => (
    <>
      <button type="button" className={`${buttonClass} shrink-0 ${size} disabled:cursor-default disabled:opacity-40`} disabled={first} onClick={() => onMove(-1)} aria-label={dict.order.up} title={dict.order.up}>↑</button>
      <button type="button" className={`${buttonClass} shrink-0 ${size} disabled:cursor-default disabled:opacity-40`} disabled={last} onClick={() => onMove(1)} aria-label={dict.order.down} title={dict.order.down}>↓</button>
    </>
  );
  const fieldLabel = (f: (typeof kindFields)[FittingKind][number]) =>
    dict.fields[f.key];
  // the (авто) hint or the reset link sits after the label, so reserve room for the longer one on the suggested field
  // a hidden field with an error stays visible in the simple mode, so it can be fixed (ADR 0082)
  const hasIssue = (key: string) => !!outcome && !outcome.ok && outcome.issues.some((i) => i.path.includes(key));
  const labels = [dict.order.position, ...kindFields[row.kind].map((f) => fieldLabel(f) + (autoKey(row.kind) === f.key ? ` ${dict.autoValue.length > dict.resetAuto.length ? `(${dict.autoValue})` : dict.resetAuto}` : "")), ...(hasAllowance(row.kind) ? [dict.allowanceCount.field] : []), ...(saddleKinds.has(row.kind) ? [isTap(row.kind) ? dict.saddle.tapField : dict.saddle.teeField] : []), dict.quantity, dict.insulation.field, dict.steel.field, ...(row.insulation || row.cladding === "1" ? [dict.insulation.cladding.field] : [])];
  if (collapsed && medium)
    return <MediumCard row={row} position={position} first={first} last={last} outcome={outcome} handle={handle} justAdded={justAdded} dragging={dragging} dropTarget={dropTarget} onExpand={onToggleCollapsed} onMove={onMove} onClone={onClone} onRemove={onRemove} onValueChange={onValueChange} onQuantity={(quantity) => onPatch({ quantity })} />;
  if (collapsed) {
    // one compact tile: number, kind and the typed values; the whole tile expands the card
    const summary = [...kindFields[row.kind].map((f) => row.values[f.key] ?? ""), row.quantity].map((v) => v || "–").join(" · ");
    return (
      <div id={`fitting-${row.id}`} {...dropTarget} className={`${cardClass} flex scroll-mt-16 lg:scroll-mt-24 items-center gap-2 !p-2 ${justAdded ? "flash-card" : ""} ${dragging ? "!border-2 !border-dashed !border-accent bg-accent-soft opacity-60 pointer-events-none" : ""}`}>
        {handle}
        <button type="button" className="min-w-0 flex-1 text-left" onClick={onToggleCollapsed} aria-expanded={false} title={`${dict.expandCard}: ${kindTitle(row.kind, dict)}`}>
          <span className="block text-sm font-medium leading-tight">{outcome && !outcome.ok && <span className="mr-1 text-red-600 dark:text-red-400" aria-label={dict.cardHasErrors} title={dict.cardHasErrors}>⚠</span>}{position}. {kindTitle(row.kind, dict)}</span>
          <span className="block truncate font-mono text-xs text-muted">{summary}</span>
          {row.noSizes && <span className="block truncate text-xs text-amber-700 dark:text-amber-400" title={dict.import.noSizes}>⚠ {dict.import.noSizesShort}</span>}
          {row.joinedLines && <span className="block truncate text-xs text-amber-700 dark:text-amber-400" title={dict.import.joined(row.joinedLines)}>⚠ {dict.import.joinedShort(row.joinedLines)}</span>}
          {row.hoodByName && <span className="block truncate text-xs text-amber-700 dark:text-amber-400" title={dict.import.hoodByName}>⚠ {dict.import.hoodByNameShort}</span>}
          {row.sizeConflicts && row.sizeConflicts.length > 0 && (
            <span className="block truncate text-xs text-amber-700 dark:text-amber-400" title={row.sizeConflicts.map((c) => dict.import.conflict(dict.fields[c.field], c.name, c.column)).join("\n")}>
              ⚠ {dict.import.conflictShort(row.sizeConflicts.length)}
            </span>
          )}
        </button>
        {/* the four buttons stand in two rows, so the tile keeps room for the name (ADRs 0076, 0077) */}
        <div className="grid shrink-0 grid-cols-2 gap-1">
          {moveButtons("!px-2 !py-1")}
          <button type="button" className={`${buttonClass} shrink-0 !px-2 !py-1`} onClick={onClone} aria-label={dict.cloneItem} title={dict.cloneItem}>
            <CloneIcon />
          </button>
          <button type="button" className={`${dangerButtonClass} shrink-0 !px-2 !py-1`} onClick={onRemove} aria-label={dict.removeItem} title={dict.removeItem}>
            <TrashIcon />
          </button>
        </div>
      </div>
    );
  }
  const sketch = (
        <figure className="mt-4 flex flex-col rounded-md border border-line bg-background p-4">
          <button type="button" className="flex flex-col text-left" onClick={onToggleSketch} aria-expanded={true} title={dict.sketch.hide}>
            <strong className="text-[13px] font-semibold uppercase tracking-wide text-muted">{dict.sketch.isoTitle}</strong>
            <FittingSketch kind={row.kind} view="iso" options={sketchOptions(row)} />
          </button>
          <figcaption className="pt-2 text-sm leading-snug text-muted">
            {subs(isoLegend(row.kind, dict, hasRim(row)).join("; "))}. {dict.sketch.note}
          </figcaption>
        </figure>
  );
  return (
    <div id={`fitting-${row.id}`} {...dropTarget} className={`@container ${cardClass} col-span-full ${half ? "xl:col-span-2" : ""} scroll-mt-16 lg:scroll-mt-24 ${justAdded ? "flash-card" : ""} ${dragging ? "!border-2 !border-dashed !border-accent bg-accent-soft opacity-60 pointer-events-none" : ""}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <span className="flex self-center">{handle}</span>
        <button
          type="button"
          className={`h-14 w-20 shrink-0 sm:h-16 sm:w-24 rounded-md border bg-background p-1 hover:border-accent ${showSketch ? "border-accent" : "border-line"}`}
          onClick={onToggleSketch}
          aria-expanded={showSketch}
          aria-label={showSketch ? dict.sketch.hide : dict.sketch.show}
          title={showSketch ? dict.sketch.hide : dict.sketch.show}
        >
          <FittingSketch kind={row.kind} view="iso" thumb options={sketchOptions(row)} />
        </button>
        <h3 className="min-w-0 flex-1 self-center text-base font-medium leading-snug">
          <span className="text-muted">{position}.</span> {kindTitle(row.kind, dict)}
        </h3>
        {/* phone: one wrapping row under the title; from sm, two rows (fold and move on top, clone, kind and remove below, ADR 0080)
            unless the card is wide enough (container query) for one row beside the name, so the name is never squeezed (ADR 0109) */}
        <div className="flex max-w-full flex-wrap gap-1.5 sm:flex-col sm:flex-nowrap sm:items-end sm:gap-2 @4xl:flex-row">
          <div className="contents sm:flex sm:gap-2">
          {canFold && (
            <button type="button" className={`${foldButtonClass} ${cardBtn}`} onClick={onToggleCollapsed} aria-label={dict.collapseCard} title={dict.collapseCard}>
              <ChevronIcon />
            </button>
          )}
          {moveButtons(cardBtn)}
          </div>
          <div className="contents sm:flex sm:gap-2">
          <button type="button" className={`${buttonClass} ${cardBtn}`} onClick={onClone} aria-label={dict.cloneItem} title={dict.cloneItem}>
            <CloneIcon />
          </button>
          <KindMenu kind={row.kind} onChange={onKindChange} className={cardBtn} />
          <button type="button" className={`${dangerButtonClass} ${cardBtn}`} onClick={onRemove} aria-label={dict.removeItem} title={dict.removeItem}>
            <TrashIcon />
          </button>
          </div>
        </div>
      </div>
      {/* phone: the open sketch sits right under the thumbnail (ADR 0059); from sm up it stays below the inputs */}
      {showSketch && <div className="mb-4 sm:hidden [&>figure]:mt-0">{sketch}</div>}
      {row.preset && <p className="-mt-2 mb-3 text-xs text-muted">{dict.defaultsNote}</p>}
      <div
        className="grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-3 sm:[grid-template-columns:repeat(var(--cols),minmax(0,1fr))]"
        style={{ "--cols": fieldColumns(labels) } as React.CSSProperties}
      >
        <TextField
          label={dict.order.position}
          info={dict.order.positionInfo}
          inputMode="text"
          value={row.position ?? ""}
          placeholder={String(index + 1)}
          onChange={(position) => onPatch({ position })}
        />
        {kindFields[row.kind].map((f) => {
          const hint = autoKey(row.kind) === f.key ? (isAuto(row, f.key) && (row.values[f.key] ?? "") !== "" ? dict.autoValue : undefined) : undefined;
          const action = autoKey(row.kind) === f.key && !isAuto(row, f.key) ? { label: dict.resetAuto, onClick: () => onReset(f.key) } : undefined;
          const info = (dict.help.fields as Partial<Record<string, string>>)[f.key];
          if (isSelectField(f.key)) {
            const key = f.key;
            const options: readonly string[] = selectFields[key];
            // a value off the list (empty, or typed before ADR 0140) stays shown as it is, and the validation reports it
            const value = row.values[key] ?? "";
            const known = options.includes(value);
            return (
              <label key={key} className="flex flex-col justify-end">
                <span className={labelClass}>{fieldLabel(f)}{info && <Info text={info} />}</span>
                <select className={selectClass} value={value} onChange={(e) => onValueChange(key, e.target.value)}>
                  {!known && <option value={value} disabled className="bg-panel text-foreground">{value || "—"}</option>}
                  {options.map((o) => (
                    <option key={o} value={o} className="bg-panel text-foreground">{(dict.fieldOptions[key] as Record<string, string>)[o]}</option>
                  ))}
                </select>
              </label>
            );
          }
          return (
            <div key={f.key} className={advancedFields.has(f.key) && !hasIssue(f.key) ? "contents adv-only" : "contents"}>
            <TextField
              label={fieldLabel(f)}
              value={row.values[f.key] ?? ""}
              placeholder={f.optional ? dict.recommendedValue(defaultConfig.reducerLengthMm) : undefined}
              onChange={(v) => onValueChange(f.key, v)}
              hint={hint}
              action={action}
              info={info}
              wide={isLongLabel(`${fieldLabel(f)} ${hint ? `(${hint})` : ""} ${action?.label ?? ""}`.trim())}
            />
            </div>
          );
        })}
        {hasAllowance(row.kind) && (
          <label className={`${hasIssue("allowanceCount") ? "" : "adv-only "}flex flex-col justify-end`}>
            <span className={labelClass}>{dict.allowanceCount.field}<Info text={dict.help.fields.allowanceCount} /></span>
            <select className={selectClass} value={row.allowanceCount || defaultAllowanceCount(row.kind)} onChange={(e) => onPatch({ allowanceCount: e.target.value })}>
              {(["2", "1", "0"] as const).map((n) => (
                <option key={n} value={n} className="bg-panel text-foreground">{dict.allowanceCount.options[n]}</option>
              ))}
            </select>
          </label>
        )}
        {saddleKinds.has(row.kind) && isTap(row.kind) && (
          <div className={hasIssue("mainDiameter") ? "contents" : "contents adv-only"}>
            <TextField label={dict.saddle.tapField} info={dict.saddle.tapInfo} inputMode="numeric" value={row.saddle ?? ""} placeholder={dict.saddle.tapPlaceholder} onChange={(saddle) => onPatch({ saddle })} />
          </div>
        )}
        {saddleKinds.has(row.kind) && !isTap(row.kind) && (
          <label className={`${hasIssue("saddle") ? "" : "adv-only "}flex flex-col justify-end`}>
            <span className={labelClass}>{dict.saddle.teeField}<Info text={dict.saddle.teeInfo} /></span>
            <select className={selectClass} value={row.saddle === "1" ? "1" : ""} onChange={(e) => onPatch({ saddle: e.target.value })}>
              <option value="" className="bg-panel text-foreground">{dict.saddle.off}</option>
              <option value="1" className="bg-panel text-foreground">{dict.saddle.on}</option>
            </select>
          </label>
        )}
        <TextField label={dict.quantity} info={dict.help.fields.quantity} inputMode="numeric" value={row.quantity} onChange={(quantity) => onPatch({ quantity })} />
        {!noInsulation.has(row.kind) && (
        <div className={hasIssue("insulation") ? "contents" : "adv-only contents"}>
          <TextField label={dict.insulation.field} info={dict.help.fields.insulation} value={insulationText(row.insulation)} options={insulationThicknesses} placeholder={dict.insulation.none} onChange={(insulation) => onPatch({ insulation })} />
        </div>
        )}
        <label className="adv-only flex flex-col justify-end">
          <span className={labelClass}>{dict.steel.field}<Info text={dict.steel.info} /></span>
          <select className={selectClass} value={toSteel(row.steel)} onChange={(e) => onPatch({ steel: e.target.value })}>
            {steelTypes.map((t) => (
              <option key={t} value={t} className="bg-panel text-foreground">{dict.steel.types[t]}</option>
            ))}
          </select>
        </label>
        {!noInsulation.has(row.kind) && (row.insulation || row.cladding === "1") && (
          <label className={`${hasIssue("cladding") ? "" : "adv-only "}col-span-2 flex flex-col justify-end sm:col-span-1`}>
            <span className={labelClass}>{dict.insulation.cladding.field}<Info text={dict.insulation.cladding.info} /></span>
            <select className={selectClass} value={row.cladding === "1" ? "1" : ""} onChange={(e) => onPatch({ cladding: e.target.value })}>
              <option value="" className="bg-panel text-foreground">{dict.insulation.cladding.off}</option>
              <option value="1" className="bg-panel text-foreground">{dict.insulation.cladding.on}</option>
            </select>
          </label>
        )}
      </div>
      {row.kind === "rectBox" && <BoxTaps taps={row.boxTaps ?? []} onChange={(boxTaps) => onPatch({ boxTaps })} />}
      {showSketch && <div className="hidden sm:block">{sketch}</div>}
      {outcome && !outcome.ok && <ErrorList issues={outcome.issues} />}
      {outcome?.ok && <WarningList warnings={outcome.result.warnings} />}
      {row.noSizes && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">⚠ {dict.import.noSizes}</p>}
      {row.joinedLines && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">⚠ {dict.import.joined(row.joinedLines)}</p>}
      {row.hoodByName && <p className="mt-2 text-sm text-amber-700 dark:text-amber-400">⚠ {dict.import.hoodByName}</p>}
      {row.sizeConflicts && (
        <ul aria-label={dict.warnings.title} className="mt-2 space-y-0.5 text-sm text-amber-700 dark:text-amber-400">
          {row.sizeConflicts.map((c) => <li key={c.field}>⚠ {dict.import.conflict(dict.fields[c.field], c.name, c.column)}</li>)}
        </ul>
      )}
    </div>
  );
}

/** A legacy material code shows as its thickness; typing replaces it (ADR 0121). */
function insulationText(value: string | undefined) {
  const legacy = defaultConfig.insulation.materials.find((m) => m.code === value);
  return legacy ? String(legacy.thicknessMm) : (value ?? "");
}
