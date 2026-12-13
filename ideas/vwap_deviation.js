'use strict';
// VWAP PROXY: true intraday VWAP is unavailable on daily data. Proxy = rolling N-day volume-weighted close
// (sum(close*volume)/sum(volume)) from CoinGecko daily total_volumes. Labelled proxy everywhere it is reported.
function positions(bars, p) {
  const pos = new Array(bars.length).fill(0); let long = false;
  for (let t = 0; t < bars.length; t++) {
    if (t < p.len) continue;
    let pv = 0, v = 0; for (let i = t - p.len + 1; i <= t; i++) { pv += bars[i].close * (bars[i].volume || 0); v += (bars[i].volume || 0); }
    if (!(v > 0)) continue;
    const vwap = pv / v; const dev = (bars[t].close / vwap - 1) * 100;
    if (!long && dev > p.entryDevPct) long = true;
    else if (long && dev < 0) long = false;
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'vwap_deviation_proxy', name: 'Rolling VWAP-proxy deviation (volume/price, PROXY)',
  edge: 'Price reclaiming its volume-weighted average cost basis means the average recent buyer is back in profit and selling pressure fades.',
  counterparty: 'Underwater recent buyers whose break-even selling caps price until the reclaim.',
  paramValues: { len: [20, 30], entryDevPct: [0, 2] },
  grid() { const g = []; for (const len of this.paramValues.len) for (const entryDevPct of this.paramValues.entryDevPct) g.push({ len, entryDevPct }); return g; },
  positions };
