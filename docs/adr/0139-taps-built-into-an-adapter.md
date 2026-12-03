# 0139. Taps built into an adapter / box (beta)

- Status: Accepted (beta, `TODO(confirm)`)
- Date: 2026-12-03
- Source: owner (2026-12-03): the engineer said an adapter needs its own choice and calculation of taps, when the user wants them; counted like Квр / Пвр with the ring (recommended on the decision card of 2026-12-03, the owner's answer pending); the engineer's template «Шаблон» row 21 «Адаптор» (box + one stub `2π·a·l`); the Kyiv spec (Лист1 rows 34, 69-70, 76-77: «2 врезки Д150», «1 врезка - 400х150h и 1 врезка 350х250h»)

## Context
Until now the taps of an adapter were separate rows Квр / Пвр (ADR 0026, 0113). The engineer's template counts the stub inside the adapter row, and real specs write the taps in the adapter's name. The engineer asked for the taps to be chosen and counted in the adapter itself.

## Decision
- `rectBox` takes `taps` (absent or empty = none): a list of `{ shape: 'round', diameter, length, count }` or `{ shape: 'rect', width, height, length, count }`, sizes in mm, a whole `count` from 1 (code `box.tapCount`).
- Each tap is counted as the standalone tap of its size (`calc/box-taps.ts` `boxTapPieces`, no second copy of the geometry): the stub `π d l` or `2(a + b) l` goes into the actual area, the 50 mm ring (`config.tap.ringWidthMm`, ADR 0043, 0044) into the actual area and the consumption. The hole in the box wall is not subtracted, as on a standalone tap. `TODO(confirm)`: the ring and the hole on an adapter.
- The taps take the thickness of the box (one row, one thickness); the box's thickness, centre line and warnings do not change.
- Insulation: each stub is insulated with the box (its size + 2t, length unchanged), the ring is not.
- Card: a «Врізки» list under the inputs, empty by default: shape (Кругла / Прямокутна), Ø or a × b, stub l (prefill 100 mm, the standalone tap's prefill), n, «×»; «+ Додати врізку». Both modes. The medium view's chips and the results' size line show «врізки: 2 × Ø150, 400×150». Saved with the project (`FormRow.boxTaps`).
- Import: in the name of an adapter or a box («короб», «адаптер»), «[N] врезк… [-] Д150 | 400х150h» fills the taps (stub 100 mm) and is no longer read as a size of the box; a standalone «Врезка Д150» is unchanged.

## Consequences
Kyiv pos. 57 (adapter 660 × 153, L 400, 2 × Ø150): 0.95 m² actual, 1.01 m² consumption, vs 0.80 in the engineer's file (the box alone was 0.85). His file seems not to add the taps, while his template adds one stub without a ring: the rule is asked again. Fixture `box-taps.fixtures.ts` (owner applies the patch). Existing boxes are unchanged (no taps). Standalone Квр / Пвр rows stay for taps in ducts.
