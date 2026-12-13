'use strict';
// Cost layer v2 (the research plan) — measured model from internal research notes, for a 0.05 SOL trade.
// Round-trip totals: expected 0.27%, conservative 0.53% (GATING default), stress 1.49%.
// The Phase-1 legacy stack in engine.costPerSide() (~2.6%/side, dominated by a 0.001 SOL/tx guess)
// is kept untouched for backward compatibility; v2 code passes a scenario explicitly.
const ROUND_TRIP_PCT = { expected: 0.27, conservative: 0.53, stress: 1.49 };
const USDC_RENT_SOL = 0.002; // one-off refundable token-account rent — locked capital, NOT a per-trade cost
function costPerSideV2(scenario = 'conservative', multiplier = 1) {
  const rt = ROUND_TRIP_PCT[scenario];
  if (rt === undefined) throw new Error(`unknown cost scenario ${scenario}`);
  if (!(multiplier > 0)) throw new Error('cost multiplier must be > 0');
  const perSide = (rt / 100) / 2 * multiplier;
  return { scenario, multiplier, roundTripPct: +(rt * multiplier).toFixed(4), perSide, total: perSide };
}
module.exports = { ROUND_TRIP_PCT, USDC_RENT_SOL, costPerSideV2 };
