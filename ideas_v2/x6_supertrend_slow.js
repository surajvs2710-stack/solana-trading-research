'use strict';
// X6 — Slow Supertrend + EMA-250, long/flat, 1d [community intel #6].
// Source: Amber Labs vendor claim (5y CAGR 88.5%, Sharpe 1.78, PF 5.0 at 80 bps) —
// vendor numbers credited ZERO (pre-launch token sale, "355,000+ backtests" = overfit
// red flag). Only the architecture is replicated in our own engine: ultra-low
// frequency (~10 trades/yr) + explicit flat state, the closest match to our cost
// constraints found anywhere. Supertrend(period, mult) with standard ratchet bands;
// long only when Supertrend is in uptrend AND close > EMA-250 (multi-month trend).
const {ema,atrOHLC}=require('../backtest/indicators');
function supertrend(bars,p){
  const atr=atrOHLC(bars,p.period);
  const out=new Array(bars.length).fill(null);
  let fu=-Infinity,fl=Infinity,trend=null;
  for(let i=0;i<bars.length;i++){
    if(atr[i]===null||bars[i].high===undefined||bars[i].low===undefined){out[i]=trend;continue;}
    const mid=(bars[i].high+bars[i].low)/2;
    const bu=mid+p.mult*atr[i],bl=mid-p.mult*atr[i];
    if(trend===null){fu=bu;fl=bl;trend=bars[i].close>=mid?1:-1;out[i]=trend;continue;}
    fu=(bu<fu||bars[i-1].close>fu)?bu:fu;
    fl=(bl>fl||bars[i-1].close<fl)?bl:fl;
    if(trend===1){if(bars[i].close<=fl)trend=-1;}
    else{if(bars[i].close>=fu)trend=1;}
    out[i]=trend;
  }
  return out;
}
function positions(bars,p){
  const closes=bars.map(b=>b.close);const e250=ema(closes,250);const st=supertrend(bars,p);
  return closes.map((c,t)=>(st[t]===1&&e250[t]!==null&&c>e250[t])?1:0);
}
module.exports={id:'x6_slow_supertrend_ema250',name:'X6 Slow Supertrend(18,4.5) + EMA-250 (1d) [community intel #6]',timeframe:'1d',family:'trend',edge:'Ultra-slow trend filter: Supertrend flips only on sustained moves and EMA-250 keeps us in SOL only in multi-month uptrends, so ~10 trades/yr can clear our 5.2% round-trip cost.',counterparty:'Range traders and dip buyers who absorb chop and sell into strength.',paramValues:{period:[14,18,22],mult:[3.5,4.5,5.5]},grid(){const g=[];for(const period of this.paramValues.period)for(const mult of this.paramValues.mult)g.push({period,mult});return g;},positions,supertrend,embargoBars:250};
