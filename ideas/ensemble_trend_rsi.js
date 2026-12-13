'use strict';
const { ema, rsi } = require('../backtest/indicators');
// Ensemble — counts as its own idea and must pass gates independently. Ensembles are a classic overfit trap; the permutation gate decides.
function positions(bars, p) {
  const closes = bars.map(b => b.close); const f = ema(closes, p.fast), s = ema(closes, p.slow), r = rsi(closes, 14);
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    const trend = t >= p.slow && f[t] > s[t];
    if (!long && trend && r[t] !== null && r[t] < p.rsiMax) long = true;
    else if (long && !trend) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'ensemble_trend_rsi', name: 'Ensemble: EMA trend + RSI filter',
  edge: 'Trend entries taken only when RSI is not overbought avoid buying exhaustion points inside otherwise valid uptrends.',
  counterparty: 'Chasers who buy overbought trend peaks and provide the exit liquidity this filter avoids.',
  paramValues: { fast: [10, 20], slow: [50], rsiMax: [60, 70] },
  grid() { const g = []; for (const fast of this.paramValues.fast) for (const rsiMax of this.paramValues.rsiMax) g.push({ fast, slow: 50, rsiMax }); return g; },
  positions };
