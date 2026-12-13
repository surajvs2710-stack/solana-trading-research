'use strict';
const files=['./c1_roc_momentum','./c2_bollinger_filtered','./c3_ema_vhf','./c4_donchian_4h','./c5_macd_default','./c6_rsi_overlay','./c7_reference_momentum_4h','./x1_rsi_filtered','./x2_sma_50_200','./x4_ichimoku','./x5_regime_mr','./x6_supertrend_slow','./x7_bollinger_closeback_adx','./x8_ichimoku_sweep','./x9_first_hour_reversal','./d1_donchian_ensemble'];
const candidates=files.map(f=>require(f));
for(const c of candidates){
  if(!c.edge||!c.counterparty) throw new Error(`Candidate ${c.id} rejected: edge/counterparty missing`);
  const dummy=Array.from({length:400},(_,i)=>{const cl=100+Math.sin(i/7)*5+i*0.05;return{t:i,open:cl,high:cl*1.01,low:cl*0.99,close:cl,volume:1e9};});
  const pos=c.positions(dummy,c.grid()[0]);
  if(!Array.isArray(pos)||pos.length!==400||pos.some(x=>x!==0&&x!==1)) throw new Error(`Candidate ${c.id} rejected: positions() contract broken`);
}
const REJECTED_PRE_FACTORY=[
 {id:'fast_ema_macd_supertrend_flipping',reason:'Community intel: fast flipping systems churn at our cost stack; no cost-modelled SOL evidence.'},
 {id:'scalping_1m_15m',reason:'Community intel + internal research notes: trade frequency x fixed friction kills micro accounts.'},
 {id:'grid_bots_narrow',reason:'Community intel: grids only survivable with wide >6-7% steps; narrow grids rejected (wide-grid not in this run).'},
 {id:'memecoin_rules',reason:'internal research notes: ~75% of scanned tokens carry >=1 red flag; monitor-only.'},
 {id:'copy_trading',reason:'Community intel: unverifiable, survivorship-biased, no auditable edge.'},
 {id:'dca',reason:'Not a trading strategy — accumulation schedule with no exit/edge test possible.'},
 {id:'llm_with_wallet',reason:'Security: LLMs never hold wallet authority in this system (deterministic code decides).'},
 {id:'plain_rsi_reversal_standalone',reason:'internal research notes: negative in three independent reviews (filtered variants C2/X1/X5 are the testable form).'},
 {id:'plain_bollinger_bounce_standalone',reason:'internal research notes: ranked last of 26 indicators; filtered variant is C2.'},
 {id:'stochastic_momentum',reason:'internal research notes: window-decayed headline, recent trades negative.'},
 {id:'atr_entry_filter',reason:'internal research notes: negative on BTC, UNVERIFIED on SOL; ATR is a stop/sizing tool here.'},
 {id:'optimised_parameter_sets',reason:'internal research notes: sources admit in-sample bias (120 trials); banned evidence.'},
];
module.exports={candidates,REJECTED_PRE_FACTORY};
