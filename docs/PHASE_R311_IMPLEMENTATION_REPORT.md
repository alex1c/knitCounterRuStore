# Phase R3.1.1 — Targeted release fixes

Branch: `release/rustore-1.1.0`  
Baseline SHA: `6f5a021bc76b9fd65bdf981c33f3d9a60366a11d`  
Independent Codex acceptance: REJECT, no P0/P1, P2 only.  
Closeout: all listed P2 defects are fixed. No extra product changes after confirmation.

## Acceptance confirmation

| Defect | Fix | Files | Regression test |
|---|---|---|---|
| Quick start double creation | Synchronous in-flight lock. Second tap is ignored until navigation is requested. Error releases the lock. | `src/activation/quickStartLock.ts`, `src/app/(tabs)/index.tsx`, `src/app/(tabs)/projects.tsx` | `__tests__/phase-r311.test.ts` — `R3.1.1 quick-start lock` |
| `project_resumed` duplicates | One event per knitting visit, only if the project already has progress. Later counter/timer changes do not emit again. | `src/services/UsageAnalytics.ts`, `src/app/project/knit/[id].tsx` | `__tests__/phase-r311.test.ts` — `R3.1.1 project_resumed` |
| Interstitial analytics duplicates | `show_attempted` is `interstitial_show_attempted`. Actual show/dismiss fire once, including late recovery. | `src/services/AnalyticsService.ts`, `src/monetization/ads/interstitialReadyStore.ts` | `__tests__/phase-r311.test.ts` — `separates show_attempted from the actual shown event`, `does not emit duplicate shown/dismissed, including late recovery` |
| Persistent cooldown on process death | Cooldown is stored on actual show. Show failure does not persist. Missing terminal still persists. | `src/monetization/ads/interstitialReadyStore.ts`, `src/services/InterstitialAdService.ts`, `src/monetization/MonetizationSettings.ts` | `__tests__/phase-r311.test.ts` — `persists cooldown at actual show so process death cannot skip it`, `does not persist cooldown when show fails`, `persists cooldown when the terminal callback never arrives` |
| AppBanner pending `stickySize` / keyboard | Keyboard interrupt restarts a pending size request without marking failure or spending retry budget. Completed/failed loads do not reload from keyboard hide. | `src/monetization/ads/bannerFocusSession.ts`, `src/components/ads/AppBanner.tsx` | `__tests__/phase-r311.test.ts` — `restarts a pending stickySize after keyboard hide without a failure retry`, `does not turn a completed or failed load into a keyboard reload loop` |
| Reserved slot on loading / no-fill / SDK-not-ready | Knit and document reserved screens keep the 62px footer while loading, failed, keyboard-open, or SDK-not-ready. List screens still collapse. | `src/components/ads/bannerSlot.ts`, `src/components/ads/AppBanner.tsx` | `__tests__/phase-r311.test.ts` — `keeps reserved knit/document geometry while loading, no-fill, or SDK is not ready` |
| Privacy Policy and in-app link | No published Vyazalnya policy exists. «Ещё» opens the offline privacy screen. Mismatches are documented below. | `src/privacy/policy.ts`, `src/app/privacy.tsx`, `src/app/(tabs)/more.tsx`, `src/app/_layout.tsx` | `__tests__/phase-r311.test.ts` — `exposes an in-app privacy link and documents missing published policy` |

## Privacy mismatches

- No Vyazalnya page on `https://forest-music.ru/privacy/`.
- ForestMusicLanding lists Hexonica and Shift Calendar only.
- RuStore listing `com.calculatorplatform.knitcounter` has no privacy URL.
- Store card lists files/documents only and does not mention AppMetrica or Yandex Mobile Ads.
- In-app screen is the accessible policy until a public page is published.

`setUserConsent(false)` is unchanged. Interstitial policy, production IDs, and SDK 8.7.0 are unchanged.

## Release identity

RuStore console confirmed the published build: versionName `1.0.0`, versionCode `1`.

Approved and configured:

- versionName `1.1.0`
- versionCode `2`
- applicationId `com.calculatorplatform.knitcounter`

`app.json` sets `expo.version`, `android.version`, `android.versionCode`, and `android.package`.  
`npx expo prebuild --platform android --no-install` emitted matching native metadata:

- `applicationId` / `namespace`: `com.calculatorplatform.knitcounter`
- `versionCode 2`
- `versionName "1.1.0"`

Update compatibility: same applicationId, same release signing plugin, SQLite schema `6`, backup format `1`. Existing 1.0.0 data stays readable.

## Tests already run

- `__tests__/phase-r311.test.ts`
- full Jest suite: 19 suites / 251 tests
- `npm run typecheck`
- `npm run lint`

The closeout request did not require another full-suite run.

## Remaining risks

- Public privacy page is unpublished. The store listing still needs that URL.
- Physical-device QA of keyboard banner recovery, reserved slots, and process-death cooldown was not run.
- Generated `android/` is local only and is not committed. The next release build must prebuild again.
- No AAB, merge to `main`, or publication in this phase.
