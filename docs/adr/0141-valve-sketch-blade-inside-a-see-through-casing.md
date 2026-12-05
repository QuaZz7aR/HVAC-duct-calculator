# 0141. Valve sketch: the blade inside a see-through casing

- Status: Accepted
- Date: 2026-12-05
- Source: the engineer via the owner (2026-12-05): draw the dampers more legibly, so that both valves are clearly visible; owner picked variant A of three (see-through casing / half-section / bold outline on an opaque casing) and asked that the blade look built into the isometric view, not pasted on top

## Context
ADR 0122 drew dampers and check valves as a straight with a dashed ring (rect: dashed rectangle) at mid-length and a short spindle on top. In the card and especially the thumbnail the blade was hard to see, and a damper looked the same as a check valve.

## Decision
- One sketch shape `valve` for the four kinds (КДК, ПДК, КЗК, ПЗК); the drawing tells the damper from the check valve by the kind.
- The casing is drawn shorter than a straight (schematic, the dimensions d₁ / a₁ × b₁ and L are unchanged) and see-through: its walls use the new tone `glass` (light fill at 60 %).
- Drawn back to front, so the blade sits inside: the casing's hidden edges, then the blade (tone `blade`, darker fill) and the parts inside, then the casing walls over them, then what stands outside.
- Damper: a blade on a vertical spindle at mid-length, turned 20° from the plane of the end section, so it sits close to the casing's isometric axes yet reads as turned (owner, 2026-12-05; at 40° it faced the viewer and looked unnatural, the engineer: «будто нужно их как-то повернуть по z-оси»). The spindle leaves the top wall to a T-bar lever along the blade (owner kept it of four handles: T-bar, lever with a ball, quadrant with a lever, handwheel).
- Check valve: a flap hinged near the top (a round flap hangs from a chord just under the top so the hinge stays inside the bore), swung 35° open with the air; a flow arrow along the axis leaves through the open end.
- New drawing items `rod` (thick dark bar: spindle, lever, hinge) and `flow` (line with an arrowhead). The legend adds one line on the blade or the flap (`damperBlade`, `checkFlap`, uk + en).

## Consequences
Only the sketch and its legend change; no calculation, field or saved data changes. The side rail glyph (`KindGlyph`) is unchanged.
