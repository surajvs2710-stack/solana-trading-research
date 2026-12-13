'use strict';
// X8 — Ichimoku liquidity-sweep flat-timing (4h) [community intel #7].
// Source: GitHub futures report (short-side SOL ideas "verified" in WF — UNVERIFIED,
// implausible Sharpes, credited ZERO). Spot translation ONLY: the short setup is a
// FLAT-TIMING signal — when it fires, be in cash; re-enter on the Ichimoku trend flip.
// Short P&L does not convert to spot profit; benefit is capped at avoided loss.
// Rule: LONG when price closes above the cloud top AND Tenkan > Kijun (trend flip).
// Exit to cash on EITHER Tenkan < Kijun OR a liquidity sweep that HOLDS: the bar's low
// breaks below the lowest low of the prior N bars AND the close is below that low
// (breakdown confirmed). A sweep that reclaims (close back above the swept low) is NOT
// an exit — dip buyers may be right there, and the trend filter still says long.
function mid(bars, i, n) { let hi = -Infinity, lo = Infinity; for (let j = Math.max(0, i - n + 1); j <= i; j++) { hi = Math.max(hi, bars[j].high ?? bars[j].close); lo = Math.min(lo, bars[j].low ?? bars[j].close); } return (hi + lo) / 2; }
function ichimoku(bars, t) {
  const fast = 9, slow = 26, cloud = 52, disp = 26;
  const tenkan = mid(bars, t, fast), kijun = mid(bars, t, slow);
  const spanA = (mid(bars, t - disp, fast) + mid(bars, t - disp, slow)) / 2;
  const spanB = mid(bars, t - disp, cloud);
  return { tenkan, kijun, cloudTop: Math.max(spanA, spanB) };
}
function sweepHolds(bars, t, lookback) {
  if (t < lookback) return false;
  let priorLow = Infinity;
  for (let j = t - lookback; j < t; j++) priorLow = Math.min(priorLow, bars[j].low ?? bars[j].close);
  const low = bars[t].low ?? bars[t].close, close = bars[t].close;
  return low < priorLow && close < priorLow;
}
function positions(bars, p) {
  const pos = new Array(bars.length).fill(0);
  const warm = 26 + 52; // displacement + cloud lookback (same as X4)
  let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (t < warm) { pos[t] = 0; continue; }
    const { tenkan, kijun, cloudTop } = ichimoku(bars, t);
    if (!long && bars[t].close > cloudTop && tenkan > kijun) long = true;
    else if (long && (tenkan < kijun || sweepHolds(bars, t, p.sweepLookback))) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'x8_ichimoku_sweep_4h', name: 'X8 Ichimoku liquidity-sweep flat-timing (4h) [community intel #7]', timeframe: '4h', family: 'trend', edge: 'Breakdowns that sweep prior swing lows and hold below them precede extended downside, so exiting to cash at the sweep avoids the loss a long/flat holder takes while waiting for the slow Ichimoku flip.', counterparty: 'Dip buyers who buy the sweep expecting a reclaim, and range traders fading the breakdown.', paramValues: { sweepLookback: [10, 20, 30] }, grid() { return this.paramValues.sweepLookback.map(sweepLookback => ({ sweepLookback })); }, positions, ichimoku, sweepHolds, embargoBars: 78 };
