# 0137. Equipment insulation differs from the engineer's template row 26

- Status: Accepted
- Date: 2026-12-03
- Source: the owner (2026-12-03): the engineer says his template may count roughly, keep our formula; full recheck 2026-12-03 (`reports/full-recheck-2026-12-03.md`); the engineer's template, sheet «Шаблон», row 26 «Обладнання (пву, нагрівач, тощо)»

## Context
ADR 0126 and the equipment fixture said the engineer's Excel has no equipment. It has: row 26 counts the insulation of a casing A x B, length L as
`(A+2t)·L·2 + (A+2t)·B·2 + (B+2t)·L·2`, and for the rubber / izolon materials adds the duct stubs `2π(a+2t)·l` (not for мф50). For 1000 x 500, L 1.1 m, мф50: **4.84 m²**; ours for the same casing: **5.40 m² (+11.6 %)**.

## Decision
Keep the formula of ADR 0126 (owner, 2026-12-03; no question to the engineer): all three sizes + 2t, minus the openings at their own size. The template is inconsistent: the length never gets 2t and in the middle term B is used without it, while the same template adds 2t to every duct size. The fixture comment is corrected by the owner's patch to name row 26.

## Consequences
- Equipment insulation stays about 10 % above the template for typical casings.
- The opening-size `TODO(confirm)` of ADR 0126 is closed: openings are subtracted at their own size.
