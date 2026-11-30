# 0128. Medium view of a fitting card

- Status: Accepted
- Date: 2026-11-30
- Source: the engineer's suggestion, relayed by the owner; mock-ups A / B / C, the owner chose B (2026-11-30)

## Context
A card folds into a small tile (number, kind, values as text) or stays open with every input. The engineer wanted a view in between: a tile about as tall as the sketch thumbnail, in which the main inputs can still be edited.

## Decision
- A third card view, «Середній вигляд» / «Medium view» (`CardMode` = `full` / `medium` / `tile` in `useCardView`, `MediumCard.tsx`).
- The medium tile has a larger sketch thumbnail (opens the full card), the name, the size inputs of the sketch (d₁, a₁, b₁, d₂, a₂, b₂, L, R, α, H; `mediumFields`) and the quantity, labelled by the sketch letters with the full field name as the title. Allowance, max piece, ends, rim, insulation, steel and the other options stay in the full card. An empty optional reducer length shows a grey placeholder, 300.
- Buttons in two rows, as on the open card: open, ↑, ↓ on top; fold to a small tile, clone, remove below. On a phone they are one row under the inputs.
- Switching: a button on the open card (after the fold button) folds it to the medium view; «Усі середнім виглядом» / «Повний вигляд усіх» in the sticky view bar switches every card. Section fold buttons and «Згорнути всі деталі» still fold to small tiles.
- Medium tiles are one per row; with «Деталі у дві колонки» two per row (from `lg`).
- The view is not saved with the project, like the other view toggles.

## Consequences
A list can be edited without opening the cards; the small tile stays for a dense overview. A section with a mix of medium and small tiles shows the medium ones first, then the small tile grid.
