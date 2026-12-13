'use strict';
const { sma } = require('../backtest/indicators');
const base = require('./reference_momentum');
// Ensemble — reference-momentum entry, only when volume confirms. Independent idea; permutation gate decides.
function positions(bars, p) {
  const mom = base.positions(bars, { entryPct: p.entryPct, takeProfitPct: 6, stopLossPct: 3, maxHoldBars: 10 });
  const vols = bars.map(b => b.volume || 0); const vSma = sma(vols, 20);
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    const entryBar = mom[t] === 1 && (t === 0 || mom[t - 1] === 0);
    if (!long && entryBar && vSma[t] && vols[t] > p.volMult * vSma[t]) long = true;
    else if (long && mom[t] === 0) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'ensemble_momentum_volume', name: 'Ensemble: momentum + volume filter',
  edge: 'Momentum spikes backed by above-average volume reflect real demand and continue; unconfirmed spikes are noise and are skipped.',
  counterparty: 'Thin-volume spike buyers and the quick-profit sellers who create unconfirmed moves.',
  paramValues: { entryPct: [3, 4], volMult: [1.0, 1.3] },
  grid() { const g = []; for (const entryPct of this.paramValues.entryPct) for (const volMult of this.paramValues.volMult) g.push({ entryPct, volMult }); return g; },
  positions };
