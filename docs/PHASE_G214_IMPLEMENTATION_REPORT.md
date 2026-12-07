# Phase G2.1.4 — Windows wrapper and QA validator fixes

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `0b1b5b0c58965d848cd70ca345947a12fbbb75cd`  
**Date:** 2026-12-07  
**Review input:** G2.1.3 REJECT, two new P2 defects. G2.1.2 P2 items stayed closed.

## Defects reproduced before the fix

| Case | Baseline result |
|---|---|
| `node scripts/run-with-store-env.cjs --variant=development --store=rustore -- expo --help` | `spawnSync expo ENOENT` |
| `npm start -- --help` | same ENOENT, exit 1 |
| `APP_VARIANT=qa` validator `--stage=prebuild` against current `android/app/build.gradle` | PASS even though native `applicationId` is the production ID |

## Fixes

1. `run-with-store-env.cjs` launches `expo` through `process.execPath` and the local `node_modules/expo/bin/cli`. No shell and no global Expo binary.
2. Wrapper still forwards arguments, injects `APP_VARIANT` / `APP_STORE`, preserves child exit codes, and fails closed on spawn errors.
3. `validate-release-config.cjs` chooses the expected native `applicationId` from the actual `APP_VARIANT`:
   - `qa` accepts only `com.calculatorplatform.knitcounter.qa`
   - `production` accepts only `com.calculatorplatform.knitcounter`

Unchanged: architecture, SDK, analytics, ads, UI, SQLite, backup. No AAB, no full audit, no 16 KB recheck.

## Checks

| Check | Result |
|---|---|
| Targeted Jest | 5 suites / 31 tests PASS, including real wrapper and validator processes |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
| `npm start -- --help` | PASS |
| `npm run android -- --help` | PASS |
| production / QA prebuild `--help` for RuStore and Google Play | PASS |
| production source / prebuild / release validators | PASS |
| QA validator against the current production native tree | FAIL as required (`applicationId` is not `.qa`) |
| G2.1.2 fail-closed Expo config | typo and `NODE_ENV=production` without variables still fail |

## Residual

- No QA `expo prebuild` was run in this phase, so the local native tree still has the production `applicationId`.
- QA native validation will pass only after a QA prebuild rewrites Gradle to `.qa`.
