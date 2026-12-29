// Towns follow power and trade. The seat of a large realm, the seat of a governor and a busy port draw people in from
// the country around; a forgotten border town slowly empties. Nothing jumps: a town takes about fifteen years to go half
// the way to the size its place in the world supports.
import {clamp,gap} from './core.js';
import {adjacency,capacity,addEvent} from './sim.js';import {learningOf} from './budgets.js';import {besieging} from './war.js';
import {seaLanes} from './sea.js';
import {realm,sovereign,capitalOf,playerRoot} from './game.js';
import {governors,mixIn} from './offices.js';
import {roomFor} from './cities.js';
import {dealsOf} from './trade.js';
export const centreOf=(p    )=>p.pull??1;
// What a town's place in the world supports, against 1 for an ordinary district, with the reasons.
export function centrality(s    ){const w=s.world,g=s.sim.game,adj=adjacency(w),n=w.provinces.length,mean=adj.reduce((t,l)=>t+l.length,0)/n||1,port=new Array(n).fill(0),out                              =[];for(const l of seaLanes(w)){port[l.a]++;port[l.b]++;}
 const seats=new Map               (),deals=new Map               ();for(const rt of new Set        (w.provinces.map((_    ,i       )=>sovereign(w,i)))){deals.set(rt,dealsOf(g,rt).length);for(const v of governors(w,g,rt))seats.set(v.seat,v.provs.length);}
 for(let i=0;i<n;i++){const p=w.provinces[i],rt=sovereign(w,i),size=realm(w,rt).length,cap=capitalOf(w,g,rt),c=w.provinces[cap],why         =[];let v=.95;const add=(d       ,t       )=>{v+=d;if(Math.abs(d)>=.05)why.push(t);};
  if(i===cap){if(size>1)add(Math.min(2.2,.22*Math.sqrt(size-1)),`seat of a country of ${size}`);}else{if(seats.has(i))add(Math.min(.6,.13*Math.sqrt(seats.get(i) )),'seat of a governor');const far=gap(p.x,p.y,c.x,c.y);add(clamp(.12-far/160*.25,-.22,.12),far<77?'close to the capital':'far from the capital');}
  add(clamp((adj[i].length/mean-1)*.3,-.15,.2),adj[i].length>mean?'many roads meet here':'few roads lead here');if(port[i])add(Math.min(.24,port[i]*.08),'port');
  const d=deals.get(rt)||0;if(d&&(i===cap||port[i]))add(Math.min(.3,d*.07),'trade treaties');{const tr=g.tradeSum?.[i]||0;if(tr>0)add(Math.min(.6,tr*.06),'trade with nearby towns: imported food and work feed more people');}if(g.stab[i]<35)add(-.15,'unrest');if(g.war?.occ?.[i]!==undefined)add(-.3,'occupied by an enemy');
  out.push({value:clamp(v,.55,3.4),why});}
 return out;}
export function townsMonth(s    ){const c=centrality(s);s.world.provinces.forEach((p    ,i       )=>{const now=centreOf(p);p.pull=now+(c[i].value-now)*.004;});spillMonth(s);shareGrowth(s);homesMonth(s);}
/* Building and losing homes. A town that is nearly full and doing well builds more, a year's worth spread over the
   months: a little for any town, much more for one in a trade that pays (high tech and finance most), more with learning
   and trade, and more again where people are spilling in from a packed city next door to build suburbs. There is no top:
   a great city keeps growing as long as it has work, food and peace. Hunger, deep unrest and an enemy in the streets stop
   the building; a siege and an occupation burn and pull homes down, and a town half empty lets its empty homes fall in. */
export const BUILD=[0,.015,.012,.012,.014,.02,.025];
/* Courts that sit on more than two years' income put a tenth of the excess into building, each year: new streets in
   their crowded towns, shared by size. The player's own coin is the player's to spend. */
function buildGrants(s    ){const w=s.world,g=s.sim.game,P=w.provinces,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const rt of new Set        (P.map((_    ,i       )=>sovereign(w,i)))){if(rt===pr)continue;const R=realm(w,rt),purse=R.reduce((t       ,i       )=>t+Math.max(0,g.treasury[i]),0),income=R.reduce((t       ,i       )=>t+Math.max(0,g.last?.[i]?.income||0),0),spare=purse-Math.max(500,income*24);if(spare<=0)continue;
  const crowd=R.filter((i       )=>P[i].population/Math.max(1,capacity(P[i]))>=.6),tot=crowd.reduce((t       ,i       )=>t+P[i].population,0);if(!tot)continue;let give=spare*.25;
  for(const i of R){if(give<=0)break;const take=Math.min(Math.max(0,g.treasury[i]),give*Math.max(0,g.treasury[i])/purse);g.treasury[i]-=take;give-=0;(g.spentBuild??={})[rt]=(g.spentBuild[rt]||0)+take;
   const each=take;for(const j of crowd)(g.buildFund??=[])[j]=((g.buildFund?.[j])||0)+each*P[j].population/tot;}}}
export function homesMonth(s    ){if(s.sim.day%360<30)buildGrants(s);const w=s.world,g=s.sim.game,P=w.provinces,W=g.war,siege=new Set        ();for(const a of W?.armies||[])if(besieging(s,a))siege.add(a.at);
 const pulling=new Set        ();for(const p of P)for(const k of Object.keys(p.suburbs||{}))pulling.add(Number(k));
 for(let i=0;i<P.length;i++){const p=P[i],h=p.homes??1,x=p.population/Math.max(1,capacity(p)),fed=g.food[i]/Math.max(1,p.population)>=1,occ=W?.occ?.[i]!==undefined;
  if(siege.has(i)||occ){const loss=siege.has(i)?.015:.008;p.homes=Math.max(.3,h*(1-loss));(g.razed??=[])[i]=((g.razed[i]||0)+loss);continue;}
  if(x<.5&&h>1){p.homes=Math.max(1,h-(h-1)*.004);continue;}
  const lots=g.budgets?.stock?.housing?.[i]||0;/* paid for by the government: New homes */if(x<(lots>.2?.5:.7)||!fed||g.stab[i]<35)continue;
  const fund=g.buildFund?.[i]||0,paid=fund>0?Math.min(.04,fund/Math.max(1,p.population)*.2):0;if(fund>0)g.buildFund[i]=fund*(11/12);
  const sub=p.suburbs&&Object.keys(p.suburbs).length?.01:0,rate=paid+.004+.06*lots+(BUILD[g.sector?.[i]??0]||0)+learningOf(s,i)/100*.02+Math.min(.01,(g.tradeSum?.[i]||0)*.001)+sub+(pulling.has(i)?.005:0);
  p.homes=h*(1+rate/12);}
 // a town that lost a tenth of its homes to war in a year: the chronicle remembers it
 if(s.sim.day%360<30&&g.razed){for(let i=0;i<P.length;i++)if((g.razed[i]||0)>=.1)addEvent(s.sim,s.sim.day,'razed',i,[],`War burned and pulled down about ${Math.round(Math.min(.9,g.razed[i])*100)}% of the homes in ${P[i].name}. It will take years to rebuild.`);g.razed=[];}}
// A town whose homes are all taken, building as fast as it can, sends the people it cannot house over its border, one for each it houses in a tower. They become residents of the neighbouring district, with
// their own ways, and settle first beside the city they left. Few cross into another realm.
export function spillMonth(s    ){const w=s.world,g=s.sim.game,P=w.provinces,L=s.sim.ledger,adj=adjacency(w),full=P.map((p    )=>capacity(p)*.97);void roomFor;for(let i=0;i<P.length;i++){const p=P[i],over=p.population-full[i];if(over<=0)continue;const mine=sovereign(w,i),to=adj[i].map((j       )=>[j,Math.max(0,full[j]-P[j].population)*(sovereign(w,j)===mine?1:.12)]),sum=to.reduce((t       ,x         )=>t+x[1],0);if(sum<=0)continue;const move=Math.min(over*.03,sum*.02);
  for(const [j,v] of to){const n=Math.floor(move*v/sum);if(n<1)continue;mixIn(w,g,i,j,n);p.population-=n;P[j].population+=n;L.moveOut[i]+=n;L.moveIn[j]+=n;P[j].suburbs={...(P[j].suburbs||{}),[i]:(P[j].suburbs?.[i]||0)+n};}}}
// A town that grows lifts the smaller towns beside it: a tenth of the people it gained in the month settle there instead,
// split evenly between them. What a town receives this way is not passed on again as growth of its own.
export const SHARED=.1;
// They come as they are: language, faith, customs and citizenship (mixIn), with their share of the town's coin and its learning.
function bring(g    ,P      ,i       ,j       ,n       ){const coin=Math.max(0,g.treasury[i])*n/Math.max(1,P[i].population),K=g.budgets?.learning;g.treasury[i]-=coin;g.treasury[j]+=coin;if(K)K[j]=(K[j]??10)+((K[i]??10)-(K[j]??10))*n/(P[j].population+n);}
export function shareGrowth(s    ){const w=s.world,g=s.sim.game,P=w.provinces,L=s.sim.ledger,adj=adjacency(w),was         =g.grownFrom,owed         =(g.growthOwed??=[]);
 if(was){const grew=P.map((p    ,i       )=>p.population-(was[i]??p.population)),size=P.map((p    )=>p.population),shut=new Set        (Object.keys(g.war?.occ||{}).map(Number));for(const a of g.war?.armies||[])if(besieging(s,a))shut.add(a.at);
  for(let i=0;i<P.length;i++){if(grew[i]<=0||shut.has(i))continue;const to=adj[i].filter((j       )=>size[j]<size[i]&&!shut.has(j));if(!to.length)continue;
   const due=grew[i]*SHARED+(owed[i]||0),n=Math.floor(due);owed[i]=due-n;const each=Math.floor(n/to.length),odd=n%to.length,turn=Math.floor(s.sim.day/30);
   for(let k=0;k<to.length;k++){const j=to[k],m=each+((k+turn)%to.length<odd?1:0);if(!m)continue;mixIn(w,g,i,j,m);bring(g,P,i,j,m);P[i].population-=m;P[j].population+=m;L.moveOut[i]+=m;L.moveIn[j]+=m;}}}
 g.grownFrom=P.map((p    )=>p.population);}
