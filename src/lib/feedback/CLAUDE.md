# Suggestions form (`src/lib/feedback/`)

Code map of this folder (moved from the root `CLAUDE.md`, ADR 0146). Paths are relative to `src/lib/`.
Keep it current: a new or moved module updates this file in the same PR.

- `feedback/feedback.ts` - `parseFeedback`, `createLimiter`, `buildEmail`, `feedbackEnv` (ADR 0123); UI `calculator/FeedbackDialog.tsx`, route `src/app/api/feedback/route.ts`.
