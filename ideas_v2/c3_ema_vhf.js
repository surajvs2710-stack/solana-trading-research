'use strict';
const {ema,vhf}=require('../backtest/indicators');
function positions(bars,p){
  const closes=bars.map(b=>b.close);const e=ema(closes,20),v=vhf(closes,28);
  const pos=new Array(bars.length).fill(0);
  for(let t=1;t<bars.length;t++){const crossUp=closes[t-1]<=e[t-1]&&closes[t]>e[t];const crossDn=closes[t-1]>=e[t-1]&&closes[t]<e[t];
    if(pos[t-1]===0&&crossUp&&v[t]!==null&&v[t]>p.vhfThreshold)pos[t]=1; else if(pos[t-1]===1&&!crossDn)pos[t]=1; else pos[t]=0;}
  return pos;
}
module.exports={id:'c3_ema_vhf',name:'C3 EMA-20 cross + VHF regime gate (daily)',timeframe:'1d',family:'trend',edge:'EMA-20 crosses mark trend starts; the VHF gate only allows entries when the market is actually trending, not chopping.',counterparty:'Range traders fading early trend moves.',paramValues:{vhfThreshold:[0.30,0.35,0.40]},grid(){return this.paramValues.vhfThreshold.map(vhfThreshold=>({vhfThreshold}));},positions,embargoBars:28};
