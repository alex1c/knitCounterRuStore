# Google Play Data Safety — final answer table (target Play monetized build)

**Package:** `com.calculatorplatform.knitcounter`  
**Audience:** owner paste into Play Console → App content → Data safety  
**Target state:** Google Play production with **Yandex Mobile Ads 8.7.0** and **AppMetrica** active (`optionalAdsEnabled=true`, `optionalAnalyticsEnabled=true`) — **activated in G2.5.6c**  
**Privacy URLs (after Landing publish):** EN `https://forest-music.ru/privacy/knitcounter/` · RU `…/ru.html`  
**Sources cross-checked:** [Yandex Ads App Privacy](https://ads.yandex.com/helpcenter/en/dev/android/app-privacy-android), [AppMetrica Data safety](https://yandex.com/support/appmetrica-io/en/data-security/google-data-safety), Google Play Data safety form concepts, Knit consent policy v2  
**Do not copy** Shift Calendar answers verbatim.

## Overview answers

| Console question | Answer for target Play build | Evidence / notes |
|---|---|---|
| Does your app collect or share any of the required user data types? | **Yes** | Yandex Ads + AppMetrica send data off-device when initialized |
| Is all user data encrypted in transit? | **Yes** | Vendors state HTTPS/TLS (Ads) / AES-128 in transit (AppMetrica guidance) — owner VERIFY on vendor pages for pinned versions |
| Do you provide a way for users to request deletion? | **Yes** | Email `rustore-alex1c@yandex.ru` + clear app data / uninstall for local data |
| Independent security review? | **No** | |
| Account deletion URL | **N/A** | No accounts |

## Ads declaration (Play listing / Data safety ads form)

| Item | Answer |
|---|---|
| Contains ads | **Yes** (for the monetized Play AAB after gate flip) |
| Demand | Yandex Mobile Ads only |
| AdMob serving | No |
| UMP / Google-certified CMP | Not used for Yandex-only |

## Data types (combined Ads + AppMetrica + app)

Declare collection/sharing only for types that apply when SDKs run. Mark **optional** where users can withdraw analytics / refuse personalization.

| Data type | Collected? | Shared? | Optional? | Purpose(s) | Notes for Knit |
|---|---|---|---|---|---|
| Approximate location | **Owner VERIFY** | If yes → Yes (vendor) | Optional | Advertising / Analytics (vendor IP) | App never grants `locationConsent` / AppMetrica location tracking. Vendor may derive approx. location from IP — follow vendor tables for pinned versions |
| Precise location | **No** | No | — | — | `setLocationConsent(false)`; no GPS APIs |
| Name / email / phone / address / user IDs (account) | **No** | No | — | — | No accounts; not in AppMetrica events |
| Financial / health / messages / photos / contacts / calendar / files content | **No** (as developer collection) | No | — | — | Local SQLite / backup / picked patterns stay on-device unless user shares |
| App interactions (App activity) | **Yes** (when analytics granted) | Yes → AppMetrica | **Optional** | Analytics | Allowlisted custom events only |
| Crash logs | **Yes** (AppMetrica default) | Yes | Optional* | Analytics | Per AppMetrica guidance; *treat as tied to analytics SDK activation |
| Diagnostics / other app performance | **Yes** (AppMetrica default) | Yes | Optional* | Analytics | Device/OS/app technical info |
| Device or other IDs | **Yes** (Ads; possibly Analytics) | Yes | Optional for personalization path | Advertising; Analytics | Ads: AAID when permission present. Personalization gated by `setUserConsent`. Analytics IDs when analytics purpose granted |
| Advertising ID | **Yes** | Yes | Optional (personalization) | Advertising or marketing | Declare Advertising ID usage for Play ads builds |

\*AppMetrica vendor table marks these Yes under default config; Knit only initializes AppMetrica after store gate + analytics purpose grant (non-QA).

## Purposes checklist

| Purpose | Declare? |
|---|---|
| App functionality | No (for SDK off-device rows above) |
| Analytics | **Yes** (AppMetrica) |
| Developer communications | Optional / follow AppMetrica vendor row if Console requires |
| Advertising or marketing | **Yes** (Yandex Ads) |
| Fraud prevention / security | No (unless vendor forces — Knit does not add) |
| Personalization (in-app UX) | No |
| Account management | No |

## Consent / processing honesty (do not overclaim in Console free-text)

| Topic | Knit actual behavior (policy v2) |
|---|---|
| Monetization notice | Availability only — not personalization, not analytics |
| Personalization | Explicit grant → `setUserConsent(true)` |
| After personalization refuse | Ads may continue with `setUserConsent(false)` |
| Analytics withdraw | `setDataSendingEnabled(false)`; does not wipe vendor IDs |
| Global ads kill switch | None |
| Region signal | Play UNKNOWN availability-first; no Billing/GPS/GeoIP |
| CMP | Not required for Yandex-only |

## Owner VERIFY before Console submit

1. Re-open vendor Data safety pages for the **exact** native versions shipped in the Play AAB.  
2. Confirm Advertising ID + Contains ads answers match the monetized AAB.  
3. Confirm live Privacy Center EN/RU return 200 after Landing deploy.  
4. Do not submit this form for a Play build that still has `optionalAdsEnabled=false` unless answers are rewritten for that build.
