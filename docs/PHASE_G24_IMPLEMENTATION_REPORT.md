# Phase G2.4 — International localization

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `2732a50556dd1685798dfcd51814c1181fbb0536`  
**Date:** 2026-12-07  
**Input:** G2.3 units/standards. Current request is the ten-locale catalog phase.

## What G2.4 changed

- Runtime locales: `ru`, `en`, `de`, `fr`, `es`, `pt-BR`, `it`, `pl`, `tr`, `ja`.
- Manual chips on More use native endonyms. System follow maps regional tags such as `de-AT`, `fr-CA`, `es-MX`, `pt-PT`, and `ja-JP`.
- Unsupported system languages still fall back to EN on Google Play and RU on RuStore.
- All 936 keys are present in every catalog, including guide, calculators, standards, errors, and accessibility labels.
- Dates, numbers, and skein plurals follow the active locale. Decimal comma is used by DE/FR/ES/pt-BR/IT/PL/TR; EN/JA keep a point.
- New projects, parts, counters, and quick-start names store the localized default for the language active at creation. Existing stored names are not rewritten. Display still translates recognized defaults.
- Screens already subscribed in G2.2/G2.3 continue to re-render on language change. Default quick-start and part/counter names are display-localized on cards, project detail, and the knitting screen.
- Buttons wrap to two lines. Tab labels use a smaller centered style for longer DE/FR/PL strings.
- Published privacy URLs remain RU for `ru` and EN for every other UI language. No new legal copy was written.
- Validator now checks all 10 locales for parity, placeholders, empty values, fallback, and Polish/Russian skein plural forms.
- Opaque `mNNNN` keys were not renamed.

Unchanged: SQLite schema 6, backup format 1, calculator formulas, SDK, ads, privacy text, multi-store identity, release name `Вязальня`.

## Catalog coverage

| Locale | Keys | Missing | Extra | Empty | Placeholders |
|---|---|---|---|---|---|
| ru | 936 | 0 | 0 | 0 | match |
| en | 936 | 0 | 0 | 0 | match |
| de | 936 | 0 | 0 | 0 | match |
| fr | 936 | 0 | 0 | 0 | match |
| es | 936 | 0 | 0 | 0 | match |
| pt-BR | 936 | 0 | 0 | 0 | match |
| it | 936 | 0 | 0 | 0 | match |
| pl | 936 | 0 | 0 | 0 | match |
| tr | 936 | 0 | 0 | 0 | match |
| ja | 936 | 0 | 0 | 0 | match |

## Terminology check

Spot-checked calculator and standards copy in every new locale.

| Locale | Knitting | Crochet | Gauge | Skein | Needles / hooks |
|---|---|---|---|---|---|
| de | Stricken | Häkeln | Maschenprobe | Knäuel | Nadeln / Häkelnadeln |
| fr | Tricot | Crochet | Échantillon de tricot | pelote | Aiguilles / Crochets |
| es | Tejido | Ganchillo | Tensión de tejido | ovillo | Agujas / Ganchillos |
| pt-BR | Tricô | Crochê | Tensão do tricô | novelo | Agulhas / Agulhas de crochê |
| it | Maglia | Uncinetto | Campione di maglia | gomitolo | Ferri / Uncinetti |
| pl | Dzianie | Szydełkowanie | Próbka ściegu | motek / motki / motków | Druty / Szydełka |
| tr | Örgü | Tığ işi | Örgü sıkılığı | yumak | Şiş / Tığ |
| ja | 編み物 | かぎ針編み | 編み物のゲージ | 玉 | 棒針 / かぎ針 |

Guide calculator examples keep the same stitch/row arithmetic as the metric formulas. US/UK stitch names in the standards screen remain the published CYC English terms; surrounding UI is localized. Industry yarn names such as DK, Worsted, and Jumbo stay as international labels.

Backup restore categorization still matches localized error stems. Technical tokens (`data.json`, `.knitbackup`, `archive_path`) stay untranslated.

## Cost display by store

Stored amounts, formulas, SQLite schema 6, and backup v1 are unchanged.
There is no currency setting, exchange rate, or extra dependency.

- RuStore still shows the `₽` mark on amounts and on the price field labels.
- Google Play shows the localized section title `Стоимость` / `Cost` and the same field captions without a currency symbol. Amounts are printed as locale numbers only. The user reads those numbers in their own local currency.
- Catalogs keep the RuStore `₽` strings. Play display strips that mark at runtime.

## Checks

| Check | Result |
|---|---|
| Targeted Jest: i18n, i18n-g24, units, calculators, numeric, guide | PASS |
| Follow-up cost display: i18n, i18n-g24, calculators | 3 suites / 73 tests PASS |
| Full Jest with `APP_VARIANT` / `APP_STORE` unset | 31 suites / 323 tests PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run validate:i18n` | PASS, 936 keys × 10 locales |

## Remaining limitations

- Physical-device overflow checks for long DE/FR/PL buttons and Japanese tab labels were not run. Layout wrap was added from catalog length review.
- CYC US/UK stitch names stay in English on the standards screen.
- Polish fractional skeins use the genitive-style form already used by the three catalog words; a fourth dedicated fractional form is not stored.
- Play cost labels follow the active UI language. They do not name a currency.
- Play listing/ASO strings for the new locales are not part of this in-app catalog phase.
- Consent, ads region, and SDK initialization remain later G2 work.

## Next phase

Do not start Play privacy/consent, ads/SDK, or listing upload from this closeout.
