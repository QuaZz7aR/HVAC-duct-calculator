# 0143. Order margin: 10 % by default

- Status: Accepted
- Date: 2026-12-05
- Source: the owner (2026-12-05): «дефолт для запаса на замовлення нужно поставить 10% вместо 20»

## Context
ADR 0024 set the order margin `config.order.marginPercent` to 20 % by default, taken from the 1.2 multiplier in the engineer's «Специфікація» (the engineer was unsure what it was).

## Decision
- The default order margin is 10 %. The field stays editable (0 % and up), and the computed area still never includes it.
- Nothing else in ADR 0024 changes (sheet size, sheet count rule).

## Consequences
- A new project and «Видалити всі» start at 10 %. A project saved in the browser keeps the margin it was saved with (a stored «20» may be the user's own choice), so an existing project shows 20 % until the field is changed.
- Existing tests asserted the 20 % default (`settings.test.ts`, `sheet-count.test.ts`) or relied on it (`price.test.ts`, one `settings.test.ts` case); `order-margin-10-tests.patch`, applied by the owner, moves the default checks to 10 and pins those cases to 20 %, so their expected numbers stay.
- README (both languages) says 10 %.
