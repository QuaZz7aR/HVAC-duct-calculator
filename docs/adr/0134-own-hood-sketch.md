# 0134. Own isometric sketch for exhaust hoods

- Status: Accepted
- Date: 2026-12-01
- Source: the owner (2026-12-01): the hood sketch was only the reducer's

## Context
Since ADR 0125 the hoods ЗнП (`rectHood`) and ЗнК (`rectHoodRoundStub`) were drawn with the reducer sketch: lying horizontally, the wide end a closed face, no rim. The geometry (and the metal) is right, the picture is not a hood.

## Decision
A sketch shape `hood` (`sketch-spec.ts`, `hood()` in `iso-sketch.ts`), seen from above like every other sketch: the hood hangs wide end down, the open bottom a₁ × b₁ shows its far edges dashed through the walls, the stub a₂ × b₂ (ЗнП) or d₂ (ЗнК) stands on top. A chain of dimensions on the left, bottom to top: h, p, L, p (the allowance strip on both ends, as counted, ADR 0125). The rim «Борт знизу» (new letter `h`, `symbols.skirt`) is drawn and named in the legend only when the card's value is above 0 (`isoDrawing(kind, { rim })`, `FittingSketch` `rim`, `hasRim(row)`; the card thumbnail and the medium view follow it). An own side-panel glyph. A view from below (the open bottom seen from inside) was offered and not taken: it reads worse than the usual angle.

## Consequences
The calculation is unchanged. The side view and cross-section (unused by the card) still treat a hood as a reducer.
