'use strict';
// Idea (c) — Donchian breakout (chosen over mean-reversion: with daily closes only and ₹500-size costs,
// mean-reversion's many small trades are eaten alive by the 2%-per-side fee fraction; breakouts trade rarely).
// Edge: a close above the prior N-day high signals new demand with no overhead supply left, so breakouts extend.
// Who loses: range traders who sell the top of the range and must chase or miss the move entirely.
function positions(bars, p) {
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (t >= p.entryN) {
      let hi = -Infinity; for (let i = t - p.entryN; i < t; i++) hi = Math.max(hi, bars[i].close);
      if (bars[t].close > hi) long = true;
    }
    if (long && t >= p.exitN) {
      let lo = Infinity; for (let i = t - p.exitN; i < t; i++) lo = Math.min(lo, bars[i].close);
      if (bars[t].close < lo) long = false;
    }
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = {
  id: 'donchian_breakout', name: 'Donchian breakout (long/flat, spot)',
  edge: 'Breakouts above the prior N-day high extend because overhead supply is exhausted and new demand chases.',
  counterparty: 'Range traders who sell range tops and are forced to chase or sit out the extension.',
  paramValues: { entryN: [10, 20, 30, 55], exitN: [5, 10, 20] },
  grid() { const g = []; for (const entryN of this.paramValues.entryN) for (const exitN of this.paramValues.exitN) if (exitN < entryN) g.push({ entryN, exitN }); return g; },
  positions,
};
