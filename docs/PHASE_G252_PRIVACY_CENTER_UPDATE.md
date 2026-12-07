# G2.5.2 — Privacy Center update (draft for Landing publish)

**App:** Вязальня / Vyazalnya (`com.calculatorplatform.knitcounter`)  
**URLs:** EN `https://forest-music.ru/privacy/knitcounter/` · RU `…/ru.html`  
**Status:** Draft copy for ForestMusic Landing — **not published in this phase**  
**Trigger:** Publish **before** flipping Play `optionalAdsEnabled` / `optionalAnalyticsEnabled`

## Required content updates (owner / Landing)

1. State that the free app is **ad-supported** (Yandex Mobile Ads **8.7.0**).
2. Separate **advertising availability**, **ad personalization** (`setUserConsent`), and **AppMetrica analytics**.
3. Clarify that refusing personalization **does not** disable all ads under Option F; less personalized requests may continue with `setUserConsent(false)`.
4. Clarify that a monetization notice is **not** GDPR-style personalization consent.
5. State **no geolocation** is granted to the ads SDK (`setLocationConsent(false)`).
6. State analytics is independently grantable / withdrawable in Privacy settings.
7. Keep local-first product data (SQLite / backup) as on-device; contact `rustore-alex1c@yandex.ru` for data questions.
8. Do **not** claim Google-certified CMP / UMP / AdMob for this Yandex-only build.
9. Do **not** claim Play Billing country as jurisdiction (Knit has no Billing module).

## Channels

| Channel | When to refresh |
|---|---|
| RuStore listing privacy URL | After Landing publish |
| Google Play Data safety + store listing | After Landing publish and before Play ads activation |
| In-app Privacy screen | Already links to published URLs; consent controls added in G2.5.2 |

## Open legal items (unchanged from G2.5.1 §7)

Leave counsel items open; do not overclaim NPA, ePrivacy AAID, 152-FZ edges, US opt-out, or LGPD beyond the engineering posture above.
