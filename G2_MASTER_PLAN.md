# G2 master plan — Google Play adaptation

**Phase:** G2.0 inventory only  
**Date:** 2026-12-07  
**Branch:** `feature/google-play-adaptation`  
**Repository:** `alex1c/knitCounterRuStore`  
**Inventory baseline (main / closeout):** `b83ac3a4e7ed81d27b26604444b6fee081ddbf39`  
**Frozen RuStore 1.1.0 built source:** `0816e08b9200d110674d246718e7154fa79f494f`  
**Release branch retained:** `release/rustore-1.1.0` at `b83ac3a` (docs closeout). Product code on that branch stays frozen at `0816e08`.

This document is the G2 program plan. G2.0 changes documentation only.

## 1. Goal and locked constraints

Prepare one codebase for RuStore and Google Play, with international UI and craft-unit display.

Locked identity and data:

- `applicationId` / package: `com.calculatorplatform.knitcounter`
- SQLite schema **6** and `.knitbackup` format **1** remain compatible with RuStore 1.0.0 / 1.1.0 data
- RuStore listing, production signing path, Yandex Mobile Ads 8.7.0, AppMetrica, and banner placements stay in the shared codebase
- Interstitial remains disabled (`INTERSTITIAL_ENABLED = false`) until QA-FS-01 re-enable conditions are met

Out of G2 scope unless the owner later reverses the constraint:

- Geolocation, GeoIP, GPS, location consent
- Google Play Billing, IAP, `play-billing-country`
- New advertising, analytics, CMP, AdMob, or UMP SDKs
- Developer-hosted accounts, cloud sync, or any new server infrastructure
- Merge to `main`, RuStore publication changes, or Play Console upload

ForestMusic DevTools **1.6.0** (`a17760f`) is the current portfolio standard. Shift Calendar Play work that depends on Billing country is recorded as a later optional owner decision, not as a G2 implementation item.

## 2. Verified starting state

| Check | Result |
|---|---|
| `git fetch origin` | `main`, `origin/main`, `release/rustore-1.1.0`, and `origin/release/rustore-1.1.0` all resolve to `b83ac3a` |
| R3.4 | Closeout docs present: [docs/PHASE_R34_RELEASE_CLOSEOUT.md](docs/PHASE_R34_RELEASE_CLOSEOUT.md). Status **SUBMITTED FOR MODERATION** on 2026-12-07. **PUBLISHED** is unconfirmed |
| Built artifact | AAB SHA-256 `a2e44adac08aba8061e2d16c48fa7e463236d2c490fca68abc4a48d703dab284`; tag `rustore-v1.1.0` must keep pointing at `0816e08` |
| Tests at release | 266/266, typecheck, lint in R3.3; R3.3.1 signed AAB and upgrade QA |
| Working tree | Untracked `.qa-tmp/` and `release-artifacts/vyazalnya-1.1.0-v2.aab.sha256` only; those stay uncommitted |
| Feature branch | Created from verified `main` at `b83ac3a` |

Open release items that remain in the shared backlog:

| ID | Status | G2 treatment |
|---|---|---|
| QA-FS-01 | OPEN, mitigated | Interstitial stays off. Re-enable only under [R3.2.3](docs/PHASE_R323_IMPLEMENTATION_REPORT.md#re-enable-conditions) |
| ADS-NOFILL-CLASSIFICATION | P3 / OPEN | Separate later fix. Keep `-5` 204 / `no_ads` distinct from network and SDK failures |
| ADS-BANNER-5-MONITORING | OPEN | Wait for publication / traffic. No artificial clicks |
| RELEASE-MODERATION | OPEN | RuStore publication confirmation stays owner/ops work and does not block G2 inventory |

## 3. Reuse from ForestMusic and sibling apps

Only accepted sibling patterns are in scope. Current local checkouts at inventory time:

| Source | Inspected ref | Role for Knit Counter |
|---|---|---|
| `forestMusicDevTools` | `feature/google-play-visual-assets` / `a17760f`, VERSION **1.6.0** | Playbooks: Play publication, CNG metadata, Yandex first-party consent, ads availability-first, Privacy Center |
| `shiftCalendarRuStore` | `feature/google-play-adaptation` / `1535abd` (includes accepted 9.8.1 `47d0da1`) | Multi-store config, i18n architecture, CNG validators, prepare-store-native rollback, Data Safety draft method |
| `bloodPressureDiaryRuStore` | `master` / `5d3b59f` plus closed-alpha docs from `0931b72` | `APP_STORE` fail-closed config, 4-locale completeness tests, Play closed-alpha checklist method, account-eligibility preflight |

### Reuse

| Area | Accepted pattern | Knit Counter adaptation |
|---|---|---|
| Multi-store | `APP_STORE=rustore\|googleplay`, fail closed in production, central `src/config/store.ts` | Add flavor metadata, store URLs, listing names, privacy URL choice. Keep one `applicationId` |
| Store-native prep | Shift Calendar `scripts/prepare-store-native.cjs` transactional backup/rollback (9.8.1) | Use the rollback design if a Play-only native module is later authorized. Current G2 excludes Billing, so the first Play flavor can stay Yandex-only without that module |
| CNG metadata | DevTools `EXPO_CNG_RELEASE_METADATA.md`; Shift Calendar `tests/release/metadata.test.ts` | Source-level checks always; generated `android/` checks fail closed after prebuild |
| i18n core | Shift Calendar `src/i18n/{locale,translate,format,provider}` and catalog completeness | Same architecture. Locales required here: RU, EN, DE, FR, ES, pt-BR, IT, PL, TR, JA. Shift Calendar currently ships RU/EN/DE/ES/FR/pt-BR/IT/PL/TR/ID and has no JA catalog |
| i18n completeness | BP Diary `assertCatalogCompleteness()` against the Russian baseline | Required gate for every new catalog |
| Privacy center | Published EN index + RU page on `forest-music.ru` | Knit URLs already exist: `https://forest-music.ru/privacy/knitcounter/` and `…/ru.html` |
| Ads / consent baseline | Yandex only; manual init; honest `setUserConsent` every cold start; `setLocationConsent(false)`; availability-first | Current RuStore app still uses `setUserConsent(false)` with no personalization UI. Play needs the first-party regional UI from DevTools 9.5, without adding Billing |
| Regional ads policy | Shift Calendar `REGIONAL_ADS_POLICY.md` and Phase 9.5 matrix | Map STANDARD / CONSENT_REQUIRED / OPT_OUT / AVAILABILITY_FIRST. Without Billing, Play country remains **UNKNOWN** unless a later owner decision authorizes a non-geo signal |
| Data Safety method | App-specific inventory; local SQLite is not “collected” when it stays on device; declare SDK IDs and Advertising ID | Do not copy Shift Calendar or BP Diary Console answers |
| Release signing | External keystore, never debug fallback; Play App Signing decision before first enrollment | Existing `withVyazalnyaReleaseSigning.js` and cert `C1:34:95:5E:…:80:92` may be the upload key after an owner decision |
| Permissions audit | Merged-manifest evidence, strip `SYSTEM_ALERT_WINDOW`, no location permissions | Current merged release manifest already removes overlay and has no location/camera/mic |

### Do not reuse as Knit Counter behavior

- BP Diary health declarations, health reminders, and organization-account incident. Knit Counter is a craft utility. Gate 0 still records Play account type before listing work.
- BP Diary `allowBackup=false` as an automatic copy. Knit Counter merged release manifest currently has `android:allowBackup="true"`. G2 must audit Auto Backup against local SQLite and `.knitbackup` before changing the flag, and must keep user-initiated backup compatible.
- Shift Calendar Play Billing country module, IAP, ICS/PDF export modules, and Indonesian locale as a Knit requirement.
- UMP / AdMob plans. Portfolio status is paused.
- Unaccepted experiments, including Yandex RN/Android 8.7.1. Current supported pair remains 8.7.0 / 8.7.0.

## 4. Current product inventory

### 4.1 Localization surface

There is no i18n layer today. About **87** `src` files contain Cyrillic. Guide copy lives in `src/guide/sections.ts` (13 sections). Calculator explanations and unit labels are generated in domain code with `ru-RU` formatting.

| Surface | Current source | Localization note |
|---|---|---|
| Tabs / stack titles | `src/app/(tabs)/_layout.tsx` and screen files | Hardcoded Russian |
| Today / Projects / Yarn / Calculators / More | Tab screens | Hardcoded Russian |
| Project, knit, rules, diary, statistics, documents | Project routes and components | Hardcoded Russian; row-rule engine has Russian instruction text |
| Yarn inventory | `src/app/yarn/*`, `src/utils/yarnQuantity.ts`, `src/utils/yarnDisplay.ts` | Metric labels: г, м, мотков, ₽ |
| Calculators hub and 8 calculators | `CALCULATOR_ROUTES` + screens + domain engines | Titles, errors, and step explanations are Russian and metric |
| Domain dictionaries | `src/domain/labels.ts` | Craft types, statuses, project-type presets, default part/counter names |
| Quick start | `QUICK_START_PROJECT_NAME = 'Моё вязание'` | Created names persist in SQLite. Localization must not rewrite stored user data |
| Guide | `src/guide/sections.ts` | Metric examples: 20 stitches = 10 cm, grams, meters |
| Backup UI and errors | `src/app/backup.tsx`, `src/backup/*` | Russian UI; archive format itself is language-neutral |
| Privacy / More | `src/app/privacy.tsx`, `src/privacy/policy.ts` | In-app Russian screen plus published RU/EN URLs |
| Activation | `src/activation/*` | Russian first-run copy |
| Dates | `src/utils/localDates.ts`, `formatDateTimeRu` | Hardcoded `ru-RU` and Russian month names |
| Numbers / money | `formatNumberRu`, `toLocaleString('ru-RU')`, `formatMoneyMinor` | Decimal comma; money assumes RUB |
| Notifications | none | No `expo-notifications` and no local reminder scheduler. Do not add a notification SDK for G2 |
| User PDFs | `LocalPdfViewer` + `react-native-pdf` | Viewer chrome is Russian. User PDF bytes stay unchanged |
| App display name | `app.json` name `Вязальня` | Play listing needs a localized title plan; package stays the same |

Persisted Russian defaults (`Основная часть`, `Ряд`, project-type presets, quick-start name) remain stored values. UI may translate labels for display. Existing backups must restore the stored strings as written.

### 4.2 Units, storage, and formulas

Canonical storage is metric and currency-minor integers. International display must convert at the UI/formula boundary and write the same metric fields.

| Quantity | Stored / calculated as | Current UI | Planned display |
|---|---|---|---|
| Length / gauge width / height | centimetres (`*Cm`) | `см` | `cm` or `in` (1 in = 2.54 cm) |
| Yarn weight | grams (`weightPerSkeinG`) | `г` | `g` or `oz` (1 oz = 28.349523125 g) |
| Yarn length | metres (`lengthPerSkeinM`) | `м` | `m` or `yd` (1 yd = 0.9144 m) |
| Gauge | stitches/rows per 10 cm | «петель / 10 см» | metric locales: per 10 cm. Imperial display: per 4 in, using the craft convention 4 in = 10.16 cm and showing both the converted count and the 10 cm equivalent |
| Yarn stock | milliskeins, 1000 = 1 skein | Russian plural «моток/мотка/мотков» | Locale-aware skein wording |
| Price | minor units, currently treated as kopecks | `₽` | Locale currency formatting. No FX conversion and no new currency SDK |
| Needle / garment sizes | not modeled | none | US/UK needle tables and clothing-size charts are a later product decision. G2 localization uses knitting/crochet terms, not a new size database |

Calculator engines (metric formulas stay authoritative):

| Calculator | Formula / rule | Unit touchpoints |
|---|---|---|
| Gauge | `stitches / widthCm * 10`, same for rows | sample cm → later inch input converted to cm before the formula |
| Stitches for width | `desiredWidth * gaugeStitches / gaugeWidth`, optional repeat + edge stitches | cm |
| Rows for height | `desiredHeight * gaugeRows / gaugeHeight`, optional row repeat | cm |
| Finished size | `stitches * gaugeWidth / gaugeStitches` (inverse) | cm |
| Yarn required | grams or metres mode, reserve %, `ceilSkeins`, optional skein cost | g / m, ₽ |
| Yarn substitution | length-based replacement, reserve, optional replacement weight | m / g |
| Yarn enough | milliskein stock vs required skeins, grams, or metres | g / m / skeins |
| Increases / decreases | integer Bresenham distribution | stitch counts only |

`parseFlexibleNumber` already accepts comma or dot. Locale formatting must move from hardcoded `ru-RU` to the active UI locale, while stored ISO timestamps and milliskein integers stay unchanged.

US/UK terminology to plan in catalogs, without changing craft codes `knitting` / `crochet`:

| Concept | RU | EN / US | UK notes |
|---|---|---|---|
| knit | спицами | knitting | same |
| crochet | крючком | crochet | same |
| stitches | петли | stitches | UK patterns may say “sts” |
| rows | ряды | rows | same |
| gauge | плотность | gauge / tension | UK “tension” is a catalog alias, not a new craft type |
| yarn / skein | пряжа / моток | yarn / skein or ball | keep milliskein storage |
| needle / hook | спицы / крючок | needle / hook | size tables later |

## 5. Google Play requirement snapshot

Sources checked 2026-12-07: Android Developers target-API page (updated 2026-12-04), Play Console target-API article, Android 16 KB page-size guide, Play Data safety article, Expo SDK 57 `expo-build-properties` defaults.

| Requirement | Current evidence | G2 action |
|---|---|---|
| Target API 36 for new Play apps / updates after 2026-08-31 | Merged release manifest: `minSdk 24`, `targetSdk 36`. Expo 57 docs default `compileSdkVersion` / `targetSdkVersion` to 36 | Reconfirm `compileSdk` / `targetSdk` on the first Play prebuild |
| 16 KB page size for native code targeting API 35+ | R3.3.1 checked 96 native ELF files across four ABIs on the 1.1.0 AAB. Play will refuse updates that lack 16 KB support starting **2027-02-01** | Re-run ELF alignment on the Play AAB. Keep 64-bit ABIs |
| 64-bit | Release architectures include `arm64-v8a` and `x86_64` | Keep all four current ABIs unless a later size decision is approved |
| Permissions | Merged release: `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`, `WAKE_LOCK`, `VIBRATE`, `DOWNLOAD_WITHOUT_NOTIFICATION`, `READ/WRITE_EXTERNAL_STORAGE` maxSdk 32, `AD_ID`, install-referrer bind, app signature permission. `SYSTEM_ALERT_WINDOW` removed. No location, camera, microphone, notifications | Audit storage permissions against SAF/document picker. Declare Advertising ID. Do not add location |
| SDK | Expo 57.0.19, RN 0.86.3, Yandex Mobile Ads 8.7.0, AppMetrica `^4.2.0`, PDF / blob-util / sqlite | No new SDK. Pin and document the shipped native versions for Data Safety |
| Signing | `withVyazalnyaReleaseSigning.js` reads external `vyazalnya-release.jks`. Release cert SHA-256 matches the 1.0.0 / 1.1.0 RuStore baseline | Owner decides Play App Signing vs upload-key reuse before first Play enrollment. Never commit JKS or passwords |
| Data Safety | Not drafted for this package. Current RuStore card omits AppMetrica / Ads details | App-specific form after SDK inventory. Local projects/yarn/diary/PDF stay on-device unless a transfer path is found |
| Privacy | Published ForestMusic pages exist. In-app screen is Russian and still describes `setUserConsent(false)` with no ads/analytics switches | Update policy and Data Safety together when Play consent UI ships |
| Ads declaration | Yandex banners enabled; interstitial disabled | Play listing: contains ads = Yes |
| Auto Backup | Merged manifest `allowBackup="true"` | G2 privacy/native phase must record the Play backup decision without breaking `.knitbackup` |

Eligibility preflight: confirm personal vs organization Play account before listing, screenshots, or closed testing. Knit Counter is not a health app; the BP Diary organization-account rejection is a process lesson, not a Knit classification.

## 6. Localization plan

Required UI languages: **RU, EN, DE, FR, ES, pt-BR, IT, PL, TR, JA**.

Architecture:

1. Extract a typed catalog with Russian as the completeness baseline.
2. Keep system-follow plus manual override, stored in existing `app_settings` keys so the SQLite schema stays at 6.
3. Resolve UI language independently from ads/privacy region. Language never implies country, consent, or store.
4. Format dates, times, numbers, and money with the active locale. Keep UTC ISO storage and local-calendar keys.
5. Translate guide, calculators, backup errors, privacy, and listing metadata. Leave user-created project names, notes, and imported PDF text as stored.
6. Ship EN + catalog completeness before the remaining eight locales. JA is a new catalog; reuse Shift Calendar locale plumbing, not its ID locale.
7. Plural rules: Russian 3-form skein words, Polish/other Slavic forms, Japanese measure words as catalog functions.
8. Store listing copy follows [GOOGLE_PLAY_ASO.md](https://github.com/alex1c/forestMusicDevTools) rules: no invented search volume, no unshipped features, 10 locale listings after in-app strings freeze.

Fallback: missing keys fall back to EN, then RU. Completeness tests fail the build if any required locale is incomplete at the localization gate.

## 7. Phases, dependencies, risks, acceptance

```text
G2.0 inventory (this)
  -> G2.1 eligibility + store flavor
      -> G2.2 i18n architecture + RU extraction
          -> G2.3 EN localization
              -> G2.4 remaining 8 locales
          -> G2.5 units / number / date display
      -> G2.6 Play privacy, consent, regional ads (no Billing)
      -> G2.7 native Play audit (API, 16 KB, permissions, signing, backup)
          -> G2.8 Data Safety, listing, closed-test candidate
              -> G2.9 Play QA / owner Console gate
```

| Phase | Depends on | Work | Acceptance |
|---|---|---|---|
| **G2.0** | R3.4 closeout on `main` | This inventory and plan | Docs-only commit on `feature/google-play-adaptation`. Product code and `release/rustore-1.1.0` unchanged |
| **G2.1** | G2.0, owner Play account type | `APP_STORE` flavor, store config, fail-closed production resolution, CNG metadata tests. RuStore default remains explicit | RuStore flavor still builds with current package/version identity. Play flavor embeds `googleplay` and Play listing URLs only when verified |
| **G2.2** | G2.1 | i18n runtime, RU catalog extraction, settings key, no visible RU regression | Current Russian UI, guide, calculators, backup, privacy still match today’s copy. Tests cover locale resolve and catalog completeness |
| **G2.3** | G2.2 | EN UI, guide, calculators, privacy screen, number/date formatting | EN device locale shows English. Stored data and `.knitbackup` round-trip. RuStore RU remains default/fallback for `ru` |
| **G2.4** | G2.3 | DE, FR, ES, pt-BR, IT, PL, TR, JA catalogs and listing strings | Completeness gate passes for all 10 locales. No leftover hardcoded Russian on those screens |
| **G2.5** | G2.2; can overlap G2.3–G2.4 | Metric storage + imperial display conversions; locale money/number format | Formulas still compute in cm/g/m. 10 cm ↔ 4 in display is documented and tested. Existing metric projects/yarn restore unchanged |
| **G2.6** | G2.1, DevTools 1.6.0 consent standard | First-party Play consent UI, regional mode without GPS/GeoIP/Billing, honest `setUserConsent`, analytics independent of ads. RuStore keeps availability-first behavior | No new SDK. UNKNOWN is not treated as EEA. Ads remain available after personalization refusal where policy allows. Interstitial still disabled |
| **G2.7** | G2.1 | Play prebuild audit: target/compile 36, 16 KB ELF, merged permissions, production signing, Auto Backup | Merged Play manifest target 36; native libs 16 KB aligned or a recorded SDK blocker; no debug signing; backup decision documented |
| **G2.8** | G2.3+, G2.6, G2.7 | App-specific Data Safety draft, privacy-page update, Play listing/ASO for required locales | Draft matches shipped SDKs and local-only craft data. Owner can paste Console answers |
| **G2.9** | G2.8 | Physical QA, closed-test AAB, owner Console checklist. No publication unless asked | QA covers RU RuStore regression + Play EN first launch, consent, banners, knit/PDF, backup restore. QA-FS-01 and P3 remain open unless separately fixed |

### Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| Play Billing country vs G2 constraint | Portfolio Play consent can use ephemeral Billing `countryCode`; this program forbids Billing | Ship UNKNOWN availability-first until the owner authorizes Billing or another accepted signal |
| RuStore regression | Shared codebase must keep the live RuStore app | Flavor tests + RU golden copy + backup upgrade path on every G2 phase |
| Stored Russian defaults | Quick-start and default part names are data | Translate chrome only; never rewrite restored SQLite strings |
| Imperial rounding | 4 in is 10.16 cm; craft gauge is often quoted per 4 in | Convert input to cm, keep metric formulas, document display rounding |
| Auto Backup | `allowBackup=true` can copy SQLite off-device via Android backup | Explicit Play/privacy decision; keep `.knitbackup` as the user-controlled path |
| Play App Signing | Distributed Play cert may differ from the RuStore cert | Owner decision before first enrollment; record both fingerprints |
| Consent UI vs current RuStore privacy text | Current app has no ads/analytics switches | Change privacy text, Data Safety, and SDK calls in the same phase |
| Interstitial / no-fill | QA-FS-01 and P3 no-fill are still open | Keep interstitial off; do not block G2 localization on those defects |
| Stale `PRODUCT_SCOPE.md` | Phase 0 still says Russian-only and “no banner in active knitting” | Later docs phases update scope; accepted code is the source of truth |
| Locale completeness | 10 languages × guide + calculators is the largest G2 cost | EN first, completeness tests, listing freeze after in-app strings |

## 8. G2.0 acceptance

- GitHub `main` and `release/rustore-1.1.0` were fetched and match `b83ac3a`.
- R3.4 closeout is present; publication remains unconfirmed.
- Reuse list uses accepted DevTools 1.6.0 and sibling Play patterns only.
- UI, units, Play requirements, locales, and backlog items are inventoried above.
- This file is the only G2.0 product-repo change.
- `release/rustore-1.1.0` and application source remain untouched.
