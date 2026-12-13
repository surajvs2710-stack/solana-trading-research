'use strict';
// Idea (a) — EMA crossover, the article's example, adapted spot long/flat (article used 2x long/short perps; we do neither).
// Edge: trend persistence — momentum in SOL continues longer than random, so riding the fast-over-slow regime captures the middle of moves.
// Who loses: mean-reversion traders and late sellers who fade the trend and are forced to buy back higher.
function emaSeries(closes, len) {
  const k = 2 / (len + 1); const out = new Array(closes.length).fill(null); let e = null;
  for (let i = 0; i < closes.length; i++) { e = e === null ? closes[i] : closes[i] * k + e * (1 - k); out[i] = e; }
  return out;
}
function positions(bars, p) {
  const closes = bars.map(b => b.close); const fast = emaSeries(closes, p.fast); const slow = emaSeries(closes, p.slow);
  const pos = new Array(bars.length).fill(0);
  for (let t = 0; t < bars.length; t++) pos[t] = (t >= p.slow && fast[t] > slow[t]) ? 1 : 0;
  return pos;
}
module.exports = {
  id: 'ema_crossover', name: 'EMA crossover (long/flat, spot)',
  edge: 'Trend persistence in SOL: moves continue, so being long while EMA(fast) > EMA(slow) captures the middle of trends.',
  counterparty: 'Mean-reversion faders and late sellers who sell into strength and buy back higher.',
  paramValues: { fast: [5, 10, 20, 30], slow: [30, 50, 80, 100] },
  grid() { const g = []; for (const fast of this.paramValues.fast) for (const slow of this.paramValues.slow) if (fast < slow) g.push({ fast, slow }); return g; },
  positions,
};
