// A chart is a set of dated reports. The original survey cost follows each copy.
import {rng} from './core.js';
import {realm,sovereign,playerRoot,capitalOf,notify} from './game.js';
import {routes,isSea,landOf} from './sea.js';
import {atWar} from './war.js';
import {opinion} from './events.js';
import {sharedSight,memoryAt,purse,pay,           } from './sight.js';

                                 
function chart(s    ,rt       )       {
 const g=s.sim.game,old=g.knowledge?.[rt],out={...old};
 if(!old&&g.player&&playerRoot(s.world,g)===rt)g.seen?.forEach((q       ,i       )=>{if(q)out[i]=q;});
 sharedSight(s,rt).forEach((v,i)=>{if(v)out[i]=memoryAt(s,i);});
 return out;
}
function market(s    ){
 const w=s.world,g=s.sim.game,roots=new Set        (w.provinces.map((_    ,i       )=>sovereign(w,i)));
 const supply=new Uint16Array(w.provinces.length);
 for(const r of roots){
  const reports=g.knowledge?.[r];
  if(reports){for(const i in reports)if(reports[i])supply[+i]++;}
  else sharedSight(s,r).forEach((v,i)=>{if(v)supply[i]++;});
 }
 return {roots,supply};
}
// What a place on a chart is worth to a buyer: what it cost to survey, how rare it is (knowledge loses value as it spreads),
// and how much it matters to them: land next to what they already know, and places with resources, are worth more.
// Every new place is worth at least a little, so a large chart is never sold for next to nothing.
function strategic(w    ,B      ,i       ){const adj=routes(w)[i]||[],near=adj.some((j       )=>B[j]);return (near?1.6:1)*(1+Math.min(.6,(w.provinces[i].resources?.length||0)*.2));}
function price(A      ,B      ,m                          ,w     ){
 let places=0,rare=0,cost=0,value=0;
 for(const key in A){
  const i=+key;
  if(B[i])continue;
  const copies=Math.max(1,m.supply[i]),survey=A[i].cost||0;
  // A sole source commands triple. Common reports retain a small copying value.
  const factor=copies===1?3:Math.max(.2,1.5-2*copies/m.roots.size);
  places++;cost+=survey;if(copies===1)rare++;
  value+=Math.max(3,(2+survey)*factor*(w?strategic(w,B,i):1));
 }
 return {places,rare,cost,coin:Math.ceil(value)};
}
export function mapQuotes(s    ,a       ,b       ){
 const A=chart(s,a),B=chart(s,b),m=market(s);
 return {out:price(A,B,m,s.world),incoming:price(B,A,m,s.world)};
}
export function describeMap(q                         ){
 return `${q.places} new places · ${q.rare} exclusive · ${q.cost} coin spent surveying · worth ${q.coin} coin`;
}

// Send one team along the known frontier. Seek an uncharted shore first,
// then survey inland until another crossing becomes available.
// Allow for the starting view on smaller maps. Keep a survey at least one month.
const duration=(count       ,sea        )=>Math.max(1,Math.round(2400/Math.max(count-30,count*.7)*(sea?1.6:1)));
export function surveyMonth(s    ,rt       ,work    ){
 const w=s.world,g=s.sim.game,P=w.provinces,adj=routes(w),land=landOf(w);
 const A      =g.knowledge[rt];
 if(work.to===undefined||A[work.to]){
  const known=Object.keys(A).map(Number),visited=new Set(known.map(i=>land[i]));
  let best=Infinity,to=-1,sea=false;
  for(const i of known)for(const j of adj[i]){
   if(A[j])continue;
   const water=isSea(w,i,j),score=(!visited.has(land[j])?0:water?2:1);
   if(score<best){best=score;to=j;sea=water;}
  }
  if(to<0)return false;
  work.to=to;work.sea=sea;
  work.months=duration(P.length,sea);
  work.done=0;work.paid=0;
 }
 const due=work.sea?2:1;
 work.paused=!pay(s,rt,due);
 if(work.paused)return true;
 if(work.done+1<work.months&&g.player&&rt===playerRoot(w,g)&&rng(w.settings.seed+"/sailor/"+s.sim.day)()<1/36)sailorOffer(s,rt);
 work.paid+=due;work.spent=(work.spent||0)+due;
 if(++work.done<work.months)return true;
 const i=work.to;
 A[i]={...memoryAt(s,i),cost:work.paid};
 work.found=(work.found||0)+1;
 if(g.player&&rt===playerRoot(w,g))notify(g,s.sim,'diplomacy',i,
  `Foreign Ministry: ${work.sea?'Landfall at':'Surveyed'} ${P[i].name} for ${work.paid} coin. ${Object.keys(A).length} of ${P.length} places mapped.`);
 delete work.to;work.done=0;
 return Object.keys(A).length<P.length;
}

export function chartMarkets(s    ){
 const w=s.world,g=s.sim.game,pr=g.player&&playerRoot(w,g);
 const random=rng(w.settings.seed+'/charts/'+s.sim.day);
 const active=g.surveys??={};
 for(const r in active)if(r===pr||!realm(w,r).length)delete active[r];
 for(const r in active)if(!surveyMonth(s,r,active[r]))delete active[r];
 if(s.sim.day%360)return;
 const m=market(s),traded=new Set        ();
 for(const buyer of m.roots){
  if(buyer===pr||!g.knowledge?.[buyer])continue;
  // expeditions are costly ventures for rich courts: a few at a time across the world, not dozens
  if(!active[buyer]&&random()<.009&&purse(s,buyer)>600&&Object.keys(g.knowledge[buyer]).length<w.provinces.length)active[buyer]={};
  if(traded.has(buyer)||random()>.06)continue;
  const B      =g.knowledge[buyer];
  const sellers=[...new Set(Object.values(B).map(q=>q.o))].filter(r=>r!==buyer&&r!==pr&&m.roots.has(r)&&!traded.has(r)&&!atWar(g,r,buyer)&&opinion(g,r,buyer)>=0);
  if(!sellers.length)continue;
  const seller=sellers[Math.floor(random()*sellers.length)],A      =g.knowledge[seller];
  // courts trade fragments, not whole atlases: the few places that matter most to the buyer, priced as such
  const want=Object.keys(A).map(Number).filter(i=>!B[i]).sort((a,b)=>strategic(w,B,b)-strategic(w,B,a)).slice(0,4);if(!want.length)continue;
  const part      ={};for(const i of want)part[i]=A[i];
  const q=price(part,B,m,w);
  if(!q.coin||purse(s,buyer)<100+q.coin*2||!pay(s,buyer,q.coin))continue;
  g.treasury[capitalOf(w,g,seller)]+=q.coin;
  for(const i in part){
   if(!B[i])m.supply[+i]++;
   B[i]={...part[i]};
  }
  traded.add(buyer);traded.add(seller);
  g.chartSales=(g.chartSales||0)+1;
 }
}

// A dated offer, with no names or coordinates in the decision until bought.
export function sailorOffer(s    ,rt       ){
 const w=s.world,g=s.sim.game,sim=s.sim,A      =g.knowledge[rt],land=landOf(w);
 if(g.decisions.some((d    )=>d.kind==='sailor'&&(d.status==='open'||sim.day-d.day<720)))return;
 const seen=new Set(Object.keys(A).map(i=>land[+i]));
 const shores=w.provinces.filter((p    )=>!seen.has(land[p.index])&&p.harbor!==false);
 if(!shores.length)return;
 const random=rng(w.settings.seed+'/landfall/'+sim.day),p=shores[Math.floor(random()*shores.length)];
 const i=p.index,continent=p.mainland??(land.filter(x=>x===land[i]).length>=land.length*.05);
 const report={...memoryAt(s,i),cost:2*duration(land.length,true)};
 const coin=price({[i]:report},A,market(s),w).coin;
 g.decisions.push({id:g.nextDecision++,kind:'sailor',cat:'Foreign Ministry',prov:g.player.prov,
  day:sim.day,deadline:sim.day+60,status:'open',target:i,report,coin,
  text:`Our explorers meet a sailor who claims to have reached ${continent?'another continent':'an uncharted island'}. He lays out a salt-stained chart but keeps the bearings covered. He wants ${coin} coin for a copy.`,
  options:[{key:'buy',label:`Buy the chart · ${coin} coin`,detail:'Learn one landing place and get an introduction to its court. Our team can survey inland from there.'},
   {key:'pass',label:'Decline',detail:'Keep the money and continue exploring.'}]});
}
export function resolveSailor(s    ,d    ,key       ){
 const w=s.world,g=s.sim.game,rt=playerRoot(w,g);
 if(key!=='buy'||!rt||g.player?.over||sovereign(w,d.prov)!==rt)return 'The sailor left with his chart.';
 const A=g.knowledge[rt];
 if(chart(s,rt)[d.target])return 'We have since mapped this landing. No coin was spent.';
 if(!pay(s,rt,d.coin))throw Error('There is not enough coin for this chart.');
 A[d.target]={...d.report};
 return `The sailor marked ${w.provinces[d.target].name} on our chart for ${d.coin} coin. His introduction identifies the court of ${d.report.n}.`;
}
