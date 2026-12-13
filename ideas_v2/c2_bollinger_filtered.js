'use strict';
const {sma,stdevWindow,ema,atrOHLC}=require('../backtest/indicators');
function positions(bars,p){
  const closes=bars.map(b=>b.close);const m=sma(closes,p.len),sd=stdevWindow(closes,p.len),e200=ema(closes,200),atr=atrOHLC(bars,14);
  const pos=new Array(bars.length).fill(0);let long=false,stop=-Infinity;
  for(let t=0;t<bars.length;t++){
    if(m[t]===null||!sd[t]||e200[t]===null||atr[t]===null){pos[t]=long?1:0;continue;}
    const lower=m[t]-p.k*sd[t];
    if(long){ if(bars[t].low<=stop||closes[t]>=m[t]) long=false; }
    else if(closes[t]>e200[t]&&closes[t-1]!==undefined){ const prevLower=(m[t-1]!==null&&sd[t-1])?m[t-1]-p.k*sd[t-1]:null; if(prevLower!==null&&closes[t-1]<prevLower&&closes[t]>=lower) {long=true; stop=closes[t]-2*atr[t];} }
    // simpler state entry: also enter if currently below lower band while above EMA200 (re-entry next bar handled by engine timing)
    if(!long&&closes[t]>e200[t]&&closes[t]<lower){long=true;stop=closes[t]-2*atr[t];}
    pos[t]=long?1:0;
  }
  return pos;
}
module.exports={id:'c2_bollinger_filtered',name:'C2 Bollinger reversion + 200-EMA filter + 2xATR stop (4h)',timeframe:'4h',family:'mean_reversion',edge:'Filtered mean reversion: dips below the lower band snap back, but only inside an established uptrend (above EMA-200) with a volatility-scaled hard stop.',counterparty:'Panic sellers at band extremes inside uptrends.',paramValues:{len:[20],k:[1.5,2,2.5]},grid(){return this.paramValues.k.map(k=>({len:20,k}));},positions,embargoBars:200};
