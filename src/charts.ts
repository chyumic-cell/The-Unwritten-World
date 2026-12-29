// A chart is a set of dated reports. The original survey cost follows each copy.
import {shift} from './calm.ts';import {rng} from './core.ts';
import {realm,sovereign,playerRoot,capitalOf,notify} from './game.ts';
import {routes,isSea,landOf} from './sea.ts';
import {atWar} from './war.ts';
import {opinion} from './events.ts';
import {sharedSight,memoryAt,purse,pay,chartWater,type Memory} from './sight.ts';

type Chart=Record<number,Memory>;
function chart(s:any,rt:string):Chart {
 const g=s.sim.game,old=g.knowledge?.[rt],out={...old};
 if(!old&&g.player&&playerRoot(s.world,g)===rt)g.seen?.forEach((q:Memory,i:number)=>{if(q)out[i]=q;});
 sharedSight(s,rt).forEach((v,i)=>{if(v)out[i]=memoryAt(s,i);});
 return out;
}
function market(s:any){
 const w=s.world,g=s.sim.game,roots=new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)));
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
function strategic(w:any,B:Chart,i:number){const adj=routes(w)[i]||[],near=adj.some((j:number)=>B[j]);return (near?1.6:1)*(1+Math.min(.6,(w.provinces[i].resources?.length||0)*.2));}
function price(A:Chart,B:Chart,m:ReturnType<typeof market>,w?:any){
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
export function mapQuotes(s:any,a:string,b:string){
 const A=chart(s,a),B=chart(s,b),m=market(s);
 return {out:price(A,B,m,s.world),incoming:price(B,A,m,s.world)};
}
export function describeMap(q:ReturnType<typeof price>){
 return `${q.places} new places · ${q.rare} exclusive · ${q.cost} coin spent surveying · worth ${q.coin} coin`;
}

// Send one team along the known frontier. Seek an uncharted shore first,
// then survey inland until another crossing becomes available.
// Allow for the starting view on smaller maps. Keep a survey at least one month.
const duration=(count:number,sea:boolean)=>Math.max(1,Math.round(2400/Math.max(count-30,count*.7)*(sea?1.6:1)));
export function surveyMonth(s:any,rt:string,work:any){
 const w=s.world,g=s.sim.game,P=w.provinces,adj=routes(w),land=landOf(w);
 const A:Chart=g.knowledge[rt];
 if(work.to===undefined||A[work.to]){
  const known=Object.keys(A).map(Number),visited=new Set(known.map(i=>land[i]));
  let best=Infinity,to=-1,sea=false,from=-1;
  for(const i of known)for(const j of adj[i]){
   if(A[j])continue;
   const water=isSea(w,i,j),score=(!visited.has(land[j])?0:water?2:1);
   if(score<best){best=score;to=j;sea=water;from=i;}
  }
  if(to<0)return false;
  work.to=to;work.sea=sea;work.from=from;
  work.months=duration(P.length,sea);
  work.done=0;work.paid=0;
 }
 const due=work.sea?2:1;
 work.paused=!pay(s,rt,due);
 if(work.paused)return true;
 if(work.done+1<work.months&&g.player&&rt===playerRoot(w,g)&&rng(w.settings.seed+"/sailor/"+s.sim.day)()<1/36)sailorOffer(s,rt);
 work.paid+=due;work.spent=(work.spent||0)+due;
 if(work.sea&&g.player&&rt===playerRoot(w,g))voyage(s,rt,work,A,adj);
 if(++work.done<work.months)return true;
 const i=work.to;if(work.sea&&work.from>=0)chartWater(s,work.from,i); /* the waters crossed are charted, and the black lifts from them */
 A[i]={...memoryAt(s,i),cost:work.paid};
 work.found=(work.found||0)+1;
 if(g.player&&rt===playerRoot(w,g))notify(g,s.sim,'diplomacy',i,
  `Foreign Ministry: ${work.sea?"From sailors' charts, we found":'Surveyed'} ${P[i].name} for ${work.paid} coin. ${Object.keys(A).length} of ${P.length} places mapped.`);
 delete work.to;work.done=0;
 return Object.keys(A).length<P.length;
}

export function chartMarkets(s:any){
 const w=s.world,g=s.sim.game,pr=g.player&&playerRoot(w,g);
 const random=rng(w.settings.seed+'/charts/'+s.sim.day);
 const active=g.surveys??={};
 for(const r in active)if(r===pr||!realm(w,r).length)delete active[r];
 for(const r in active)if(!surveyMonth(s,r,active[r]))delete active[r];
 if(s.sim.day%360)return;
 const m=market(s),traded=new Set<string>();
 for(const buyer of m.roots){
  if(buyer===pr||!g.knowledge?.[buyer])continue;
  // expeditions are costly ventures for rich courts: a few at a time across the world, not dozens
  if(!active[buyer]&&random()<.009&&purse(s,buyer)>600&&Object.keys(g.knowledge[buyer]).length<w.provinces.length)active[buyer]={};
  if(traded.has(buyer)||random()>.06)continue;
  const B:Chart=g.knowledge[buyer];
  const sellers=[...new Set(Object.values(B).map(q=>q.o))].filter(r=>r!==buyer&&r!==pr&&g.knowledge[r]/* a country born this month has drawn no map yet */&&m.roots.has(r)&&!traded.has(r)&&!atWar(g,r,buyer)&&opinion(g,r,buyer)>=0);
  if(!sellers.length)continue;
  const seller=sellers[Math.floor(random()*sellers.length)],A:Chart=g.knowledge[seller];
  // courts trade fragments, not whole atlases: the few places that matter most to the buyer, priced as such
  const want=Object.keys(A).map(Number).filter(i=>!B[i]).sort((a,b)=>strategic(w,B,b)-strategic(w,B,a)).slice(0,4);if(!want.length)continue;
  const part:Chart={};for(const i of want)part[i]=A[i];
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
export function sailorOffer(s:any,rt:string){
 const w=s.world,g=s.sim.game,sim=s.sim,A:Chart=g.knowledge[rt],land=landOf(w);
 if(g.decisions.some((d:any)=>d.kind==='sailor'&&(d.status==='open'||sim.day-d.day<720)))return;
 const seen=new Set(Object.keys(A).map(i=>land[+i]));
 const shores=w.provinces.filter((p:any)=>!seen.has(land[p.index])&&p.harbor!==false);
 if(!shores.length)return;
 const random=rng(w.settings.seed+'/landfall/'+sim.day),p=shores[Math.floor(random()*shores.length)];
 const i=p.index,continent=p.mainland??(land.filter(x=>x===land[i]).length>=land.length*.05);
 const report={...memoryAt(s,i),cost:2*duration(land.length,true)};
 const coin=price({[i]:report},A,market(s),w).coin;
 g.decisions.push({id:g.nextDecision++,kind:'sailor',cat:'Foreign Ministry',prov:g.player.prov,
  day:sim.day,deadline:sim.day+60,status:'open',target:i,report,coin,
  text:`In the harbour, our explorers meet a sailor who claims to have reached ${continent?'another continent':'an uncharted island'}. He lays out a salt-stained chart but keeps the bearings covered. He wants ${coin} coin for a copy.`,
  options:[{key:'buy',label:`Buy the chart · ${coin} coin`,detail:'Learn one landing place and get an introduction to its government. Our team can survey inland from there.'},
   {key:'pass',label:'Decline',detail:'Keep the money and continue exploring.'}]});
}
export function resolveSailor(s:any,d:any,key:string){
 const w=s.world,g=s.sim.game,rt=playerRoot(w,g);
 if(key!=='buy'||!rt||g.player?.over||sovereign(w,d.prov)!==rt)return 'The sailor left with his chart.';
 const A=g.knowledge[rt];
 if(chart(s,rt)[d.target])return 'We have since mapped this landing. No coin was spent.';
 if(!pay(s,rt,d.coin))throw Error('There is not enough coin for this chart.');
 A[d.target]={...d.report};
 return `The sailor marked ${w.provinces[d.target].name} on our chart for ${d.coin} coin. His introduction identifies the country of ${d.report.n}.`;
}
// One of our own sailors comes home with a chart of far waters and brings it to court. Whatever we answer, we keep the chart;
// rewarding them costs a little and pleases the capital. Silence just takes it.
function homeSailor(s:any,rt:string,other:()=>number[]|null){const w=s.world,g=s.sim.game,sim=s.sim;
 if(g.decisions.some((d:any)=>d.kind==='homesailor'&&d.status==='open'))return;
 const water:number[][]=[];for(let k=0;k<3;k++){const o=other();if(o&&!water.some(x=>x[0]===o[0]&&x[1]===o[1]))water.push(o);}if(!water.length)return;
 const cap=capitalOf(w,g,rt),from=w.provinces[water[0][0]]?.name??'our coast';
 g.decisions.push({id:g.nextDecision++,kind:'homesailor',cat:'Foreign Ministry',prov:cap,day:sim.day,deadline:sim.day+45,status:'open',water,
  text:`A sailor of ours from ${w.provinces[cap].name} is back from waters no one we know has sailed, far past ${from}. They have drawn what they saw and bring the chart to the capital.`,
  options:[{key:'reward',label:'Reward them · 8 coin',detail:'We get the chart, and the capital hears that the government honours its own sailors (+2 stability there).'},
   {key:'take',label:'Take the chart',detail:'We get the chart and pay nothing.'}]});}
export function resolveHomeSailor(s:any,d:any,key:string){const w=s.world,g=s.sim.game,rt=playerRoot(w,g);if(!rt||g.player?.over)return 'The chart was lost.';
 for(const [a,b] of d.water||[])chartWater(s,a,b);
 if(key==='reward'&&pay(s,rt,8)){const cap=capitalOf(w,g,rt);shift(g,cap,(2));return 'The sailor was rewarded, and their chart is ours. More of the sea is mapped.';}
 return 'The chart is ours. More of the sea is mapped.';}
// Our explorers never sail and need no steering: they sit in the harbours, talk to sailors, and buy what they know. Month by
// month the black over the oceans lifts from what they learn, and now and then something turns up in the ports.
function voyage(s:any,rt:string,work:any,A:Chart,adj:number[][]){const w=s.world,g=s.sim.game,P=w.provinces,r=rng(w.settings.seed+'/voyage/'+s.sim.day+'/'+work.to),at=work.to;
 const other=()=>{const c:number[]=[];for(const i of Object.keys(A).map(Number))for(const j of adj[i]||[])if(!A[j]&&isSea(w,i,j))c.push(i*100000+j);if(!c.length)return null;const k=c[Math.floor(r()*c.length)];return [Math.floor(k/100000),k%100000];};
 if(r()<.5){const o=other();if(o)chartWater(s,o[0],o[1]);} /* a stretch of open water described by sailors each month or so */
 if(r()>=.2)return;const say=(t:string)=>notify(g,s.sim,'diplomacy',at,'Harbour talk: '+t);const roll=r();
 if(roll<.18){if(pay(s,rt,6)){const o=other();if(o)chartWater(s,o[0],o[1]);const o2=other();if(o2)chartWater(s,o2[0],o2[1]);say('an old captain sold us his sailing directions for 6 coin. More of the sea is mapped.');}else say('an old captain offered his sailing directions, but we could not pay his price.');}
 else if(roll<.32){work.months++;say("the chart we bought from a sailor was a drunkard's fancy. A month was wasted checking it.");}
 else if(roll<.48){const o=other();if(o){chartWater(s,o[0],o[1]);const o2=other();if(o2)chartWater(s,o2[0],o2[1]);}say('fishermen back from far waters told us where they had been, for a few meals. More of the sea is mapped.');}
 else if(roll<.62){work.done=Math.min(work.months-1,work.done+1);say('a ship\'s pilot sold us a logbook of the route. We gain a month.');}
 else if(roll<.74){const cap=capitalOf(w,g,rt);g.treasury[cap]+=25;say('a merchant paid 25 coin for a copy of the charts we already hold.');}
 else if(roll<.86){work.months++;pay(s,rt,3);say('the sailors in port fell silent when our people asked questions: someone paid them not to talk. Bribes cost 3 coin and a month.');}
 else if(roll<.95)homeSailor(s,rt,other);
 else say(`sailors swear they saw smoke on the horizon, far past ${P[work.from]?.name??'the last known coast'}: someone lives out there.`);}
