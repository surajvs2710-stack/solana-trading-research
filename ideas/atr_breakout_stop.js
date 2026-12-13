'use strict';
const { atr, rollingMax } = require('../backtest/indicators');
// ATR here is a close-to-close proxy (daily closes only, no intraday high/low in our data) — stated, not hidden.
function positions(bars, p) {
  const closes = bars.map(b => b.close); const a = atr(bars, 14);
  const pos = new Array(bars.length).fill(0); let long = false, peak = 0;
  for (let t = 0; t < bars.length; t++) {
    if (t >= p.entryN) {
      if (!long && closes[t] > rollingMax(closes, p.entryN, t)) { long = true; peak = closes[t]; }
      else if (long) { peak = Math.max(peak, closes[t]); if (a[t] && closes[t] < peak - p.atrMult * a[t]) long = false; }
    }
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'atr_breakout_stop', name: 'ATR trailing-stop breakout (volatility)',
  edge: 'Breakouts with an ATR-scaled trailing stop let winners run in high-volatility regimes while cutting losers in units of current volatility, not fixed percent.',
  counterparty: 'Fixed-stop traders shaken out by normal volatility, and range sellers at new highs.',
  paramValues: { entryN: [20, 30], atrMult: [2, 3] },
  grid() { const g = []; for (const entryN of this.paramValues.entryN) for (const atrMult of this.paramValues.atrMult) g.push({ entryN, atrMult }); return g; },
  positions };
