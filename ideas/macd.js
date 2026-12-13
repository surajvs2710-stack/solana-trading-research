'use strict';
const { ema } = require('../backtest/indicators');
function positions(bars, p) {
  const closes = bars.map(b => b.close); const f = ema(closes, p.fast), s = ema(closes, p.slow);
  const macd = closes.map((_, i) => f[i] - s[i]); const sig = ema(macd, p.signal);
  return closes.map((_, t) => (t >= p.slow && macd[t] > sig[t]) ? 1 : 0);
}
module.exports = { id: 'macd', name: 'MACD trend (long/flat)',
  edge: 'MACD above its signal line marks accelerating trend momentum that tends to persist for days.',
  counterparty: 'Counter-trend traders shorting/selling into accelerating momentum.',
  paramValues: { fast: [8, 12], slow: [21, 26], signal: [5, 9] },
  grid() { const g = []; for (const fast of this.paramValues.fast) for (const slow of this.paramValues.slow) for (const signal of this.paramValues.signal) if (fast < slow) g.push({ fast, slow, signal }); return g; },
  positions };
