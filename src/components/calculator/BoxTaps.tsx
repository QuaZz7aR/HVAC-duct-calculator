import { newBoxTap, type BoxTapText } from "@/lib/form/box-taps";
import { useI18n } from "@/components/i18n";
import { buttonClass, labelClass, selectClass } from "./styles";
import { Info } from "./Info";
import { TextField } from "./TextField";

/** The taps built into an adapter / box (ADR 0139): a list of shape, size, stub length and count; empty = none. */
export function BoxTaps({ taps, onChange }: { taps: BoxTapText[]; onChange: (taps: BoxTapText[]) => void }) {
  const { dict } = useI18n();
  const t = dict.boxTaps;
  const set = (n: number, patch: Partial<BoxTapText>) => onChange(taps.map((x, k) => (k === n ? { ...x, ...patch } : x)));
  return (
    <fieldset className="mt-4 min-w-0">
      <legend className={labelClass}>{t.title}<Info text={t.info} /></legend>
      {taps.length === 0 && <p className="text-sm text-muted">{t.none}</p>}
      <ol className="space-y-2">
        {taps.map((tap, n) => (
          <li key={n} className="flex flex-wrap items-end gap-2">
            {/* phone: the shape and «×» on one line, the sizes under it; from sm one row with «×» last */}
            <label className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none">
              <span className="w-5 shrink-0 text-sm tabular-nums text-muted">{n + 1}.</span>
              <select className={`${selectClass} min-w-0 sm:w-40`} aria-label={`${t.tap} ${n + 1}`} value={tap.shape} onChange={(e) => set(n, { shape: e.target.value as BoxTapText["shape"], b: "" })}>
                <option value="round" className="bg-panel text-foreground">{t.round}</option>
                <option value="rect" className="bg-panel text-foreground">{t.rect}</option>
              </select>
            </label>
            <button type="button" className="h-10 w-10 shrink-0 rounded-md border border-line text-muted hover:bg-accent-soft sm:order-last" title={t.remove(n + 1)} aria-label={t.remove(n + 1)} onClick={() => onChange(taps.filter((_, k) => k !== n))}>×</button>
            <div className="grid basis-full grid-cols-4 gap-2 pl-7 sm:flex sm:basis-auto sm:pl-0 sm:[&>div]:w-20">
              <div><TextField label={tap.shape === "round" ? t.diameter : t.width} inputMode="numeric" value={tap.a} onChange={(a) => set(n, { a })} /></div>
              {tap.shape === "rect" && <div><TextField label={t.height} inputMode="numeric" value={tap.b} onChange={(b) => set(n, { b })} /></div>}
              <div><TextField label={t.length} inputMode="numeric" value={tap.length} onChange={(length) => set(n, { length })} /></div>
              <div><TextField label={t.count} inputMode="numeric" value={tap.count} onChange={(count) => set(n, { count })} /></div>
            </div>
          </li>
        ))}
      </ol>
      <button type="button" className={`${buttonClass} mt-2`} onClick={() => onChange([...taps, newBoxTap(taps.at(-1)?.shape)])}>+ {t.add}</button>
    </fieldset>
  );
}
