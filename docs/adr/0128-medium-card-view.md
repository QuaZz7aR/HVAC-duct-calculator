# 0128. Medium view of a fitting card

- Status: Accepted
- Date: 2026-11-30
- Source: the engineer's suggestion, relayed by the owner; mock-ups A / B / C, the owner chose B (2026-11-30)

## Context
A card folds into a small tile (number, kind, values as text) or stays open with every input. The engineer wanted a view in between: a tile about as tall as the sketch thumbnail, in which the main inputs can still be edited.

## Decision
- A third card view, «Середній вигляд» / «Medium view» (`CardMode` = `full` / `medium` / `tile` in `useCardView`, `MediumCard.tsx`).
- The medium tile has a larger sketch thumbnail (opens the full card), the name, the size inputs of the sketch (d₁, a₁, b₁, d₂, a₂, b₂, L, R, α, H; `mediumFields`) and the quantity, labelled by the sketch letters with the full field name as the title. Allowance, max piece, ends, rim, insulation, steel and the other options stay in the full card. An empty optional reducer length shows a grey placeholder, 300.
- Buttons in two rows, as on the open card: ↑, ↓ on top; clone, remove below. On a phone they are one row under the inputs.
- The view changes for every card at once, never per card (owner, 2026-11-30): the sticky view bar is one thin row (no inner frame, no accent border) of labelled icon groups split by dividers, «Вигляд» (full / medium / tiles, a segmented switch), «Колонки» (one / two, from `xl`) and «Схеми» (all sketches); names in `title` / `aria-label`; «Нумерація» and «Видалити всі» follow a little apart. The section fold button is gone. A click on a small tile, or on a medium tile's sketch or name, opens that card in full; the open card then has one fold button that returns it to the view it was opened from (owner, 2026-11-30). A card that was never folded has no fold button. On a phone a round medium-view button joins the sketch and fold buttons.
- Medium tiles are one per row; with «Деталі у дві колонки» two per row (from `lg`).
- The view is not saved with the project, like the other view toggles.

## Consequences
A list can be edited without opening the cards; the small tile stays for a dense overview. Since the view is global, a section never mixes views.
