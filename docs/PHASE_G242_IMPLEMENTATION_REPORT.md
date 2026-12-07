# Phase G2.4.2 — Targeted acceptance fixes

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `0ce4f1985c73cb8143ad32da5a5d69c3f5acdcfe`  
**Date:** 2026-12-07  
**Input:** G2.4.1 REJECT, three P2 defects.

## Fixes

### P2-1 — `INSTALL_FAILED_CONFLICTING_PROVIDER`

`@config-plugins/react-native-blob-util` wrote `blob_provider_authority` from `android.package` (namespace). QA only rewrites Gradle `applicationId` to `*.qa`, so both APKs claimed `com.calculatorplatform.knitcounter.blobs`.

Fix: Expo plugin `plugins/withApplicationIdProviderAuthorities.js` injects into `defaultConfig`:

```gradle
resValue "string", "blob_provider_authority", applicationId + ".blobs"
```

This follows the resolved `applicationId` after `withQaApplicationId` and survives `expo prebuild --clean`.

Other merged providers already used `${applicationId}.*` (blob-util FileProvider, WebView, Expo FileSystem, Expo Sharing). The plugin fails prebuild if a hardcoded non-applicationId authority appears in the app manifest providers it can see.

### P2-2 — Imperial calculator explanations

Default stitches-for-width (20 sts / 10 cm → 48 cm → 96) showed `18.9 in × 2 = 96` because density stayed sts/cm while lengths switched to inches.

Fix: density is computed in the active length unit (`sts/in` / `rows/in`). Result stays 96. Catalog keys `m0034`/`m0035` take `{p3}` for the unit; `m0050`/`m0054` no longer hardcode `cm` beside an already localized `{p1}`; `calc.perCm` takes `{p2}` for cm/in.

### P2-3 — Editable numeric fields

Added `formatEditableNumber` with `useGrouping: false`. Canonical unit-bound inputs use it so EN/DE/RU fields never insert thousand separators. Result/explanation formatting still may group. Dot/comma parsing via `parseFlexibleNumber` unchanged.

## Unchanged

SQLite schema 6, backup v1, currency policy, SDK, ads, privacy, formulas’ stitch results, no production AAB, translation P3 backlog.

## Checks

| Check | Result |
|---|---|
| Targeted Jest: g242, units, numeric, calculators | 4 suites / 79 tests PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm run validate:i18n` | PASS, 936 keys × 10 |
| QA `expo prebuild` (local Expo CLI) | PASS — plugin injected after `applicationId` |
| QA `:app:processReleaseMainManifest` | PASS |
| Generated `blob_provider_authority` | `com.calculatorplatform.knitcounter.qa.blobs` |
| QA merged provider authorities | All follow `*.qa` applicationId |

## QA merged provider authorities

Verified after QA prebuild + `processReleaseMainManifest`:

- `BlobProvider` → `@string/blob_provider_authority` → generated `com.calculatorplatform.knitcounter.qa.blobs`
- `RNCWebViewFileProvider` → `com.calculatorplatform.knitcounter.qa.fileprovider`
- `ReactNativeBlobUtil FileProvider` → `com.calculatorplatform.knitcounter.qa.provider`
- `FileSystemFileProvider` → `com.calculatorplatform.knitcounter.qa.FileSystemFileProvider`
- `SharingFileProvider` → `com.calculatorplatform.knitcounter.qa.SharingFileProvider`

## Remaining

- Translation P3 items stay in backlog.
- Physical device reinstall of QA beside production still recommended once a QA APK is built outside this phase.
