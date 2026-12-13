# Architecture

Paper-only, long/flat, SOL spot. Four layers, one direction of data flow:

```
public market data (keyless)          your own bars
        |                                    |
        v                                    v
backtest/binance.js / data.js  --->   bars [{t, open, high, low, close, volume}]
                                             |
                    +------------------------+------------------------+
                    v                                                 v
            ideas/ + ideas_v2/                              backtest/indicators.js
            positions(bars, params) -> 0/1 per bar          (past-only helpers)
                    |
                    v
            backtest/engine.js  runBacktest(bars, positions, {costScenario})
                    |             costs from backtest/costs.js, charged on
                    |             every position change
                    v
            metrics: total return, drawdown, Sharpe, closed trades
```

## Contracts

- **Bars** are ascending by time. `close` is required; OHLCV fields are used
  by the ideas that need them.
- **Positions** are 0 (flat) or 1 (long), decided at the close of bar *t* and
  held over *t → t+1*. No leverage, no shorts, no perps.
- **Ideas** are pure functions of bars plus parameters. The two registries
  validate every idea at load: stated edge, stated counterparty, non-empty
  parameter grid, and a 0/1 positions array of bar length on a synthetic
  series. A failing idea stops the load rather than being silently skipped.
- **Costs** come from `backtest/costs.js` scenarios (expected /
  conservative / stress round-trip percentages) or the legacy per-side stack
  in the engine. Conservative is the judging default.
- **Data fetchers** (`binance.js`, `data.js`) call public keyless endpoints,
  cache under `data/` / `backtest/cache_*.json` (both git-ignored), and throw
  if no real data is available. They never fabricate bars.

## Deliberate exclusions

Two original candidates that read private local data caches are not shipped,
so every shipped idea runs on bars the caller supplies. Trial ledgers,
results, datasets, models, credentials, and live-trading code are likewise
absent by design. The companion repo `solana-trading-god` holds the paper
desk, validation gates, model factory, and Rust ports that consume ideas
which survive this layer.
