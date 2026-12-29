// Towns follow power and trade. The seat of a large realm, the seat of a governor and a busy port draw people in from
// the country around; a forgotten border town slowly empties. Nothing jumps: a town takes about fifteen years to go half
// the way to the size its place in the world supports.
import {clamp,gap,rng} from './core.ts';
import {adjacency,capacity,addEvent} from './sim.ts';import {learningOf} from './budgets.ts';import {besieging,atWar} from './war.ts';import {opinion} from './events.ts';
import {seaLanes} from './sea.ts';
import {realm,sovereign,capitalOf,playerRoot} from './game.ts';
import {governors,mixIn} from './offices.ts';
import {roomFor} from './cities.ts';
import {dealsOf} from './trade.ts';
export const centreOf=(p:any)=>p.pull??1;
// What a town's place in the world supports, against 1 for an ordinary district, with the reasons.
export function centrality(s:any){const w=s.world,g=s.sim.game,adj=adjacency(w),n=w.provinces.length,mean=adj.reduce((t,l)=>t+l.length,0)/n||1,port=new Array(n).fill(0),out:{value:number;why:string[]}[]=[];for(const l of seaLanes(w)){port[l.a]++;port[l.b]++;}
 const seats=new Map<number,number>(),deals=new Map<string,number>();for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))){deals.set(rt,dealsOf(g,rt).length);for(const v of governors(w,g,rt))seats.set(v.seat,v.provs.length);}
 for(let i=0;i<n;i++){const p=w.provinces[i],rt=sovereign(w,i),size=realm(w,rt).length,cap=capitalOf(w,g,rt),c=w.provinces[cap],why:string[]=[];let v=.95;const add=(d:number,t:string)=>{v+=d;if(Math.abs(d)>=.05)why.push(t);};
  if(i===cap){if(size>1)add(Math.min(2.2,.22*Math.sqrt(size-1)),`seat of a country of ${size}`);}else{if(seats.has(i))add(Math.min(.6,.13*Math.sqrt(seats.get(i)!)),'seat of a governor');const far=gap(p.x,p.y,c.x,c.y);add(clamp(.12-far/160*.25,-.22,.12),far<77?'close to the capital':'far from the capital');}
  add(clamp((adj[i].length/mean-1)*.3,-.15,.2),adj[i].length>mean?'many roads meet here':'few roads lead here');if(port[i])add(Math.min(.24,port[i]*.08),'port');
  const d=deals.get(rt)||0;if(d&&(i===cap||port[i]))add(Math.min(.3,d*.07),'trade treaties');{const tr=g.tradeSum?.[i]||0;if(tr>0)add(Math.min(.6,tr*.06),'trade with nearby towns: imported food and work feed more people');}if(g.stab[i]<35)add(-.15,'unrest');if(g.war?.occ?.[i]!==undefined)add(-.3,'occupied by an enemy');
  out.push({value:clamp(v,.55,3.4),why});}
 return out;}
export function townsMonth(s:any){const c=centrality(s);s.world.provinces.forEach((p:any,i:number)=>{const now=centreOf(p);p.pull=now+(c[i].value-now)*.004;});spillMonth(s);shareGrowth(s);drawMonth(s);homesMonth(s);}
/* Building and losing homes. A town that is nearly full and doing well builds more, a year's worth spread over the
   months: a little for any town, much more for one in a trade that pays (high tech and finance most), more with learning
   and trade, and more again where people are spilling in from a packed city next door to build suburbs. There is no top:
   a great city keeps growing as long as it has work, food and peace. Hunger, deep unrest and an enemy in the streets stop
   the building; a siege and an occupation burn and pull homes down, and a town half empty lets its empty homes fall in. */
export const BUILD=[0,.015,.012,.012,.014,.02,.025];
/* Courts that sit on more than two years' income put a tenth of the excess into building, each year: new streets in
   their crowded towns, shared by size. The player's own coin is the player's to spend. */
function buildGrants(s:any){const w=s.world,g=s.sim.game,P=w.provinces,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const rt of new Set<string>(P.map((_:any,i:number)=>sovereign(w,i)))){if(rt===pr)continue;const R=realm(w,rt),purse=R.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0),income=R.reduce((t:number,i:number)=>t+Math.max(0,g.last?.[i]?.income||0),0),spare=purse-Math.max(500,income*24);if(spare<=0)continue;
  const crowd=R.filter((i:number)=>P[i].population/Math.max(1,capacity(P[i]))>=.6),tot=crowd.reduce((t:number,i:number)=>t+P[i].population,0);if(!tot)continue;let give=spare*.25;
  for(const i of R){if(give<=0)break;const take=Math.min(Math.max(0,g.treasury[i]),give*Math.max(0,g.treasury[i])/purse);g.treasury[i]-=take;give-=0;(g.spentBuild??={})[rt]=(g.spentBuild[rt]||0)+take;
   const each=take;for(const j of crowd)(g.buildFund??=[])[j]=((g.buildFund?.[j])||0)+each*P[j].population/tot;}}}
export function homesMonth(s:any){if(s.sim.day%360<30)buildGrants(s);const w=s.world,g=s.sim.game,P=w.provinces,W=g.war,siege=new Set<number>();for(const a of W?.armies||[])if(besieging(s,a))siege.add(a.at);
 const pulling=new Set<number>();for(const p of P)for(const k of Object.keys(p.suburbs||{}))pulling.add(Number(k));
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
export function spillMonth(s:any){const w=s.world,g=s.sim.game,P=w.provinces,L=s.sim.ledger,adj=adjacency(w),full=P.map((p:any)=>capacity(p)*.97);void roomFor;for(let i=0;i<P.length;i++){const p=P[i],over=p.population-full[i];if(over<=0)continue;const mine=sovereign(w,i),to=adj[i].map((j:number)=>[j,Math.max(0,full[j]-P[j].population)*(sovereign(w,j)===mine?1:.12)]),sum=to.reduce((t:number,x:number[])=>t+x[1],0);if(sum<=0)continue;const move=Math.min(over*.03,sum*.02);
  for(const [j,v] of to){const n=Math.floor(move*v/sum);if(n<1)continue;mixIn(w,g,i,j,n);p.population-=n;P[j].population+=n;L.moveOut[i]+=n;L.moveIn[j]+=n;P[j].suburbs={...(P[j].suburbs||{}),[i]:(P[j].suburbs?.[i]||0)+n};}}}
// A town that grows lifts the smaller towns beside it: a tenth of the people it gained in the month settle there instead,
// split evenly between them. What a town receives this way is not passed on again as growth of its own.
export const SHARED=.1;
// They come as they are: language, faith, customs and citizenship (mixIn), with their share of the town's coin and its learning.
function bring(g:any,P:any[],i:number,j:number,n:number){const coin=Math.max(0,g.treasury[i])*n/Math.max(1,P[i].population),K=g.budgets?.learning;g.treasury[i]-=coin;g.treasury[j]+=coin;if(K)K[j]=(K[j]??10)+((K[i]??10)-(K[j]??10))*n/(P[j].population+n);}
/** How easily people from one town settle in the smaller town beside it: 1 is full. Trade and friendship open the road; dislike, sanctions and above all war narrow it to a drip, but somebody always gets through. */
export function welcome(s:any,i:number,j:number):{v:number;why:string[]}{const w=s.world,g=s.sim.game,a=sovereign(w,i),b=sovereign(w,j),why:string[]=[];if(a===b)return {v:1,why:['same country']};if(atWar(g,a,b))return {v:.05,why:['at war']};let v=.5;
 if((g.trade?.sanctions||[]).some((x:any)=>x.target===a&&(x.by===b||x.followers.includes(b))||x.target===b&&(x.by===a||x.followers.includes(a)))){v-=.4;why.push('sanctions');}else if(dealsOf(g,a).some((d:any)=>d.a===b||d.b===b)){v+=.5;why.push('trade deal');}else{v-=.1;why.push('no trade deal');}
 const o=opinion(g,b,a);v+=o/100*.6;if(Math.abs(o)>=10)why.push(o>0?`they like you (+${Math.round(o)})`:`they dislike you (−${Math.round(-o)})`);return {v:clamp(v,.03,1.5),why};}
/** The tenth is offered in equal parts. Each town takes what it can of its part, and what is left goes to the others that welcome people, the most welcoming first. */
export function split(n:number,v:number[],turn=0):number[]{const T=v.reduce((t,x)=>t+x,0);if(!(T>0)||n<=0)return v.map(()=>0);const part=n/v.length,took=v.map(x=>part*Math.min(1,x)),rest=n-took.reduce((t,x)=>t+x,0),want=took.map((x,k)=>x+rest*v[k]/T),out=want.map(x=>Math.floor(x+1e-9));let left=n-out.reduce((t,x)=>t+x,0);
 const L=want.map((x,k)=>({k,r:x-out[k],o:(k-turn%v.length+v.length)%v.length})).filter(x=>v[x.k]>0).sort((p,q)=>Math.abs(q.r-p.r)>1e-6?q.r-p.r:p.o-q.o);for(let z=0;left>0;z++,left--)out[L[z%L.length].k]++;
 /* a town that hardly lets anyone in cannot be sent everybody only because it is the last one: those who find no place stay in the city */return out.map((x,k)=>Math.min(x,v[k]>0?Math.ceil(n*Math.min(1,v[k]*2.5)-1e-9):0));}
const smaller=(s:any,i:number,adj:number[][],size:(k:number)=>number,shut:(k:number)=>boolean)=>adj[i].filter(j=>size(j)<size(i)&&!shut(j));
/** For the town's page: who gets which part of its overflow, how many moved in the last twelve months, and why. */
export function shareView(s:any,i:number){const w=s.world,g=s.sim.game,P=w.provinces,to=smaller(s,i,adjacency(w),k=>P[k].population,()=>false),W=to.map(j=>welcome(s,i,j)),parts=split(1000,W.map(x=>x.v)),sum=(f:(x:number[])=>boolean)=>((g.sharedRing||[]) as number[][][]).flat().filter(x=>!x[3]&&f(x)).reduce((t,x)=>t+x[2],0),from=new Map<number,number>();for(const x of ((g.sharedRing||[]) as number[][][]).flat())if(x[1]===i&&!x[3])from.set(x[0],(from.get(x[0])||0)+x[2]);
 return {stay:to.length?100-parts.reduce((t,x)=>t+x,0)/10:0,to:to.map((j,k)=>({i:j,part:parts[k]/10,moved:sum(x=>x[0]===i&&x[1]===j),why:W[k].why})).sort((a,b)=>b.part-a.part),from:[...from].sort((a,b)=>b[1]-a[1]).map(([j,n])=>({i:j,n})),drawn:tally(g,i,1,0),lost:tally(g,i,0,1)};}
const tally=(g:any,i:number,at:number,other:number)=>{const M=new Map<number,number>();for(const x of ((g.sharedRing||[]) as number[][][]).flat())if(x[3]&&x[at]===i)M.set(x[other],(M.get(x[other])||0)+x[2]);return [...M].sort((a,b)=>b[1]-a[1]).map(([j,n])=>({i:j,n}));};
/** The other way: people move in to the big city from the smaller towns around it, all the time, even from towns that are shrinking. The bigger it is beside them, the stronger the pull; towns one step further feel a third of it. Trade and friendship make it stronger and war cuts it to a tenth, but only a siege stops it. */
export const DRAW=.0004;
export const pullOf=(big:number,small:number)=>big<small*1.5?0:DRAW*Math.min(4,Math.log2(big/small)+.4);
export function drawMonth(s:any){const w=s.world,g=s.sim.game,P=w.provinces,L=s.sim.ledger,adj=adjacency(w),n=P.length,size=P.map((p:any)=>p.population),shut=new Set<number>(),r=rng(w.settings.seed+'/draw/'+s.sim.day),me=g.player&&!g.player.over?playerRoot(w,g):null,now:number[][]=g.sharedRing?.[g.sharedRing.length-1]||[];for(const a of g.war?.armies||[])if(besieging(s,a))shut.add(a.at);
 for(let j=0;j<n;j++){if(size[j]<120||shut.has(j))continue;const near=new Set<number>(adj[j]),far=new Set<number>();for(const k of near)for(const q of adj[k])if(q!==j&&!near.has(q))far.add(q);const to:[number,number][]=[];for(const [set,k] of [[near,1],[far,.33]] as [Set<number>,number][])for(const i of set)if(!shut.has(i)){let v=pullOf(size[i],size[j])*k;if(v>0&&sovereign(w,i)!==sovereign(w,j))v*=clamp(welcome(s,j,i).v*2,.1,1.5);if(v>0)to.push([i,v]);}if(!to.length)continue;
  const all=to.reduce((t,x)=>t+x[1],0),cut=Math.min(1,.0025/all);for(const [i,v] of to){const want=size[j]*v*cut,m=Math.floor(want+r());if(m<1)continue;mixIn(w,g,j,i,m);bring(g,P,j,i,m);P[j].population-=m;P[i].population+=m;L.moveOut[j]+=m;L.moveIn[i]+=m;if(g.grownFrom){g.grownFrom[j]-=m;g.grownFrom[i]+=m;}/* they are not growth to be shared out again */if(me!==null&&(sovereign(w,i)===me||sovereign(w,j)===me))now.push([j,i,m,1]);}}}
export function shareGrowth(s:any){const w=s.world,g=s.sim.game,P=w.provinces,L=s.sim.ledger,adj=adjacency(w),me=g.player&&!g.player.over?playerRoot(w,g):null,now:number[][]=[],was:number[]=g.grownFrom,owed:number[]=(g.growthOwed??=[]);
 if(was){const grew=P.map((p:any,i:number)=>p.population-(was[i]??p.population)),size=P.map((p:any)=>p.population),shut=new Set<number>(Object.keys(g.war?.occ||{}).map(Number));for(const a of g.war?.armies||[])if(besieging(s,a))shut.add(a.at);
  for(let i=0;i<P.length;i++){if(grew[i]<=0||shut.has(i))continue;const to=smaller(s,i,adj,k=>size[k],k=>shut.has(k));if(!to.length)continue;
   const due=grew[i]*SHARED+(owed[i]||0),n=Math.floor(due);owed[i]=due-n;if(!n)continue;const M=split(n,to.map(j=>welcome(s,i,j).v),Math.floor(s.sim.day/30)),mineToo=me!==null&&sovereign(w,i)===me;
   for(let k=0;k<to.length;k++){const j=to[k],m=M[k];if(!m)continue;if(mineToo||me!==null&&sovereign(w,j)===me)now.push([i,j,m]);mixIn(w,g,i,j,m);bring(g,P,i,j,m);P[i].population-=m;P[j].population+=m;L.moveOut[i]+=m;L.moveIn[j]+=m;}}}
 if(was&&me!==null){(g.sharedRing??=[]).push(now);if(g.sharedRing.length>12)g.sharedRing.shift();}
 g.grownFrom=P.map((p:any)=>p.population);}
