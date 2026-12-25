// Trade between towns. Every town works in one sector of business: Farming, Manufacturing, Building, Shipping, Medicine,
// Finance or High tech. A town sells what its sector makes to every town within two districts by land (the same
// continent) that does not make it, and buys the rest from them. Each buyer's money for a sector is shared among the
// towns in its reach that sell it: the longer a seller has held the market, the bigger its share. So the first town to
// fill an opening keeps it, a latecomer finds the market split and the price low, and a town with nothing left to take
// stays a farming town and stays small. Food is wanted by every town that does not farm, and pays only enough to live.
// Luxuries, iron and fuel are not town trade: a country gets them from its own land or from deals its government makes.
// A town under siege neither sells nor buys. Between two countries, war and sanctions stop trade; the buyer's customs
// choke it (each point of customs twice over) and are paid to the town where the goods come in; a trade pact makes the
// merchants of both sides trade half as much again; free trade ends customs between them. Every link moves a little of
// each town's ways to the other, and draws people toward the town where life is better. Same rules for every country.
import {adjacency} from './sim.ts';
import {sovereign,capitalOf,playerRoot} from './game.ts';
import {ensureTrade,hasDeal} from './trade.ts';
import {rights} from './commerce.ts';
import {mixIn} from './offices.ts';
import {ensureGrowth} from './growth.ts';
import {seas} from './sea.ts';
import {learningOf} from './budgets.ts';
import {atWar,besieging} from './war.ts';
export type Link={a:number;b:number;s:number;since:number;coin:number;moved:number;carry:number;ab?:number;ba?:number;kab?:number;kba?:number};
const key=(a:number,b:number)=>a<b?a+'-'+b:b+'-'+a;

// ---- sectors ------------------------------------------------------------------------------------------------------
export const SECTORS=['Farming','Manufacturing','Building','Shipping','Medicine','Finance','High tech'];
export const SECTOR_COLOURS=['#8bc34a','#ff7043','#c8a27a','#29b6f6','#f06292','#ffd54f','#ab47bc'];
export const SECTOR_NOTES=['Food for the towns that do not grow their own. Any town can farm; it pays enough to live, not to grow rich.',
 'Metalworking, factories and machines.','Construction and building materials.','Ports, ships and carrying goods. Coastal towns only.',
 'Doctors, hospitals and medical supplies.','Banking, lending and insurance.','The most advanced goods: they need a big, well-schooled town.'];
// coin a month that a thousand buyers spend on each sector
const PRICE=[1,3,2.4,2.4,3,3.8,4.5];
/* coin a town is paid for each unit of trade: trade is where a country's wealth beyond its taxes comes from */
export let PAY=Number((globalThis as any).process?.env?.PAY||2.5);
// how big a town must be to take up a sector, in times the world's middle town, and how learned (0–100)
const NEED=[0,1.4,1,.9,1.3,2.6,2.8],EDU=[0,0,0,0,16,15,20];
export let MIX=Number((globalThis as any).process?.env?.MIX||.1);
const coastal=(w:any,i:number)=>seas(w).of[i].length>0;
const median=(w:any)=>{if(month&&month.mid)return month.mid;const v=w.provinces.map((p:any)=>p.population).filter((x:number)=>x>0).sort((a:number,b:number)=>a-b);return Math.max(100,v[Math.floor(v.length/2)]||100);};
// What a town needs for a sector: education lowers the size needed, by up to two fifths.
export function canTake(s:any,i:number,k:number){const w=s.world,p=w.provinces[i],L=learningOf(s,i);if(k===0)return true;if(k===3&&!coastal(w,i))return false;
 return p.population>=NEED[k]*median(w)*(1.2-.6*L/100)&&L>=EDU[k];}
export function ensureSectors(s:any){const w=s.world,g=s.sim.game,n=w.provinces.length;
 if(!g.sector||g.sector.length!==n){g.sector=new Array(n).fill(0);g.secSince=new Array(n).fill(s.sim.day-360*20);g.secNext={};
  // the world does not begin empty: the biggest towns took up their trades first, then the next, each where an opening was left
  const order=[...Array(n).keys()].filter(i=>w.provinces[i].population>=100).sort((a,b)=>w.provinces[b].population-w.provinces[a].population);
  const was=month;month={g,terms:was?.g===g?was!.terms:new Map(),mid:0};month.mid=median(w);
  try{for(const i of order){const best=bestOpening(s,i);if(best.k>0&&best.v>=.5)g.sector[i]=best.k;}}finally{month=was;}}
 g.secNext??={};g.secSince??=new Array(n).fill(0);return g;}
export const sectorOf=(g:any,i:number)=>g.sector?.[i]??0;

// ---- who can reach whom -------------------------------------------------------------------------------------------
const NEAR=new WeakMap<any,Map<number,number>[]>();
// towns within two districts by land: the step count to each
export function reachOf(w:any):Map<number,number>[]{let R=NEAR.get(w);if(R)return R;const adj=adjacency(w);
 R=adj.map((l:number[],i:number)=>{const m=new Map<number,number>();for(const j of l)m.set(j,1);for(const j of l)for(const k of adj[j])if(k!==i&&!m.has(k))m.set(k,2);return m;});NEAR.set(w,R);return R;}
export function sanctioned(g:any,a:string,b:string){if(a===b)return false;return ensureTrade(g).sanctions.some((x:any)=>{const side=(p:string,q:string)=>(p===x.by||x.followers.includes(p))&&q===x.target||p===x.by&&x.refusers.includes(q);return side(a,b)||side(b,a);});}
// Customs: what each country takes on goods coming into its towns. A tenth by default.
export const CUSTOMS=[0,.05,.1,.2,.35];export const customsOf=(g:any,rt:string)=>g.customs?.[rt]??.1;
// How freely goods go from a town of country a to one of country b. f: the share of the trade that survives.
/* While the month's trade is being worked out nothing about borders, wars or deals changes, so the terms between two countries
   and the size of the world's middle town are found once, and not again for every pair of their towns. */
let month:{g:any;terms:Map<string,Map<string,any>>;mid:number}|null=null;
export function access(s:any,i:number,j:number){const w=s.world,g=s.sim.game,a=sovereign(w,i),b=sovereign(w,j);if(a===b)return SAME;if(month?.g!==g)return terms(s,a,b);
 let M=month!.terms.get(a);if(!M)month!.terms.set(a,M=new Map());let v=M.get(b);if(!v)M.set(b,v=terms(s,a,b));return v;}
function terms(s:any,a:string,b:string){const g=s.sim.game;
 const shut=atWar(g,a,b)||sanctioned(g,a,b),x=rights(s,a,b),y=rights(s,b,a),free=!!(x.freeTrade||y.freeTrade),car=!!(x.carriers||y.carriers),pact=hasDeal(g,a,b),ra=free?0:customsOf(g,a),rb=free?0:customsOf(g,b);
 return {f:shut?0:(1-2*rb)*(car?1:.75)*(pact?1.5:1),customs:!free&&(ra>0||rb>0),carriers:car,same:false,pact,ra,rb,shut};}
const SAME={f:1,customs:false,carriers:true,same:true,pact:false,ra:0,rb:0,shut:false};
function besieged(s:any){const S=new Set<number>();for(const a of s.sim.game.war?.armies||[])if(besieging(s,a))S.add(a.at);return S;}
// A seller's pull on a buyer: bigger, more learned, longer in the trade, and nearer.
function pull(s:any,i:number,hops:number,years:number){const p=s.world.provinces[i];return Math.sqrt(Math.max(1,p.population))*(1+Math.min(20,years)/10)*(1+learningOf(s,i)/100)*(hops===1?1:.6);}
const yearsIn=(s:any,i:number)=>Math.max(0,(s.sim.day-(s.sim.game.secSince?.[i]??s.sim.day))/360);
// The share of sector k each town makes: one sector, or two while it changes over.
function makes(g:any,i:number,k:number){const n=g.secNext?.[i];const own=sectorOf(g,i)===k?1:0;if(!n)return own;return n.k===k?n.p:own*(1-n.p);}
// What a buyer spends on sector k each month: towns do not buy what they make, and only towns that do not farm buy food.
function wants(g:any,P:any[],j:number,k:number){if(makes(g,j,k)>=1)return 0;const v=P[j].population/1000*PRICE[k]*(1-makes(g,j,k));return k===0?(sectorOf(g,j)===0&&!g.secNext?.[j]?0:v):v;}
// What town i would earn from sector k if it took it up now, beside the sellers already there.
export function bestOpening(s:any,i:number){const w=s.world,g=s.sim.game,P=w.provinces,R=reachOf(w);let bk=0,bv=0;
 for(let k=1;k<SECTORS.length;k++){if(!canTake(s,i,k))continue;let v=0;
  for(const [j,h] of R[i]){const d=wants(g,P,j,k);if(!d)continue;const ac=access(s,i,j);if(!ac.f)continue;const me=pull(s,i,h,0)*ac.f;let all=me;
   for(const [m,hm] of R[j])if(m!==i&&makes(g,m,k)>0){const am=access(s,m,j);if(am.f)all+=pull(s,m,hm,yearsIn(s,m))*am.f*makes(g,m,k);}
   v+=d*me/all*ac.f;}
  if(v>bv){bv=v;bk=k;}}
 return {k:bk,v:bv};}

// ---- monthly --------------------------------------------------------------------------------------------------------
export function cityTradeMonth(s:any){for(const _ of cityTradeSteps(s));}
// the same month in slices, so the screen can draw between them
export function* cityTradeSteps(s:any):Generator<void,void,void>{const w=s.world,g=ensureSectors(s),sim=s.sim,P=w.provinces,n=P.length,R=reachOf(w),qol=ensureGrowth(s).qol||[],siege=besieged(s),L:Record<string,Link>=(g.links??={});
 const earn=new Array(n).fill(0),bought=new Array(n).fill(0),flows=new Map<string,{a:number,b:number,ab:number,ba:number,kab:number,kba:number}>();
 const CT:Record<string,{links:number,earn:number,customs:number}>=g.cityCustoms={},acc=(rt:string)=>CT[rt]??={links:0,earn:0,customs:0},PT:Record<string,number>={};
 if(siege.size)stat(g,'siegeTownMonths',siege.size);
 const yrs=P.map((_:any,i:number)=>yearsIn(s,i)),seen=new Set<string>(),ids=new Map<string,number>(),RID=P.map((_:any,i:number)=>{const rt=sovereign(w,i);let v=ids.get(rt);if(v===undefined)ids.set(rt,v=ids.size);return v;}),RN=ids.size,TB:any[]=new Array(RN*RN),acx=(i:number,j:number)=>{const a=RID[i],b=RID[j];return a===b?SAME:TB[a*RN+b]??=access(s,i,j);};month={g,terms:new Map(),mid:0};
 /* each town's own pull is the same for every buyer: worked out once */const PULL=P.map((_:any,i:number)=>pull(s,i,1,yrs[i]));
 yield;
 for(let j=0;j<n;j++){if(j%30===29)yield;if(P[j].population<50||siege.has(j))continue;
  for(let k=0;k<SECTORS.length;k++){const d=wants(g,P,j,k);if(!d)continue;
   const sellers:[number,number,any][]=[];let all=0;
   for(const [i,h] of R[j]){const m=makes(g,i,k);if(!m||siege.has(i)||P[i].population<50)continue;const ac=acx(i,j);if(!ac.f)continue;const q=PULL[i]*(h===1?1:.6)*m*ac.f;sellers.push([i,q,ac]);all+=q;}
   if(!all)continue;
   for(const [i,q,ac] of sellers){const v=d*q/all*ac.f;if(v<=0)continue;
    g.treasury[i]=(g.treasury[i]||0)+v*PAY;earn[i]+=v;bought[j]+=v;
    const kk=key(i,j);let f=flows.get(kk);if(!f){f={a:Math.min(i,j),b:Math.max(i,j),ab:0,ba:0,kab:-1,kba:-1};flows.set(kk,f);}if(i===f.a){f.ab+=v;f.kab=k;}else{f.ba+=v;f.kba=k;}
    if(!ac.same){const ri=sovereign(w,i),rj=sovereign(w,j),Ai=acc(ri);Ai.earn+=v*PAY;if(!seen.has(kk+'|'+ri)){seen.add(kk+'|'+ri);Ai.links++;}if(!seen.has(kk+'|'+rj)){seen.add(kk+'|'+rj);acc(rj).links++;}
     /* customs are paid to the town where the goods come in */if(ac.rb>0){const c=v*PAY*ac.rb;g.treasury[j]=(g.treasury[j]||0)+c;acc(rj).customs+=c;}
     const pk=ri<rj?ri+'|'+rj:rj+'|'+ri;PT[pk]=(PT[pk]||0)+v*PAY;}}}}
 // the links as the towns know them: they build up over months and wither when the trade stops
 for(const [k,f] of flows){const l=L[k]??={a:f.a,b:f.b,s:0,since:sim.day,coin:0,moved:0,carry:0};const t=(f.ab+f.ba)/4;l.s+=(t-l.s)*.1;l.ab=f.ab;l.ba=f.ba;l.kab=f.kab;l.kba=f.kba;l.coin=f.ab+f.ba;}
 for(const [k,l] of Object.entries(L)){if(flows.has(k))continue;l.s*=.8;l.ab=0;l.ba=0;l.coin=0;if(l.s<.01)delete L[k];}
 // what two countries trade, remembered while sanctions or war stand between them, so they know what they gave up
 const old=g.pairTrade||{};for(const [k,v] of Object.entries<number>(old))if(PT[k]===undefined){const [a,b]=k.split('|');if(atWar(g,a,b)||sanctioned(g,a,b))PT[k]=v;}g.pairTrade=PT;
 /* suburbs: people who moved out of a packed city still work there and bring home part of what its trade earns */
 const cm=new Array(n).fill(0);for(let j=0;j<n;j++){const sb=P[j].suburbs;if(!sb||siege.has(j))continue;for(const [c0,k0] of Object.entries<number>(sb)){const c=Number(c0);if(!P[c]||siege.has(c)||sovereign(w,c)!==sovereign(w,j)&&atWar(g,sovereign(w,c),sovereign(w,j)))continue;const wage=earn[c]/Math.max(1,P[c].population)*Math.min(k0,P[j].population)*.5;if(wage>0){cm[j]+=wage;g.treasury[j]=(g.treasury[j]||0)+wage*PAY;}}}
 g.commute=cm.map((v:number)=>Math.round(v*PAY*10)/10);
 const T=new Array(n).fill(0);let turn=0;yield;
 for(const l of Object.values(L)){if(++turn%300===0)yield;const {a,b}=l;if(!P[a]||!P[b]){continue;}const ls=l.s*MIX;/* mixing and moving at the scale links always had: a link's coin is not its crowd of traders */
  // a little of each other's ways, carried by traders who stay a while: each pair of towns every third month, three months' worth
  const m=Math.min(P[a].population,P[b].population)*.00024*Math.min(ls,4);if(m>0&&(a+b+Math.floor(sim.day/30))%3===0){mixIn(w,g,a,b,m,true);mixIn(w,g,b,a,m,true);}
  // people move toward the better life
  const gap=(qol[b]??50)-(qol[a]??50),from=gap>0?a:b,to=gap>0?b:a;l.moved=0;
  if(Math.abs(gap)>=3&&P[from].population>100){l.carry+=P[from].population*.0003*Math.min(ls,4)/4*Math.min(1,Math.abs(gap)/20);const mv=Math.floor(l.carry);
   if(mv>0){l.carry-=mv;mixIn(w,g,from,to,mv,true);P[from].population-=mv;P[to].population+=mv;sim.ledger.moveOut[from]+=mv;sim.ledger.moveIn[to]+=mv;l.moved=to===b?mv:-mv;}}}
 for(let i=0;i<n;i++)T[i]=(earn[i]+cm[i]+.5*bought[i])/4;
 g.tradeSum=T.map((v:number)=>Math.round(v*100)/100);/* read by the quality of life: a town rich in trade draws people, one that loses it becomes poorer */
 g.townEarn=earn.map((v:number)=>Math.round(v*10)/10);
 grainMarket(s,R,acx,siege);
 // once a year each town looks for an opening (a twelfth of the towns each month)
 yield;month={g,terms:month?.g===g?month!.terms:new Map(),mid:0};month.mid=median(w);for(let i=0;i<n;i++)if((i+Math.floor(sim.day/30))%12===0)sectorYear(s,i);month=null;}

// Once a year: a farming town takes up a sector where it sees an opening; a town changing over moves on; a town too
// small now for its trade falls back to farming. A town keeps its sector, unless it grows into medicine, finance or high tech.
const stat=(g:any,k:string,n=1)=>{const S=g.tradeStats??={};S[k]=(S[k]||0)+n;};
function sectorYear(s:any,i:number){const w=s.world,g=s.sim.game,P=w.provinces,L=learningOf(s,i),x=g.secNext[i],cur=sectorOf(g,i);
 if(P[i].population<50){delete g.secNext[i];return;}
 if(x){x.p=Math.min(1,x.p+.25+.25*L/100);/* education speeds the change */
  if(x.p>=1){stat(g,cur>0?'movedUp':'tookUp');stat(g,'to'+x.k);g.sector[i]=x.k;g.secSince[i]=s.sim.day;delete g.secNext[i];return;}
  const b=bestOpening(s,i);if(b.k!==x.k&&b.k>0&&b.v>x.v*1.6){stat(g,'switchedAim');g.secNext[i]={k:b.k,p:.05,v:b.v};}/* the half-made change is dropped for a better one */
  else if(!canTake(s,i,x.k)){stat(g,'gaveUp');delete g.secNext[i];}else x.v=b.k===x.k?b.v:x.v;return;}
 if(cur>0){if(P[i].population<NEED[cur]*median(w)*.5*(1.2-.6*L/100)){stat(g,'fellBack');g.sector[i]=0;g.secSince[i]=s.sim.day;return;}
  /* a grown, well-schooled town may move up into medicine, finance or high tech when that pays at least twice what it earns, and leaves its old market to others */
  const b=bestOpening(s,i);if(b.k>=4&&b.k>cur&&b.v>=2*Math.max(1,g.townEarn?.[i]||0))g.secNext[i]={k:b.k,p:.05,v:b.v};return;}
 /* a farming town takes up a trade when it would earn clearly more than its farms bring in now */const b=bestOpening(s,i),now=g.townEarn?.[i]||0;if(b.k>0&&b.v>=Math.max(now*1.3,.5))g.secNext[i]={k:b.k,p:.05,v:b.v};}

export function setCustoms(s:any,rate:number){const w=s.world,g=s.sim.game,rt=playerRoot(w,g);if(!rt)throw Error('No campaign.');if(!CUSTOMS.includes(rate))throw Error('Choose one of the offered rates.');(g.customs??={})[rt]=rate;return rate===0?'No customs: foreign trade flows freely, and your towns take nothing from it.':`Customs set to ${Math.round(rate*100)}%. Foreign trade into your towns shrinks by about ${Math.round(rate*200)}% over the coming months; the towns where goods come in take ${Math.round(rate*100)}% of what still comes.`;}
export function linksOf(g:any,i:number):Link[]{return Object.values<Link>(g.links||{}).filter(l=>l.a===i||l.b===i);}
// What a town is, and every partner: what goes which way and for how much.
export function townTrade(s:any,i:number){const g=ensureSectors(s),x=g.secNext?.[i];return {sector:SECTORS[sectorOf(g,i)],k:sectorOf(g,i),next:x?SECTORS[x.k]:null,progress:x?Math.round(x.p*100):0,earn:Math.round((g.townEarn?.[i]||0)*12*PAY),commute:Math.round((g.commute?.[i]||0)*12),years:Math.floor(yearsIn(s,i))};}
export function cityTradeView(s:any,i:number){const w=s.world,g=s.sim.game,P=w.provinces;
 return linksOf(g,i).map(l=>{const j=l.a===i?l.b:l.a,ac=access(s,i,j),sells=l.a===i?l.ab||0:l.ba||0,buys=l.a===i?l.ba||0:l.ab||0,ks=l.a===i?l.kab:l.kba,kb=l.a===i?l.kba:l.kab;
  return {j,name:P[j].name,realm:P[capitalOf(w,g,sovereign(w,j))].name,same:ac.same,s:l.s,sanc:ac.shut,customs:ac.customs,carriers:ac.carriers,pact:ac.pact,
   sell:sells>0&&ks!==undefined&&ks>=0?SECTORS[ks]:null,buy:buys>0&&kb!==undefined&&kb>=0?SECTORS[kb]:null,sellYear:Math.round(sells*12*PAY),buyYear:Math.round(buys*12*PAY),coinYear:Math.round(sells*12*PAY),
   peopleMonth:(l.a===i?-1:1)*l.moved,years:Math.floor((s.sim.day-l.since)/360)};}).sort((x,y)=>y.s-x.s);}
/* The grain market. A town with less than four months of grain buys from towns with more than six: first its trading
   neighbours (two districts, open to it: not at war, not under sanctions, not besieged), then any town of its own country,
   which feeds its capital from every field it has (a tenth is lost on the longer roads). Households pay the farmers, not the
   crown: the selling town keeps a share of the price as its farmers' taxes. A city can grow far past what its own fields grow. */
export const GRAIN_PER_COIN_MARKET=25;
function grainMarket(s:any,R:any,acx:(i:number,j:number)=>any,siege:Set<number>){const w=s.world,g=s.sim.game,P=w.provinces,n=P.length,KEEP=6,AIM=4;
 const spare=(i:number)=>siege.has(i)?0:Math.max(0,g.food[i]-P[i].population*KEEP),byRealm=new Map<string,number[]>();
 for(let i=0;i<n;i++)if(spare(i)>0){const rt=sovereign(w,i);if(!byRealm.has(rt))byRealm.set(rt,[]);byRealm.get(rt)!.push(i);}
 const inn=new Array(n).fill(0),out=new Array(n).fill(0),buyers:number[]=[];for(let j=0;j<n;j++)if(P[j].population>=50&&!siege.has(j)&&g.food[j]<P[j].population*AIM)buyers.push(j);
 buyers.sort((a,b)=>P[b].population-P[a].population);
 for(const j of buyers){let need=P[j].population*AIM-g.food[j];const near=new Set<number>([...R[j]].map((x:any)=>x[0]));
  const from=[...[...R[j]].map((x:any)=>x[0]).filter((i:number)=>acx(i,j).f>0),...(byRealm.get(sovereign(w,j))||[]).filter((i:number)=>!near.has(i))];
  for(const i of from){if(need<=0)break;const have=spare(i);if(have<=0||i===j)continue;const far=!near.has(i),x=Math.min(have,need/(far?.9:1));if(x<1)continue;
   g.food[i]-=x;const got=x*(far?.9:1);g.food[j]+=got;need-=got;out[i]+=x;inn[j]+=got;g.treasury[i]=(g.treasury[i]||0)+x/GRAIN_PER_COIN_MARKET*.3;}}
 g.grainIn=inn.map((v:number)=>Math.round(v));g.grainOut=out.map((v:number)=>Math.round(v));}
