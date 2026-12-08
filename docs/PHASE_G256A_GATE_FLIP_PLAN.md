# Synchronous Play production gate flip plan

**Principle:** ads on by default where not prohibited; no new voluntary restrictions.  
**Status:** Executed in **G2.5.6c** (Privacy Center live; Play units `-7…-12` confirmed).  
**Hard stop (historical):** do **not** flip gates or ship a monetized Play AAB until Privacy Center is live **and** Play ad unit IDs are confirmed.

## Preconditions (ordered)

1. Landing publish of `docs/privacy-center/knitcounter/{index,ru}.html` (see publish instructions).  
2. Browser smoke: EN + RU URLs return 200; in-app privacy links still match.  
3. Owner confirms Play banner unit IDs (reuse `19973799` or new units).  
4. Data Safety answers prepared from `docs/PHASE_G256A_DATA_SAFETY_ANSWERS.md` for the **monetized** AAB.  
5. Fresh production `android/` prebuild (not stale QA applicationId).

## Single activation commit (same change-set)

Flip **all** of the following together — do not leave Play half-on:

| # | Location | Change |
|---|---|---|
| 1 | `src/config/store.ts` | `googleplay.optionalAdsEnabled: true` |
| 2 | `src/config/store.ts` | `googleplay.optionalAnalyticsEnabled: true` |
| 3 | `src/monetization/config.ts` | Only if Option B Play units — update `BANNER_PLACEMENTS` (or store-aware map) |
| 4 | Release validators / comments | Align any “Play ads off until G2.5” comments with the flip |
| 5 | Play Console | Contains ads = Yes; paste Data Safety for monetized build |
| 6 | Play listing | Privacy policy URL = EN Privacy Center canonical |

**Do not change in the flip commit:** consent architecture, `INTERSTITIAL_ENABLED` (stays false), RuStore paths, SQLite/backup, calculator domain.

## Runtime path after flip (already implemented)

1. Consent bootstrap (policy v2) before optional SDK init.  
2. Monetization notice → ads availability; personalization/analytics independent.  
3. `areStoreAdsEnabled()` / `areStoreAnalyticsEnabled()` open for googleplay.  
4. `initializeYandexAds` with honest `setUserConsent` + `setLocationConsent(false)`.  
5. Banners request via existing placement map; analytics only if purpose granted.

## QA after flip (before store submit)

| Check | Expected |
|---|---|
| Play QA / production build | Ads SDK initializes after notice |
| Refuse personalization | Ads may still request; `setUserConsent(false)` |
| Deny analytics | `setDataSendingEnabled(false)`; banners unaffected |
| RuStore regression | Unchanged revenue path + consent v2 controls |
| Interstitial | Still never shown |
| QA variant | Demo units; analytics no-op |

## Explicit non-actions until preconditions

- No `optionalAdsEnabled` / `optionalAnalyticsEnabled` flip in G2.5.6a  
- No APK/AAB in G2.5.6a  
- No UMP/AdMob/Billing/GeoIP additions
