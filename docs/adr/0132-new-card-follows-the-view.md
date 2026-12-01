# 0132. A new card follows the chosen view

- Status: Accepted
- Date: 2026-12-01
- Source: the owner's bug report (2026-12-01)

## Context
With all cards in the medium or the tile view (ADR 0128), a fitting added from the side panel (or imported) still came in as a full card. Its fold button had no view to return to, so the only way to fold it was to switch the view of all cards again.

## Decision
A card without a view of its own takes the view last chosen for all cards (`cardModeOf(modes, viewMode, id)` in `useCardView.ts`). New and imported cards therefore appear medium or as tiles when that view is on; a clone still takes its original's view (ADR 0056); a card opened on its own keeps the fold button back to the view it came from.

## Consequences
Before any view is chosen, the view is «full» and nothing changes. A new medium card is edited in place or opened by its sketch.
