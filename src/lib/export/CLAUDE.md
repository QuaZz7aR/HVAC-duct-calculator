# Export (`src/lib/export/`)

Code map of this folder (moved from the root `CLAUDE.md`, ADR 0146). Paths are relative to `src/lib/`. Own writers, no dependency.
Keep it current: a new or moved module updates this file in the same PR.

- `export/xlsx-writer.ts` - `writeXlsx(sheets)`: minimal .xlsx (inline strings, `XStyle` per cell: bold, italic, 0-3 decimals, alignment, wrap, thin / medium border, grey fill; formulas with their value, `merges`, `heights`, `freezeRows`, `landscape`; styles collected per workbook, plain = 0, bold = 1), `colName`, `zipStore` (stored ZIP + CRC-32), `workbookParts`; no dependency (ADRs 0102, 0144). The sheet content is built in `src/components/calculator/export-spec.ts` (`exportSheets`, `specSheet`, `specName`: the Kyiv-style spec, ADR 0144) and `export-report.ts` (`reportSheets`: the «Детально», metal and insulation sheets; uses the dictionary and `format.ts`); `ExportBar.tsx` = the buttons.
- `export/sheet-html.ts` - `sheetHtml`, `sheetsHtml`: the export sheets as HTML tables for the print / PDF, same look as the .xlsx (ADR 0145); `printSheets` in `calculator/export-spec.ts` picks the sheets, `calculator/PrintSheets.tsx` (`PrintSheets`, `printPdf`) prints them.
