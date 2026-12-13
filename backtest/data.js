'use strict';
// Real SOL history, keyless, from CoinGecko.
// Primary: /coins/solana/market_chart?days=365&interval=daily -> 366 daily closes (verified 2026-11-29).
// (The /ohlc endpoint at days=365 only returns 4-day candles — 92 points — so it is NOT used as primary.)
// Daily closes only: no intraday, no order book. Slippage/impact in the engine are modelled, not measured.
// Results are cached to backtest/cache_sol_daily.json; on fetch failure the cache is used and labelled stale.
// NEVER invents data: if neither fetch nor cache works, it throws.
const fs = require('fs'); const path = require('path'); const axios = require('axios');
const { config } = require('../config');
const CACHE = path.join(__dirname, 'cache_sol_daily.json');

async function fetchSolHistory() {
  try {
    const r = await axios.get(`${config.coinGeckoBase}/coins/solana/market_chart`, {
      params: { vs_currency: 'usd', days: 365, interval: 'daily' }, timeout: 30000,
      headers: { 'User-Agent': 'solana-research-desk' },
    });
    const prices = (r.data && r.data.prices) || [];
    if (prices.length < 100) throw new Error(`too few points: ${prices.length}`);
    const vols = new Map(); for (const [ms, v] of ((r.data && r.data.total_volumes) || [])) vols.set(new Date(ms).toISOString().slice(0, 10), v);
    // Dedupe by UTC day, keep last close of each day, with that day's total volume (for volume/VWAP-proxy ideas).
    const byDay = new Map();
    for (const [ms, px] of prices) { if (!(px > 0)) continue; const day = new Date(ms).toISOString().slice(0, 10); byDay.set(day, { t: ms, close: px, volume: vols.get(day) || 0 }); }
    const bars = [...byDay.values()].sort((a, b) => a.t - b.t);
    const meta = {
      source: 'CoinGecko market_chart (keyless)', granularity: 'daily closes',
      fetched_at: new Date().toISOString(), n_bars: bars.length,
      start: new Date(bars[0].t).toISOString(), end: new Date(bars[bars.length - 1].t).toISOString(),
      stale: false,
    };
    fs.writeFileSync(CACHE, JSON.stringify({ meta, bars }, null, 2));
    return { bars, meta };
  } catch (e) {
    try {
      const c = JSON.parse(fs.readFileSync(CACHE, 'utf8'));
      return { bars: c.bars, meta: { ...c.meta, stale: true, stale_reason: e.message } };
    } catch (_) { throw new Error(`No real SOL history available (fetch failed: ${e.message}; no cache)`); }
  }
}
module.exports = { fetchSolHistory, CACHE };
