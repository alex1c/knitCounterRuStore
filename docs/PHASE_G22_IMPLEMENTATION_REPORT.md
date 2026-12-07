# Phase G2.2 — I18n foundation and RU/EN localization

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `dd8659ec257d50f641e4319ed8310ce6a11394b9`  
**Date:** 2026-12-07  
**Input:** G2.1 accepted by Codex. Current G2.2 request combines the master-plan RU extraction and EN UI work.

## Reused accepted patterns

- Shift Calendar `src/i18n/{locale,translate,format,provider}` plus typed catalogs.
- BP Diary `assertCatalogCompleteness()` against the Russian baseline.
- Device language from React Native `I18nManager` and `Intl`, with no `expo-localization` dependency.
- Preference persistence in existing `app_settings` under `ui.locale`.
- UI language stays independent of ads, privacy jurisdiction, and store identity.

## What G2.2 changed

- Runtime locales: `ru` and `en`. Preference: `system | ru | en`.
- System follow uses the device language. Unsupported languages fall back to EN on Google Play and RU on RuStore.
- Manual language chips on More persist `ui.locale` and re-render subscribed screens.
- Display copy for tabs, stack titles, onboarding/quick start, guide, calculators, yarn, projects, diary, backup, privacy, errors, dialogs, and accessibility labels now comes from catalogs.
- Dates, numbers, and skein plurals follow the active UI locale. Metric storage and existing formulas stay unchanged.
- English craft terms follow Craft Yarn Council usage: knitting, crochet, stitches, rows, gauge, skein, pattern repeat, increase/decrease, bind off, ribbing, edge stitches, dye lot.
- Stable IDs, enums, DB keys, analytics event names, and formula units stay untranslated.
- User names, notes, custom project types, and imported PDF bytes stay as stored. System defaults `Основная часть`, `Ряд`, and `Моё вязание` remain stored Russian values and are translated only for display while they still match those defaults.
- Canonical project-type presets stay stored as Russian labels. The form shows localized preset labels.
- Privacy EN opens the already published English URL. No new legal copy was written.
- Gate: `npm run validate:i18n` plus `__tests__/i18n.test.ts`.

Unchanged: SQLite schema 6, backup format 1, calculator formulas, ads/SDK, multi-store identity, `applicationId`, release display name `Вязальня`, Play ads/analytics off until G2.5.

## Catalog coverage

| Item | Value |
|---|---|
| RU keys | 865 |
| EN keys | 865 |
| Opaque extracted keys | 831 (`m0001`–`m0831`) |
| Named keys | 34 (`language.*`, `privacy.*`, `more.*`, `backup.*`, `yarn.*`, `project.*`, `calc.*`, `join.and`) |
| Keys with placeholders | 147 |
| Missing EN keys | 0 |
| Extra EN keys | 0 |
| Placeholder mismatches | 0 |
| Leftover hardcoded UI Cyrillic | 0 |

Missing-key fallback chain: requested catalog → EN → RU → raw key.

## Exceptions left outside catalogs

These strings are stored data, identity, or parser tokens. They are not leftover UI copy.

- Release identity `appDisplayName: 'Вязальня'` in `src/config/store.ts` and `src/config/release.ts`.
- Stored defaults `Основная часть`, `Ряд`, `Моё вязание`.
- Canonical project-type presets `Свитер` … `Другое`.
- Gauge unit tokens `петель` / `рядов` used by formula helpers. Display text is localized.
- User-created names, notes, custom types, and imported document contents.
- Native language chips `Русский` and `English`.
- Comments and test fixtures.

## PDF, backup, and legal scope

- This app has no generated PDF exporter. Imported PDFs are opened as stored files and are not translated.
- Backup UI, restore dialogs, and validator messages are localized at display/runtime. Archive format remains v1.
- In-app privacy paragraphs were translated from the existing published copy. G2.5 still owns consent, Play privacy rewrite, and SDK gates.

## Checks

| Check | Result |
|---|---|
| Targeted Jest: i18n, guide, numeric, calculators, phase7, phase8 | PASS |
| Language-switch persistence test | stored name/notes/type/defaults unchanged; RU/EN labels, numbers, dates, skein plurals switch |
| Full Jest with `APP_VARIANT` / `APP_STORE` unset | 29 suites / 305 tests PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run validate:i18n` | PASS |

Production ad-unit tests still require a clean shell. A leftover `APP_VARIANT=qa` makes `shouldUseDemoAdUnits()` return demo IDs. That is existing QA behavior, not a G2.2 ads change.

## Residual risks

- Most extracted keys are opaque `mNNNN`. Completeness is enforced; later locale work will be harder to review by key name.
- Screens subscribe through `useOptionalI18n()` so isolated renderer tests keep working. If a future screen omits that subscription, copy can stay stale until the next navigation.
- First-launch UI was verified by catalog tests and unit tests. This phase did not run a physical-device RU/EN walkthrough.
- Metric labels such as `cm` / `g` / `m` and RUB formatting remain. Imperial conversion and US/UK dictionaries are G2.3.
- The other eight locales are not started. G2.4 remains later work.
- Play privacy/consent and SDK initialization remain G2.5.

## Next phase

G2.3: international units and US/UK dictionaries. Do not start G2.3 or G2.5 from this closeout.
