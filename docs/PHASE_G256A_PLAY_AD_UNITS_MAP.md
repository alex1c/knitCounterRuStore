# Google Play ad placements map — Knit Counter / Вязальня

**Status:** G2.5.6c activated — Play production units wired; store gates open.  
**SDK:** Yandex Mobile Ads **8.7.0** (unchanged)  
**Yandex cabinet app id:** `19973799`  
**Interstitial:** remains **disabled** (`INTERSTITIAL_ENABLED=false`, QA-FS-01)

## Placement → unit → UI connection

| Placement key | RuStore unit | Google Play unit | Wired in | Screens / surfaces |
|---|---|---|---|---|
| `projects` | `R-M-19973799-1` | `R-M-19973799-7` | `Screen banner="projects"` via `AppBanner` | Today, Projects list, project detail/form/rules/diary/statistics |
| `yarn` | `R-M-19973799-2` | `R-M-19973799-8` | `Screen banner="yarn"` | Yarn list/detail/form, More tab |
| `calculators` | `R-M-19973799-3` | `R-M-19973799-9` | `CalculatorLayout` → `Screen banner="calculators"` | Calculators hub + all calculator screens |
| `knitting` | `R-M-19973799-5` | `R-M-19973799-10` | `AppBanner placement="knitting" reserveSlot` | Knit screen sticky footer |
| `documents` | `R-M-19973799-6` | `R-M-19973799-11` | `AppBanner placement="documents" reserveSlot` | Document / PDF viewer sticky footer |
| interstitial (kept off) | `R-M-19973799-4` | `R-M-19973799-12` | `InterstitialAdService` gated by `isInterstitialEnabled()` | Not shown in 1.1.0 product path |

## Code connection points

| Layer | Path | Role |
|---|---|---|
| Store gate | `src/config/store.ts` → `STORE_CONFIGS.googleplay.optionalAdsEnabled` | **true** after G2.5.6c |
| Analytics gate | `STORE_CONFIGS.googleplay.optionalAnalyticsEnabled` | **true** (QA still no-op via `areStoreAnalyticsEnabled`) |
| Runtime gate | `src/config/active-store.ts` → `areStoreAdsEnabled()` | Reads store config |
| Unit map | `src/monetization/config.ts` → store-aware `BANNER_PLACEMENTS` / `GOOGLEPLAY_BANNER_PLACEMENTS` | Active store selects IDs |
| Banner UI | `src/components/ads/AppBanner.tsx` | Requests unit when SDK ready + focused |
| Init | `src/monetization/bootstrap.ts` + `yandexAdsNative.ts` | Consent-ordered init after notice / policy allow |
| Consent | `src/privacy/*` policy v2 | Availability vs personalization vs analytics |

## Screens intentionally without banners

Privacy, Backup, Guide (+ sections), Standards — no `banner` prop / no sticky slot.

## QA / demo

Isolated QA builds continue to use official Yandex demo banner IDs via `shouldUseDemoAdUnits()`. Analytics remains no-op on QA for both stores.
