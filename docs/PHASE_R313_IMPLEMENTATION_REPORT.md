# Phase R3.1.3 — Integration regression fixes

Branch: `release/rustore-1.1.0`  
Baseline SHA: `3dc8f28c524fa0872b990e7bf44a9f2a28cc2b2d`  
Codex R3.1.2: REJECT, three unclosed P2 items. This phase is regression-first.

## Reproduced defects

Integration tests in `__tests__/phase-r313.test.tsx` render the real screens/components with mocked native/service boundaries.

| Defect | Reproduction before the fix |
|---|---|
| Quick start lock released after `router.push` | Today and Projects created **2** projects on two handler calls before leaving the screen |
| AppBanner `requestedKeyRef` after keyboard interrupt | After the keyboard cancelled a pending `stickySize`, hide did not start a second native load |
| `project_resumed` on later reloads | New project `0 → 1 → 2` emitted resume on the second read |
| Offline privacy text | Screen had no advertising-ID category and no vendor policy URLs |

## Fixes

| Defect | Fix | Files | Regression test |
|---|---|---|---|
| Quick start lock | Keep the lock after `router.push`. Release it on focus cleanup when the screen is actually left. Errors still call `failQuickStart`. | `src/app/(tabs)/index.tsx`, `src/app/(tabs)/projects.tsx`, `src/activation/quickStartLock.ts` | `creates one project and one navigation when Today/Projects start is pressed twice`, `releases the lock after a create error so the user can retry`, `unlocks after leaving the screen so a later return can start again` |
| AppBanner keyboard retry | After `interruptPendingLoad`, if the session can start again, clear `requestedKeyRef`, bump generation, and drop a pending size. A late cancelled Promise cannot apply. Completed loads stay completed. | `src/components/ads/AppBanner.tsx` | `reloads native banner after keyboard cancels a pending stickySize` |
| `project_resumed` | Decide progress on the first successful project read of the visit. Later counter reloads do not re-evaluate. | `src/app/project/knit/[id].tsx` | `does not emit resume while a new project goes 0 → 1 → 2`, `emits one resume when a project with progress is opened again` |
| Privacy | Offline screen and Markdown list SDK categories and vendor links. The published ForestMusic page is the canonical public policy. | `src/app/privacy.tsx`, `src/app/(tabs)/more.tsx`, `src/privacy/policy.ts`, `docs/privacy.md` | `lists SDK data categories and vendor policy links`, `keeps the local Markdown draft aligned with the ForestMusic policy` |

Accepted interstitial policy, cooldown, reserved 62px slot, production IDs, SDK 8.7.0, `setUserConsent(false)`, and release identity `1.1.0` / versionCode `2` / `com.calculatorplatform.knitcounter` are unchanged. Database schema, architecture, and product scope are unchanged.

## Privacy sources

Audited against:

- Yandex Mobile Ads SDK 8 data-safety table: device/ad IDs if the permission is present; location only after `locationConsent` and user consent. The app sets `setLocationConsent(false)` and `setUserConsent(false)`.
- AppMetrica Google data-safety table: device IDs, crash/diagnostics, technical device/app data; location only if tracking is enabled.
- ForestMusic templates in `ForestMusicLanding/public/privacy/shiftcalendar/ru.html` and wallpaper Markdown structure.

Vendor links used in the app and public drafts:

- https://yandex.ru/legal/confidential/
- https://yandex.ru/legal/mobileads_sdk_agreement/
- https://yandex.ru/legal/metrica_agreement/

Published URL: `https://forest-music.ru/privacy/knitcounter/ru.html`  
English: `https://forest-music.ru/privacy/knitcounter/`  
ForestMusicLanding SHA: `982250f31a3dfd66b843c478a7de307f2fcee930`  
Deploy workflow: existing `deploy-timeweb.yml`, run `47670315020`, HTTP 200 for both URLs.  
`hasPublishedPrivacyPolicyUrl()` is now `true`. The RuStore listing still has no privacy-policy URL. GitHub Pages was not used.

## Verification

Commands run after the fixes:

- `npx jest __tests__/phase-r313.test.tsx --runInBand`: 9 passed
- `__tests__/phase-r311.test.ts` after wiring the published URL
- full Jest suite: 20 suites / 260 tests passed
- `npm run typecheck`
- `npm run lint`: 0 errors
- live HTTPS: `https://forest-music.ru/privacy/knitcounter/ru.html` → 200

## Remaining risks

- The RuStore listing still needs the published ForestMusic privacy URL.
- Keyboard banner recovery was verified in the Jest integration test, not on a physical device.
- No AAB, merge to `main`, or app publication in this phase.
