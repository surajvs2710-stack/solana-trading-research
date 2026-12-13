'use strict';
function positions(bars,p){
  const pos=new Array(bars.length).fill(0);let ei=-1,ep=0;
  for(let t=0;t<bars.length;t++){
    if(ei>=0){const ret=(bars[t].close/ep-1)*100;if(ret>=p.takeProfitPct||ret<=-p.stopLossPct||t-ei>=p.maxHoldBars){ei=-1;pos[t]=0;continue;}pos[t]=1;continue;}
    if(t>0){const chg=(bars[t].close/bars[t-1].close-1)*100;if(chg>=p.entryPct){ei=t;ep=bars[t].close;pos[t]=1;}}}
  return pos;
}
module.exports={id:'c7_reference_momentum_4h',name:'C7 reference-momentum-v1 rebased to 4h',timeframe:'4h',family:'trend',edge:'Post-spike continuation on 4h bars: sharp up-moves reflect urgent buying that continues before exhausting.',counterparty:'Quick-profit sellers exiting on the first spike.',paramValues:{entryPct:[2,3,4]},grid(){return this.paramValues.entryPct.map(entryPct=>({entryPct,takeProfitPct:6,stopLossPct:3,maxHoldBars:60}));},positions,embargoBars:0};
