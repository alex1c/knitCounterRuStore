# Phase G2.5.2 — Monetization and Consent Foundation

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `bede1b11b215d4e63856f5b031bcad9e244cde2b`  
**Date:** 2026-12-07  
**Plan:** `docs/PHASE_G251_MONETIZATION_PLAN.md` §6

## Summary

Implemented Option F first-party consent foundation for «Вязальня» **without** enabling Google Play production ads/analytics, without Billing/GeoIP/GPS/UMP/AdMob/CMP, and without changing SQLite domain schema, backup format, calculators, or non-consent product UI.

## What landed

| Area | Files |
|---|---|
| Regional policy | `src/privacy/regional-ads-policy.ts` |
| Consent policy / types / persistence | `src/privacy/consent-policy.ts`, `consent-types.ts`, `consent-persistence.ts` |
| Orchestrator + SDK bridge | `src/privacy/consent-controller.ts`, `sdk-consent-bridge.ts` |
| UI | `ConsentModal.tsx`, `ConsentSettings.tsx`, `ConsentHost.tsx`; wired in `_layout.tsx` + `privacy.tsx` |
| SDK / bootstrap | `yandexAdsNative.ts`, `bootstrap.ts`, `InterstitialAdService.ts`, `AnalyticsService.ts` |
| Backup strip | `applyBackup.ts` strips `privacy.consent.*` |
| i18n | 20 named `consent.*` keys × 10 locales |
| Docs | Privacy Center update draft, Data Safety draft, this report |
| Tests | `src/privacy/__tests__/*`, updated Play SDK gate tests |

## Policy matrix (runtime)

| Signal | Mode | Notes |
|---|---|---|
| RuStore (no override) | `STANDARD_AD_SUPPORTED` | Monetization notice; `setUserConsent(true)` after notice via STANDARD default; notice ≠ personalization consent claim |
| Google Play default | `UNKNOWN` → `AVAILABILITY_FIRST` | Notice unlocks availability; personalization stays false until granted |
| `EXPO_PUBLIC_PRIVACY_REGION=EEA` | `CONSENT_REQUIRED` | Personalization + analytics choices; refuse → `setUserConsent(false)` + serve-after-refuse |
| US override | `REGIONAL_OPT_OUT_REQUIRED` | Scaffolded; counsel activation still open |

## Hard constraints kept

- Play `optionalAdsEnabled` / `optionalAnalyticsEnabled` = **false**
- Yandex Mobile Ads **8.7.0**, banner IDs `R-M-19973799-*`, interstitial **disabled**
- `setLocationConsent(false)` every cold start
- Consent before `MobileAds.initialize`; no ad init while pending / `mayInitialize=false`
- Personalization refuse is **not** a global ads kill switch
- Analytics purpose independent of ads availability
- QA isolation unchanged (demo units / QA analytics no-op)
- No AAB / Play production activation in this phase

## Verification

| Gate | Result |
|---|---|
| Targeted Jest (`privacy/*`, `play-sdk-gate`) | **PASS** (22 tests) |
| `npm run typecheck` | **PASS** |
| `npm run lint` | **PASS** |
| `npm run validate:i18n` | **PASS** (956 keys × 10) |
| Store config source checks (ads/analytics off, no Billing/CMP/GeoIP) | **PASS** inside `validate:release-config` |
| Ambient `android/` applicationId still QA from prior prebuild | **FAIL** on full release-config native id check — unrelated to G2.5.2 product code; no production AAB built |

## Legal / owner items still open (G2.5.1 §7)

1. Per-app Option F checkbox for Knit Counter  
2. Long-term UNKNOWN without Billing vs future non-geo signal  
3. Counsel: ePrivacy / AAID with `setUserConsent(false)`  
4. 152-FZ / RuStore disclosure refresh after Landing publish  
5. US opt-out activation timing  
6. Brazil LGPD basis  
7. Shared vs Play-specific Yandex units  
8. Final Data Safety Console wording after Privacy Center publish  
9. QA-FS-01 interstitial revisit  

## Owner activation checklist (later — not this phase)

1. Publish Privacy Center updates from `docs/PHASE_G252_PRIVACY_CENTER_UPDATE.md`.  
2. Finalize / paste Data Safety from `docs/PHASE_G252_DATA_SAFETY_DRAFT.md` (verify vendor tables for 8.7.0).  
3. Confirm Yandex cabinet units for Play (keep `19973799` or create Play-specific).  
4. Owner-approve flipping `STORE_CONFIGS.googleplay.optionalAdsEnabled` / `optionalAnalyticsEnabled`.  
5. QA: RuStore notice → banners; forced EEA refuse → ads still request with consent false; Play build still gated until flip.  
6. Only then build/sign Play AAB and submit.

## Explicit non-goals completed as non-goals

- No Play production ads/analytics activation  
- No interstitial re-enable  
- No Billing / UMP / AdMob / paid CMP  
- No GPS / GeoIP  
- No product calculator / SQLite / backup format changes  
