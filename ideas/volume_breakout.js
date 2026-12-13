'use strict';
const { sma, rollingMax } = require('../backtest/indicators');
function positions(bars, p) {
  const closes = bars.map(b => b.close); const vols = bars.map(b => b.volume || 0); const vSma = sma(vols, 20);
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (t >= p.entryN && vSma[t]) {
      if (!long && closes[t] > rollingMax(closes, p.entryN, t) && vols[t] > p.volMult * vSma[t]) long = true;
    }
    if (long && t >= 10) { let lo = Infinity; for (let i = t - 10; i < t; i++) lo = Math.min(lo, closes[i]); if (closes[t] < lo) long = false; }
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'volume_breakout', name: 'Volume-confirmed breakout (volume/price)',
  edge: 'Breakouts on above-average volume reflect genuine new demand rather than thin-book drift, and follow through more often.',
  counterparty: 'Sellers into low-conviction breakouts who misjudge volume-confirmed ones the same way.',
  paramValues: { entryN: [20, 30], volMult: [1.2, 1.5] },
  grid() { const g = []; for (const entryN of this.paramValues.entryN) for (const volMult of this.paramValues.volMult) g.push({ entryN, volMult }); return g; },
  positions };
