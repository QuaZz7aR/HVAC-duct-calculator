import { toSteel } from "@/lib/form/steel";
import type { FieldKey } from "@/lib/form/fields";
import type { FittingWarning } from "@/lib/calc/warnings";
import { issueMessage, warningMessage, type FormIssue } from "@/lib/form/messages";
import { useI18n } from "@/components/i18n";
import type { Dictionary } from "@/lib/i18n";
import { insulationName } from "./format";

function fieldLabel(issue: FormIssue, dict: Dictionary, fmt: (n: number, digits?: number) => string) {
  const key = String(issue.path[0]);
  if (key === "quantity") return dict.quantity;
  if (key === "seamPercent") return dict.settings.seamPercent;
  if (key === "marginPercent") return dict.settings.marginPercent;
  if (key === "metalPrice") {
    // the key is "0.5" or "stainless:0.5" (priceKey, ADR 0120)
    const [steel, t] = String(issue.path[1]).includes(":") ? String(issue.path[1]).split(":") : [undefined, String(issue.path[1])];
    const name = steel ? `${dict.steel.types[toSteel(steel)]} ` : "";
    return dict.price.metalLabel(name + fmt(Number(t), 2));
  }
  if (key === "taps") return `${dict.boxTaps.tap} ${Number(issue.path[1]) + 1}`;
  if (key === "claddingPrice") return dict.price.claddingLabel;
  if (key === "insulationPrice") {
    const code = String(issue.path[1]);
    return dict.price.insulationLabel(insulationName(code, dict));
  }
  return dict.fields[key as FieldKey] ?? key;
}

export function ErrorList({ issues }: { issues: FormIssue[] }) {
  const { dict, fmt } = useI18n();
  if (issues.length === 0) return null;
  return (
    <ul role="alert" className="mt-2 space-y-0.5 text-sm text-red-600 dark:text-red-400">
      {issues.map((i, n) => (
        <li key={n}>
          {fieldLabel(i, dict, fmt)}: {issueMessage(i, dict)}
        </li>
      ))}
    </ul>
  );
}

/** Non-blocking advice for a row that calculated fine; strong ones are marked in red. */
export function WarningList({ warnings }: { warnings: FittingWarning[] }) {
  const { dict } = useI18n();
  if (warnings.length === 0) return null;
  return (
    <ul aria-label={dict.warnings.title} className="mt-2 space-y-0.5 text-sm">
      {warnings.map((w) => (
        <li key={w.code} className={w.level === "strong" ? "text-red-600 dark:text-red-400" : "text-amber-700 dark:text-amber-400"}>
          ⚠ {warningMessage(w, dict)}
        </li>
      ))}
    </ul>
  );
}
