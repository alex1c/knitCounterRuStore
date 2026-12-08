# Privacy Center update (draft for Landing publish) — G2.5.4 sync

**App:** Вязальня / Vyazalnya (`com.calculatorplatform.knitcounter`)  
**URLs:** EN `https://forest-music.ru/privacy/knitcounter/` · RU `…/ru.html`  
**Status:** Draft copy for ForestMusic Landing — **not published in this phase**  
**Trigger:** Publish **before** flipping Play `optionalAdsEnabled` / `optionalAnalyticsEnabled`

## Required content updates (owner / Landing)

1. State that the free app is **ad-supported** (Yandex Mobile Ads **8.7.0**) wherever ads are lawfully permitted.
2. Separate **advertising availability**, **ad personalization** (`setUserConsent`), and **AppMetrica analytics**.
3. State clearly that the first-run **monetization notice is not** personalization consent and **not** analytics consent.
4. `setUserConsent(true)` only after the user **explicitly grants** personalization in Privacy settings (or CONSENT_REQUIRED first-run choices).
5. Clarify that refusing personalization **does not** disable all lawful ads; requests may continue with `setUserConsent(false)`.
6. State **no geolocation** is granted to the ads SDK (`setLocationConsent(false)`).
7. Analytics is independently grantable / withdrawable; deny uses AppMetrica `setDataSendingEnabled(false)` (stops sending, including queued local reports). This does **not** claim deletion of vendor device identifiers.
8. Keep local-first product data (SQLite / backup) as on-device; consent decisions are **not** included in backup export.
9. Contact `rustore-alex1c@yandex.ru` for data questions.
10. Do **not** claim Google-certified CMP / UMP / AdMob for this Yandex-only build.
11. Do **not** claim Play Billing country as jurisdiction (Knit has no Billing module).

## Channels

| Channel | When to refresh |
|---|---|
| RuStore listing privacy URL | After Landing publish |
| Google Play Data safety + store listing | After Landing publish and before Play ads activation |
| In-app Privacy screen | Links to published URLs; consent controls updated in G2.5.4 |

## Open legal items (unchanged from G2.5.1 §7)

Leave counsel items open; do not overclaim NPA, ePrivacy AAID, 152-FZ edges, US opt-out, or LGPD beyond the engineering posture above.
