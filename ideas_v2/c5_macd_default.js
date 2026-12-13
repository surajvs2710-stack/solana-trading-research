'use strict';
const {ema}=require('../backtest/indicators');
function positions(bars,p){
  const closes=bars.map(b=>b.close);const f=ema(closes,p.fast),s=ema(closes,p.slow);
  const macd=closes.map((_,i)=>f[i]-s[i]);const sig=ema(macd,p.signal);
  return closes.map((_,t)=>(t>=p.slow&&macd[t]>sig[t])?1:0);
}
module.exports={id:'c5_macd_default',name:'C5 MACD (12/26/9) default (daily)',timeframe:'1d',family:'trend',edge:'Default MACD trend: momentum acceleration above the signal line tends to persist for days.',counterparty:'Counter-trend traders selling into accelerating momentum.',paramValues:{fast:[12],slow:[26],signal:[9]},grid(){return [{fast:12,slow:26,signal:9}];},positions,embargoBars:26};
