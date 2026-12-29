import {openOf} from './desk.ts';
import {kinship} from './bonds.ts';
// Making a place grow. Farming and industry can be subsidised, settlers can be offered incentives, and every province has a
// "Quality of life" score that decides whether people move in or out: jobs, food, order, cost of living and safety.
// War is the heaviest weight on that score. People are only ever moved between provinces, never created or lost.
import {clamp} from './core.ts';
import {adjacency,addEvent,capacity,carryWays} from './sim.ts';
import {lawDraw} from './citizens.ts';
import {realm,sovereign,capitalOf,playerRoot} from './game.ts';
import {ensureWar,neighboursOfRealm} from './war.ts';import {qolParts,budgetView,setBudget,SERVICES} from './budgets.ts';
export const LEVELS=['None','Light','Standard','Heavy'];
// Coin per resident per month, for each level of each subsidy.
export const COST={farm:.002,industry:.003,settlers:.0025};
// Every programme has four levels. The big ones cost a fortune: the grand programme at its top level takes ten coin a month for every hundred residents,
// but it lifts a province's quality of life so far that people pour in from the lands around it.
export type Programme={key:string;label:string;note:string;levels:string[];cost:number[];pull:number[]};
export const PROGRAMMES:Programme[]=[
 {key:'farm',label:'Farming subsidy',note:'Better farms feed more people.',levels:LEVELS,cost:[0,.002,.004,.006],pull:[0,0,0,0]},
 {key:'industry',label:'Industry subsidy',note:'Jobs, and more tax receipts.',levels:LEVELS,cost:[0,.003,.006,.009],pull:[0,0,0,0]},
 {key:'settlers',label:'Settler incentives',note:'Free land and tools for newcomers.',levels:LEVELS,cost:[0,.0025,.005,.0075],pull:[0,4,8,12]},
 {key:'housing',label:'New homes',note:'Cheap rents and new streets keep the cost of living down.',levels:['None','Cheap lots','Terraced streets','Planned districts'],cost:[0,.004,.009,.016],pull:[0,3,6,10]},
 {key:'health',label:'Healers and clean water',note:'Wells, drains and free healers.',levels:['None','Wells and healers','Hospitals','Aqueducts and hospitals'],cost:[0,.003,.007,.012],pull:[0,3,6,9]},
 {key:'schools',label:'Schools and libraries',note:'Learning brings craftsmen and their families.',levels:['None','Parish schools','Town schools','A great academy'],cost:[0,.003,.006,.01],pull:[0,2,4,6]},
 {key:'markets',label:'Fairs and markets',note:'Covered markets, festivals and trade fairs.',levels:['None','A weekly fair','Covered markets','A great trade fair'],cost:[0,.004,.009,.015],pull:[0,3,6,9]},
 {key:'grand',label:'Grand programme',note:'Everything at once: new districts, monuments, free feasts and wages for builders. Ruinously expensive, and people come from far.',levels:['None','A new quarter','A great city project','A wonder of the age'],cost:[0,.02,.05,.1],pull:[0,10,20,32]}];
export type Policy=Record<string,number>;
const KEYS=PROGRAMMES.map(q=>q.key);
// Coin per resident per month for a whole policy.
export const unitCost=(pol:Policy)=>PROGRAMMES.reduce((t,q)=>t+q.cost[pol[q.key]||0],0);
export function ensureGrowth(s:any){const g=s.sim.game,n=s.world.provinces.length;const G=(g.growth??={policy:{farm:0,industry:0,settlers:0},farmland:[],industry:[],qol:[],flow:[],lapsed:false});for(const k of KEYS)G.policy[k]??=0;
 for(const k of ['farmland','industry','qol','flow'])while(G[k].length<n)G[k].push(k==='qol'?50:0);return G;}
export function setGrowthPolicy(s:any,patch:Partial<Policy>){const G=ensureGrowth(s);if(s.sim.game.budgets){const map:Record<string,string>={farm:'farms',industry:'industry',settlers:'settlers',housing:'housing',health:'health',schools:'schools',markets:'markets'};for(const k of Object.keys(patch)){const v=(patch as any)[k];if(!Number.isInteger(v)||v<0||v>3)throw Error('Choose a level from none to heavy.');const b=map[k],sv=SERVICES.find(x=>x.key===b);if(sv)setBudget(s,'realm',b,Math.round(sv.max*v/3*100)/100);}return G.policy as Policy;}for(const k of Object.keys(patch) as (keyof Policy)[]){const v=patch[k] as number;if(!(k in G.policy))throw Error('Unknown policy');if(!Number.isInteger(v)||v<0||v>3)throw Error('Choose a level from none to heavy.');G.policy[k]=v;}return G.policy as Policy;}
const atWar=(s:any,rt:string)=>openOf(ensureWar(s.sim.game).wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt));
export type Part={label:string;v:number};
// Quality of life for one province, 0 to 100, with every reason as a signed number. Reads the world; changes nothing.
export function qolOf(s:any,i:number){const w=s.world,g=s.sim.game,G=ensureGrowth(s),p=w.provinces[i],x=p.population/Math.max(1,capacity(p)),rt=sovereign(w,i),W=ensureWar(g);
 const need=Math.max(1,p.population),months=g.food[i]/need,unfed=g.last?.[i]?.unfed||0,pl:Policy=rt===playerRoot(w,g)?G.policy:G.ai?.[rt]||{farm:0,industry:0,settlers:0};
 const war=atWar(s,rt),occupied=W.occ[i]!==undefined,siege=W.armies.some((a:any)=>a.at===i&&a.siege>0),fighting=W.armies.some((a:any)=>a.at===i&&a.owner!==rt&&openOf(W.wars).some((z:any)=>z.open&&(z.a===a.owner&&z.b===rt||z.b===a.owner&&z.a===rt)));
 const col=Math.round(78+clamp(x,0,1.6)*28+g.tax[i]*220+(war?10:0)+(unfed>0?14:0)+(occupied?12:0)-G.farmland[i]*12);
 const company=g.business?.[rt],commercial=Math.min(10,(company?.lux||0)*2+Math.min(2,Math.max(0,(company?.imports||0)-(company?.lux||0)))+Math.floor((company?.firms||0)/3));
 const parts:Part[]=[{label:'Imported goods and company jobs',v:commercial},{label:'Jobs and industry',v:Math.round(G.industry[i]*16)},
  {label:'Food',v:Math.round(clamp((months-2)*2,-6,6)-unfed/need*60)},
  {label:'Law and order',v:Math.round((g.stab[i]-50)*.25)},
  {label:'Cost of living',v:Math.round(-(col-100)*.35)},
  {label:'Trade with nearby towns',v:Math.round(Math.min(10,(g.tradeSum?.[i]||0)*2))},
  ...PROGRAMMES.filter(q=>(pl[q.key]||0)>0&&q.pull[pl[q.key]]).map(q=>({label:q.label,v:q.pull[pl[q.key]]})),...qolParts(s,i)];
 const safety=(war?-16:0)+(occupied?-26:0)+(siege?-12:0)+(fighting?-8:0)-Math.round((g.worn?.[i]||0)*.2);
 parts.push({label:safety?'War and danger':'Safety',v:safety||4});
 const score=Math.round(clamp(BASE+parts.reduce((t,q)=>t+q.v,0),0,100));
 return {score,col,parts,war:war||occupied};}
// where the score starts: set so that an ordinary town of the age is 'good', and there is room above it and below
const BASE=36;
export const qolWord=(n:number)=>n>=80?'Excellent':n>=65?'Good':n>=50?'Fair':n>=35?'Poor':'Grim';
// One month: pay the subsidies, let farms and industry grow, then let people move toward better places.
// Other courts fund the same programmes. A court that sits on coin spends it down over about four years, with a third of
// what it takes in each month; the more it can afford, the more programmes it runs and the higher their level.
const AI_ORDER=['farm','industry','settlers','health','housing','markets','schools'];
export function aiGrowthPolicy(s:any,rt:string):Policy{const w=s.world,g=s.sim.game,R=realm(w,rt),pop=R.reduce((t:number,i:number)=>t+w.provinces[i].population,0)||1,purse=R.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0),income=R.reduce((t:number,i:number)=>t+Math.max(0,g.last?.[i]?.income||0),0);
 const budget=(purse/48+income/3)/pop,pol:Policy={};for(const k of KEYS)pol[k]=0;
 for(let level=1;level<=3;level++)for(const k of AI_ORDER){const old=pol[k];pol[k]=level;if(unitCost(pol)>budget){pol[k]=old;return pol;}}return pol;}
export function growthMonth(s:any){const w=s.world,g=s.sim.game,sim=s.sim,G=ensureGrowth(s),pr=playerRoot(w,g),adj=adjacency(w),n=w.provinces.length;let lapsed=false;
 const mine=pr?new Set<number>(realm(w,pr)):new Set<number>();
 G.ai={};for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i))))if(rt!==pr&&!(g.player&&!g.player.over&&rt===pr))G.ai[rt]=g.budgets?{farm:0,industry:0,settlers:0}/* other courts now spend through the budget bars too (budgets.ts aiBudget) */:aiGrowthPolicy(s,rt);
 for(let i=0;i<n;i++){const pop=w.provinces[i].population,on=mine.has(i)?G.policy:G.ai[sovereign(w,i)]||null;let f=0,d=0;
  if(on){const cost=Math.round(pop*unitCost(on));if(cost>0){const k=!mine.has(i)&&g.treasury[i]<cost?capitalOf(w,g,sovereign(w,i)):i;/* other courts pay from the capital's chest where a district has none */if(g.treasury[k]>=cost){g.treasury[k]-=cost;f=on.farm||0;d=on.industry||0;if(g.last?.[k]){g.last[k].works=(g.last[k].works||0)+cost;g.last[k].close-=cost;}/* the ledger of whichever town paid */}else if(mine.has(i))lapsed=true;}}
  if(g.budgets){f=3*(g.budgets.stock.farms?.[i]||0);d=3*(g.budgets.stock.industry?.[i]||0);}/* the player's farms and workshops are paid through the budget bars */
  // what is paid for is what a town ends up with: farms and workshops are built up in two or three years and fall away in about ten
  const toward=(now:number,aim:number)=>clamp(aim>now?Math.min(aim,now+Math.max(.006,(aim-now)*.07)):Math.max(aim,now-.008),0,1);
  G.farmland[i]=toward(G.farmland[i],f/3);G.industry[i]=toward(G.industry[i],Math.max(d/3,Math.min(.5,(g.tradeSum?.[i]||0)*.06)));/* trade builds workshops by itself, up to half the way */}
 G.lapsed=lapsed;
 for(let i=0;i<n;i++)G.qol[i]=qolOf(s,i).score;
 const L=sim.ledger,net=new Array(n).fill(0);
 for(let i=0;i<n;i++){const p=w.provinces[i];let best=-1,gap=0;for(const j of adj[i]){const q=w.provinces[j],kin=kinship(w,g,i,j),d=(G.qol[j]-G.qol[i])*(.25+.75*kin)-(1-kin)*12+(sovereign(w,i)!==sovereign(w,j)?lawDraw(w,g,j):0)/* a realm that promises citizenship draws people across its borders */;/* people go where their own kind live: a better life among strangers draws few */if(d<8||d<=gap)continue;
   const ri=sovereign(w,i),rj=sovereign(w,j);if(ri!==rj&&openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===ri&&x.b===rj||x.a===rj&&x.b===ri)))continue; // no one walks into the enemy's land
   if(q.population>=capacity(q)*1.05)continue;best=j;gap=d;}
  if(best<0)continue;const mv=Math.min(Math.floor(p.population*.004*Math.min(7,1+(gap-8)/6)),Math.floor(p.population*.05));if(mv<=0)continue;
  carryWays(w,i,best,mv,g);p.population-=mv;w.provinces[best].population+=mv;L.moveOut[i]+=mv;L.moveIn[best]+=mv;net[i]-=mv;net[best]+=mv;
  if(mv>=15&&(mine.has(i)||mine.has(best)))addEvent(sim,sim.day,'migration',i,[],`${mv} people left ${p.name} for ${w.provinces[best].name}, drawn by a better life there.`);}
 for(let i=0;i<n;i++)G.flow[i]=G.flow[i]*11/12+net[i];}
// What the realm screen shows.
export function growthView(s:any){const w=s.world,g=s.sim.game,G=ensureGrowth(s),pr=playerRoot(w,g);if(!pr)return null;const cap=capitalOf(w,g,pr),rl=realm(w,pr),at=(i:number)=>qolOf(s,i);
 const mine=rl.map((i:number)=>({i,...at(i),flow:Math.round(G.flow[i])})),avg=Math.round(mine.reduce((t:number,q:any)=>t+q.score,0)/Math.max(1,mine.length)),col=Math.round(mine.reduce((t:number,q:any)=>t+q.col,0)/Math.max(1,mine.length));
 const rivals=neighboursOfRealm(w,pr).slice(0,5).map((rt:string)=>{const c=capitalOf(w,g,rt),q=at(c);return {name:w.provinces[c].name,score:q.score,col:q.col,war:q.war};});
 const cost=Math.round(rl.reduce((t:number,i:number)=>t+w.provinces[i].population*unitCost(G.policy),0))+(g.budgets?budgetView(s,'realm').cost:0);/* the old programmes now run as budget bars */
 return {policy:G.policy as Policy,cap:{i:cap,...at(cap)},avg,col,mine,rivals,cost,lapsed:G.lapsed as boolean,farmland:Math.round(rl.reduce((t:number,i:number)=>t+G.farmland[i],0)/Math.max(1,rl.length)*100),industry:Math.round(rl.reduce((t:number,i:number)=>t+G.industry[i],0)/Math.max(1,rl.length)*100),flow:Math.round(mine.reduce((t:number,q:any)=>t+q.flow,0))};}
