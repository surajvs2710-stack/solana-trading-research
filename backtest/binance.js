'use strict';
// Data layer v2 (the research plan). Binance market-data-only host — the public market-data host
// data-api.binance.vision works keyless.
// SOLUSDT klines, paginated 1000/call, last still-open candle dropped, cached under data/.
// NEVER invents data: fetch failure with no cache throws.
const fs = require('fs'); const path = require('path'); const axios = require('axios');
const HOST = 'https://data-api.binance.vision';
const DATA_DIR = path.join(__dirname, '..', 'data');
const INTERVAL_MS = { '1h': 3600000, '4h': 14400000, '1d': 86400000 };
const BARS_PER_YEAR = { '1h': 8760, '4h': 2190, '1d': 365 };

async function fetchKlines(interval, startTime, endTime) {
  const step = INTERVAL_MS[interval]; if (!step) throw new Error(`unsupported interval ${interval}`);
  const out = []; let cursor = startTime;
  while (cursor < endTime) {
    // Transport: curl for paginated kline requests.
    const { execFile } = require('child_process');
    const getPage = () => new Promise((resolve, reject) => {
      execFile('curl', ['-s', '--max-time', '30', `${HOST}/api/v3/klines?symbol=SOLUSDT&interval=${interval}&startTime=${cursor}&endTime=${endTime}&limit=1000`],
        { maxBuffer: 16 * 1024 * 1024 }, (err, stdout) => { if (err) return reject(err); try { resolve(JSON.parse(stdout)); } catch (e) { reject(e); } });
    });
    let rows = null, lastErr = null;
    for (let attempt = 0; attempt < 4 && !rows; attempt++) {
      try { rows = await getPage(); if (!Array.isArray(rows)) throw new Error('non-array klines response'); }
      catch (e) { lastErr = e; rows = null; await new Promise(res => setTimeout(res, 1500 * (attempt + 1))); }
    }
    if (!rows) throw lastErr || new Error('klines fetch failed');
    if (!rows.length) break;
    for (const k of rows) out.push({ t: k[0], open: +k[1], high: +k[2], low: +k[3], close: +k[4], volume: +k[5] });
    cursor = rows[rows.length - 1][0] + step;
    if (rows.length < 1000) break;
  }
  // Drop the still-open last candle (its close time is in the future).
  const now = Date.now();
  return out.filter(b => b.t + step <= now);
}
function cacheFile(interval) { return path.join(DATA_DIR, `solusdt_${interval}.json`); }
async function loadSeries(interval, startTime, { refresh = false } = {}) {
  const file = cacheFile(interval);
  if (!refresh && fs.existsSync(file)) {
    const c = JSON.parse(fs.readFileSync(file, 'utf8'));
    if (c.bars && c.bars.length && c.bars[0].t <= startTime + INTERVAL_MS[interval]) return { bars: c.bars, meta: { ...c.meta, from_cache: true } };
  }
  const bars = await fetchKlines(interval, startTime, Date.now());
  if (bars.length < 100) throw new Error(`too few bars for ${interval}: ${bars.length}`);
  const meta = { symbol: 'SOLUSDT', interval, host: HOST, rows: bars.length, start: new Date(bars[0].t).toISOString(), end: new Date(bars[bars.length - 1].t).toISOString(), fetched_at: new Date().toISOString(), from_cache: false };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(file, JSON.stringify({ meta, bars }));
  return { bars, meta };
}
/** Regime per bar: bull/bear/sideways from 200-EMA direction + price side; plus drawdown from trailing 365-bar-window high. Pure. */
function labelRegimes(bars) {
  const { ema } = require('./indicators');
  const closes = bars.map(b => b.close); const e200 = ema(closes, 200);
  return bars.map((b, i) => {
    let regime = 'sideways';
    if (i >= 200 && e200[i] !== null && e200[i - 10] !== undefined && e200[i - 10] !== null) {
      if (b.close > e200[i] && e200[i] > e200[i - 10]) regime = 'bull';
      else if (b.close < e200[i] && e200[i] < e200[i - 10]) regime = 'bear';
    }
    let hi = -Infinity; for (let j = Math.max(0, i - 364); j <= i; j++) hi = Math.max(hi, bars[j].close);
    return { t: b.t, regime, drawdown_from_window_high_pct: hi > 0 ? +(((b.close / hi) - 1) * 100).toFixed(2) : 0 };
  });
}
function dominantRegime(labels, fromIdx, toIdx) {
  const counts = {}; for (let i = fromIdx; i < Math.min(toIdx, labels.length); i++) counts[labels[i].regime] = (counts[labels[i].regime] || 0) + 1;
  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'unknown';
}
/** Cross-check recent daily closes vs CoinGecko + Kraken (independent venues). Returns max deviation %. */
async function crossCheck(dailyBars) {
  const out = { checked_at: new Date().toISOString() };
  const ours = new Map(dailyBars.map(b => [new Date(b.t).toISOString().slice(0, 10), b.close]));
  try {
    const r = await axios.get('https://api.coingecko.com/api/v3/coins/solana/market_chart', { params: { vs_currency: 'usd', days: 30, interval: 'daily' }, timeout: 20000, headers: { 'User-Agent': 'solana-research-desk' } });
    let maxDev = 0, n = 0;
    for (const [ms, px] of (r.data.prices || [])) { const d = new Date(ms).toISOString().slice(0, 10); if (ours.has(d) && px > 0) { maxDev = Math.max(maxDev, Math.abs(ours.get(d) / px - 1)); n++; } }
    out.coingecko = { compared_days: n, max_deviation_pct: +(maxDev * 100).toFixed(3) };
  } catch (e) { out.coingecko = { error: e.message }; }
  try {
    const r = await axios.get('https://api.kraken.com/0/public/OHLC?pair=SOLUSD&interval=1440', { timeout: 20000 });
    const rows = r.data.result.SOLUSD || []; let maxDev = 0, n = 0;
    for (const k of rows) { const d = new Date(k[0] * 1000).toISOString().slice(0, 10); const px = +k[4]; if (ours.has(d) && px > 0) { maxDev = Math.max(maxDev, Math.abs(ours.get(d) / px - 1)); n++; } }
    out.kraken = { compared_days: n, max_deviation_pct: +(maxDev * 100).toFixed(3) };
  } catch (e) { out.kraken = { error: e.message }; }
  return out;
}
async function buildManifest(seriesList, check) {
  const manifest = { built_at: new Date().toISOString(), host: HOST, series: seriesList, cross_check: check || null };
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(path.join(DATA_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
  return manifest;
}
module.exports = { HOST, DATA_DIR, INTERVAL_MS, BARS_PER_YEAR, fetchKlines, loadSeries, labelRegimes, dominantRegime, crossCheck, buildManifest };
