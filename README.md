# Solana Trading Research

**By Suraj Singh. Paper-only backtest research for SOL (Solana) spot — long/flat only.**

This repo is the *strategy-idea and backtest layer* of a larger paper-trading
research programme. The trading desk, model factory, and Rust ports live in
the companion repo
[solana-trading-god](https://github.com/surajvs2710-stack/solana-trading-god);
this repo contains the parts that were not in it: a deterministic backtest
engine and two registries of candidate long/flat strategy ideas that feed it.

## Status — read this first

- **Paper-only research. Not financial advice.** Nothing here places, or can
  place, a live trade. There is no wallet code, no signing, and no order
  submission in this repo.
- **No idea here is claimed profitable.** These are *candidates* that were
  put through frozen validation gates in the companion programme; the honest
  result so far is no proven edge after costs. The machinery for testing an
  idea honestly — costs charged on every position change, past-only
  indicators, no cherry-picking — is the point.
- **No datasets are included.** Market-data fetchers call public, keyless
  endpoints and cache locally under `data/` (git-ignored).

## What's inside

| Path | What it is |
|---|---|
| `backtest/engine.js` | Deterministic long/flat backtest: per-bar log returns, costs on position changes, closed-trade accounting, Sharpe / drawdown metrics |
| `backtest/costs.js` | Measured round-trip cost scenarios (expected / conservative / stress); conservative is the gating default |
| `backtest/indicators.js` | Past-only indicators shared by the idea registries |
| `backtest/binance.js`, `backtest/data.js`, `backtest/fetch_data.js` | Keyless public market-data fetch + local cache; throws rather than inventing data |
| `ideas/` | First idea registry (14 ideas). Every idea must name its edge and its counterparty, and pass a positions-contract check at load, or the registry refuses it |
| `ideas_v2/` | Second candidate registry (16 candidates) plus an explicit list of ideas rejected *before* testing, with reasons |
| `config.js` | Minimal paper config (trade size, slippage, fee estimate); env-overridable, no credentials |
| `test/smoke.test.js` | Offline smoke test on synthetic bars |

Two data-dependent candidates from the original registry (which read private
local data caches) are deliberately **not** included; the shipped registries
are pure functions of the bars you pass in.

## Quickstart

```bash
npm install   # only dependency: axios, for the data fetchers
npm test      # offline; synthetic bars, no network
```

Run one idea over your own bars:

```js
const { ideas } = require('./ideas');
const { runBacktest } = require('./backtest/engine');
const bars = [/* { t, open, high, low, close, volume }, ascending */];
const idea = ideas[0];
const positions = idea.positions(bars, idea.grid()[0]); // 0/1 per bar
const result = runBacktest(bars, positions, { costScenario: 'conservative' });
console.log(result.totalReturn, result.maxDrawdown, result.sharpe);
```

Fetch public SOL history into the local cache (network, keyless):

```bash
node backtest/fetch_data.js
```

## Method rules

1. **Costs first.** A position change is charged the full per-side cost; the
   conservative scenario is the default for judging an idea.
2. **Past-only.** Indicators and positions at bar *t* may use only data up to
   bar *t*; the return is earned over *t → t+1*.
3. **No cherry-picking.** Registries load *all* ideas; an idea without a
   stated edge and counterparty is rejected at load time.
4. **Rejected ideas stay listed.** `REJECTED_PRE_FACTORY` records what was
   refused before testing and why, so it is not quietly re-tried later.
5. **Never invent data.** Fetchers throw when neither the network nor a local
   cache can supply real bars.

## What is not included

Datasets and caches, trial ledgers and results, trained models/adapters,
credentials, wallets, provider configuration, and any live-trading code.

## License

MIT — see `LICENSE`.
