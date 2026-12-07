# Phase G2.4.6 — Final UI regression coverage

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `335e2046fd676a47dda769424271281d5d58aeb1`  
**Input:** Codex note after G2.4.4 — add screen-level coverage linking the gauge helper to Calculate.

## Change

Added `__tests__/g246.test.tsx` using the existing `react-test-renderer` screen pattern (R3.1.x):

1. Enter gauge inputs and press **Calculate**.
2. Metric: both stitch/row explanation lines use **× 10** and show `/ 10 cm` results.
3. Imperial: both lines use **× 4** and show `/ 4 in` results (plus the existing primary result equivalent copy).
4. Product code unchanged.

## Checks

| Check | Result |
|---|---|
| `npm test -- --runInBand __tests__/g246.test.tsx` | 2 PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
