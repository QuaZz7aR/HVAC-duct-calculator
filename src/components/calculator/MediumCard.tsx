import { kindFields, type FieldKey, type FormRow } from "@/lib/form/fields";
import type { RowOutcome } from "@/lib/form/calculate";
import { useI18n } from "@/components/i18n";
import { kindTitle } from "./format";
import { FittingSketch } from "./FittingSketch";
import { ChevronIcon, TrashIcon } from "./ViewIcons";
import { buttonClass, cardClass, dangerButtonClass, foldButtonClass } from "./styles";
import { subs } from "./subscripts";

// MOCKUP: variant from ?mv=a|b|c
export const mockVariant = (): "a" | "b" | "c" | null => {
  if (typeof window === "undefined") return null;
  const v = new URLSearchParams(window.location.search).get("mv");
  return v === "a" || v === "b" || v === "c" ? v : null;
};
const symKey: Partial<Record<FieldKey, keyof ReturnType<typeof useI18n>["dict"]["symbols"]>> = {
  diameter: "diameter", smallDiameter: "smallDiameter", width: "width", height: "height", smallWidth: "smallWidth", smallHeight: "smallHeight",
  length: "length", centerRadius: "radius", innerRadius: "radius", angle: "angle", branchDiameter: "smallDiameter", branchWidth: "smallWidth", branchHeight: "smallHeight", offset: "offset",
};

export function MediumCard({ row, position, variant, outcome, onExpand, onMove, onRemove, onValueChange, onQuantity, handle }: {
  row: FormRow; position: string; variant: "a" | "b" | "c"; outcome: RowOutcome | undefined;
  onExpand: () => void; onMove: (s: number) => void; onRemove: () => void;
  onValueChange: (k: FieldKey, v: string) => void; onQuantity: (v: string) => void; handle: React.ReactNode;
}) {
  const { dict, fmt } = useI18n();
  const fields = kindFields[row.kind].filter((f) => symKey[f.key]);
  const btn = "!h-8 !w-9 !p-0 inline-flex items-center justify-center";
  const unit = (k: FieldKey) => (k === "angle" ? "°" : "");
  const input = (label: string, value: string, onChange: (v: string) => void, title: string, ph?: string) => (
    <label key={label + title} className="flex w-[4.6rem] flex-col" title={title}>
      <span className="text-xs text-muted">{subs(label)}</span>
      <input className="h-8 w-full rounded-md border border-line bg-background px-2 font-mono text-sm" inputMode="decimal" value={value} placeholder={ph} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
  const inputs = (
    <div className="flex flex-wrap gap-2">
      {fields.map((f) => input(dict.symbols[symKey[f.key]!] + unit(f.key), row.values[f.key] ?? "", (v) => onValueChange(f.key, v), dict.fields[f.key], f.optional ? "300" : undefined))}
      {input(`${dict.symbols.quantity}, шт`, row.quantity, onQuantity, dict.quantity)}
    </div>
  );
  const thumb = (cls: string) => (
    <button type="button" onClick={onExpand} className={`${cls} shrink-0 rounded-md border border-line bg-background p-1 hover:border-accent`} title={dict.expandCard}>
      <FittingSketch kind={row.kind} view="iso" thumb />
    </button>
  );
  const err = outcome && !outcome.ok;
  const title = (
    <span className="min-w-0 flex-1 text-sm font-medium leading-tight">
      {err && <span className="mr-1 text-red-600 dark:text-red-400">⚠</span>}
      <span className="text-muted">{position}.</span> {kindTitle(row.kind, dict)}
    </span>
  );
  const buttons = (
    <div className="flex shrink-0 gap-1">
      <button type="button" className={`${foldButtonClass} ${btn}`} onClick={onExpand} title={dict.expandCard} aria-label={dict.expandCard}><ChevronIcon down /></button>
      <button type="button" className={`${buttonClass} ${btn}`} onClick={() => onMove(-1)} title={dict.order.up}>↑</button>
      <button type="button" className={`${buttonClass} ${btn}`} onClick={() => onMove(1)} title={dict.order.down}>↓</button>
      <button type="button" className={`${dangerButtonClass} ${btn}`} onClick={onRemove} title={dict.removeItem}><TrashIcon /></button>
    </div>
  );
  const area = outcome?.ok ? (
    <p className="text-sm"><span className="text-muted">Метал: </span><span className="font-mono">{fmt(outcome.result.metalAreaTotal, 2)} м²</span>{outcome.result.insulation && <><span className="ml-3 text-muted">Утепл.: </span><span className="font-mono">{fmt(outcome.result.insulation.areaTotal, 2)} м²</span></>}</p>
  ) : err ? <p className="text-sm text-red-600 dark:text-red-400">⚠ {dict.cardHasErrors}</p> : null;
  if (variant === "a")
    return (
      <div id={`fitting-${row.id}`} className={`${cardClass} !p-3`}>
        <div className="flex items-center gap-2">{handle}{thumb("h-16 w-24")}{title}</div>
        <div className="mt-2">{inputs}</div>
        <div className="mt-2 flex justify-end">{buttons}</div>
      </div>
    );
  return (
    <div id={`fitting-${row.id}`} className={`${cardClass} flex gap-3 !p-3`}>
      <div className="hidden sm:block">{thumb("h-28 w-36")}</div>
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-center gap-2 sm:items-start">{handle}<span className="sm:hidden">{thumb("h-16 w-24")}</span>{title}<span className="hidden sm:flex">{buttons}</span></div>
        {inputs}
        <div className="flex flex-wrap items-center justify-between gap-2">{variant === "c" ? area : <span />}<span className="sm:hidden">{buttons}</span></div>
      </div>
    </div>
  );
}
