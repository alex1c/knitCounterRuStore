# Phase G2.5.1 — Monetization reuse and implementation plan

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `ce7f57148ca169442e47aecf79c2dd46b7be93ca`  
**Date:** 2026-12-07  
**Product code:** unchanged in this phase  
**Prerequisite:** G2.2–G2.4 ACCEPTED

## 1. Sources reviewed

| Source | Ref / evidence | Use |
|---|---|---|
| `alex1c/forestMusicDevTools` | `VERSION` **1.2.0**; policy commit `6a0abc5` | Owner-approved ads policy + Yandex Option F strategy + Privacy Center workflow |
| `alex1c/shiftCalendarRuStore` | `feature/google-play-adaptation` @ `1535abd` (includes accepted 9.5 `2c6c48d` / 9.8.1 `47d0da1`) | Regional engine, first-party consent, Data Safety method, manual init plugins, F4 activation notes |
| `alex1c/bloodPressureDiaryRuStore` | GitHub API **404** this session | Not re-fetched. Multi-store / fail-closed patterns already reused in G2.1 from prior inventory |
| This repo | Monetization under `src/monetization/**`, `src/components/ads/**`, `src/config/store.ts`, R3/G2.1 reports | Current RuStore runtime and Play gates |

G2.0 inventory already mapped portfolio constraints. This phase only refreshes monetization decisions needed for G2.5.2.

## 2. Accepted portfolio decisions (reuse)

### 2.1 Owner advertising policy (ForestMusic)

From `FORESTMUSIC_ADS_MONETIZATION_POLICY.md` (owner-approved):

1. Ads enabled by default where lawfully permitted.
2. No universal voluntary “disable all ads” kill switch.
3. Regional friction only when law / store / SDK requires it.
4. Separate **availability**, **personalization** (`setUserConsent`), and **analytics**.
5. Uncertain jurisdiction: keep lawful ads; do not treat `UNKNOWN` as EEA and do not treat `UNKNOWN` as free personalization consent.
6. No production Play ads until that app’s strategy and activation gates pass.
7. Forbidden without explicit owner approval: GPS/GeoIP for ads geo, paid CMP, AdMob demand, language/timezone/SIM as jurisdiction.

### 2.2 Yandex strategy — Option F (availability-first)

From DevTools `YANDEX_ADS_IMPLEMENTATION_STRATEGY.md` and Shift Calendar Phase 9.5 acceptance:

| Mode | Availability | Personalization | Notes |
|---|---|---|---|
| RuStore `STANDARD_AD_SUPPORTED` | On after monetization notice | `setUserConsent(true)` after notice ack | Keep current RuStore revenue path |
| Known EEA/UK/CH `CONSENT_REQUIRED` | On after personalization decision | From user grant/deny | Refuse → `setUserConsent(false)`; **keep requesting ads** (9.5 verified) |
| Play default / `UNKNOWN` `AVAILABILITY_FIRST` | On after notice | Default `false` until grant | `UNKNOWN ≠ EEA`; `UNKNOWN ≠` kill ads |
| US opt-out | Scaffold | Default on; honor opt-out | Activate only with counsel |
| BR | Treat as personalization consent until counsel | From choice | Prefer keep availability |

Hard SDK rules to keep:

- Pass honest `setUserConsent` every cold start before/with init.
- `setLocationConsent(false)` always (no geolocation product).
- Manual SDK init (`AUTOMATIC_SDK_INITIALIZATION=false`); AppMetrica easy-integration from ads SDK off.
- Pin **Yandex Mobile Ads 8.7.0**.
- Analytics independent of ads purpose.

### 2.3 CMP / UMP / AdMob

| Decision | Status |
|---|---|
| Google-certified CMP required for Yandex-only? | **No** (Shift Calendar launch decision) |
| First-party consent UI sufficient for Yandex-only? | **Yes** as engineering choice |
| UMP + AdMob Privacy & messaging | **PAUSED** by owner (2026-12-02); do not enable for Knit |
| Paid CMP / AdMob demand | Not approved |

### 2.4 Privacy Center + Data Safety method

- Policies live on ForestMusic Landing: Knit already has  
  `https://forest-music.ru/privacy/knitcounter/` and `…/ru.html`.
- Publish/update policy **before** enabling new Play consent/ads behavior.
- Data Safety is **app-specific**: inventory local SQLite / backup as on-device; declare Yandex Ads + AppMetrica / Advertising ID from vendor tables for **8.7.0**. Do not copy Shift Calendar Console answers.

### 2.5 What Knit already has (keep)

| Component | Location | Status |
|---|---|---|
| Store gates `optionalAdsEnabled` / `optionalAnalyticsEnabled` | `src/config/store.ts` | Play **false** until G2.5 acceptance |
| Manual Yandex init plugin | `plugins/withYandexAdsManualInit.js` | Present |
| Consent-ordered init with `setUserConsent(false)` + `setLocationConsent(false)` | `src/monetization/ads/yandexAdsNative.ts` | RuStore path |
| Banner placements + production units | `src/monetization/config.ts` | `R-M-19973799-1…3,5,6` |
| Sticky `AppBanner` + focus/retry/impression gates | `src/components/ads/AppBanner.tsx` | Present |
| Interstitial disabled | `INTERSTITIAL_ENABLED = false` | Keep (QA-FS-01) |
| QA isolation | `APP_VARIANT=qa`, demo units, analytics no-op on QA | Keep |
| SDK pin | `yandex-mobile-ads` **8.7.0** | Keep |

## 3. Accepted sibling components vs unclosed / non-portable items

### Reuse without rework (adapt text/IDs only)

- ForestMusic owner policy + Option F mode matrix.
- First-party consent / monetization notice UX pattern (Shift Calendar `ConsentModal`, privacy settings split: personalization ≠ ads kill switch).
- Regional policy **engine concepts** (`STANDARD` / `CONSENT_REQUIRED` / `AVAILABILITY_FIRST` / opt-out scaffold).
- Manual init + ads/AppMetrica meta-data separation.
- Privacy Center publishing workflow.
- Data Safety drafting method (inventory → Console answers).
- Multi-store / QA isolation already in Knit.

### Do **not** transfer as Knit G2.5 defaults

| Item | Why |
|---|---|
| Shift Calendar `modules/play-billing-country` | G2 locked: no Play Billing / GeoIP / GPS. Knit Play region stays **UNKNOWN** unless owner later authorizes a non-geo signal |
| UMP module / AdMob app id | Owner-paused; not needed for Yandex-only |
| Shift Calendar F4 “deny/pending → no SDK init” as the only path | Conflicts with accepted Option F / Phase 9.5 **serve-after-refuse**. For Knit prefer availability-first + honest `setUserConsent(false)` |
| Shift Calendar Play unit IDs `-7…-12` | Different cabinet app; Knit keeps `19973799` map unless owner creates Play-specific units |
| Interstitial re-enable | QA-FS-01 still open |
| Copy-paste Data Safety answers | Must be Knit-specific |
| Unaccepted SDK experiments (e.g. 8.7.1) | Stay on 8.7.0 |

### Open portfolio / Knit backlog (do not silently “fix” in G2.5.2)

| ID | Status | G2.5 treatment |
|---|---|---|
| QA-FS-01 | OPEN, mitigated | Interstitial stays disabled |
| ADS-NOFILL-CLASSIFICATION | P3 | Separate later |
| ADS-BANNER-5-MONITORING | OPEN | Traffic monitoring after publish |
| Play Billing country for Knit | Not authorized | UNKNOWN availability-first |
| Counsel items (ePrivacy AAID, 152-FZ edges, US/LGPD) | Open legal | Listed in §7 |

## 4. Knit banner placement map

Runtime placements (`BANNER_PLACEMENTS`):

| Placement | Unit | Used by |
|---|---|---|
| `projects` | `R-M-19973799-1` | Today, Projects tab, project detail/form/rules/diary/statistics |
| `yarn` | `R-M-19973799-2` | Yarn tab/detail/form, **More** tab |
| `calculators` | `R-M-19973799-3` | Calculators hub + every calculator via `CalculatorLayout` |
| `knitting` | `R-M-19973799-5` | Knit screen sticky slot (`reserveSlot`) |
| `documents` | `R-M-19973799-6` | Document/PDF viewer sticky slot |

### Screen map

| Screen | Banner | Notes |
|---|---|---|
| Today (`(tabs)/index`) | `projects` | In-flow via `Screen`; empty Today intentionally keeps scroll + banner |
| Projects list | `projects` | |
| Project detail / form / rules / diary / statistics | `projects` | |
| Yarn list / detail / form | `yarn` | |
| More | `yarn` | Shares yarn unit (not a dedicated “more” unit) |
| Calculators hub + 8 calculators | `calculators` | |
| Knit | `knitting` | Custom footer slot; reserved height |
| Document viewer | `documents` | Custom footer slot; reserved height |
| Privacy | **none** | Protected / policy surface |
| Backup | **none** | Critical flow |
| Guide index / section | **none** | Reading / help |
| Standards | **none** | Reference |

### Why a banner may be absent (checklist)

1. **Store gate:** `areStoreAdsEnabled() === false` (current Google Play builds).
2. **SDK not initialized / not ready:** Play path; or RuStore init failure.
3. **No `banner` prop** on `Screen` (privacy, backup, guide, standards).
4. **Screen not focused** / native view unmounted (`AppBanner` focus session).
5. **Keyboard open** → collapsed / interrupted sticky size.
6. **Load failure / no-fill** → collapsed after retries (`BANNER_RETRY_DELAYS_MS`); knitting `-5` historically no-fill classified coarsely (P3).
7. **`disabled` prop** or interstitial/app-inactive interactions (interstitial itself is off).
8. **Demo vs production unit mismatch** in QA vs release.
9. **Layout:** banner is in-flow under content; user may need to scroll on tall screens (Today was fixed to keep banner in flow).

G2.5.2 must not “fix absence” by enabling Play ads before consent/privacy gates.

## 5. Target posture for «Вязальня» G2.5

| Channel | Ads | Analytics | Consent UX | Region signal |
|---|---|---|---|---|
| RuStore | Keep on | Keep on (non-QA) | Monetization notice if missing; no ads kill switch; `setUserConsent(true)` after STANDARD ack | Store heuristic RU |
| Google Play | Stay **off** until G2.5.2 acceptance + owner activation | Stay **off** until same gate | First-party notice + personalization control for UNKNOWN/EEA override; analytics independent | **UNKNOWN** (no Billing) |
| QA both stores | Demo units; Play still uninitialized until gates | No-op analytics on QA | Same UX in demo where ads enabled | Explicit `EXPO_PUBLIC_PRIVACY_REGION` for forced EEA QA only |

Locked:

- Interstitial **disabled**
- SDK **8.7.0**
- No geolocation
- No new CMP/AdMob/UMP dependency
- Consents independent (ads personalization ≠ analytics ≠ language ≠ units)
- Revenue-first / availability-first under Option F

## 6. G2.5.2 implementation plan (next phase)

**Goal:** Implement first-party Play monetization compliance **without** enabling production Play ads/analytics yet, and without Billing.

### 6.1 Concrete files (expected)

| Area | Likely files |
|---|---|
| Regional policy (no Billing) | New `src/privacy/regional-ads-policy.ts` (port concepts from Shift Calendar; strip Billing imports) |
| Consent persistence / types | New `src/privacy/consent-*.ts` or extend `src/privacy/policy.ts` |
| SDK bridge | `src/monetization/ads/yandexAdsNative.ts`, bootstrap `src/monetization/bootstrap.ts` |
| UI | New consent/monetization notice modal; privacy settings controls on `src/app/privacy.tsx` / More |
| Store gates | `src/config/store.ts` stays Play ads/analytics **false** until final activation sub-step |
| Copy | i18n catalogs for notice/consent strings (reuse locales; no mass mNNNN rename) |
| Tests | Policy matrix Jest; init order; analytics independence; Play gate still closed |
| Docs | Privacy Center update plan + Data Safety draft checklist (content may land G2.5.3) |

### 6.2 Acceptance criteria for G2.5.2

1. RuStore regression: banners still initialize; `setLocationConsent(false)`; interstitial still off.
2. Google Play build: ads/analytics **still not** initialized (`optionalAdsEnabled/AnalyticsEnabled` remain false **or** equivalent fail-closed gate until owner activation checklist is checked in-report).
3. Policy engine: RuStore → STANDARD; Play default → AVAILABILITY_FIRST/UNKNOWN; forced EEA override → CONSENT_REQUIRED.
4. Personalization refusal does **not** introduce a global ads kill switch; runtime documents `setUserConsent(false)` while availability remains allowed under Option F.
5. Analytics purpose is independently grantable/withdrawable (or explicitly deferred with owner note) and does not gate banners.
6. No GPS/GeoIP/Billing/UMP modules added.
7. QA APK path remains isolated (demo units / QA applicationId).
8. Targeted Jest + typecheck + lint pass; no production AAB required in 5.2 unless owner asks.
9. Legal open questions listed below remain explicitly unresolved (not silently closed).

### 6.3 Suggested 5.2 task slices

1. Port regional policy + persistence **without** Play Billing.
2. Wire monetization notice / personalization UI + honest SDK consent bridge (behind Play still-off gate for production init).
3. Privacy screen / settings alignment + i18n strings.
4. Tests + G2.5.2 report; owner checklist for later activation (cabinet, Data Safety, `optionalAdsEnabled` flip).

## 7. Remaining legal / owner questions

1. Approve Option F as **Knit Counter** implementation strategy (portfolio policy exists; per-app checkbox still needed).
2. Without Billing, is Play **UNKNOWN + availability-first** accepted long-term, or will owner later authorize a privacy-minimizing country signal?
3. Counsel confirmation for EEA ePrivacy / AAID when serving with `setUserConsent(false)`.
4. 152-FZ / RuStore disclosure updates when Play consent UI ships.
5. US state “share” / opt-out activation timing.
6. Brazil LGPD basis beyond personalization consent.
7. Whether Knit needs Play-specific Yandex units or continues shared `19973799` map.
8. Data Safety final Console wording after consent UI lands (draft method only in 5.2).
9. When (if ever) to revisit interstitial QA-FS-01.

## 8. Explicit non-goals of G2.5.1 / early G2.5.2

- No product code changes in 5.1 (this document only).
- No enabling Play ads/analytics in 5.1.
- No APK/AAB, no full audit, no interstitial re-enable.
- No transfer of unaccepted or paused sibling decisions (UMP, Billing country for Knit, AdMob).

## 9. Next action

Start **G2.5.2** from this plan: first-party regional/consent implementation for Knit under Option F, Play channel kept off until owner activation gates.
