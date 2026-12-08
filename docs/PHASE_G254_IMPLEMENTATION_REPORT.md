# Phase G2.5.4 — Consent acceptance fixes

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `f9b40e6dbc8351c54235b1a92b0a96377785eea5`  
**Date:** 2026-12-08  
**Audit input:** DeepSeek G2.5.3 — REJECT

## Summary

Fixed REJECT items without enabling Play production SDKs: honest AppMetrica transmission control, no synthetic ads grants, STANDARD notice ≠ personalization/analytics, independent purpose controls, backup export exclusion, persistence retry, and `app_open` dedupe. Owner rule preserved: refuse personalization does not kill lawful ads.

## Fixes mapped to audit

| # | Fix |
|---|---|
| 1 | `setAnalyticsTransmissionEnabled` uses AppMetrica `setDataSendingEnabled` + `pauseSession`/`resumeSession`; reports gated; vendor ID wipe **not** claimed |
| 2 | `setPersonalizationDecision` / `withdrawOptionalConsent` keep `current.ads` (no `?? 'granted'`) |
| 3 | STANDARD: `showPersonalizationControl=true`, `personalizationRequiresExplicitGrant=true`, `setUserConsent` only when `personalization==='granted'` |
| 4 | `acknowledgeMonetizationNotice()` no longer grants analytics |
| 5 | Privacy Center + Data Safety drafts synced |
| 6 | `privacy.consent.*` filtered from backup **export**; restore strip retained |
| 7 | `persistError` + `retryConsentPersist`; `Analytics.appOpen` once per process |

## Policy version

`CONSENT_POLICY_VERSION` bumped to **2** (forces re-confirm for installs that stored v1).

## Verification

| Gate | Result |
|---|---|
| Targeted Jest (privacy, analytics consent, backup consent, play-sdk-gate, monetization config) | **PASS** (43) |
| `npm run typecheck` | **PASS** |
| eslint on changed paths | **PASS** |
| `npm run validate:i18n` | **PASS** (959 keys × 10) |
| Store source checks (Play ads/analytics off, no Billing/CMP/GeoIP) | **PASS** |
| Full `validate:release-config` native applicationId | **FAIL** (stale QA `android/` — ambient, not G2.5.4 product defect) |
| Production AAB / Play SDK activation | **NOT TESTED** (out of scope) |
| Device AppMetrica buffer flush after `setDataSendingEnabled(false)` | **NOT TESTED** (API-wired; device QA later) |

## Owner activation checklist (3 gates only)

1. **Privacy Center published** — Landing EN/RU updated from `docs/PHASE_G252_PRIVACY_CENTER_UPDATE.md` (G2.5.4 sync).  
2. **Data Safety ready** — Console draft from `docs/PHASE_G252_DATA_SAFETY_DRAFT.md` verified against vendor tables for SDK **8.7.0**.  
3. **Play store gates flip** — owner approves `optionalAdsEnabled` + `optionalAnalyticsEnabled` on Google Play config, then QA refuse-personalization + analytics withdraw, then AAB.

Legal §7 items remain open. Interstitial stays disabled. No Play SDK activation in this phase.
