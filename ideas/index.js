'use strict';
// Idea factory registry — ALL methods, no cherry-picking. Every idea MUST name its edge in one
// sentence and who loses on the other side; an idea that cannot name both is rejected at load.
const files = [
  './ema_crossover', './macd', './donchian_breakout', './reference_momentum', './momentum_roc',
  './rsi_oversold', './bollinger_reversion', './zscore_reversion',
  './bollinger_breakout', './atr_breakout_stop',
  './vwap_deviation', './volume_breakout',
  './ensemble_trend_rsi', './ensemble_momentum_volume',
];
const ideas = files.map(f => require(f));
for (const idea of ideas) {
  if (!idea.edge || !idea.counterparty) throw new Error(`Idea ${idea.id} rejected: edge/counterparty missing`);
  if (!Array.isArray(idea.grid()) || !idea.grid().length) throw new Error(`Idea ${idea.id} rejected: empty parameter grid`);
  // sanity: positions must be a 0/1 array of bar length on a dummy series
  const dummy = Array.from({ length: 120 }, (_, i) => ({ t: i, close: 100 + Math.sin(i / 7) * 5 + i * 0.05, volume: 1e9 }));
  const pos = idea.positions(dummy, idea.grid()[0]);
  if (!Array.isArray(pos) || pos.length !== 120 || pos.some(x => x !== 0 && x !== 1)) throw new Error(`Idea ${idea.id} rejected: positions() contract broken`);
}
module.exports = { ideas };
