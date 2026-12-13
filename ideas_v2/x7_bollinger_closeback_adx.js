'use strict';
// X7 — Bollinger close-back-inside + ADX range gate + EMA-200 + 2xATR stop, 4h
// [community intel #3 slower variant + §2.5]. Differs from C2 (plain re-entry, also
// entered while still below the band): entry ONLY on a close back inside the lower
// band, ONLY in a range (ADX(14) < 20), long above EMA-200. Exit at mid-band, +6%
// take-profit (min reversion target rescaled for our cost), or 2xATR hard stop.
const {sma,stdevWindow,ema,atrOHLC}=require('../backtest/indicators');
function adxProxy(bars,len){
  const out=new Array(bars.length).fill(null);let pdm=0,mdm=0,tr=0,adx=null;
  for(let i=1;i<bars.length;i++){
    const up=(bars[i].high??bars[i].close)-(bars[i-1].high??bars[i-1].close), dn=(bars[i-1].low??bars[i-1].close)-(bars[i].low??bars[i-1].close);
    const p=up>dn&&up>0?up:0, m=dn>up&&dn>0?dn:0;
    const t=Math.max((bars[i].high??bars[i].close)-(bars[i].low??bars[i].close),Math.abs((bars[i].high??bars[i].close)-bars[i-1].close),Math.abs((bars[i].low??bars[i].close)-bars[i-1].close));
    pdm=pdm+(p-pdm)/len; mdm=mdm+(m-mdm)/len; tr=tr+(t-tr)/len;
    if(tr>0&&i>=len){const dx=Math.abs(pdm-mdm)/(pdm+mdm+1e-12)*100; adx=adx===null?dx:(adx*(len-1)+dx)/len; out[i]=adx;}
  } return out;
}
function positions(bars,p){
  const closes=bars.map(b=>b.close);const m=sma(closes,20),sd=stdevWindow(closes,20),e200=ema(closes,200),atr=atrOHLC(bars,14),adx=adxProxy(bars,14);
  const pos=new Array(bars.length).fill(0);let long=false,stop=-Infinity,entry=0;
  for(let t=0;t<bars.length;t++){
    if(m[t]===null||!sd[t]||e200[t]===null||atr[t]===null||adx[t]===null){pos[t]=long?1:0;continue;}
    const lower=m[t]-p.k*sd[t];
    if(long){ if(bars[t].low<=stop||closes[t]>=m[t]||closes[t]>=entry*1.06) long=false; }
    else if(closes[t]>e200[t]&&adx[t]<20&&t>0&&m[t-1]!==null&&sd[t-1]){
      const prevLower=m[t-1]-p.k*sd[t-1];
      if(closes[t-1]<prevLower&&closes[t]>=lower){long=true;entry=closes[t];stop=entry-2*atr[t];}
    }
    pos[t]=long?1:0;}
  return pos;
}
module.exports={id:'x7_bollinger_closeback_adx',name:'X7 Bollinger close-back-inside + ADX<20 + EMA-200 + 2xATR stop (4h) [community intel #3 slower variant]',timeframe:'4h',family:'mean_reversion',edge:'Mean reversion only where it has a chance: dips closing back inside the lower band, above EMA-200, in a range (ADX<20) revert to the mid-band — the one fix pattern that won PerpRoom\'s whole 6-indicator board.',counterparty:'Trend followers who sell breakdowns and panic sellers at band extremes.',paramValues:{k:[1.5,2,2.5]},grid(){return this.paramValues.k.map(k=>({k}));},positions,embargoBars:200};
