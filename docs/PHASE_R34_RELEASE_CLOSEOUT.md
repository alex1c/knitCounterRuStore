# Phase R3.4 — release closeout 1.1.0

## Submission status

**SUBMITTED FOR MODERATION** as of **2026-12-07 (Europe/Moscow)**.

The owner confirmed uploading AAB **1.1.0 (2)** to RuStore on 2026-12-07.
Moderation is pending; automatic publication is selected, audience **100%**.
This records the owner's confirmation; no console mutation was performed in
closeout. **PUBLISHED is not confirmed.** Record the actual publication date
separately after RuStore confirms publication.

## Frozen release identity

| Field | Value |
|---|---|
| Repository | `alex1c/knitCounterRuStore` |
| Release branch (retained) | `release/rustore-1.1.0` |
| Built source SHA | `0816e08b9200d110674d246718e7154fa79f494f` |
| Release tag target | `rustore-v1.1.0` → built source SHA above |
| applicationId | `com.calculatorplatform.knitcounter` |
| versionName / versionCode | `1.1.0` / `2` |
| Local artifact | `release-artifacts/vyazalnya-1.1.0-v2.aab` |
| Size | 91,763,132 bytes / 87.51 MiB |
| AAB SHA-256 | `a2e44adac08aba8061e2d16c48fa7e463236d2c490fca68abc4a48d703dab284` |
| Certificate SHA-256 | `C1:34:95:5E:85:FA:6F:E9:21:E9:93:34:E5:73:20:78:46:AF:6A:86:B6:D3:41:04:C7:48:90:AA:6C:F7:80:92` |
| SDK / React Native bridge | Yandex Mobile Ads `8.7.0` / `8.7.0` |
| Release format | Owner-approved **banner-only** |

The closeout documentation commit follows the built source commit. It does
not change the artifact or its source identity. The release tag must point
to the built SHA, not to the later documentation commit. `main` receives the
release through a fast-forward merge; no force push or release-branch deletion.

## Accepted validation and QA

No tests, audits or builds were repeated during closeout. Evidence is from
R3.3 / R3.3.1 on the frozen source SHA.

- **266/266 tests**, 22 suites, typecheck and lint passed in R3.3.
- Clean prebuild and signed production `bundleRelease` passed in R3.3.1.
- Final AAB passed bundletool validation, JAR signature verification and ZIP
  CRC checks. Manifest identity/version, manual init, production IDs and
  96 native ELF files across four ABIs were checked.
- Certificate matched the saved production-signed 1.0.0 baseline. A signed
  APK derived from this AAB upgraded 1.0.0 (1) using `adb install -r` in
  **ForestMusic_Fast_API35, Pixel 4a, x86_64**.
- `appId` and `firstInstallTime` survived the update. All **11 domain tables**
  matched immediately afterward: two projects, counters **7/3**, ten counter
  events, two parts, one completed **29-second session**, one PDF; schema 6.
- PDF metadata and bytes survived. PDF SHA-256:
  `02290f9722a07bfaa2746c03fdec7a907b7de573f5a39475a6d91433e02369ee`.
- The control increment **3 → 4** survived an AVD restart; final values 7/4
  and eleven counter events. PDF opened and rendered after the update.
- Native request for **`R-M-19973799-5`** confirmed; native response
  **204 / `no_ads`**. Filled knitting creative was **NOT TESTED** due to no-fill.
- Native SDK telemetry confirmed **`R-M-19973799-6`**, `response_type=ad`;
  the banner rendered beneath PDF. Tracking returned HTTP 200.
- No fullscreen observed on tested cold starts, knitting, PDF or natural
  leaves. Production bytecode has interstitial disabled and inert test override.
- OPPO and its data were not touched in R3.3.1. Earlier accepted physical QA
  was not repeated. No ad clicks were intentionally simulated.

Detailed local evidence from R3.3.1:
`C:\Users\alex1\AppData\Local\Temp\knit-r331-evidence\R331-release-report.md`.
Its directory contains artifact metadata, final manifest/certificate, database
comparisons, SDK telemetry and screenshots. These local files are not stored
in Git; the durable acceptance summary is recorded above.

## Product and advertising metric baseline

Baseline checkpoint: **submission on 2026-12-07**, before confirmed public
availability of 1.1.0. No numeric production dashboard export was supplied or
available through a connected AppMetrica/Yandex tool during closeout.
**NOT MEASURED is not zero.** QA traffic is not a production cohort or a
statistical fill/revenue estimate. Numeric published-1.0.0 baseline is also
**NOT COLLECTED**; no historical values are inferred.

| Metric | Production baseline at closeout | Measurement after confirmed publication |
|---|---|---|
| Installs, active users, sessions, crash-free users | NOT MEASURED | RuStore/AppMetrica; filter version 1.1.0, exclude known QA traffic |
| Activation | NOT MEASURED | Unique users with `counter_first_used` / new users in the same cohort/window |
| Counter engagement | NOT MEASURED | `counter_used` users/sessions; event is once per app session |
| Project continuation | NOT MEASURED | `project_resumed`; correlate real resumes, avoid interpreting event totals as unique users |
| Guide completion | NOT MEASURED | `onboarding_completed` users; guide entry plus a section is the recorded completion meaning |
| Saved knitting activity | NOT MEASURED | `knitting_session_started` / `knitting_session_finished`; timer is manual |
| Banner requests / loads / impressions | NOT MEASURED | `banner_requested`, `banner_loaded`, `banner_impression`, grouped by placement |
| Fill / no-fill / network failures | NOT MEASURED | Prefer Yandex native/dashboard outcomes; separate no-fill, offline and SDK errors |
| Revenue / eCPM | NOT MEASURED | Yandex reporting with matching date window, version/placement where available |
| Interstitial serving | Disabled by configuration; no production event count asserted | Expected requests/shows/impressions = 0 while flag remains false; investigate any observed serving |

QA-only advertising baseline: `-5` produced a genuine no-fill response; `-6`
produced a visible filled banner. Five production banner units remain
`-1`, `-2`, `-3`, `-5`, `-6`; interstitial unit `-4` is retained but disabled.
Consent remains `setUserConsent(false)` with manual SDK initialization.

After publication is confirmed, record its actual timestamp and collect the
first complete **24-hour** and **72-hour** windows. Record timezone, version,
sample counts and placement denominators; obtain a comparable 1.0.0 window
if historical data is available. Low sample size or QA no-fill does not prove
a production regression. This is an open monitoring task, not a running
automation or a claim that post-release monitoring has already happened.

## Open tasks

| ID | Priority / status | Evidence and closure criteria |
|---|---|---|
| QA-FS-01 | **OPEN**, mitigated for this release | Demo `AdActivity` could not close for >215 s on OPPO Android 16; SDK upper panel `GONE`. Root cause INCONCLUSIVE, leading hypothesis SDK/creative. Interstitial stays disabled. Re-enable only under the conditions in [R3.2.3](PHASE_R323_IMPLEMENTATION_REPORT.md#re-enable-conditions), including supported SDK/bridge and successful OPPO dismiss QA. |
| ADS-NOFILL-CLASSIFICATION | **P3 / OPEN**, non-blocking | In R3.3.1, native `-5` response204/no_ads was reported as `banner_load_failed` with `error_category=sdk_error`. Fix coarse classification separately and add a regression for the real SDK response shape; preserve distinction from network failures. No fix included in this AAB. |
| ADS-BANNER-5-MONITORING | **OPEN**, pending publication/traffic | Monitor requests, no-fill, loads, impressions and revenue for `R-M-19973799-5` / placement `knitting`. Compare `-6` and other placements over matching windows. Confirm filled knitting creative and control/safe-area geometry when fill becomes available; no artificial ad clicks or reload loop. |
| RELEASE-MODERATION | **OPEN** | Await RuStore moderation result and actual automatic-publication confirmation. Audience setting100% is not proof of delivery or publication. Update status only from confirmed evidence. |

The accepted build verdict was **READY FOR RUSTORE CONSOLE UPLOAD**.
The current distribution status is **SUBMITTED FOR MODERATION**.
