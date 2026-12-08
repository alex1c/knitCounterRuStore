# Privacy Center update — superseded by G2.5.6a ready files

**Status:** Content requirements below are implemented in publish-ready HTML.  
**Use:** `docs/privacy-center/knitcounter/index.html` + `ru.html`  
**Publish:** `docs/PHASE_G256A_PUBLISH_INSTRUCTIONS.md`

## Requirements (consent policy v2) — satisfied in G2.5.6a HTML

1. Free app is ad-supported (Yandex Mobile Ads **8.7.0**) where lawfully permitted.  
2. Separate advertising availability, ad personalization (`setUserConsent`), and AppMetrica analytics.  
3. Monetization notice is **not** personalization consent and **not** analytics consent.  
4. `setUserConsent(true)` only after explicit personalization grant.  
5. Refusing personalization does **not** disable all lawful ads (`setUserConsent(false)` may continue).  
6. No geolocation to ads SDK (`setLocationConsent(false)`).  
7. Analytics independently grantable/withdrawable; deny uses `setDataSendingEnabled(false)`; no vendor ID wipe claim.  
8. Local-first product data; consent not in backup export.  
9. Contact `rustore-alex1c@yandex.ru`.  
10. No Google-certified CMP / UMP / AdMob for Yandex-only.  
11. No Play Billing country as jurisdiction.

## Trigger

Publish Landing **before** flipping Play `optionalAdsEnabled` / `optionalAnalyticsEnabled` (see `PHASE_G256A_GATE_FLIP_PLAN.md`).
