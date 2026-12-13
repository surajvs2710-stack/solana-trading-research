'use strict';
// Idea (b) — reference-momentum-v1 from strategy.js / the paper harness, adapted from 1h snapshots to daily bars.
// Live rule: enter on +3% momentum, TP +6%, SL -3%, time stop. On daily bars the 1-bar change stands in for the 1h change
// and the time stop is in bars; this granularity change is stated honestly — it is NOT the same strategy frequency.
// Edge: sharp up-moves in SOL reflect informed/urgent buying that continues over the following days before exhausting.
// Who loses: holders who sell into the first spike for a quick profit and underprice the continuation.
function positions(bars, p) {
  const pos = new Array(bars.length).fill(0);
  let entryIdx = -1, entryPrice = 0;
  for (let t = 0; t < bars.length; t++) {
    if (entryIdx >= 0) {
      const ret = (bars[t].close / entryPrice - 1) * 100;
      if (ret >= p.takeProfitPct || ret <= -p.stopLossPct || t - entryIdx >= p.maxHoldBars) { entryIdx = -1; pos[t] = 0; continue; }
      pos[t] = 1; continue;
    }
    if (t > 0) {
      const chg = (bars[t].close / bars[t - 1].close - 1) * 100;
      if (chg >= p.entryPct) { entryIdx = t; entryPrice = bars[t].close; pos[t] = 1; }
    }
  }
  return pos;
}
module.exports = {
  id: 'reference_momentum_v1', name: 'Reference momentum v1 (daily adaptation)',
  edge: 'Post-spike continuation: a >=entryPct up-day in SOL is followed by further upside often enough to beat a +TP/-SL bracket.',
  counterparty: 'Quick-profit sellers who exit on the first spike and underprice continuation.',
  paramValues: { entryPct: [2, 3, 4, 5] },
  grid() {
    // TP/SL/maxHold fixed from config.js (6 / 3) as in the live bot; only the entry threshold is swept.
    return this.paramValues.entryPct.map(entryPct => ({ entryPct, takeProfitPct: 6, stopLossPct: 3, maxHoldBars: 10 }));
  },
  positions,
};
