# Phase G2.1 — Multi-store foundation

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `26afb7b137435fc9b79198f4c02d8a407eec1c8f`  
**Date:** 2026-12-07

## Reused accepted patterns

- BP Diary / Shift Calendar `APP_STORE=rustore|googleplay` fail-closed production resolution.
- Central `src/config/store.ts` plus runtime `active-store.ts` reading Expo `extra.storeId`.
- Expo `app.config.ts` overlay; TypeScript from `src/` is not imported there.
- Shift Calendar isolated QA: `APP_VARIANT=qa`, separate `applicationId`, demo ads, production namespace unchanged.
- CNG metadata: source checks always; generated Gradle checks fail closed when the native file is required and missing.
- ForestMusic DevTools 1.6.0: no Billing, GeoIP, CMP, AdMob, or UMP in this phase.

## What G2.1 changed

- Build-time and runtime store flavor for RuStore and Google Play.
- Store-specific listing URLs, privacy URLs, and SDK gates.
- Google Play ads and analytics initialization stay off until G2.5.
- RuStore keeps the current Yandex banner IDs, AppMetrica init, and `setUserConsent(false)` path.
- Interstitial remains disabled in both stores.
- Isolated QA profiles: `com.calculatorplatform.knitcounter.qa` and official demo unit IDs.
- Store config validator and a preliminary 16 KB native check.

Unchanged: `applicationId` `com.calculatorplatform.knitcounter`, SQLite schema 6, backup format 1, UI copy, product flows, dependencies, `main`, `release/rustore-1.1.0`.

## Release and QA profiles

| Profile | Env | applicationId | Ads / analytics | Ad units |
|---|---|---|---|---|
| RuStore production | `APP_VARIANT=production APP_STORE=rustore` | `com.calculatorplatform.knitcounter` | on | production `R-M-19973799-*` |
| Google Play production | `APP_VARIANT=production APP_STORE=googleplay` | `com.calculatorplatform.knitcounter` | off until G2.5 | unused while ads stay off |
| RuStore QA | `APP_VARIANT=qa APP_STORE=rustore` | `com.calculatorplatform.knitcounter.qa` | on | official demo IDs |
| Google Play QA | `APP_VARIANT=qa APP_STORE=googleplay` | `com.calculatorplatform.knitcounter.qa` | off until G2.5 | demo IDs reserved, SDK not initialized |

Production Expo config fails closed when `APP_STORE` is missing.

## Checks

| Check | Result |
|---|---|
| Targeted Jest | 7 suites / 44 tests PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `validate:release-config:rustore` | PASS |
| `validate:release-config:googleplay` | PASS |
| Existing merged release manifest | `minSdk 24`, `targetSdk 36`; no location/camera/mic/notifications; `SYSTEM_ALERT_WINDOW` removed |
| Packaged 64-bit release `.so` | 48/48 PT_LOAD align 16384 |
| Production AAB | not built |

Native evidence uses the existing local RuStore 1.1.0 prebuild tree. A Play prebuild was not run in G2.1.

## Risks

- Play listing URL is a template and is not verified live.
- Play ads/analytics stay uninitialized, so Play QA cannot yet prove banner fill.
- Privacy screens still show the current RuStore RU policy URL. Store-specific URLs are in config for a later UI/i18n phase.
- `allowBackup="true"` remains as in the current RuStore binary.
- Unused `expo-sqlite` optional prebuilts `libsql_experimental.so` and `vec.so` are 4 KB aligned and are **not** present in the packaged release libs. Recheck after the next Play/native rebuild.
- QA `applicationId` rewrite happens only on the next `APP_VARIANT=qa` prebuild.

## Next

G2.2 i18n architecture. G2.5 remains the Play consent/compliance gate before enabling Play ads or analytics.
