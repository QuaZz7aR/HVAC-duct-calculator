---
name: readme-shots
description: Retake the README screenshots in docs/images (production build, 1440 x 900 desktop and 390 px phone at deviceScaleFactor 2) and keep README.md and README.uk.md in sync. Use when a PR changes the UI visibly.
---

# Retake the README screenshots

The README is the portfolio page; its pictures must show the current UI. Retake them in the same PR as a visible UI change (root `CLAUDE.md`, «Docs stay in sync»). The procedure and the seed project live in `scripts/readme-shots.cjs`; the section «README and screenshots» in `docs/features.md` describes them.

1. Merge the latest `main` into the branch, so the pictures show what will be merged.
2. Production build on port 3100 (not `next dev`: the dev overlay and unoptimized fonts end up in the pictures):

   ```bash
   npm run build && (npx next start -p 3100 > /tmp/next-3100.log 2>&1 &)
   sleep 5 && curl -sf http://localhost:3100/ > /dev/null && echo up
   ```

   `next/font/google` downloads Inter and JetBrains Mono at build time; if the build fails on the fonts, the environment has no access to Google Fonts: say so in the thread rather than switch fonts.
3. Take the pictures: `node scripts/readme-shots.cjs` (output `docs/images/`). It seeds a made-up supply system ПВ1 and exhaust В1 into `localStorage` (the pictures are public: never real project data) and writes:
   - `desktop.png` (full cards, simple mode), `desktop-medium.png` (medium, two columns), `desktop-folded.png` (tiles), `totals.png` (advanced mode, bottom of the page), `desktop-dark.png` (dark theme, brick-red accent, advanced) at 1440 x 900;
   - `phone.png` at 390 x 844, `isMobile`;
   - all at deviceScaleFactor 2 (a person sees them).
4. Stop the server: `pkill -f "next start -p 3100"`.
5. Look at every picture yourself (Read the PNG). Check: no error overlay, no empty project, no cut-off card, the fonts loaded, the new feature visible where it matters. If a picture needs a new state (a new kind, a new panel), change the seed or the steps in `scripts/readme-shots.cjs`, not the image by hand; a new kind in the seed must keep the data made-up.
6. A new or removed picture: add or remove it in **both** `README.md` and `README.uk.md`, same place, alt text in the language of each file. A changed feature set: update the text of both READMEs in the same way (same sections, same facts).
7. Update «README and screenshots» in `docs/features.md`: the date of «last retaken» and the ADR or PR that triggered it.
8. In the PR description list the retaken pictures. Attach them to the thread too, so the owner sees them without opening the diff.

Help clips (`public/help/*.mp4`, ADR 0097) are a separate, slower job: `scripts/record-help.cjs` (production build on port 3200, ffmpeg to convert, made-up rows only; usage in its header). Retake a clip only when the step it shows has changed.
