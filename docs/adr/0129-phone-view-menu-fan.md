# 0129. Phone view buttons under one fan button

- Status: Accepted
- Date: 2026-11-30
- Source: the owner (2026-11-30): hide the phone's view buttons under one button above "+", opening as a fan; mock-ups arc / column / row, arc recommended (the owner reviews in the PR)

## Context
On the phone the round-button column held the sketches toggle, fold-all and the medium view toggle next to "+" (ADRs 0106, 0128). Three buttons took a lot of the right edge and covered the inputs.

## Decision
One round view button (a card-over-tiles icon, label «Вигляд») stands above "+". A tap fans out four buttons along a quarter arc, like the "+" fan: full view, medium view, tiles (the current one ringed and `aria-pressed`) and the sketches toggle. A choice closes the fan; a tap outside or «×» closes it too; "+" and the view fan are never open together, and «?» / «Нагору» hide while either is open. The buttons stay in the page while closed (hidden, `inert`) so they glide out of the view button. Columns are not in the fan: the two-column layout is desktop only (ADR 0047). `?viewfan=column|row` shows the other two mock-ups (straight up, straight left) for comparison.

Also on desktop (owner, 2026-12-01): the sticky view bar's top padding is 16 px (`pt-4`, was 12), so when stuck its box is level with the side rail (`top-4`).

## Consequences
The phone column is two buttons below «?» instead of four. The desktop `ViewBar` is unchanged.
