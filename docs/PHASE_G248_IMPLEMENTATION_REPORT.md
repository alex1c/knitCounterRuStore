# Phase G2.4.8 — Calculator regression fixes

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `d3c3bea8a3c73e1e066627fa04560004e1acd9a9`  
**Date:** 2026-12-08  
**Note:** G2.5.5 APPROVE; this phase only touches calculator UX/i18n.

## Defects fixed

| ID | Issue | Fix |
|---|---|---|
| P2 | Imperial meters→grams formatted 450 g via yards → ~13.95 kg | `useUnitBoundField` clears on kind change; `yarn-required` resets defaults in `useEffect` after mode/kind update |
| P2 | Meters mode fell back to skein weight when length empty | Require `length.requireCanonical(...)`; empty → validation error |
| P3 | Identical “skein length” labels for original/replacement | New keys `units.originalLengthPerSkein` / `units.replacementLengthPerSkein` × 10 locales; used in labels + validation |

## Files

- `src/hooks/useUnitBoundField.ts`
- `src/app/calculators/yarn-required.tsx`
- `src/app/calculators/yarn-substitution.tsx`
- `src/i18n/dictionaries/*` (+2 keys)
- `__tests__/g248-yarn-required.test.tsx`
- `__tests__/g248-yarn-substitution.test.tsx`

## Out of scope (unchanged)

Domain formulas, SQLite, backup, ads, consent.

## Verification

| Gate | Result |
|---|---|
| Jest `__tests__/g248-*.test.tsx` | **PASS** (6) |
| `npm run typecheck` | **PASS** |
| eslint (changed paths) | **PASS** |
| `npm run validate:i18n` | **PASS** (961 keys × 10) |
| APK/AAB | **NOT TESTED** (out of scope) |
