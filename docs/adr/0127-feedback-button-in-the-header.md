# 0127. Suggestions button in the header

Status: Accepted
Date: 2026-11-30
Source: owner, 2026-11-30

## Context
«Запропонувати ідею» (ADR 0123) sat in the page footer, under all the results, where few users scroll.

## Decision
The button moves to the header, right after «Як користуватися» with a small gap (`gap-3`). On the phone, where help is the round «?» on the right (ADR 0106), the button stands alone in the header under the title. The footer keeps only its text. Still rendered only when the server has the mail settings.

## Consequences
The form is visible on the first screen on desktop and phone. README screenshots are taken without the mail settings, so they do not change.
