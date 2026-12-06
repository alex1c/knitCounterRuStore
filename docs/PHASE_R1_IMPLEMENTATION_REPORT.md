# Phase R1 — RuStore Ads & Analytics

Branch: `release/rustore-1.1.0`  
Baseline: `origin/main` `11cca51`  
Yandex Mobile Ads: **8.7.0** (native `com.yandex.android:mobileads:8.7.0`)

## Goal

Raise measurable advertising revenue without interrupting knitting, import, backup, or restore.

## Advertising policy

| Param | Value |
|-------|-------|
| First cold launch | No interstitial |
| Min app sessions | 2 |
| Cooldown | 90 seconds |
| Session cap | 2 |
| Startup interstitial | Never |
| Network wait on navigation | Forbidden |

Natural leave triggers only:

- `calculator_leave` after 3 successful calculations
- `statistics_leave`
- `project_milestone_leave` after create/complete
- `knit_leave` after leaving the knitting screen, and only if knitting/timer/import/restore gates are clear

Protected: knit screen, active timer, persisted active session, document import, backup create/pick/restore, background.

## Production units (unchanged)

| Placement | Unit |
|-----------|------|
| projects banner | `R-M-19973799-1` |
| yarn banner | `R-M-19973799-2` |
| calculators banner | `R-M-19973799-3` |
| interstitial | `R-M-19973799-4` |

No AppOpen, rewarded, mediation, or CMP.

## Architecture reused

Adapted from Morse Trainer `release/rustore-1.1.0` / R1.3:

- consent-ordered manual init
- preload-first ready store
- fullscreen ownership + missing-terminal recovery
- `show()` Promise is not dismiss
- AppState pause/resume
- banner focus ownership, bounded 30/60/120 retry, impression gate

## Analytics added

- `counter_first_used`
- `counter_used` (once per app session)
- `project_resumed`
- `onboarding_completed` (guide index + at least one section)
- diagnostic interstitial/banner lifecycle events

Unchanged: `knitting_session_started` / `knitting_session_finished` remain manual timer events. Timer is never started automatically.

## Out of scope

Production AAB, store publication, merge to `main`, international adaptation, schema changes.

## Remaining risks

- Physical device QA of banner collapse / safe area / interstitial lifecycle was not run in this pass.
- Personalization is passed as `setUserConsent(false)` because this RuStore app has no consent UI; fill of personalized demand may differ from the 1.0.0 baseline.
- Native Maven / manual-init plugins apply on the next Expo prebuild, not on the current JS-only workspace.
