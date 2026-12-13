'use strict';
const { rsi } = require('../backtest/indicators');
function positions(bars, p) {
  const closes = bars.map(b => b.close); const r = rsi(closes, p.rsiLen);
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (r[t] === null) continue;
    if (!long && r[t] < p.buyBelow) long = true;
    else if (long && r[t] > p.sellAbove) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'rsi_oversold', name: 'RSI oversold bounce (mean reversion)',
  edge: 'Extreme short-term oversold readings in an established asset reflect forced/panic selling that mean-reverts within days.',
  counterparty: 'Panic sellers and stop-loss cascades that push price below fair short-term value.',
  paramValues: { rsiLen: [2, 14], buyBelow: [10, 30], sellAbove: [50, 70] },
  grid() { const g = []; for (const rsiLen of this.paramValues.rsiLen) for (const buyBelow of this.paramValues.buyBelow) for (const sellAbove of this.paramValues.sellAbove) g.push({ rsiLen, buyBelow, sellAbove }); return g.slice(0, 8); },
  positions };
