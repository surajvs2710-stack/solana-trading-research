'use strict';
// Fetch + cache all Phase-3 series and write data/manifest.json (the research plan).
// Usage: node backtest/fetch_data.js [--refresh]
const { loadSeries, crossCheck, buildManifest, labelRegimes } = require('./binance');
async function main() {
  const refresh = process.argv.includes('--refresh');
  const start1d = Date.UTC(2020, 8, 1); // 2020-09-01, first SOLUSDT candle
  const start1h = Date.now() - 2 * 365 * 86400000;
  const d = await loadSeries('1d', start1d, { refresh });
  const h4 = await loadSeries('4h', start1d, { refresh });
  const h1 = await loadSeries('1h', start1h, { refresh });
  const check = await crossCheck(d.bars);
  const regimes = labelRegimes(d.bars);
  const regimeCounts = {}; for (const r of regimes) regimeCounts[r.regime] = (regimeCounts[r.regime] || 0) + 1;
  const manifest = await buildManifest([
    { ...d.meta, regime_counts_1d: regimeCounts }, h4.meta, h1.meta,
  ], check);
  console.log(JSON.stringify(manifest, null, 2));
  return manifest;
}
if (require.main === module) main().catch(e => { console.error(e.message); process.exitCode = 1; });
module.exports = { main };
