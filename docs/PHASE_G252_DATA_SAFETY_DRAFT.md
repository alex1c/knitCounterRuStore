# Google Play Data Safety — DRAFT (Knit Counter / Вязальня) — G2.5.4 sync

**Package:** `com.calculatorplatform.knitcounter`  
**Status:** App-specific draft for owner Console paste — **not** submitted in G2.5.4  
**SDK pins:** Yandex Mobile Ads **8.7.0**; AppMetrica via `@appmetrica/react-native-analytics` **^4.2.0**  
**Privacy URLs:** EN `https://forest-music.ru/privacy/knitcounter/` · RU `…/ru.html`  
**Do not copy** Shift Calendar Console answers.

## High-level answers (draft)

| Question | Draft answer | Notes |
|---|---|---|
| Collects/shares data? | **Yes** when optional AppMetrica and/or Yandex Ads run | Local knitting projects / yarn / diary alone are on-device |
| Encrypted in transit? | **Yes** for HTTPS SDK traffic — VERIFY vendors | |
| User deletion request? | **Yes** — email `rustore-alex1c@yandex.ru` + local backup/delete | Local wipe ≠ vendor wipe; analytics withdraw stops sending, does not delete vendor IDs |
| Account deletion URL | N/A (no accounts) | |
| Independent security review? | No | |

## Categories (off-device)

| Category | Draft | Condition |
|---|---|---|
| App activity | Yes → AppMetrica | Analytics purpose **explicitly granted**; allowlisted events only |
| Device or other IDs | Likely Yes → SDKs | VERIFY vendor tables for pinned 8.7.0 / AppMetrica |
| Advertising ID | Yes → Yandex Ads (and possibly analytics) | When platform allows; personalization gated by `setUserConsent` |
| Approximate location | **Owner VERIFY** | App never grants location consent; IP residual possible at vendor |
| Personal info / project names / diary / yarn brands | **No** via app telemetry | Analytics denylist already in code |
| Photos / contacts / financial | No | Documents stay local |

## Ads declaration

**Contains ads:** **Yes** after G2.5.6c (`optionalAdsEnabled=true` on Google Play).  
Yandex-only demand. No AdMob. No UMP. Use `PHASE_G256A_DATA_SAFETY_ANSWERS.md` for Console paste.

## Consent / processing (G2.5.4 engineering)

| Topic | Actual behavior |
|---|---|
| Monetization notice | Ads availability ack only — **not** personalization, **not** analytics |
| Analytics | Independent durable purpose; `setDataSendingEnabled(false)` on deny/withdraw; does not gate banners |
| Personalization | Explicit grant only → `setUserConsent(true)`; notice never implies grant |
| Ads availability | No voluntary global ads kill switch; refuse personalization keeps lawful ads |
| After personalization refuse | Ads may still request with `setUserConsent(false)` |
| Region | RuStore → STANDARD; Play → UNKNOWN availability-first; no Billing/GPS/GeoIP |
| Backup | `privacy.consent.*` excluded from export and stripped on restore |
| Certified CMP | Not required for Yandex-only |

## Owner must VERIFY before Console submit

1. Vendor Data Safety pages for exact shipped native versions.
2. Final Ads + Advertising ID answers after Play ads activation decision.
3. Live Privacy Center pages after Landing deploy.
4. Keep interstitial disabled note out of user-facing policy (QA-FS-01 engineering mitigation).
