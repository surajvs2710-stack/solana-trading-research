'use strict';
// 12/26-style rate-of-change momentum variants.
function positions(bars, p) {
  const pos = new Array(bars.length).fill(0);
  for (let t = p.lookback; t < bars.length; t++) { const roc = (bars[t].close / bars[t - p.lookback].close - 1) * 100; pos[t] = roc >= p.thresholdPct ? 1 : 0; }
  return pos;
}
module.exports = { id: 'momentum_roc', name: 'ROC momentum 12/26-style (long/flat)',
  edge: 'Assets with strong trailing 12-26 day returns keep outperforming as capital rotates toward recent winners.',
  counterparty: 'Value buyers accumulating recent losers and sellers exiting winners too early.',
  paramValues: { lookback: [7, 12, 26], thresholdPct: [0, 5] },
  grid() { const g = []; for (const lookback of this.paramValues.lookback) for (const thresholdPct of this.paramValues.thresholdPct) g.push({ lookback, thresholdPct }); return g; },
  positions };
