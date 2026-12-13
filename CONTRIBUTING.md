# Contributing

Thanks for looking. This is a paper-only research repo; contributions that
keep it honest are welcome.

- **New ideas** go in `ideas/` or `ideas_v2/` and must export `id`, `edge`
  (one sentence), `counterparty` (who loses on the other side), `grid()`,
  and `positions(bars, params)` returning 0/1 per bar, past-only. Register
  the file in the folder's `index.js`; the load-time contract check must pass.
- **No live trading.** No wallet, signing, or order code, ever.
- **No datasets or results dumps.** Fetchers and caches stay local
  (`data/` is git-ignored).
- **Costs are not negotiable.** Do not lower cost scenarios to flatter an
  idea; add a scenario instead and justify it.
- Run `npm test` before opening a pull request, and describe the idea's edge
  and counterparty in the PR body.
