# Phase G2.3 — International units and knitting standards

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `017090dfe610ff49bbd770c63d5588d660db3a29`  
**Date:** 2026-12-07  
**Input:** G2.2 accepted. Current request is the units/standards phase from the G2 program. Master plan numbering still lists units as G2.5; this implementation follows the explicit G2.3 request.

## What G2.3 changed

- Independent Metric/Imperial preference stored in existing `app_settings` as `ui.units`. Language, store, and consent stay separate. Default is metric. Schema stays 6.
- Central exact conversions: `1 in = 2.54 cm`, `1 oz = 28.349523125 g`, `1 yd = 0.9144 m`, craft gauge `4 in = 10.16 cm`.
- Canonical storage remains centimetres, grams, and metres. Intermediate conversions are not rounded.
- Gauge, stitches-for-width, rows-for-height, finished size, yarn required/enough/substitution, yarn form, yarn cards, and yarn detail convert at the input/output boundary.
- Field values keep a canonical metric value while the UI is in imperial, so repeated unit switches reformat from storage and do not accumulate display-rounding error.
- Calculator explanations and results hide when language or units change, then regenerate on the next calculation.
- Screens, tab/stack titles, calculator layout, yarn/project cards, reserve/picker/prompt/diary/document/chart helpers, and the database gate subscribe to i18n so language switches re-render immediately.
- New projects, default parts, default counters, and quick-start projects write localized names only at creation. Existing stored names are not rewritten. Display still translates recognized RU/EN defaults.
- New copy uses named keys only. Opaque `mNNNN` keys were not renamed.
- Number input still accepts comma or dot. Empty, incomplete, and invalid values fail validation.

## Dictionary sources

| Dictionary | Source | Treatment |
|---|---|---|
| Needle metric / US | [CYC hooks and needles](https://www.craftyarncouncil.com/standards/hooks-and-needles) | Copied published millimetre and US rows, including rows with no US number |
| Needle UK | [KnitPro needle sizes](https://www.knitpro.eu/en/blog/knitting-needle-sizes) | Filled only where KnitPro publishes an explicit UK value. `9 mm` and `10 mm` stay empty because the table and prose disagree (`UK 0` vs `UK 000`) |
| Regular crochet hooks | CYC hooks and needles | Metric and US only. CYC does not publish UK hook letters, so every UK cell is empty |
| Steel hooks | [CYC steel hooks](https://www.craftyarncouncil.com/standards/steel-crochet-hook-crochet-thread-sizes) | Copied published millimetre and US rows, including duplicate millimetres |
| Yarn weight 0–7 | [CYC yarn weight system](https://www.craftyarncouncil.com/standards/yarn-weight-system) | Categories, 4 in gauge windows, recommended needles/hooks |
| US/UK crochet terms | [CYC crochet abbreviations](https://www.craftyarncouncil.com/standards/crochet-abbreviations) | Stitch names plus gauge/tension wording |
| Standards index | [CYC standards](https://www.craftyarncouncil.com/standards/) | Entry point for the tables above |

No missing UK correspondence was invented.

## Storage and calculation invariants

- SQLite schema remains **6**. Backup format remains **1**.
- Yarn metadata still stores integer grams and metres. Imperial ounces/yards convert to metric first; rounding happens only at that integer storage boundary.
- Existing metric calculator formulas still receive centimetres, grams, and metres.
- Metric display of existing calculations keeps the previous metric rounding.
- Price stays in stored minor units. No FX conversion.
- SDK, ads, privacy, multi-store, and release identity are unchanged.
- Runtime languages remain RU and EN.

## Checks

| Check | Result |
|---|---|
| Targeted Jest: units, i18n, calculators, numeric, guide | PASS |
| Full Jest with `APP_VARIANT` / `APP_STORE` unset | 30 suites / 315 tests PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run validate:i18n` | PASS, 936 RU / 936 EN keys, leftover 0 |

## Remaining limitations

- UK needle sizes are incomplete where KnitPro does not publish a unique value. UK hook letters are absent because CYC does not publish them.
- Yarn integer storage can change a converted imperial entry by up to 0.5 g or 0.5 m when saved.
- Display formatting rounds for the screen only. Canonical values used after a unit switch stay unrounded.
- Guide examples and imported PDFs remain in their stored language and metric wording.
- Currency remains RUB. Locale money formatting and FX are later work.
- The other eight languages are not started.
- Physical-device Metric/Imperial walkthrough was not run in this phase.
- Master plan G2.4 locales and later privacy/consent work remain out of scope.

## Next phase

Do not start the remaining eight languages, Play privacy/consent, ads/SDK, or release identity changes from this closeout.
