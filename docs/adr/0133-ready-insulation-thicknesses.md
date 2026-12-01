# 0133. Ready insulation thicknesses in a dropdown

- Status: Accepted
- Date: 2026-12-01
- Source: the owner (2026-12-01)

## Context
Since ADR 0121 the «Зовнішній утеплювач» field is a typed thickness only; the ready thicknesses of the engineer's materials were no longer offered.

## Decision
The field keeps free typing and also offers the ready thicknesses 8, 10, 13, 30, 50 mm (`insulationThicknesses` in `form/calculate.ts`, from `config.insulation.materials`) as a native `<datalist>` (`TextField` `options`). Same on the fitting card and on equipment. No material names come back; the calculation is unchanged.

## Consequences
The browser draws the list (on a phone the system picker); when the field already holds a value, some browsers show only the matching options.
