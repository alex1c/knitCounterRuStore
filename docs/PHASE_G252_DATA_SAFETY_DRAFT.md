# Google Play Data Safety — DRAFT (Knit Counter / Вязальня)

**Package:** `com.calculatorplatform.knitcounter`  
**Status:** App-specific draft for owner Console paste — **not** submitted in G2.5.2  
**SDK pins:** Yandex Mobile Ads **8.7.0**; AppMetrica via `@appmetrica/react-native-analytics` **^4.2.0**  
**Privacy URLs:** EN `https://forest-music.ru/privacy/knitcounter/` · RU `…/ru.html`  
**Do not copy** Shift Calendar Console answers.

## High-level answers (draft)

| Question | Draft answer | Notes |
|---|---|---|
| Collects/shares data? | **Yes** when optional AppMetrica and/or Yandex Ads run | Local knitting projects / yarn / diary alone are on-device |
| Encrypted in transit? | **Yes** for HTTPS SDK traffic — VERIFY vendors | |
| User deletion request? | **Yes** — email `rustore-alex1c@yandex.ru` + local backup/delete | Local wipe ≠ vendor wipe |
| Account deletion URL | N/A (no accounts) | |
| Independent security review? | No | |

## Categories (off-device)

| Category | Draft | Condition |
|---|---|---|
| App activity | Yes → AppMetrica | Analytics purpose granted; allowlisted events only |
| Device or other IDs | Likely Yes → SDKs | VERIFY vendor tables for pinned 8.7.0 / AppMetrica |
| Advertising ID | Yes → Yandex Ads (and possibly analytics) | When platform allows |
| Approximate location | **Owner VERIFY** | App never grants location consent; IP residual possible at vendor |
| Personal info / project names / diary / yarn brands | **No** via app telemetry | Analytics denylist already in code |
| Photos / contacts / financial | No | Documents stay local |

## Ads declaration

**Contains ads:** **No** for current Play builds (`optionalAdsEnabled=false`).  
When owner activates Play ads: **Yes**, Yandex-only demand. No AdMob. No UMP.

## Consent / processing (G2.5.2 engineering)

| Topic | Actual behavior |
|---|---|
| Analytics | Independent durable purpose; does not gate banners |
| Personalization | Maps to `setUserConsent`; notice ≠ personalization consent |
| Ads availability | No voluntary global ads kill switch |
| After personalization refuse | Ads may still request with `setUserConsent(false)` when policy allows |
| Region | RuStore → STANDARD; Play → UNKNOWN availability-first; no Billing/GPS/GeoIP |
| Certified CMP | Not required for Yandex-only |

## Owner must VERIFY before Console submit

1. Vendor Data Safety pages for exact shipped native versions.
2. Final Ads + Advertising ID answers after Play ads activation decision.
3. Live Privacy Center pages after Landing deploy.
4. Keep interstitial disabled note out of user-facing policy (QA-FS-01 engineering mitigation).
