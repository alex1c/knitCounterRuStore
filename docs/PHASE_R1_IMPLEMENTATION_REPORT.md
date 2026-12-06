# Phase R1 — RuStore Ads & Analytics

Branch: `release/rustore-1.1.0`  
Baseline: `origin/main` `11cca51`  
Yandex Mobile Ads: **8.7.0** (native `com.yandex.android:mobileads:8.7.0`)

## Goal

Raise measurable advertising revenue without interrupting knitting, import, backup, restore, or first acquaintance with the app.

## Advertising policy

| Param | Value |
|-------|-------|
| First cold launch | No interstitial |
| Min app sessions | 2 |
| Cooldown | 90 seconds |
| Session cap | 2 |
| Startup interstitial | Never |
| Network wait on navigation | Forbidden |
| Knit sticky banner | Enabled by default (`KNIT_SCREEN_BANNER_ENABLED`) |
| Document viewer banner | Enabled by default (`DOCUMENT_VIEWER_BANNER_ENABLED`) |

Natural leave triggers only:

- `calculator_leave` after 3 successful calculations
- `statistics_leave`
- `project_leave` / `project_milestone_leave` when leaving project details
- `document_leave` when closing the pattern viewer
- `knit_leave` only after leaving the knitting screen

Protected from interstitial: knit screen, active timer, persisted active session, document import, backup create/pick/restore, background.

Banner refresh uses the Yandex sticky SDK. Failed loads may remount only on the bounded 30/60/120 retry budget. Successful loads are not rebuilt just to refresh.

## Full placement map

| Screen | Banner | Unit now | Interstitial |
|--------|--------|----------|--------------|
| Сегодня | Yes, bottom | `R-M-19973799-1` | No |
| Проекты | Yes, bottom | `R-M-19973799-1` | No |
| Пряжа | Yes, bottom | `R-M-19973799-2` | No |
| Расчёты (список) | Yes, bottom | `R-M-19973799-3` | No |
| Ещё | Yes, bottom | `R-M-19973799-2` | No |
| Карточка проекта | Yes, bottom | `R-M-19973799-1` | On leave |
| Форма проекта | Yes, bottom; hidden with keyboard | `R-M-19973799-1` | No |
| Дневник | Yes, bottom | `R-M-19973799-1` | No |
| Статистика | Yes, bottom | `R-M-19973799-1` | On leave |
| Карточка пряжи | Yes, bottom | `R-M-19973799-2` | No |
| Форма пряжи | Yes, bottom; hidden with keyboard | `R-M-19973799-2` | No |
| Калькулятор | Yes, bottom; hidden with keyboard | `R-M-19973799-3` | On leave after 3 calculations |
| Действия по рядам | Yes, bottom; hidden with keyboard | `R-M-19973799-1` | No |
| Активное вязание | Yes, reserved slot under controls | `R-M-19973799-1` | Never while knitting; `knit_leave` after exit |
| Просмотр схемы | Yes, reserved bottom slot | `R-M-19973799-1` | On close |
| Руководство | No — first acquaintance | — | No |
| Резервная копия | No — import/restore | — | No |
| Импорт документа | No overlay during picker/import | — | No |

Production interstitial remains `R-M-19973799-4`.

## Proposed dedicated units

These are recommendations only and are not wired:

| Surface | Proposed unit | Why |
|---------|---------------|-----|
| Active knitting | `R-M-19973799-5` | Longest dwell time; separate reporting |
| Pattern viewer | `R-M-19973799-6` | Long visual session; separate fill/CTR |

Until the cabinet creates those blocks, knitting and documents reuse `R-M-19973799-1`.

## Architecture reused

Adapted from Morse Trainer `release/rustore-1.1.0` / R1.3:

- consent-ordered manual init
- preload-first ready store
- fullscreen ownership + missing-terminal recovery
- `show()` Promise is not dismiss
- AppState pause/resume
- banner focus ownership, bounded retry, impression gate

## Analytics added

- `counter_first_used`
- `counter_used` (once per app session)
- `project_resumed`
- `onboarding_completed` (guide index + at least one section)
- diagnostic interstitial/banner lifecycle events

Unchanged: `knitting_session_started` / `knitting_session_finished` remain manual timer events. Timer is never started automatically.

## Out of scope

Production AAB, store publication, merge to `main`, international adaptation, schema changes, new cabinet block creation.

## Remaining risks

- Physical device QA of knit/document reserved slots, safe area, and interstitial lifecycle was not run in this pass.
- Personalization is passed as `setUserConsent(false)` because this RuStore app has no consent UI.
- Native Maven / manual-init plugins apply on the next Expo prebuild.
- Knit and document banners currently share the projects unit, so revenue cannot yet be split by those surfaces.
