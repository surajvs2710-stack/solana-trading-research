'use strict';
const {sma}=require('../backtest/indicators');
function positions(bars,p){
  const closes=bars.map(b=>b.close);const f=sma(closes,p.fast),s=sma(closes,p.slow);
  return closes.map((_,t)=>(f[t]!==null&&s[t]!==null&&f[t]>s[t])?1:0);
}
module.exports={id:'x2_sma_50_200_4h',name:'X2 SMA 50/200 long-only (4h) [community intel #2]',timeframe:'4h',family:'trend',edge:'Slow golden-cross regime filter: long only in the SMA50>200 regime captures major uptrends and sits in cash through bear markets, trading very rarely.',counterparty:'Holders who ride full bear-market drawdowns.',paramValues:{fast:[50],slow:[200]},grid(){return [{fast:50,slow:200}];},positions,embargoBars:200};
