# HVAC duct calculator

**English** · [Українська](README.uk.md)

A web calculator for sheet-metal ductwork. You list the duct fittings of a ventilation system (straight ducts, elbows, reducers, tees, crosses, caps, branch-in collars, dampers and check valves, adapters and boxes, offsets, exhaust hoods) with their sizes, and it returns the sheet-metal area of every item, the metal thickness by the Ukrainian norm, a metal list grouped by thickness with the number of sheets to order, the insulation area and a cost estimate from your own prices.

**Live:** https://hvac-duct-calculator-rho.vercel.app

The interface is in Ukrainian by default, with an English version: the УКР / EN switch (bottom of the side panel on desktop, the «☰» menu on a phone) changes the language, and the browser remembers the choice. The tool is built for duct designers and sheet-metal shops in Ukraine. Everything is calculated in the browser; there is no backend, and the project is kept only in your browser.

![Calculator on desktop: side panel for adding fittings, the view bar and fitting cards of a supply system with their isometric sketches](docs/images/desktop.png)

## What it does

- **Metal area per item.** Developed surface of each fitting from its geometry, with the connection allowance for flanges and the cutting coefficient for elbows; taps include the flat ring around the stub; in the advanced mode a tap, tee or cross on a round main can add the saddle that wraps the main. Long straights are split into shop pieces (3 m round, 1.25 m rect by default, editable), e.g. 22.5 m = 7 × 3 m + 1 × 1.5 m. Reducers, tees and crosses show two numbers: the actual area and the metal consumption (reducers at least 300 mm long, tees without the branch cut-out), which the order, the sheets and the price use.
- **Metal thickness.** Looked up from the table of ДБН В.2.5-67:2013, annex Ц (round: by diameter, rectangular: by the larger side). The engineer's own table is available as an option (rectangular parts by the equivalent diameter, as in his orders). Each elbow, reducer, tee and cross can count the flange allowance at 2, 1 or 0 ends.
- **Metal list by thickness.** Area per thickness, area to order with a margin (20 % by default) and the number of sheets for the chosen sheet size (1000 × 2000, 1250 × 2500 or 1500 × 3000).
- **Insulation area (beta).** Type the thickness of the external insulation per item (the material is yours to choose; 8, 10, 13, 30 and 50 mm are offered in a list); the outer surface of the layer is the metal geometry with each size increased by twice the layer thickness. Area per item, a list per thickness and a total. The model will be refined with the engineer. Outdoor ducts can take a cladding sheet over the insulation (beta): its area is the outer surface of the layer, shown and priced as its own line.
- **Equipment (beta).** Air handling units, duct heaters, fans and coolers go into their own block: outer sizes and the duct openings (round or rectangular). No metal is counted, only the casing insulation (outer surface of the layer less the openings), added to the insulation list and its cost.
- **Steel type.** In the advanced mode each item can be galvanized (default), stainless, black or pre-painted steel; the metal list, sheet count and prices are kept per steel and thickness.
- **Cost estimate.** Enter your own price per m² (UAH) for each sheet thickness and insulation thickness: cost per line and in total. Metal is priced on the area to order (the consumption with the margin). No prices are preset.
- **Input warnings.** Unusual but valid input (aspect ratio of 3 and above, over 6.3, a side over 2000 mm, a large elbow radius) is flagged and never changed.
- **Import from Excel or PDF.** Load a ready-made spec (.xlsx, .csv or a PDF with text, not a scan): the site finds the columns (type code or name, sizes, length, quantity, system and number), recognises the fitting kinds from the engineer's codes and from names such as «КО 90 Д150», shows every row and lets you pick a kind for the ones it does not know. The file is read in the browser and never uploaded.
- **Numbering by systems.** One button gives the positions «system-number» (ПВ1-1, ПВ1-2): to the empty ones only or to all again, with a preview first.
- **Light or dark theme, blue or brick-red accent.** Remembered in the browser.
- **Help with video.** «Як користуватися» beside the title (a round «?» on a phone) walks through eight steps, nine on a phone, each with a short clip of the real interface.
- **Export.** Download the results as an Excel file (specification with totals, metal list by thickness, insulation list) or print them / save as PDF.
- **Saved in your browser.** The list, its order and positions, the settings and the prices are kept in this browser between visits (nothing is sent anywhere); «Delete all» starts over.
- **Suggestions.** «Suggest an idea» beside the how-to button at the top of the page sends a short note to the author by e-mail (only what you type there is sent).
- **Simple and advanced mode.** The simple mode (default) shows only sizes, quantity and the metal figures; the advanced mode adds the calculation settings, allowances, insulation and cladding, steel type, equipment and prices. The choice is remembered in the browser; hidden values still count.
- **Start.** A new project opens empty: add fittings from the side panel or import a specification; the project is kept in your browser.
- **Sketches.** Each fitting card shows a thumbnail of its isometric sketch; a click opens the full sketch with the dimension letters used in the form.
- **Three card views.** A fitting shows as the full card, a medium tile (larger sketch, the main sizes and quantity editable in place, one or two per row, with chips for any setting that differs from the defaults, such as insulation or stainless steel) or a small tile, switched for all cards at once from a small icon block.

![Fittings in the medium view, two per row](docs/images/desktop-medium.png)

![Dark theme with the brick-red accent, advanced mode with the calculation settings, medium cards two per row](docs/images/desktop-dark.png)

| Fittings folded into tiles, with the results table | Totals, metal and insulation lists with prices |
|---|---|
| ![The same fittings folded into compact tiles above the results table](docs/images/desktop-folded.png) | ![Results per item, totals, the metal list with sheet counts and the insulation list with costs](docs/images/totals.png) |

On a phone the side panel becomes a column of round buttons at the screen edge, with a quick menu of common kinds and a searchable list of all of them; one more round button above "+" fans out the card views (full, medium, tiles) and the sketches toggle.

<img src="docs/images/phone.png" alt="Calculator on a phone: fitting card with its sketch and the round action buttons" width="320">

## Supported fittings

28 kinds (5 of them beta), named by the designations a Ukrainian spec uses.

In the English interface the same kinds have short English codes (C = circular, R = rectangular): CD, RD ducts; CE, RE elbows; CR, RR, RC reducers; CTap, RTap collars; CDM, RDM dampers; CCV, RCV check valves; CT, CRT, RT, RCT tees; CX, CRX, RX, RCX crosses; RA adapter / box, CO, RO offsets; RH, RHC exhaust hoods.

| Group | Kinds |
|---|---|
| Straight ducts | round (КПв), rectangular (ППв) |
| Elbows | round (КВд), rectangular (ПВд), any angle |
| Reducers | round (КП), rectangular (ПП), rectangular to round (ППК) |
| Caps | round, rectangular |
| Branch-in collars | round (Квр), rectangular (Пвр) |
| Dampers and check valves | round damper (КДК), rectangular damper (ПДК), round check valve (КЗК), rectangular check valve (ПЗК): the casing as a short duct (200 mm by default), counted by pieces |
| Tees | round (КТ), round with a rectangular branch (КПТ), rectangular (ПТ), rectangular with a round branch (ПКТ) |
| Beta | adapter / box (ПА, with built-in taps), round offset (КУ), rectangular offset (ПУ), exhaust hood with a rectangular (ЗнП) or round (ЗнК) stub, not insulated: formulas from open sources, not yet confirmed by the engineer |
| Crosses | round with round branches (ККХ), round with rectangular branches (КПХ), rectangular with rectangular branches (ППХ), rectangular with round branches (ПКХ) |

Tees and crosses subtract the branch openings from the main duct; thickness follows the main duct.

## How the numbers are verified

The reference is a calculation spreadsheet that a practising HVAC engineer has used on real projects for years. The calculator was built against it, not just inspired by it:

- **Fixtures are the source of truth.** Expected values live in [`src/lib/calc/__fixtures__/`](src/lib/calc/__fixtures__/) and are committed by hand, separately from the code. Each case is marked `basis: 'geometry'` (derived independently from first principles) or `basis: 'excel'` (follows the spreadsheet's convention). Tests are never adjusted to make code pass.
- **The Excel is a reference, not the truth.** Checking it line by line turned up formula bugs in the template. Where the spreadsheet is wrong, the calculator computes the correct value and the deviation is documented ([ADR 0001](docs/adr/0001-excel-is-a-reference-not-the-truth.md), and [known deviations](docs/decisions.md)).
- **Open questions go to the engineer.** Coefficients without a confirmed source are kept in config with a `TODO(confirm)` mark and listed in a register instead of being guessed. His answers are logged in [`docs/engineer-answers.md`](docs/engineer-answers.md).
- **Ukrainian norms.** Thickness and the aspect-ratio limits come from ДБН В.2.5-67:2013. The area formulas were also cross-checked against ВСН 353-86, ДСТУ Б Д.2.4-15:2014 and online duct calculators; the remaining differences are documented choices (the cone slant instead of the axial length, smooth instead of segmented round elbows).
- **Tests guard every change.** Over 800 unit tests (Vitest) run in CI on every pull request, together with typecheck and lint. A CI step also fails any pull request whose commits change a fixture or an existing test, unless the owner made that change by hand ([ADR 0136](docs/adr/0136-protected-fixtures-check-in-ci.md)).

Every engineering decision has its own record in [`docs/adr/`](docs/adr/) (context, decision, consequences, source), indexed in [`docs/decisions.md`](docs/decisions.md).

## How it is built

The project is a one-person product built with AI coding agents (Claude Code) under engineering rules written down in the repository:

- **Roles.** The owner sets the goals, reviews every diff and merges; agents work on their own branch, run the tests and a code review, then open a pull request. `main` is protected: a pull request and a green CI check are required.
- **Rules the agents follow** live in [`CLAUDE.md`](CLAUDE.md): units, naming, the domain rules already decided, and the one rule that matters most: an expected value in a fixture is never changed to make a test pass. Agents do not edit fixtures (a CI check enforces it); when one is needed they prepare a patch for the owner.
- **Decisions are recorded, not remembered.** Each change of behaviour comes with an ADR and the docs updated in the same pull request, so a new session starts from the written context, not from memory.

## Architecture

```
src/lib/calc/        pure TypeScript core: geometry, thickness, waste factor, sheet count,
                     air properties and pressure drop. No framework, no validation library.
src/lib/validation/  Zod schemas around the core; errors are stable codes, not text
src/lib/form/        form layer: raw text -> validated input -> results; defaults and warnings
src/lib/i18n/        every user-visible string (Ukrainian and English dictionaries)
src/components/      React components; props only, no calculation
```

- Units: millimetres, degrees and m³/h at the boundary, SI inside the core, converted in one module.
- One developed length per fitting feeds every area figure, so two copies of the same geometry cannot drift apart.
- The core also computes pressure losses (Altshul friction, local resistances, air properties at given conditions). They are hidden in the UI for now and will come back as a separate aerodynamics mode.

## Stack

Next.js (App Router), React, TypeScript (strict), Tailwind CSS, Zod, Vitest. Deployed on Vercel with Vercel Web Analytics. CI on GitHub Actions runs typecheck, lint and tests on every pull request.

## Run locally

Requires Node 24 (see `.nvmrc`).

```bash
npm ci
npm run dev        # http://localhost:3000
npm test           # unit tests (Vitest)
npm run typecheck
npm run lint
```

The suggestions form needs `RESEND_API_KEY` and `FEEDBACK_TO` in the environment (a free [Resend](https://resend.com) key and the address that receives the letters); without them it is simply hidden.

## Roadmap

- Aerodynamics as a separate mode (the core already computes the pressure losses)
- Confirm the beta kinds (adapters, offsets, hoods, equipment) and the open coefficients with the engineer
- Export layout following the engineer's reference forms
