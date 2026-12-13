'use strict';
const { sma, stdevWindow } = require('../backtest/indicators');
function positions(bars, p) {
  const closes = bars.map(b => b.close); const m = sma(closes, p.len), sd = stdevWindow(closes, p.len);
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (m[t] === null || !sd[t]) continue;
    const lower = m[t] - p.k * sd[t];
    if (!long && closes[t] < lower) long = true;
    else if (long && closes[t] >= m[t]) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'bollinger_reversion', name: 'Bollinger Band reversion (mean reversion)',
  edge: 'Closes beyond the lower Bollinger band are statistical over-extensions that snap back toward the moving average.',
  counterparty: 'Momentum chasers selling breakdowns at maximum pessimism.',
  paramValues: { len: [20], k: [1.5, 2, 2.5] },
  grid() { return this.paramValues.k.map(k => ({ len: 20, k })); },
  positions };
