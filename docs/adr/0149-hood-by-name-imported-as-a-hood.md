# 0149. A «зонт» without a code is imported as an exhaust hood, marked «перевірте»

- Status: Accepted (beta)
- Date: 2026-12-09
- Source: the owner (2026-12-09), while sorting the open questions for the engineer: a «зонт» named without a code should import as a hood, not a cap; the engineer is not asked about it
- Supersedes: [0079](0079-hood-imported-as-a-cap.md); the import part of [0125](0125-exhaust-hoods-beta.md)

## Context
Before the exhaust hoods existed, a «зонт» in a name was read as a cap, lid A x B plus a rim (ADR 0079). Since ADR 0125 there are the hood kinds ЗнП / ЗнК, but only their codes imported as hoods; a «зонт» named without a code still became a cap, and ADR 0125 left the change as a `TODO(confirm)` for the owner. A spec rarely writes the code ЗнП / ЗнК: «Зонт острівний 810х350х300н + врізка д200» is the usual way.

## Decision
- A name with the word «зонт» (any form: «зонт», «зонта», «вытяжной зонт», «витяжний зонт»; at the start of a word, so «горизонтальний» is not one), «парасольк» or «hood» is an exhaust hood. The name still wins over a code such as ПП; the codes ЗнП / ЗнК / RH / RHC still win over the name.
- The kind comes from the sizes in the name: a rect size with a round one (the stub, «+ врізка д200», «Д250 / 1000х800») is ЗнК `rectHoodRoundStub`; rect sizes only are ЗнП `rectHood` (a missing stub is left for the user); the larger rect size is the bottom in any order of the name. A round size in the name with the bottom in the size columns A x B is ЗнК with that stub. A round size only («Зонт Д400», a rain cap on a roof outlet) stays a round cap, as before and without a mark: there is no round hood kind.
- Three sizes in a hood name are bottom A x B and the height («810х350х300н»: 810 x 350, height 300), not the box rule «the longest is the length» (ADR 0115); the same for a row with a hood code in its code cell or as the first word of its name («ЗнП 1000х800х400»). The size columns win over the name as before (ADR 0073). The stub of a ЗнК is keyed after the rect bottom whatever order the name gives, as for ППК.
- Every hood read this way is marked «зонт без коду: перевірте» in the import preview and on the card (full text in the «i» / title: the type and sizes come from the name; check type, sizes and height). The mark goes on the first edit of a field or a kind change, as the other import marks (ADR 0074, 0100). A kind chosen by hand in the preview drops it. A row with a hood code in the code cell or as the first word of its name is not marked.

## Consequences
- The АКБ kitchen hoods are now pyramid hoods (with the default rim 0 and 1 allowance at the stub, ADR 0138), not lid + rim, so that order no longer matches its file to 0.0 %; the user can change the kind to a cap through «⋯».
- `ImportRow.hoodByName`, `FormRow.hoodByName` (kept in the saved project), `hoodByName()` in `import/recognize.ts`, dictionary keys `import.hoodByName` / `hoodByNameShort` in uk and en.
- Two existing tests that pinned the cap (`import.test.ts`, `hood-form.test.ts`) change through the owner's patch; new cases in `import/__tests__/hood-by-name.test.ts`.
- `TODO(confirm)` of ADR 0125 «whether a «зонт» in a name should become a hood» is resolved; the hood formulas themselves stay beta.
