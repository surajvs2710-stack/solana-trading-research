'use strict';
function positions(bars,p){
  const pos=new Array(bars.length).fill(0);let long=false;
  for(let t=0;t<bars.length;t++){
    if(t>=p.entryN){let hi=-Infinity;for(let i=t-p.entryN;i<t;i++)hi=Math.max(hi,bars[i].high??bars[i].close);if(bars[t].close>hi)long=true;}
    if(long&&t>=p.exitN){let lo=Infinity;for(let i=t-p.exitN;i<t;i++)lo=Math.min(lo,bars[i].low??bars[i].close);if(bars[t].close<lo)long=false;}
    pos[t]=long?1:0;}
  return pos;
}
module.exports={id:'c4_donchian_4h',name:'C4 Donchian breakout (4h)',timeframe:'4h',family:'trend',edge:'Breakouts above the prior channel high extend because overhead supply is exhausted and new demand chases.',counterparty:'Range traders selling channel tops.',paramValues:{entryN:[20,55],exitN:[10,20]},grid(){const g=[];for(const e of this.paramValues.entryN)for(const x of this.paramValues.exitN)if(x<e)g.push({entryN:e,exitN:x});return g;},positions,embargoBars:55};
