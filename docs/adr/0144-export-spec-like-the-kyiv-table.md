# 0144. Excel export: the specification laid out like the Kyiv apartment spec

Status: Accepted
Date: 2026-12-06
Source: Nikita, 2026-12-06: «давай сделаем экспорт таблицы excel как в спецификации квартиры в киеве» (the acquaintances' `Спецификация_воздуховодов_Квартира_Киев_29_11_2021.xlsx`); variant A of two mockups.

## Context
The export of ADR 0102 is our own layout: one flat list with the actual area and the consumption side by side. The Kyiv spec, the table such orders really go to a shop with, is grouped by system (ПВ1, В1, К1…), one line per item: №, name «КВ Д150», length, quantity, area of one piece, sum = quantity x area as an Excel formula, price, cost, a note; each system ends with «Итого прямиков/фасонины» (straights and fittings apart), then a total over all systems and a line on the metal thickness. Thin borders, centred wrapped headers, grey system rows.

## Decision
- The first sheet «Специфікація» follows the Kyiv layout (`calculator/export-spec.ts` `specSheet`): a title row with the date, the header (frozen), then the rows grouped by system. The system is the one in the position «ПВ1-3» (`systemOf`), systems in the order they first appear; with no system at all there are no system rows and no sums per system, rows without one in a mixed list go under «Без системи».
- Columns: № (the position), name (`specName`: designation, elbow angle, main / small-end / branch sizes, «Ø150», «400×200/Ø200», an offset's «H 120»), length mm (the fitting's, a reducer left empty shows the default the core uses), quantity, thickness (our addition: thickness differs per row with the ДБН table and the steel type), area of one piece = the metal consumption (what the order, the metal list and the price use, ADR 0042), sum m² as the formula `D*F`, insulation m² when any row is insulated, price per m² and cost `G*H` when a metal price is typed, a note (warnings, shop pieces, the medium card's chips: insulation, steel, allowances, taps…).
- A sum per system «Разом ПВ1» (SUM formulas) with the split «прямі … · фасонні …» in the note column (a formula too, `FIXED`, so it follows Excel edits), the total over all systems, then «Запас на замовлення N %» (the margin the calculation used, a bad field keeps the default) and «Разом до замовлення», so the bottom line equals the page's area to order and metal cost.
- The length column is filled for kinds whose length is a run of duct (straights, valves, reducers, offsets, boxes), not for a tap's stub, a cap or a hood's height, as in the Kyiv file. Equipment (ADR 0126) is its own group with its insulation only. A row with an error is listed as not counted.
- The former first sheet stays as «Детально» (the actual area next to the consumption, pieces, «Разом»), then «Метал» and «Утеплювач» as before (`exportSheets`).
- The writer (`export/xlsx-writer.ts`) gains cell styles (bold, italic, alignment, wrap, thin / medium borders, a grey fill, built per workbook), formulas written with their computed value, merged cells, row heights, a frozen header and an A4 landscape print fit to the page width; `fullCalcOnLoad` makes Excel recompute on open. Plain cells keep style 0 and bold 1.

## Consequences
- The file opens in the shape the shop and the engineer know; a changed quantity in Excel recomputes the sums.
- The «Вентиляція / Кондиціонування» category rows of the Kyiv file are not reproduced: the calculator has no such grouping. Its «запас, м» column (extra length of straights) is not modelled.
- Price per row is the price per m² of its thickness and steel; the margin is added once at the bottom, as in the metal list.
