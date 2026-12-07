---
name: new-fitting-kind
description: Checklist for adding a new fitting kind (or a new variant of one) end to end - type, fixture via owner patch, core, validation, form, sketch, uk + en dictionary, import words, export, help, docs. Use when a task adds a kind to the Fitting union.
---

# Add a new fitting kind

One kind per session; plan first and wait for approval (root `CLAUDE.md`, «Workflow»). Before you start, read the root `CLAUDE.md` domain rules, `src/lib/calc/CLAUDE.md` and the section «Fitting kinds and their calculation» in `docs/features.md`. Pick the closest existing kind as the model and follow it through the code: `grep -rl "<closestKind>" src scripts` lists every place a kind touches (the list below is the same, in order).

## 0. Questions before code
- Where do the formula and its coefficients come from: ДБН В.2.5-67:2013, ДСТУ, the engineer's answer (`docs/engineer-answers.md`) or the Excel (a reference only, ADR 0001)? No source: a config entry with `TODO(confirm)` and a question to the owner. Never invent a coefficient.
- Metal area, consumption (ADR 0042), allowance count default (2, hoods 1), thickness key (which size), insulation (yes / no / throws), warnings: decide each and write it in the plan.
- A kind without a confirmed formula goes in as a beta: «(бета)» in the name, `betaKinds` in `src/lib/form/fields.ts` (ADR 0113).

## 1. Core, test-first
1. Type: a new member of the `Fitting` union in `src/lib/calc/types.ts`, discriminated on `kind`, project vocabulary (`width`, `height`, `diameter`, `smallWidth`, `length`, `allowance`, ...), sizes in m inside the core.
2. Fixture: the agent never writes it in the repo. Draft the cases (hand arithmetic for every expected value) and hand them over with the skill `owner-patch`; the owner pushes it into the PR branch. The new test file (`src/lib/calc/__tests__/<kind>.test.ts`) is yours to write; it is red until the fixture lands.
3. Implement the `kind` cases in `sheet-area.ts` (`developedLength` once, reused by insulation), `thickness.ts` (`thicknessSize`), `consumption.ts` if consumption differs, `insulation.ts`, `section.ts` (`centerlineLength` from geometry only), `warnings.ts`. Coefficients in `config.ts` (`defaultConfig`) with `TODO(confirm)`. A switch over `kind` must stay exhaustive: `npm run typecheck` shows every place you missed.
4. Validation: `src/lib/validation/schemas.ts` (sizes > 0, stable error codes in `codes.ts`, never human text); warnings stay warnings.

## 2. Form and UI
5. `src/lib/form/fields.ts` (`kindFields`: inputs, prefills, selects), `defaults.ts`, `kind-groups.ts` (side panel group, `quickKinds`, search words), `calculate.ts` if the row needs more than the generic path, `summary.ts` (medium view chips), `project-store.ts` if the saved row gets a new field.
6. Sketch: `src/components/calculator/sketch-spec.ts` (shape, round / rect ends) and the isometric drawing in `iso-sketch.ts` if no existing shape fits; the card thumbnail uses the same sketch (ADR 0040). Size letters are the Latin `symbols` of the dictionary (ADR 0034).
7. Dictionary, both `src/lib/i18n/uk.ts` and `en.ts`: kind code and short name (Ukrainian codes, ADR 0036; names stay as the owner gave them), field labels, «i» tips (line breaks, no orphans), placeholders for optional fields (ADR 0119), warning and error texts (short). Components take them from `useI18n()`.

## 3. Import and export
8. Import: `src/lib/import/recognize.ts` (Excel code, site designations, uk / ru family words), `mapping.ts` (sizes into fields); a test in `src/lib/import/__tests__/` with a made-up row.
9. Export: `src/components/calculator/export-spec.ts` (straight vs fitting group, `specName`), `format.ts` (sizes in the name); check the Excel sheet and the print view (ADRs 0144, 0145) with a row of the new kind.

## 4. Help, checks, docs
10. Help guide: the «Довідка» text in both dictionaries covers every feature (ADR 0130): add the kind where the guide lists the groups. Clips only if a shown step changed (skill `readme-shots`, end).
11. `npm test`, `npm run typecheck`, `npm run lint` green; `/code-review` and the `calc-reviewer` subagent on the diff; fix or answer every finding.
12. Docs in the same PR (skill `adr`): a new ADR for the kind and its formula, index line and `TODO(confirm)` register in `docs/decisions.md`, a line in «Fitting kinds and their calculation» of `docs/features.md`, `src/lib/calc/CLAUDE.md` (where the kind's cases live), other folder `CLAUDE.md` files you touched, «Supported fittings» in both `README.md` and `README.uk.md`. A visible UI change: retake the screenshots (skill `readme-shots`); consider adding the kind to the seed.
13. Screenshots of the new card (desktop and 390 px phone) in the thread for the owner, and the plain-language explanation of the diff before merge.
