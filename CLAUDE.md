@AGENTS.md

# HVAC duct calculator

Web tool: list of duct fittings -> sheet-metal area, insulation area, price; pressure drop per section is in the core, hidden in the UI.
Reference implementation is a practising engineer's Excel (a reference, not the truth, ADR 0001); verified numbers live in the fixtures.
Stack: Next.js (App Router), TypeScript strict, Vitest, Zod 4, Tailwind. One client-side page, no backend except the suggestions mail route.
Deployed on Vercel (Hobby, auto-deploy from `main`, previews per PR). UI in Ukrainian by default, English via a switch; every string in both dictionaries.

## Where things are (read before you change them)
Before changing code in a folder, read that folder's `CLAUDE.md` (code map). Before changing a feature, read its section in `docs/features.md`. Do it even if the file was not loaded for you automatically.
- `src/lib/calc/` - the core: plain TS, SI, no framework imports, no Zod. Map: `src/lib/calc/CLAUDE.md`.
- `src/lib/validation/` - Zod schemas around the core, errors are stable codes (`src/lib/validation/CLAUDE.md`).
- `src/lib/form/` - form text -> core -> results, project store, theme / mode (`src/lib/form/CLAUDE.md`).
- `src/lib/i18n/` - `uk.ts` (default) and `en.ts` (`src/lib/i18n/CLAUDE.md`).
- `src/lib/import/`, `src/lib/export/`, `src/lib/feedback/` - own xlsx / csv / pdf readers, xlsx / print writers, suggestions mail; a `CLAUDE.md` in each.
- `src/components/` - React UI, props only, no calculation (`src/components/CLAUDE.md`).
- `docs/features.md` - what is built, by area, with ADR numbers (was the «Status» of this file).
- `docs/decisions.md` - ADR index, known deviations from the Excel, `TODO(confirm)` register, deferred work.
- `docs/adr/NNNN-*.md` - one decision per file. `docs/engineer-answers.md` - the engineer's answers and the Excel template bugs.
- `scripts/` - CI protected-files check and the agent hooks' logic (`agent-hooks.mjs`, ADR 0147), README screenshots (`readme-shots.cjs`), help clips (`record-help.cjs`).
- Skills: `.claude/skills/adr` (record a decision), `.claude/skills/owner-patch` (hand a fixture / test change to the owner), `.claude/skills/readme-shots` (retake the README screenshots), `.claude/skills/new-fitting-kind` (checklist of a new fitting kind). Subagent: `.claude/agents/calc-reviewer.md` (read-only domain review of a core change, ADR 0148).

## Status
Areas, insulation (beta), price, sheet list and count, import (xlsx / csv / pdf), export (xlsx / print), project in `localStorage`, simple / advanced mode, themes are done; details in `docs/features.md`.
Next, in the engineer's order: aerodynamics as a separate mode; the export layout may follow the engineer's reference files when they come.

## Commands
- `npm ci` - install. Never `npm install` (see Guardrails).
- `npm test` - vitest run (`vitest.config.mts` only adds the `@/` alias for component tests). Must be green before any commit.
- `npm run typecheck` - `next typegen && tsc --noEmit`
- `npm run lint`
- CI (`.github/workflows/ci.yml`, job `check`) runs `npm ci`, typecheck, lint, test on Node from `.nvmrc` (24); on a PR also «Protected files» (`scripts/check-protected-files.mjs`, ADR 0136): a commit that changes a fixture or an existing test fails unless the owner (GitHub login `FIXTURE_OWNER` in that script) made it without an agent trailer.

## The one rule that matters
`src/lib/calc/__fixtures__/` is the source of truth. **Never change an expected value to make a test pass.**
If you believe a fixture is wrong, stop and show the arithmetic that proves it; I decide, not you.
Never change existing tests or their tolerances (`toBeCloseTo` precision). Never write to `__fixtures__/` or these tests via shell either. The harness refuses such edits (hooks, ADR 0147) and CI enforces it (ADR 0136).
How an existing test or a fixture changes now: the agent never edits it in the repo; it writes the change as a `.patch` in `/mnt/project-files/<task>/` with the arithmetic and copy-paste PowerShell commands (skill `owner-patch`), the owner applies it with `git apply` and pushes it into the PR branch as the owner's own commit. New test files the agent writes itself.
Fixtures with `basis: 'excel'` follow the spreadsheet author's convention and are not independently verified.

## Units
- Boundary (inputs, fixtures, UI): mm, degrees, m3/h.
- Inside the core: SI only (m, m2, m3/s, Pa). Convert in one place, `units.ts`, and nowhere else.
- Use `Math.PI`, never 3.14 / 3.1415.

## Domain rules (decided, do not revisit)
- `developedLength` is computed once per fitting and reused for metal AND insulation. Two copies of the same geometry must be impossible.
- `centerlineLength` (aerodynamics) is pure geometry. Never derive it from area; never affect it with allowance or waste factor.
- `allowance` = extra wall length at each connection, so flanges have somewhere to attach. One field everywhere (elbows, reducers, branches). A flange itself is not modelled. `allowanceCount` (2 / 1 / 0, absent = 2) says how many ends get it (`allowanceLength` in `sheet-area.ts`; tees: the ends of the run, the collar is unchanged; ADR 0041).
- Cone area uses the slant height `sqrt(L^2 + ((D1 - D2) / 2)^2)`, not the axial length.
- Cutting-waste factor and similar coefficients live in config (`defaultConfig`), never as literals in function bodies. Their source is unconfirmed: keep a `TODO(confirm)` next to each.
- Sheet thickness is a versioned lookup table (round: by diameter; rect: by the larger side in the ДБН table, by the equivalent diameter in the engineer's, `rectKey`, ADR 0041), not a formula. Default: ДБН В.2.5-67:2013 додаток Ц (engineer: "do it by ДБН", 2026-10-19), a size between listed ones takes the next larger listed one (`TODO(confirm)`). The engineer's 0.55 / 0.7 at 400 mm is the selectable option `engineerThickness`.
- Reducer length: default 300 mm; below 150 mm (`config.reducerMinLengthMm`) is a warning, not an error (ADR 0142). Never silently clamp what the user typed. Only the metal consumption counts a shorter reducer as 300 mm (ADR 0042); the actual area uses the typed length.
- Pressure drop: Altshul `lambda = 0.11 * (k/d + 68/Re)^0.25`, equivalent diameter `2ab/(a+b)` for rectangles, `dp_friction = lambda * L/d * Pd`, `dp_local = zeta * Pd`. Default roughness 0.1 mm (steel).
- Waste factor applies to elbows only (round: by diameter, rect: by equivalent diameter); every other kind uses the config default 1.0, which the user may raise as a seam allowance (default 0 %). Decided 2026-10-16 (Ш4): no normative source for a general coefficient, and it would double-count `allowance`.
- Order margin (default 10 %, ADR 0143) and sheet size (default 1250 x 2500) only feed the "to order" figures and the sheet count = `ceil(order area / sheet area)` per thickness; the computed area never includes them.
- Input problems that are unusual but not wrong (aspect ratio >= 3 / > 6.3, a size over 2000 mm, a large elbow radius, a reducer shorter than 150 mm) are warnings, never validation errors, and never change what the user typed.
- Pressure drop is hidden in the UI for now (owner, 2026-10-19; area only). It stays out of the main output in the long run: the engineer's order is metal, insulation, price, then aerodynamics as a separate mode.
- `rectReducer` is exact per-face geometry (`developedLength` is the area-equivalent length). `rectToRoundReducer` is the exact concentric sheet-metal layout: four flat triangles + four corner cones, the cones by Simpson's rule, `developedLength` is the area-equivalent length (ADR 0035; it replaced the width-only slant, which depended on the order of the sides). The Excel is a reference, not the truth.
- Reducer sections in `assembleSection`: friction by the mean of the end hydraulic diameters (engineer, 2026-10-19), velocity is the mean of both ends, `dp_local = zeta * Pd` at that mean velocity (engineer, 2026-10-16).

## Guardrails in `.claude/settings.json`
- `Edit` is denied for `**/__fixtures__/**`, `**/*.fixtures.ts`, `__tests__/sheet-area.test.ts` and `__tests__/aero.test.ts` (an `Edit` rule covers Write too; `Write(path)` rules never match, ADR 0147).
- `PreToolUse` hook (`.claude/hooks/protect-tests.mjs`) on Edit / Write / NotebookEdit refuses an edit of a fixture or of a `*.test.*` file that exists on `origin/main` (else `main`). Tests not on `main` yet (new ones) stay writable. Same rule as the CI step (regexes from `scripts/protected-files.mjs`, logic in `scripts/agent-hooks.mjs`). Shell writes are not covered by the hook: the rule still applies, CI catches them.
- `PostToolUse` hook (`.claude/hooks/edit-check.mjs`) after each edit of a code file runs in parallel ESLint on the file, `tsc --noEmit` (TS only; `next typegen` first if `.next/types` is missing) and its tests (`vitest run` for a test, `vitest related` for a source file in `src/` or `scripts/`); failures come back as context, not as a block. 2-7 s per edit. Docs and JSON are skipped.
- All hooks are `node ${CLAUDE_PROJECT_DIR}/.claude/hooks/<file>.mjs` and start tools through `process.execPath` (no shell, no `npx`), so they work on Linux and Windows alike.
- `npm install` / `npm i` were taken off the deny list by the owner on 2026-10-11 so a Linux thread can add an approved dependency; never run them on Windows. Still denied for the agent: `add`, `update`, `uninstall`, `audit fix`, `dedupe`, `prune`, `link` (and `pnpm`/`yarn` equivalents). On Windows they prune Linux-only `@emnapi/*` entries from `package-lock.json` and break CI `npm ci`. Use `npm ci`. Dependencies are added by Linux threads (and only after asking).
- A `Stop` hook (`.claude/hooks/stop-check.mjs`, plain node, cross-platform) runs typecheck, lint and tests when the agent finishes and blocks the stop with the output if any fail. It is skipped when `git status` shows no changes under `src/` or in package/tsconfig/eslint config. Work already committed in the same session is not re-checked. After one blocked retry it only reports, to avoid loops.

## Naming and style
- camelCase for values, PascalCase for types, discriminated unions on `kind`. Short but meaningful names.
- Vocabulary: `width`, `height`, `diameter`, `smallWidth`, `smallHeight`, `smallDiameter`, `centerRadius` (round elbow), `innerRadius` (rect elbow), `angle`, `allowance`, `length`, `area`, `thickness`.
- One comment per formula: what the geometry is, not what the code does.

## Out of scope for v1 - do not implement
Flexible duct area, server-side persistence or auth (the browser `localStorage` project is in, ADR 0101; the only server code is the suggestions mail route, ADR 0123).

## Open questions (waiting for the spreadsheet author - do not guess)
1. Cutting coefficients (1.15 / 1.2 / 1.1): the engineer calls them a flange allowance for all fittings but is unsure and gave no values. We keep elbows only (no source). Revisit with values and a source.
2. «Специфікація» totals (Ш13): the 20 % is probably the order margin (engineer, unsure); his totals rows 30 and 46 are still unexplained. Sheet size is a parameter now.
3. Elbow inner-radius warning threshold (preliminary 2 x width or diameter) and the aspect-ratio threshold (3).
4. ДБН thickness: the rule for sizes between the listed ones, and whether a custom table is wanted later.

Closed 2026-10-19: thickness table (ДБН default, engineer's option), reducer friction by the mean diameter, tee flow for the main duct only.

Closed 2026-10-16: rect elbow radius is inner; tees and crosses subtract the branch opening everywhere (implemented, `tees-crosses.fixtures.ts`); `zeta` of a reducer is at the mean velocity.

Answers the engineer has already given (allowance x2 for rect elbows, reducer length 150 / 300, thickness and flexible-duct roughness as simplifications, ППКр formula bug, the 2026-10-16 answers on the «Шаблон» sheet and the Excel template bugs) are in `docs/engineer-answers.md`, with the decisions taken from them as ADRs in `docs/adr/`.

Every `TODO(confirm)` in the code is listed in the register in `docs/decisions.md`.

## Workflow
- `main` is protected: a PR is required (0 approvals), status check `check` must pass, no force push. Never commit to `main`; work on a branch and open a PR. The owner reviews the diff on GitHub and merges.
- Fixtures are written and committed by the owner (short branch + PR). Agents never stage `__fixtures__/`. For a new fixture, draft the values to a file outside the repo and wait; the hand-over is the skill `owner-patch`.
- Order: type in `types.ts` -> fixture is on `main` -> test red with "not implemented" -> implement -> green -> typecheck and lint -> `/code-review` on the diff (plus the subagent `calc-reviewer` when the diff touches `src/lib/calc/`, `src/lib/validation/`, fixtures or the form's calculation; ADR 0148) -> PR. Open the PR only when `npm test`, typecheck and lint are all green.
- One fitting kind per session. Plan first (plan mode), wait for approval, then implement (checklist: skill `new-fitting-kind`).
- Never invent a coefficient, a standard or a table. If a source is missing, add a config entry with `TODO(confirm)` and ask.
- Norms are Ukrainian: ДБН (В.2.5-67:2013 first), ДСТУ; СП / ГОСТ / ВСН only as a cross-check.
- No new dependencies without asking. They are added only from a Linux (cloud) thread, never on Windows (see Guardrails).
- Stacked PRs: after a base switch to `main`, merge `main` into the branch and push, or CI does not run.

## UI conventions (owner's standing preferences)
- Every user-visible string goes into both `src/lib/i18n/uk.ts` and `en.ts`; components take `dict` / `fmt` from `useI18n()`, never import `uk` directly.
- Fitting names stay as they are (code + short name); do not rename unasked.
- An empty optional field shows a grey placeholder (e.g. «300 (рекомендовано)»); no «необов'язково» labels. Error texts are short, no moralizing.
- «i» tips: line breaks, not paragraphs; no orphan words or numbers (`text-wrap: pretty`, non-breaking spaces).
- Settings an ordinary user does not need are advanced-mode only (class `adv-only`); hidden values still count.
- A design change: show 2-3 variants (screenshots), recommend one, the owner picks.

## Docs stay in sync
Every approved change updates the relevant `.md` files in the same PR (procedure: skill `adr`):
- A new decision is a new ADR `docs/adr/NNNN-kebab-title.md` (Status, Date, Source, then Context / Decision / Consequences) plus one line in the index in `docs/decisions.md`. Take NNNN as the next free number on `main` after merging `main` into the branch; parallel PRs collide, so re-check before the PR (also in fixture / test comments).
- A changed decision is a new ADR and the old one is marked `Superseded by NNNN`, never rewritten.
- `docs/decisions.md` also takes new or resolved `TODO(confirm)` and deferred work; new engineer answers go to `docs/engineer-answers.md`.
- A built or changed feature updates its section in `docs/features.md`; a new or moved module updates the folder's `CLAUDE.md`; a new rule or open question updates this file.
- `README.md` (English) and `README.uk.md` (Ukrainian) stay in sync: same sections, same facts, both in the same PR. When the UI changes visibly, retake the screenshots in `docs/images/` with `scripts/readme-shots.cjs` (skill `readme-shots`) (production build, 1440 x 900 and a 390 px phone, deviceScaleFactor 2) and the help clips with `scripts/record-help.cjs`.
- No personal names in the repository (docs, code, commits): write "the owner" or "the engineer".
- Add a new doc only when it clearly helps an agent understand context, and say why in the PR. A PR that changes behaviour or workflow without touching the docs is incomplete.
