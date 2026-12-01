# 0130. The help guide covers every feature

- Status: Accepted
- Date: 2026-11-30
- Source: the owner (2026-11-30): re-record the help clips for the current interface and check that the guide describes and shows every feature

## Context
The «Як користуватися» guide had six steps (ADRs 0046, 0063, 0097) and a phone step (ADR 0106). It still said the page starts with an example of every kind (gone since ADR 0110), put the export «над таблицею» and described the phone's eye and fold buttons (replaced by the view fan, ADR 0129). The features of ADRs 0120-0128 (steel type, insulation by thickness, valves, cladding, hoods, equipment, the suggestions form, card views) were not mentioned, and the phone clips showed the pre-0108 header.

## Decision
- Eight steps (`helpClips` = add, sizes, view, settings, results, price, extras, import), plus the phone step on the round buttons. New: «Оберіть вигляд і порядок» (full / medium / tiles, sketches, columns, drag and arrows, sections, «Позиція», «№») and «Утеплення, сталь, обладнання (розширений режим)» (steel, insulation thickness, cladding, the equipment block). The first step lists every group of kinds, the beta ones included, and that a new project is empty; the results step names «Експорт Excel / PDF» under the list and in the phone «☰» menu; the outro names «Запропонувати ідею».
- All clips re-recorded (uk / en, desktop and phone, 34 files) by `scripts/record-help.cjs`, which now seeds four rows off camera for every step but «add» and «import» (a new project is empty), and has the steps `view` and `extras`.

## Consequences
The guide is longer (eight steps, nine on a phone). Clips still need a re-record when the UI changes visibly.
