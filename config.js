'use strict';
// Minimal paper-research config for the backtest engine. No credentials, no wallet.
function num(name, dflt) { const v = Number(process.env[name]); return Number.isFinite(v) && process.env[name] !== undefined ? v : dflt; }
const config = {
  coinGeckoBase: process.env.COINGECKO_BASE || 'https://api.coingecko.com/api/v3',
  maxTradeSol: num('MAX_TRADE_SOL', 0.05),
  slippageBps: Math.floor(num('SLIPPAGE_BPS', 50)),
  estTxFeeSol: num('EST_TX_FEE_SOL', 0.001),
};
module.exports = { config };
