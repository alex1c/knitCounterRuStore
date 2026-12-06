# Phase R3.1.1 — Targeted release fixes

Branch: `release/rustore-1.1.0`  
Baseline SHA: `6f5a021bc76b9fd65bdf981c33f3d9a60366a11d`  
Independent Codex acceptance: REJECT, no P0/P1, P2 only.

## Defects

### 1. Quick start duplicate create

**Was:** `Начать вязание` created a project on every tap until navigation finished.  
**Now:** a synchronous in-flight lock blocks a second create. The lock stays until navigation is requested, and is released on error so the user can retry.

### 2. `project_resumed`

**Was:** the knit screen emitted `project_resumed` whenever counter value, timer, or knitting seconds changed.  
**Now:** one event per knitting visit, and only when the project already has progress. Later `+1` / undo / timer ticks do not emit again.

### 3. Ad events

**Was:** `interstitial_shown` was used both for `show_attempted` and the actual show. Late terminal recovery could emit a second `dismissed`.  
**Now:** attempt is `interstitial_show_attempted`. Actual `onAdShown` emits `interstitial_shown` / `ad_interstitial_shown` once. Dismiss is emitted once, including late recovery.

### 4. Persistent cooldown

**Was:** `monetization.last_interstitial_at` was written only after dismiss / missing-terminal settlement. Process death during a visible ad could skip cooldown.  
**Now:** cooldown is persisted on actual show. Show failure does not persist. Missing terminal still persists, matching the Morse “treat unknown fullscreen as shown” policy.

### 5. AppBanner pending `stickySize`

**Was:** opening the keyboard cancelled the pending size request, but the focus session still marked the load as started. After keyboard hide the banner stayed pending.  
**Now:** keyboard interrupt restarts a pending load without marking failure or spending the 30/60/120 retry budget. Completed and failed loads do not reload from keyboard hide.

### 6. Reserved slot geometry

**Was:** knit and document viewers reserved a slot only while size was pending. Loading failure, no-fill, SDK-not-ready, and keyboard collapsed the footer.  
**Now:** reserved screens keep the 62px slot in those states. Ordinary list screens still collapse.

### 7. Privacy Policy

Checked:

- No Vyazalnya page on `https://forest-music.ru/privacy/`.
- ForestMusicLanding has Hexonica and Shift Calendar only.
- RuStore listing `com.calculatorplatform.knitcounter` has no privacy URL.
- The app had no in-app privacy link.

**Now:** «Ещё» opens an offline privacy screen.

Documented mismatches:

- Public policy URL is missing.
- Store card lists files/documents only and does not mention AppMetrica or Yandex Mobile Ads.
- In-app screen is the current accessible policy until a public page is published.

### 8. Consent and ads policy

`setUserConsent(false)` is unchanged. Interstitial policy, production IDs, and SDK 8.7.0 are unchanged.

### 9. Version

Published RuStore build: versionName `1.0.0`, versionCode `1` (`vyazalnya-1.0.0-v1.aab`, listing date 8 Sep 2026).  
Prepared: versionName `1.1.0`, versionCode `2`.

## Tests

- `__tests__/phase-r311.test.ts`
- full existing Jest suite
- `npm run typecheck`
- `npm run lint`

## Remaining risks

- Public privacy page is still unpublished. Store listing still needs that URL.
- Physical-device QA of keyboard banner recovery, reserved slots, and interstitial process-death cooldown was not run.
- Native versionCode applies on the next Expo prebuild / release build. No AAB was produced.
