# Import (`src/lib/import/`)

Code map of this folder (moved from the root `CLAUDE.md`, ADR 0146). Paths are relative to `src/lib/`. Own readers, no dependency.
Keep it current: a new or moved module updates this file in the same PR.

- `import/` - spec table import (ADR 0061), plain TS: `xlsx.ts` (`readXlsx`: first sheet of an .xlsx via a hand-read ZIP directory and `DecompressionStream`, `readCsv`, `ImportError` codes), `recognize.ts` (`recognizeKind(code, name, sizes)`: Excel codes, site designations, uk / ru family words, «зонт» without a code = hood ЗнП / ЗнК by the sizes, `hoodByName` marks it (ADR 0149); `parseName`: sizes Д150 / 400х200, angle, l150мм), `pdf.ts` (`readPdf`: text PDF -> the same `Table`, `readPdfPieces`, `layoutTable` (`cellPieces`: clip boxes as cells, ADR 0099; `joinWrapped`: wrapped lines between row borders, ADR 0100), `parseCMap`, ADR 0096), `mapping.ts` (`guessMapping`, `importRows` -> `ImportRow` ok / unknown / skip, `withKind` for a manual choice, `toFormRows`). UI: `src/components/calculator/ImportDialog.tsx` (`ImportButton`), `useCalculator.importRows(rows, replace)`.
