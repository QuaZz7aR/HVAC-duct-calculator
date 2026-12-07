# Dictionaries (`src/lib/i18n/`)

Code map of this folder (moved from the root `CLAUDE.md`, ADR 0146). Paths are relative to `src/lib/`. Every user-visible string goes into both `uk.ts` and `en.ts`.
Keep it current: a new or moved module updates this file in the same PR.

- `i18n/en.ts` - the English dictionary (typed as `Dictionary`; English codes CD, RD, CE, RE, CR, RR, RC, CTap, RTap, Cap, CT, CRT, RT, RCT, CX, CRX, RX, RCX; shared size letters). `i18n/index.ts` - `Lang`, `dictionaries`, `toLang`. Every new string goes into both files.
- `i18n/uk.ts` - the Ukrainian dictionary (default): every user-visible string, `symbols` (the Latin size letters d₁, a₁, b₁ for the main size, d₂, a₂, b₂ for the small end or branch, L, R, α, p, n shared by the field labels and the isometric sketch, ADR 0034), kind designations (КПв, ППв, КВд, ПВд, КП, ПП, ППК, КТ, КПТ, ПТ, ПКТ, ККХ, КПХ, ППХ, ПКХ, Заглушка, Квр, Пвр; Ukrainian letters, ADR 0036, the Excel КВ, ПВ, КО, ПО, ...Кр are Russian) and one message per error code. A new language is one more file with the `Dictionary` shape plus an entry in `i18n/index.ts`. `locale` / `decimal` set the number format per language.
