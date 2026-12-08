# Phase G2.5.6c — Google Play monetization activation

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `d2f4654abfb3d4806701a8c52ec14716d52e6b7b`  
**Result SHA:** `1c2569df6c7d0855e1417c2cbf810be1fa2ada36`  
**Date:** 2026-12-08  
**Plan:** `PHASE_G256A_GATE_FLIP_PLAN.md`  
**Preconditions:** Privacy Center EN/RU live; owner approved Play units `-7…-12` and monetization activation.

## Summary

Synchronous Play gate flip: `optionalAdsEnabled` / `optionalAnalyticsEnabled` opened for Google Play, store-aware production ad units wired (`R-M-19973799-7…12`), RuStore IDs unchanged, interstitial still disabled, consent policy v2 and QA demo/analytics no-op preserved. **No APK/AAB, no SDK version bump, no SQLite/backup/calculator/consent-architecture changes.**

## Code changes

| Area | Change |
|---|---|
| `src/config/store.ts` | `googleplay.optionalAdsEnabled=true`, `optionalAnalyticsEnabled=true` |
| `app.config.ts` | Mirrors both-store ads on; analytics off only for QA |
| `src/monetization/config.ts` | `GOOGLEPLAY_BANNER_PLACEMENTS` `-7…-11`; interstitial reserve `-12`; RuStore `-1…-6`/`-4` unchanged; resolvers store-aware |
| `scripts/validate-release-config.cjs` | Expects Play gates on + Play unit IDs; source stage ignores stale gitignored `android/` |
| Tests | Play init/consent/analytics/config/expo-config expectations updated for open gates |
| Docs | Gate-flip status, Play units map, Data Safety draft/answers synced to monetized config |

## Play production units (owner)

| Placement | Play unit |
|---|---|
| Main / projects | `R-M-19973799-7` |
| Yarn | `R-M-19973799-8` |
| Calculators | `R-M-19973799-9` |
| Knitting | `R-M-19973799-10` |
| PDF / documents | `R-M-19973799-11` |
| Interstitial (disabled) | `R-M-19973799-12` |

## Guardrails kept

- Consent v2: notice ≠ personalization ≠ analytics  
- Analytics independent; withdraw → `setDataSendingEnabled(false)` (no vendor wipe claim)  
- `INTERSTITIAL_ENABLED=false` both stores  
- QA → demo banner IDs + analytics no-op  
- Yandex Mobile Ads **8.7.0** unchanged  
- No Billing / UMP / AdMob / GeoIP

## Data Safety

`PHASE_G256A_DATA_SAFETY_ANSWERS.md` matches the activated monetized Play config (**Contains ads = Yes**).  
`PHASE_G252_DATA_SAFETY_DRAFT.md` updated to the same Contains-ads answer. Owner still VERIFIES vendor pages for pinned SDK versions before Console paste.

## Verification

| Check | Result |
|---|---|
| Targeted Jest (store, play-sdk-gate, expo-config, monetization config, consent, sdk-init-order, analytics-consent, phase-r323) | **PASS** (62) |
| `npm run typecheck` | **PASS** |
| `npm run lint` | **PASS** |
| `npm run validate:i18n` | **PASS** (961 keys) |
| `validate:release-config:rustore` (source) | **PASS** |
| `validate:release-config:googleplay` (source) | **PASS** |

## Explicit non-goals (honored)

- No APK/AAB build (physical QA via Codex next)  
- No SDK upgrades  
- No SQLite / backup / calculator / consent architecture edits  

## Next steps

1. Fresh production `android/` prebuild for Google Play (clear stale QA applicationId).  
2. Play QA APK → notice, NPA refuse, analytics deny, RuStore regression, interstitial never shown.  
3. Paste Data Safety + Contains ads = Yes; privacy URL = EN Privacy Center.  
4. Production AAB only after QA pass.
