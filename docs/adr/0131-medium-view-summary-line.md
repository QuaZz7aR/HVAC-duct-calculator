# 0131. Summary line in the medium view

- Status: Accepted
- Date: 2026-12-01
- Source: the owner, after the analysis of the medium view (option 1 + point 2); mock-ups A / B / C, the owner chose B (2026-12-01)

## Context
The medium view (ADR 0128) shows only the sizes and the quantity. Settings that live only in the full card (insulation, steel, allowances, max piece, box ends, open face, hood rim, saddle, cladding) were invisible there, so a part with stainless steel or one allowance looked like any other. At 1280 px the inputs of ПП and ЗнП shrank so far that «300» in L showed as «30».

## Decision
- Under the inputs a medium card shows one line of chips, only for the settings that differ from the defaults (`cardSummary(row)` in `src/lib/form/summary.ts`, language-free items; texts `dict.medium.summary`, `summaryText`). Order: insulation, cladding, steel, allowance count, allowance, max piece, ends, open face, rim, saddle. Defaults = the kind's field prefills, galvanized steel, 2 allowances, no saddle, no insulation. Hoods never show insulation or cladding.
- The chips are one button: a click opens the full card, as the sketch does.
- The line is shown in both modes; in the simple mode it is the only place these hidden values are visible.
- Medium inputs are at least 56 px wide (`sm:min-w-[3.5rem]`) and wrap to a second row instead of shrinking; the card grows (`sm:min-h-20`).

## Consequences
A card with defaults looks as before. A new non-size setting needs an item in `SummaryItem` and a text in both dictionaries.
