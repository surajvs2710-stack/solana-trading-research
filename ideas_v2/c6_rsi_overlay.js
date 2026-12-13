'use strict';
const {rsi}=require('../backtest/indicators');
function positions(bars,p){
  const closes=bars.map(b=>b.close);const r=rsi(closes,14);
  const pos=new Array(bars.length).fill(0);let long=false;
  for(let t=p.lookback;t<bars.length;t++){
    const roc=bars[t].close/bars[t-p.lookback].close-1;
    if(!long&&roc>0&&r[t]!==null&&r[t]>50)long=true;
    else if(long&&roc<=0)long=false;
    pos[t]=long?1:0;}
  return pos;
}
module.exports={id:'c6_rsi_overlay_on_c1',name:'C6 RSI>50 overlay on C1 (daily, overlay only)',timeframe:'1d',family:'trend',edge:'Overlay experiment: RSI>50 entry permission on ROC momentum filters entries into confirmed up-momentum only.',counterparty:'Same as C1 — weak-momentum entrants on the other side.',paramValues:{lookback:[30,60,90]},grid(){return this.paramValues.lookback.map(lookback=>({lookback}));},positions,embargoBars:14};
