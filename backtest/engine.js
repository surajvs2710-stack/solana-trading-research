'use strict';
// Deterministic backtest engine. ALL math lives here (and gates4.js) — never in an LLM.
// Per-bar return: r_t = position_t * ln(close_{t+1} / close_t), position decided at close t.
// Costs are charged on the bar where the position changes: slippage (config bps) +
// assumed price impact + the pilot's per-swap tx fee as a fraction of the max trade size.
// Spot only: position is 0 (flat) or 1 (long SOL). No leverage, no shorts, no perps.
const { config } = require('../config');
const { costPerSideV2 } = require('./costs');
// Execution roadmap (docs only, the research plan): Jupiter V2 /order is the recommended API
// (V1 deprecated per Jupiter docs); V2 SOL<->stable fee is 2 bps/side. Future execution targets V2.

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/** Per-side cost as a return fraction of notional. Pure, from config. */
function costPerSide(cfg = config) {
  const slip = cfg.slippageBps / 10000;              // 0.5%
  const impact = 0.001;                              // 0.1% assumed price impact, stated assumption
  const feeFrac = cfg.maxTradeSol > 0 ? cfg.estTxFeeSol / cfg.maxTradeSol : 0; // 0.001/0.05 = 2% at small size — honest and brutal
  return { slip, impact, feeFrac, total: slip + impact + feeFrac };
}
const mean = xs => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
function stdev(xs) { if (xs.length < 2) return 0; const m = mean(xs); return Math.sqrt(xs.reduce((a, x) => a + (x - m) ** 2, 0) / (xs.length - 1)); }
function maxDrawdownFromEquity(eq) { let peak = -Infinity, mdd = 0; for (const e of eq) { peak = Math.max(peak, e); if (peak > 0) mdd = Math.max(mdd, (peak - e) / peak); } return mdd; }

/**
 * runBacktest(bars, positions, opts)
 * bars: [{t, close}] ascending. positions: array len == bars.length, 0/1, position_t held over t -> t+1.
 * Returns metrics + perBar returns + equity curve (starting at 1).
 */
function runBacktest(bars, positions, opts = {}) {
  const cfg = opts.config || config;
  const barsPerYear = opts.barsPerYear || 365; // daily bars
  // Cost model: legacy Phase-1 stack by default (back-compat); v2 measured model when
  // opts.costScenario is set (see backtest/costs.js), scaled by opts.costMultiplier (stress gates).
  const cost = opts.costScenario ? costPerSideV2(opts.costScenario, opts.costMultiplier || 1) : costPerSide(cfg);
  const n = bars.length;
  const perBar = [];
  let feeSol = 0, slipSol = 0;
  for (let t = 0; t < n - 1; t++) {
    const pos = positions[t] ? 1 : 0;
    const prev = t > 0 ? (positions[t - 1] ? 1 : 0) : 0;
    const delta = Math.abs(pos - prev);
    let r = pos * Math.log(bars[t + 1].close / bars[t].close);
    if (delta > 0) {
      r -= delta * cost.total;
      if (opts.costScenario) { feeSol += delta * cost.total * cfg.maxTradeSol; slipSol += delta * cfg.maxTradeSol * cost.total; }
      else { feeSol += delta * cfg.estTxFeeSol; slipSol += delta * cfg.maxTradeSol * (cost.slip + cost.impact); }
    }
    perBar.push(r);
  }
  // Closing a position still open at the end is NOT charged (no exit happened); open trade excluded from closed trades.
  const equity = [1]; for (const r of perBar) equity.push(equity[equity.length - 1] * Math.exp(r));
  const totalLog = perBar.reduce((a, b) => a + b, 0);
  // Closed trades: maximal runs of position==1, valued price-to-price minus both sides' costs.
  const trades = [];
  let entry = null;
  for (let t = 0; t < n; t++) {
    const pos = positions[t] ? 1 : 0; const prev = t > 0 ? (positions[t - 1] ? 1 : 0) : 0;
    if (pos === 1 && prev === 0) entry = t;
    if (pos === 0 && prev === 1 && entry !== null) {
      const pnlLog = Math.log(bars[t].close / bars[entry].close) - 2 * cost.total;
      trades.push({ entryIdx: entry, exitIdx: t, pnlLog, pnlPct: (Math.exp(pnlLog) - 1) * 100 });
      entry = null;
    }
  }
  const wins = trades.filter(x => x.pnlLog > 0);
  const grossWin = wins.reduce((a, x) => a + x.pnlLog, 0);
  const grossLoss = Math.abs(trades.filter(x => x.pnlLog <= 0).reduce((a, x) => a + x.pnlLog, 0));
  const sd = stdev(perBar);
  const sharpe = sd === 0 ? 0 : (mean(perBar) / sd) * Math.sqrt(barsPerYear);
  return {
    totalReturn: Math.exp(totalLog) - 1, totalLogReturn: totalLog,
    maxDrawdown: maxDrawdownFromEquity(equity),
    winRate: trades.length ? wins.length / trades.length : 0,
    sharpe, profitFactor: grossLoss === 0 ? (grossWin > 0 ? Infinity : 0) : grossWin / grossLoss,
    nTrades: trades.length, trades, perBar, equity,
    feesSol: +feeSol.toFixed(6), slippageCostSolEquiv: +slipSol.toFixed(6),
    costPerSide: cost, barsPerYear,
  };
}
/** Shuffle log-returns (seeded): same multiset of returns => same start, same end, same mean/var, patterns destroyed. */
function permuteBars(bars, rng) {
  const rets = []; for (let t = 0; t < bars.length - 1; t++) rets.push(Math.log(bars[t + 1].close / bars[t].close));
  for (let i = rets.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [rets[i], rets[j]] = [rets[j], rets[i]]; }
  const out = [{ ...bars[0] }]; let c = bars[0].close;
  for (let t = 0; t < rets.length; t++) { c = c * Math.exp(rets[t]); out.push({ t: bars[t + 1].t, close: c }); }
  return out;
}
/** Shuffle only returns after index `afterIdx` (for walk-forward permutation); prefix untouched, total post-window log return preserved. */
function permuteBarsAfter(bars, afterIdx, rng) {
  const head = bars.slice(0, afterIdx + 1);
  const rets = []; for (let t = afterIdx; t < bars.length - 1; t++) rets.push(Math.log(bars[t + 1].close / bars[t].close));
  for (let i = rets.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [rets[i], rets[j]] = [rets[j], rets[i]]; }
  const out = [...head]; let c = bars[afterIdx].close;
  for (let t = 0; t < rets.length; t++) { c = c * Math.exp(rets[t]); out.push({ t: bars[afterIdx + 1 + t].t, close: c }); }
  return out;
}
module.exports = { runBacktest, permuteBars, permuteBarsAfter, mulberry32, costPerSide, maxDrawdownFromEquity };
