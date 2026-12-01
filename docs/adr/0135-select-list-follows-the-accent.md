# 0135. The open select list follows the accent

- Status: Accepted
- Date: 2026-12-01
- Source: the owner (2026-12-01): with the brick-red accent the open dropdown still highlighted in blue

## Context
The open list of a native `<select>` is drawn by the browser (Chrome on Windows highlights in blue); the site accent (ADR 0117) did not reach it. A custom dropdown would fix the colour but brings its own keyboard, focus, screen-reader and positioning bugs.

## Decision
CSS only: the customizable select (`appearance: base-select` on `.select-chevron` and its `::picker(select)`, in `globals.css`), inside `@supports (appearance: base-select)` and `@media (hover: hover) and (pointer: fine)`. The list is a panel with the line border; the option under the mouse or keyboard focus takes `--accent-soft`, the chosen one the accent colour, bold, with an accent checkmark (variant A; a solid accent fill, B, was shown and not taken). The browser still handles the keyboard, focus, accessibility, the position and the top layer. No component changes.

## Consequences
Chrome / Edge 135+ with a mouse show the accent list in both themes and both accents. Other browsers (Firefox, Safari) and touch screens (the iPhone picker) keep the system list. Saved projects and export are untouched.
