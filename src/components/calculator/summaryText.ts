import type { SummaryItem } from "@/lib/form/summary";
import type { Dictionary } from "@/lib/i18n/uk";

/** One summary item -> its short text in the dictionary's language (ADR 0131). */
export function summaryText(item: SummaryItem, dict: Dictionary): string {
  const t = dict.medium.summary;
  switch (item.key) {
    case "insulation": return t.insulation(item.mm);
    case "cladding": return t.cladding;
    case "steel": return t.steel[item.steel];
    case "allowanceCount": return t.allowanceCount[item.count];
    case "saddle": return t.saddle(item.mainMm);
    case "taps": return dict.boxTaps.summary(item.label);
    default: return t[item.key](item.value);
  }
}
