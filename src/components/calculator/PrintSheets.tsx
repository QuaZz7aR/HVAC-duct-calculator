"use client";

import { useEffect, useRef } from "react";
import { useI18n } from "@/components/i18n";
import { sheetsHtml } from "@/lib/export/sheet-html";
import type { ReportInput } from "./export-report";
import { printSheets } from "./export-spec";

/**
 * The print / PDF content (ADR 0145): the Excel sheets as tables, filled just before the browser prints (`beforeprint`, also
 * on Ctrl+P), so the PDF has the same layout as the .xlsx. Hidden on screen; the page itself is hidden in print.
 */
export function PrintSheets(props: Omit<ReportInput, "date">) {
  const { dict } = useI18n();
  const box = useRef<HTMLDivElement>(null);
  const latest = useRef({ props, dict });
  useEffect(() => {
    latest.current = { props, dict };
  });
  useEffect(() => {
    const fill = () => {
      const { props: p, dict: d } = latest.current;
      if (box.current) box.current.innerHTML = p.rows.length || p.equipment?.length ? sheetsHtml(printSheets({ ...p, date: new Date() }, d), d.locale) : `<p>${d.emptyList.title}</p>`;
    };
    window.addEventListener("beforeprint", fill);
    return () => window.removeEventListener("beforeprint", fill);
  }, []);
  return <div ref={box} className="print-only print-sheets" />;
}

/** Print the sheets: fill them first, as a browser without `beforeprint` would print an empty page. */
export function printPdf() {
  window.dispatchEvent(new Event("beforeprint"));
  window.print();
}
