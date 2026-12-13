'use strict';
const {sma,stdevWindow,rsi,atrOHLC,ema}=require('../backtest/indicators');
// ADX proxy from closes/OHLC: use directional movement on OHLC when available.
function adxProxy(bars,len){
  const out=new Array(bars.length).fill(null);let pdm=0,mdm=0,tr=0,adx=null;
  for(let i=1;i<bars.length;i++){
    const up=(bars[i].high??bars[i].close)-(bars[i-1].high??bars[i-1].close), dn=(bars[i-1].low??bars[i-1].close)-(bars[i].low??bars[i].close);
    const p=up>dn&&up>0?up:0, m=dn>up&&dn>0?dn:0;
    const t=Math.max((bars[i].high??bars[i].close)-(bars[i].low??bars[i].close),Math.abs((bars[i].high??bars[i].close)-bars[i-1].close),Math.abs((bars[i].low??bars[i].close)-bars[i-1].close));
    pdm=pdm+(p-pdm)/len; mdm=mdm+(m-mdm)/len; tr=tr+(t-tr)/len;
    if(tr>0&&i>=len){const dx=Math.abs(pdm-mdm)/(pdm+mdm+1e-12)*100; adx=adx===null?dx:(adx*(len-1)+dx)/len; out[i]=adx;}
  } return out;
}
function positions(bars,p){
  const closes=bars.map(b=>b.close);const s200=sma(closes,200),m=sma(closes,20),sd=stdevWindow(closes,20),r2=rsi(closes,2),atr=atrOHLC(bars,14),adx=adxProxy(bars,14);
  const pos=new Array(bars.length).fill(0);let long=false,stop=-Infinity,entry=0;
  for(let t=0;t<bars.length;t++){
    if(s200[t]===null||m[t]===null||!sd[t]||r2[t]===null||atr[t]===null||adx[t]===null){pos[t]=long?1:0;continue;}
    const lower=m[t]-2*sd[t];
    if(long){ if(bars[t].low<=stop||closes[t]>=entry*1.06) long=false; }
    else if(closes[t]>s200[t]&&closes[t]<=lower&&r2[t]<10&&adx[t]<20){long=true;entry=closes[t];stop=entry-2*atr[t];}
    pos[t]=long?1:0;}
  return pos;
}
module.exports={id:'x5_regime_mean_reversion',name:'X5 Regime-filtered mean reversion (daily) [community intel #5]',timeframe:'1d',family:'mean_reversion',edge:'In a confirmed uptrend (close>SMA200) with no strong trend force (ADX<20), extreme short-term oversold dips (RSI2<10 at the lower band) revert to the mean.',counterparty:'Short-term panic sellers in a range-bound uptrend.',paramValues:{dummy:[1]},grid(){return [{dummy:1}];},positions,embargoBars:200};
