'use strict';
const { sma, stdevWindow } = require('../backtest/indicators');
function positions(bars, p) {
  const closes = bars.map(b => b.close); const m = sma(closes, p.len), sd = stdevWindow(closes, p.len);
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (m[t] === null || !sd[t]) continue;
    const z = (closes[t] - m[t]) / sd[t];
    if (!long && z < -p.entryZ) long = true;
    else if (long && z >= 0) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'zscore_reversion', name: 'Z-score reversion (mean reversion)',
  edge: 'Price stretched multiple standard deviations below its mean reflects temporary imbalance, not new information, and reverts.',
  counterparty: 'Capitulating holders selling statistical extremes.',
  paramValues: { len: [20, 30], entryZ: [1.5, 2] },
  grid() { const g = []; for (const len of this.paramValues.len) for (const entryZ of this.paramValues.entryZ) g.push({ len, entryZ }); return g; },
  positions };
