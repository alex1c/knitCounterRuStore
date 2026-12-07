# Phase G2.1.2 — Multi-store regression fixes

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `460ddc8ed13c7014080c4d53110dc16a5e99718a`  
**Date:** 2026-12-07  
**Review input:** G2.1.1 REJECT, two P2 defects

## Defects reproduced

Real `expo config` on the G2.1 baseline:

| Case | Baseline result |
|---|---|
| `APP_VARIANT=prodution APP_STORE=rustore` | exit 0, `extra.appVariant=development` |
| `NODE_ENV=production` with no `APP_VARIANT` / `APP_STORE` | exit 0, development + RuStore fallback |

QA RuStore also still enabled native AppMetrica because analytics followed the store flag only.

## Fixes

1. Unknown `APP_VARIANT` values, including typos, fail closed in Expo config and runtime resolution.
2. Release evaluation (`NODE_ENV=production` or `__DEV__ === false`) no longer falls back to development/RuStore.
3. Package scripts set an explicit profile:
   - Metro: `APP_VARIANT=development APP_STORE=rustore`
   - production/QA prebuild wrappers require both variant and store
4. `validate-release-config.cjs` checks the actual process environment and requires native artifacts by stage:
   - `source`: Expo/source identity only
   - `prebuild`: `android/app/build.gradle` required
   - `release`: Gradle + merged release manifest required
5. Development Metro remains convenient through the explicit development profile.
6. QA of both stores uses the existing no-op analytics path: no AppMetrica `activate` / `reportEvent`.
7. RuStore production analytics stays on. Play production analytics stays off until G2.5.

Unchanged: SDK versions, SQLite schema 6, backup v1, UI, consent, ads policy, interstitial off, `main`, `release/rustore-1.1.0`. No AAB. 16 KB check was not repeated.

## Checks

| Check | Result |
|---|---|
| Targeted Jest | 5 suites / 29 tests PASS, including real Expo config and AnalyticsService |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| source validators, both stores | PASS |
| RuStore prebuild / release validators | PASS against the existing local native tree |
| Post-fix repro | typo and `NODE_ENV=production` without variables now fail |

## Residual

- Play prebuild was not run in this phase.
- Native artifact checks for `prebuild` / `release` used the existing RuStore 1.1.0 tree.
- Direct `expo start` without the package script still needs an explicit `APP_VARIANT` on a production Node environment.
