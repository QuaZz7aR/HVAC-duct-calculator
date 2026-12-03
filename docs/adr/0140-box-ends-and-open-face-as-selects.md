# 0140. Box closed ends and open face as selects, drawn in the sketch

- Status: Accepted
- Date: 2026-12-03
- Source: owner (2026-12-03): «Відкрита грань під дифузор» is 0 or 1 anyway, make it a list or a switch; «тогда торцы тоже делаем выпадающим меню с выбором 0 1 2»

## Context
The ПА card had «Глухих торців (0, 1, 2)» and «Відкрита грань під дифузор (0, 1)» as typed numbers. The owner was not sure what a closed end is, and the sketch always showed a closed box with a partition that is no longer counted (ADR 0118).

## Decision
- Both are selects (`selectFields` in `form/fields.ts`): «Глухі торці» 2 (обидва) / 1 (один) / 0 (немає), «Відкрита грань під дифузор» Ні / Так. The stored text stays '0' / '1' / '2', so saved projects, the import and the core are unchanged; a value off the list (typed before) is shown as a disabled option and the validation still reports it.
- The «i» texts say what an end is: the a₁ × b₁ wall at each end of the box, a closed one adds a₁ × b₁.
- The sketch follows the choice (`IsoOptions.ends`, `openFace`, `sketchOptions(row)`): a closed end is a plate a little larger than the box (a closed far end shows its rim), an open end stays light, one closed end is the far one; the open face is the top a₁ × L wall, light. The dashed partition is gone. The legend says so.

## Consequences
Only the card and the sketch change; no calculation changes. The chip of the medium view reads «глухих торців 1».
