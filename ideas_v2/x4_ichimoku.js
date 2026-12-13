'use strict';
function mid(bars,i,n){let hi=-Infinity,lo=Infinity;for(let j=Math.max(0,i-n+1);j<=i;j++){hi=Math.max(hi,bars[j].high??bars[j].close);lo=Math.min(lo,bars[j].low??bars[j].close);}return (hi+lo)/2;}
function positions(bars,p){
  const pos=new Array(bars.length).fill(0);
  for(let t=0;t<bars.length;t++){
    if(t<p.slow+p.displacement){pos[t]=0;continue;}
    const tenkan=mid(bars,t,p.fast),kijun=mid(bars,t,p.slow);
    const spanA=(mid(bars,t-p.displacement,p.fast)+mid(bars,t-p.displacement,p.slow))/2;
    const spanB=mid(bars,t-p.displacement,p.cloud);
    const cloudTop=Math.max(spanA,spanB);
    pos[t]=(bars[t].close>cloudTop&&tenkan>kijun)?1:0;}
  return pos;
}
module.exports={id:'x4_ichimoku_4h',name:'X4 Ichimoku (9,26,52,26) long/flat (4h) [community intel #4]',timeframe:'4h',family:'trend',edge:'Price above the cloud with Tenkan>Kijun marks a multi-timeframe uptrend where pullbacks resolve upward.',counterparty:'Counter-trend traders shorting into cloud-confirmed uptrends.',paramValues:{fast:[9],slow:[26],cloud:[52],displacement:[26]},grid(){return [{fast:9,slow:26,cloud:52,displacement:26}];},positions,embargoBars:78};
