# 0142. A reducer shorter than 150 mm is a warning, not an error

- Status: Accepted
- Date: 2026-12-05
- Source: the engineer via the owner (2026-12-05): the calculation of a part must not stop when its length is below 150 mm; a warning, yes, a ban, no ([log](../engineer-answers.md#answers-of-2026-12-05))

## Context
ADR 0005 made 150 mm the reducer floor and a typed length below it a validation error (`reducer.tooShort`, text in ADR 0119). Such a row was not counted at all: no metal, no insulation, no price. The reducer is the only kind with a length floor; every other length only has to be above zero.

## Decision
- The schema no longer checks the floor. A reducer length only has to be a number above zero (`size.nonPositive` otherwise), as every other length.
- `fittingWarnings` adds `reducer.short` (level `warning`, value = typed length, limit = `config.reducerMinLengthMm` = 150) for the three reducers (`roundReducer`, `rectReducer`, `rectToRoundReducer`). Text: «Перехід коротший за 150 мм (100 мм). Рекомендовано 300 мм.» / «The reducer is shorter than 150 mm (100 mm). 300 mm is recommended.»
- The row is counted as typed: the actual area, insulation and cladding use the typed length; the metal consumption still counts it at least 300 mm long (ADR 0042), so the order, sheets and price are unchanged from what a 150-299 mm reducer gave. Never clamped.
- The error code `reducer.tooShort` is removed.

## Consequences
- ADR 0005 is superseded in its floor part (default 300 and no silent clamp stand); ADR 0119's `reducer.tooShort` text is gone.
- Like every warning, the card shows it and its results row gets the amber ⚠ (ADR 0086).
- Three existing tests asserted the error; their update is a patch the owner applies (`short-reducer-tests.patch`). New tests: `form/__tests__/short-reducer.test.ts`.
