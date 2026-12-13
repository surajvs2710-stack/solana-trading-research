'use strict';
// Shared deterministic indicators for the idea factory. Pure functions, no I/O.
function ema(vals, len) { const k = 2 / (len + 1); const out = new Array(vals.length).fill(null); let e = null; for (let i = 0; i < vals.length; i++) { e = e === null ? vals[i] : vals[i] * k + e * (1 - k); out[i] = e; } return out; }
function sma(vals, len) { const out = new Array(vals.length).fill(null); let s = 0; for (let i = 0; i < vals.length; i++) { s += vals[i]; if (i >= len) s -= vals[i - len]; if (i >= len - 1) out[i] = s / len; } return out; }
function stdevWindow(vals, len) { const m = sma(vals, len); const out = new Array(vals.length).fill(null); for (let i = len - 1; i < vals.length; i++) { let v = 0; for (let j = i - len + 1; j <= i; j++) v += (vals[j] - m[i]) ** 2; out[i] = Math.sqrt(v / len); } return out; }
function rsi(closes, len) {
  const out = new Array(closes.length).fill(null); let g = 0, l = 0;
  for (let i = 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1]; const up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= len) { g += up / len; l += dn / len; if (i === len) out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
    else { g = (g * (len - 1) + up) / len; l = (l * (len - 1) + dn) / len; out[i] = l === 0 ? 100 : 100 - 100 / (1 + g / l); }
  }
  return out;
}
function atr(bars, len) { // daily closes only -> true range approximated by |close - prev close| and intrabar range unavailable; stated proxy
  const out = new Array(bars.length).fill(null); let a = null;
  for (let i = 1; i < bars.length; i++) { const tr = Math.abs(bars[i].close - bars[i - 1].close); a = a === null ? tr : (a * (len - 1) + tr) / len; if (i >= len) out[i] = a; }
  return out;
}
function rollingMax(vals, len, i) { let m = -Infinity; for (let j = i - len; j < i; j++) m = Math.max(m, vals[j]); return m; }
function rollingMin(vals, len, i) { let m = Infinity; for (let j = i - len; j < i; j++) m = Math.min(m, vals[j]); return m; }
function atrOHLC(bars, len) { // true ATR when OHLC exists: TR = max(H-L, |H-prevC|, |L-prevC|), Wilder smoothing
  const out = new Array(bars.length).fill(null); let a = null;
  for (let i = 1; i < bars.length; i++) {
    const b = bars[i], pc = bars[i - 1].close;
    const tr = (b.high !== undefined && b.low !== undefined) ? Math.max(b.high - b.low, Math.abs(b.high - pc), Math.abs(b.low - pc)) : Math.abs(b.close - pc);
    a = a === null ? tr : (a * (len - 1) + tr) / len; if (i >= len) out[i] = a;
  }
  return out;
}
function vhf(closes, len) { // Vertical Horizontal Filter: (max-min over len) / sum|close diffs| over len
  const out = new Array(closes.length).fill(null);
  for (let i = len; i < closes.length; i++) {
    let hi = -Infinity, lo = Infinity, s = 0;
    for (let j = i - len; j <= i; j++) { hi = Math.max(hi, closes[j]); lo = Math.min(lo, closes[j]); if (j > i - len) s += Math.abs(closes[j] - closes[j - 1]); }
    out[i] = s > 0 ? (hi - lo) / s : 0;
  }
  return out;
}
module.exports = { ema, sma, stdevWindow, rsi, atr, atrOHLC, vhf, rollingMax, rollingMin };
