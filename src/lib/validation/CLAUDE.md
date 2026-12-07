# Validation (`src/lib/validation/`)

Code map of this folder (moved from the root `CLAUDE.md`, ADR 0146). Paths are relative to `src/lib/`. Zod 4 wraps the core; errors are stable codes, never human text.
Keep it current: a new or moved module updates this file in the same PR.

- `validation/` - `createSchemas(config)`, `fittingSchema`, `ductSectionSchema`, `airInputSchema`, `sheetListItemSchema` (`{ fitting, quantity }`), `sheetListSchema` (array of those), `validate`. Errors are stable codes (`codes.ts`), never human text.
