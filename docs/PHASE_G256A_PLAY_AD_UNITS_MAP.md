# Google Play ad placements map — Knit Counter / Вязальня

**Status:** Connection map for Play activation. **Do not flip store gates** until Privacy Center is live and Play unit IDs are confirmed in the Yandex cabinet.  
**SDK:** Yandex Mobile Ads **8.7.0**  
**Current production cabinet app id:** `19973799` (shared with RuStore today)  
**Interstitial:** remains **disabled** (`INTERSTITIAL_ENABLED=false`, QA-FS-01)

## Placement → unit → UI connection

| Placement key | Current unit ID | Wired in | Screens / surfaces |
|---|---|---|---|
| `projects` | `R-M-19973799-1` | `Screen banner="projects"` via `AppBanner` | Today (`(tabs)/index`), Projects list, project detail/form/rules/diary/statistics |
| `yarn` | `R-M-19973799-2` | `Screen banner="yarn"` | Yarn list/detail/form, More tab |
| `calculators` | `R-M-19973799-3` | `CalculatorLayout` → `Screen banner="calculators"` | Calculators hub + all calculator screens |
| `knitting` | `R-M-19973799-5` | `AppBanner placement="knitting" reserveSlot` | Knit screen sticky footer |
| `documents` | `R-M-19973799-6` | `AppBanner placement="documents" reserveSlot` | Document / PDF viewer sticky footer |
| interstitial (kept off) | `R-M-19973799-4` | `InterstitialAdService` gated by `isInterstitialEnabled()` | Not shown in 1.1.0 product path |

## Code connection points (no code change in G2.5.6a)

| Layer | Path | Role at Play flip |
|---|---|---|
| Store gate | `src/config/store.ts` → `STORE_CONFIGS.googleplay.optionalAdsEnabled` | Must become `true` with analytics gate |
| Runtime gate | `src/config/active-store.ts` → `areStoreAdsEnabled()` | Reads store config |
| Unit map | `src/monetization/config.ts` → `BANNER_PLACEMENTS` | Resolve production IDs (or Play-specific map if owner creates new units) |
| Banner UI | `src/components/ads/AppBanner.tsx` | Requests unit when SDK ready + focused |
| Init | `src/monetization/bootstrap.ts` + `yandexAdsNative.ts` | Consent-ordered init after notice / policy allow |
| Consent | `src/privacy/*` policy v2 | Availability vs personalization vs analytics |

## Screens intentionally without banners

Privacy, Backup, Guide (+ sections), Standards — no `banner` prop / no sticky slot.

## Play-specific unit decision (owner)

| Option | Action |
|---|---|
| **A — reuse `19973799`** | Keep `BANNER_PLACEMENTS` as-is for Play AAB |
| **B — new Play units** | Create `-7…` (or new app) in cabinet; update `BANNER_PLACEMENTS` or add store-aware resolver **in the activation commit**, not before Privacy Center publish |

QA builds continue to use official Yandex demo banner IDs via `shouldUseDemoAdUnits()`.

## Fill / absence checklist (unchanged)

Store gate off · SDK not ready · no banner prop · unfocused · keyboard · no-fill / load fail · interstitial disabled · demo vs production mismatch.
