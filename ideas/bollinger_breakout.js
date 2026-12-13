'use strict';
const { sma, stdevWindow } = require('../backtest/indicators');
function positions(bars, p) {
  const closes = bars.map(b => b.close); const m = sma(closes, p.len), sd = stdevWindow(closes, p.len);
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (m[t] === null || !sd[t]) continue;
    if (!long && closes[t] > m[t] + p.k * sd[t]) long = true;
    else if (long && closes[t] < m[t]) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'bollinger_breakout', name: 'Bollinger breakout (volatility expansion)',
  edge: 'A close above the upper band after compression signals a volatility-expansion regime where trends run further than range models expect.',
  counterparty: 'Range traders fading the band touch who get run over by the new regime.',
  paramValues: { len: [20], k: [1.5, 2, 2.5] },
  grid() { return this.paramValues.k.map(k => ({ len: 20, k })); },
  positions };
