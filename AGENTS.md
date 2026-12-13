# AGENTS.md

Paper-only SOL spot backtest research by Suraj Singh. Long/flat only.

- Never add wallet, signing, order-submission, or live-trading code.
- Never commit datasets, caches (`data/`, `backtest/cache_*.json`), trial
  results, credentials, or `.env` files.
- Indicators and `positions()` must stay past-only: bar *t* uses data up to
  bar *t* only.
- Every idea in `ideas/` and `ideas_v2/` must export `id`, `edge`,
  `counterparty`, `grid()`, and `positions(bars, params)` returning a 0/1
  array the same length as `bars`. The registries enforce this at load.
- Do not loosen cost scenarios in `backtest/costs.js` to make an idea look
  profitable; conservative is the gating default.
- Run `npm test` (offline) after any change; syntax-check touched files with
  `node --check`.
- Do not invent performance numbers in docs. If a result is not in this repo,
  do not claim it.
