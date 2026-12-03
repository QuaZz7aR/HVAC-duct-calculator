# 0137. A hood takes one allowance by default, at the stub

- Status: Accepted (beta)
- Date: 2026-12-03
- Source: full recheck 2026-12-03 (`reports/full-recheck-2026-12-03.md`); the owner: «делаем»

## Context
ADR 0125 gave hoods the allowance count 2 by default, like every fitting (decision of 2026-11-27). But a hood connects to a duct at its stub only; the wide bottom is open, and with «Борт знизу» it already has a rim. Two strips added a strip on the bottom (+12 % for 1000 x 800 / 300 x 200, p 50). With one allowance the strip was the mean perimeter `(W + H + w + h)·p`, not the stub.

## Decision
- Core (`hoodStrips` in `calc/sheet-area.ts`): count absent = 1 for `rectHood` and `rectHoodRoundStub`. 1 = the stub perimeter x p (2(w + h) or π d), 2 = plus the bottom perimeter 2(W + H) x p, 0 = none. The faces and the rim are unchanged; `developedLength` of a hood is the area-equivalent length of the whole sheet.
- Form: `defaultAllowanceCount(kind)` (`form/fields.ts`): '1' for hoods, '2' elsewhere; the card select shows it, the medium view chip appears only when the count differs from it (a hood with 2 shows «2 припуски»). Help text says what 1 and 2 mean on a hood.
- Fixtures `hoods.fixtures.ts`: the owner's patch sets `allowanceCount: 2` on the two cases that keep their values, corrects the one-allowance case (1.656507291 → 1.591507291) and adds a default case.

## Consequences
New hood cards and saved hoods without a chosen count drop the bottom strip. Every other kind keeps 2 allowances.
