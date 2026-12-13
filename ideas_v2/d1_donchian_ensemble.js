'use strict';
// D1 — Binary Donchian ensemble (daily). Pre-registered in the deep-research
// report (internal, not included)
// and first implemented as a standalone replica in Phase 6 (research_v4/candidates_v4.py).
// This is a faithful port of that Python into the desk's candidate contract —
// NO re-parameterisation: lookbacks, the S>=0.5 threshold and the vol-p90
// no-entry rule are frozen by pre-registration. Single pre-registered config
// (grid of 1), so plateau is N/A and desk PBO is not computable (grid < 3) —
// Phase 6 computed PBO 0.457 over the 9 member state machines as the family.
//
// Rule: 9 state machines (n = 5/10/20/30/60/90/150/250/360 d; enter long-state
// on close > prior-n-day high — prior window excludes the current bar — exit
// at close <= channel midpoint). S = fraction in long-state. Long iff S >= 0.5,
// trades only on crossings. No NEW entry when 90-d realised vol exceeds the
// trailing-365-d p90 of vol90 (as-of, prior 365 vol values, excl. today);
// existing longs follow the ensemble exit.
const LOOKBACKS = [5, 10, 20, 30, 60, 90, 150, 250, 360];

/** One Donchian state machine, O(N) via monotonic deques over closes[t-n..t-1]. */
function donchianState(closes, n) {
  const N = closes.length;
  const state = new Array(N).fill(0);
  const maxQ = [], minQ = [];
  let maxH = 0, minH = 0, inLong = false;
  for (let t = 0; t < N; t++) {
    if (t >= 1) {
      const i = t - 1, v = closes[i];
      while (maxQ.length > maxH && closes[maxQ[maxQ.length - 1]] <= v) maxQ.pop();
      maxQ.push(i);
      while (minQ.length > minH && closes[minQ[minQ.length - 1]] >= v) minQ.pop();
      minQ.push(i);
    }
    while (maxH < maxQ.length && maxQ[maxH] < t - n) maxH++;
    while (minH < minQ.length && minQ[minH] < t - n) minH++;
    if (t >= n) {
      const hi = closes[maxQ[maxH]], lo = closes[minQ[minH]], mid = 0.5 * (hi + lo);
      if (!inLong && closes[t] > hi) inLong = true;
      else if (inLong && closes[t] <= mid) inLong = false;
    }
    state[t] = inLong ? 1 : 0;
  }
  return state;
}
/** numpy.percentile default (linear interpolation). */
function percentileLinear(values, p) {
  const s = values.slice().sort((a, b) => a - b);
  if (!s.length) return NaN;
  const rank = (p / 100) * (s.length - 1);
  const lo = Math.floor(rank), hi = Math.ceil(rank);
  return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (rank - lo);
}
function positions(bars, _params) {
  const closes = bars.map(b => b.close);
  const N = closes.length;
  const members = LOOKBACKS.map(n => donchianState(closes, n));
  const S = new Array(N);
  for (let t = 0; t < N; t++) { let s = 0; for (let m = 0; m < members.length; m++) s += members[m][t]; S[t] = s / members.length; }
  // 90-d realised vol (annualised), rolling std ddof=1 of log returns, window logret[t-89..t].
  const logret = new Array(N).fill(0);
  for (let t = 1; t < N; t++) logret[t] = Math.log(closes[t] / closes[t - 1]);
  const vol90 = new Array(N).fill(NaN);
  let sum = 0, sumsq = 0;
  for (let t = 0; t < N; t++) {
    sum += logret[t]; sumsq += logret[t] * logret[t];
    if (t >= 90) { const out = logret[t - 90]; sum -= out; sumsq -= out * out; }
    if (t >= 90) {
      const mean = sum / 90;
      const varr = Math.max(0, (sumsq - 90 * mean * mean) / 89);
      vol90[t] = Math.sqrt(varr) * Math.sqrt(365);
    }
  }
  const pos = new Array(N).fill(0);
  let inPos = false;
  for (let t = 0; t < N; t++) {
    const target = S[t] >= 0.5;
    if (target && !inPos) {
      let blocked = false;
      if (!Number.isNaN(vol90[t]) && t >= 365) {
        const hist = [];
        for (let i = Math.max(90, t - 365); i < t; i++) if (!Number.isNaN(vol90[i])) hist.push(vol90[i]);
        if (hist.length >= 100 && vol90[t] > percentileLinear(hist, 90)) blocked = true;
      }
      if (!blocked) inPos = true;
    } else if (!target) inPos = false;
    pos[t] = inPos ? 1 : 0;
  }
  return pos;
}
module.exports = {
  id: 'd1_donchian_ensemble', name: 'D1 Binary Donchian ensemble (daily)', timeframe: '1d', family: 'trend',
  edge: 'Nine Donchian breakout state machines across 5-360d horizons vote on trend state; requiring majority agreement (S>=0.5) filters single-horizon whipsaw, and midpoint exits cut losers faster than full channel exits — multi-horizon trend persistence in SOL is the claimed edge, with a vol-p90 no-entry rule keeping new longs out of blow-off volatility.',
  counterparty: 'Single-horizon breakout chasers stopped out at channel midpoints, and range traders fading breakouts that the ensemble rides.',
  paramValues: {}, grid() { return [{}]; }, positions, embargoBars: 0,
};
