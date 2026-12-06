# 0145. Print / PDF shows the same sheets as the Excel file

Status: Accepted
Date: 2026-12-06
Source: Nikita, 2026-12-06, from the engineer: the PDF should look like the Excel export, just as a PDF.

## Context
Since ADR 0102 «Друк / PDF» printed the page itself with print styles: the results table, «Разом» and the lists. After ADR 0144 the Excel file has a different, Kyiv-style layout, so the PDF and the .xlsx no longer matched.

## Decision
- The print renders the export sheets as HTML tables (`export/sheet-html.ts` `sheetHtml` / `sheetsHtml`, plain TS): the same cells, numbers in the page's locale with the same decimals, formulas as their computed values, thin / medium borders, the grey fill, bold / italic, alignment, horizontal merges as `colspan`, the column widths in proportion, the frozen rows as a header repeated on every page. A note without a border runs over the empty cells to its right, as text does in Excel.
- Sheets: «Специфікація», «Метал», «Утеплювач» (when present), each from a new page; «Детально» is left out, it repeats the spec in detail (`printSheets` in `calculator/export-spec.ts`, which also drops the note that points to it).
- `calculator/PrintSheets.tsx` fills a hidden `.print-only` box on `beforeprint` (so Ctrl+P prints the same), and the buttons call `printPdf()`, which fills it first and then `window.print()`. In print the whole page is hidden (`print-hide` on the page wrapper); `@page` is landscape with 10 mm margins, the paper size stays the user's choice in the dialog (`globals.css`). An empty project prints «Проєкт порожній».
- Still `window.print()` and the browser's «Save as PDF», no PDF library.

## Consequences
- The PDF and the .xlsx show one layout; a change to the sheets changes both.
- The page's own print styles (`print-full`, `print-block`) no longer matter for the print; they stay harmless.
- Partly supersedes ADR 0102 (its print part).
