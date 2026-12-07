# Phase G2.4.4 — Gauge explanation fix

**Branch:** `feature/google-play-adaptation`  
**Baseline:** `43eb7b6db6fc331b66bc2f48f9be49a364b51dab`  
**Input:** G2.4.3 REJECT, P2 G241-02 only.

## Defect

Imperial gauge sample line showed `24 / 4.72 in × 10 = 20.32 stitches / 4 in` — inches with a metric ×10 multiplier.

## Fix

- Shared helper `explainGaugeSample` uses the same counted/sample/`per10Cm` values as the result.
- Metric explanations multiply by **10** into the 10 cm window.
- Imperial explanations multiply by **4** into the 4 in window.
- Numeric `stitchesPer10Cm` / `rowsPer10Cm` results unchanged.
- Catalog keys `m0050` / `m0054` take `{p2}` multiplier and `{p3}` result text.

## Checks

| Check | Result |
|---|---|
| `__tests__/g244.test.ts` (+ units, calculators during fix) | PASS |
| `npm run typecheck` | PASS |
| `npm run lint` | PASS |
