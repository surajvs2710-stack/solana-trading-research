'use strict';
const {ema,rsi,atrOHLC}=require('../backtest/indicators');
function positions(bars,p){
  const closes=bars.map(b=>b.close);const e200=ema(closes,200),r=rsi(closes,14),atr=atrOHLC(bars,14);
  const pos=new Array(bars.length).fill(0);let long=false,stop=-Infinity,entry=0;
  for(let t=1;t<bars.length;t++){
    if(e200[t]===null||r[t]===null||atr[t]===null){pos[t]=long?1:0;continue;}
    if(long){ if(bars[t].low<=stop||r[t]>=p.exitRsi) long=false; }
    else if(closes[t]>e200[t]&&r[t-1]<p.entryRsi&&r[t]>=r[t-1]){long=true;entry=closes[t];stop=entry-2*atr[t];}
    pos[t]=long?1:0;}
  return pos;
}
module.exports={id:'x1_rsi_reversion_filtered',name:'X1 RSI(14) reversion + 200-EMA + 2-ATR stop (4h) [community intel #1]',timeframe:'4h',family:'mean_reversion',edge:'Oversold RSI bounces inside an established uptrend; the EMA-200 filter keeps it out of downtrends and the 2-ATR stop caps the failures.',counterparty:'Forced/panic sellers at oversold extremes inside uptrends.',paramValues:{entryRsi:[25,30],exitRsi:[50,55]},grid(){const g=[];for(const e of this.paramValues.entryRsi)for(const x of this.paramValues.exitRsi)g.push({entryRsi:e,exitRsi:x});return g;},positions,embargoBars:200};
