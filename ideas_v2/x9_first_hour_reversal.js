'use strict';
// X9 — First-hour reversal (1h) [community intel #9 — Poet].
// Source: https://poet-drab.vercel.app/mean_reversion_strategy.html — self-published page,
// no code audit, SOLUSDT perps, claimed +1,966%, Sharpe 3.04, DD −33%, 301 trades
// 2020-08→2025-03, p=0.001. UNVERIFIED; credited zero.
// Source rule: if the UTC 00:00–01:00 1h candle closes red >=1%, go long, exit at UTC 12:00, no stop.
// Spot testable form (changes disclosed; re-gated as its own spec, not the source's):
//  - entry from the NEXT bar after the signal bar (no lookahead: the red close is only
//    known at 01:00 UTC, so the signal bar itself is never counted as long);
//  - exit at UTC 12:00 (flat from the 12:00 bar);
//  - FIXED 8% close-based stop added: the source's worst trade was −15.5% with no stop —
//    one such trade at Rs500 is ~ −Rs78 before costs, so the no-stop form is not a pilot
//    candidate. The stop is part of the tested spec, fixed, not swept.
//  - grid sweeps only the source's own threshold (0.5% / 1% / 2% red).
// Cost note: ~67 signal days/yr claimed; at 5.2% legacy round-trip the drag is ~350%/yr
// on turnover, so the legacy_stress row is expected to be deeply negative — the
// conservative row is the honest test of the signal itself.
function utcParts(bar) {
  const t = bar.t;
  if (typeof t === 'number' && t > 1e11) { const d = new Date(t); return { hour: d.getUTCHours(), day: Math.floor(t / 86400000) }; }
  return { hour: ((t % 24) + 24) % 24, day: Math.floor(t / 24) }; // dummy-contract bars: t is a small index
}
const STOP_PCT = 0.08;
function positions(bars, p) {
  const pos = new Array(bars.length).fill(0);
  let long = false, entry = 0, signalDay = -1, pending = false;
  for (let t = 0; t < bars.length; t++) {
    const { hour, day } = utcParts(bars[t]);
    if (pending) {
      pending = false;
      if (!long && day === signalDay) { long = true; entry = bars[t - 1].close; }
    }
    if (long) {
      if (day !== signalDay || hour >= 12) long = false;
      else if (bars[t].close < entry * (1 - STOP_PCT)) long = false;
    }
    if (!long && !pending && hour === 0) {
      const b = bars[t];
      if (b.close < b.open * (1 - p.redThreshold)) { pending = true; signalDay = day; }
    }
    pos[t] = long ? 1 : 0;
  }
  return pos;
}
module.exports = { id: 'x9_first_hour_reversal', name: 'X9 First-hour reversal (1h, +8% fixed stop) [community intel #9]', timeframe: '1h', family: 'mean_reversion', edge: 'A sharp red first hour of the UTC day reflects overnight panic/forced selling that mean-reverts by midday, so buying the dip at 01:00 UTC and exiting at 12:00 UTC captures the reclaim.', counterparty: 'Overnight panic sellers and momentum shorts chasing the red open.', paramValues: { redThreshold: [0.005, 0.01, 0.02] }, grid() { return this.paramValues.redThreshold.map(redThreshold => ({ redThreshold })); }, positions, utcParts, STOP_PCT, embargoBars: 24 };
