// Trade between towns, grown by merchants who spot openings. Each month a town's merchants may notice a town up to two
// steps away that has what theirs lacks (grain, timber, iron, fuel, a luxury) or wants what theirs has. A link starts small
// and grows toward what the opening is worth: bigger, closer towns with more to swap are worth more. Between two realms,
// customs (without free trade) cut it by two fifths and having no carrier rights by a quarter; only sanctions stop it,
// and a sanctioned link withers. Every link brings both towns coin, shifts each a little toward the other's culture,
// language and ethnicity, and carries people toward the town where life is better.
import {adjacency,addEvent} from './sim.ts';
import {sovereign,capitalOf,playerRoot,realm} from './game.ts';
import {ensureTrade} from './trade.ts';
import {rights} from './commerce.ts';
import {mixIn} from './offices.ts';
import {deposits,LUXURIES} from './goods.ts';
import {ensureGrowth} from './growth.ts';
import {rng} from './core.ts';
export type Link={a:number;b:number;s:number;since:number;coin:number;moved:number;carry:number};
const key=(a:number,b:number)=>a<b?a+'-'+b:b+'-'+a;
export function goodsOf(w:any,i:number){const d=deposits(w)[i],o=new Set<string>((w.provinces[i].resources||[]).filter((x:string)=>x!=='Water'));if(d?.iron)o.add('Iron');if(d?.fuel)o.add('Fuel');if(d?.lux!==null&&d?.lux!==undefined){const x=typeof d.lux==='number'?LUXURIES[d.lux]:d.lux;if(x)o.add(String(x));}return o;}
export function sanctioned(g:any,a:string,b:string){if(a===b)return false;return ensureTrade(g).sanctions.some((x:any)=>{const side=(p:string,q:string)=>(p===x.by||x.followers.includes(p))&&q===x.target||p===x.by&&x.refusers.includes(q);return side(a,b)||side(b,a);});}
// Customs: each realm taxes what crosses into it. A tenth by default; every point of customs chokes twice as much trade.
export const CUSTOMS=[0,.05,.1,.2,.35];export const customsOf=(g:any,rt:string)=>g.customs?.[rt]??.1;
export function access(s:any,i:number,j:number){const w=s.world,g=s.sim.game,a=sovereign(w,i),b=sovereign(w,j);if(a===b)return {f:1,customs:false,carriers:true,same:true,ra:0,rb:0};
 const x=rights(s,a,b),y=rights(s,b,a),free=x.freeTrade||y.freeTrade,car=x.carriers||y.carriers,ra=free?0:customsOf(g,a),rb=free?0:customsOf(g,b);return {f:(1-2*ra)*(1-2*rb)*(car?1:.75),customs:!free&&(ra>0||rb>0),carriers:car,same:false,ra,rb};}
export function worth(s:any,i:number,j:number,hops:number){const w=s.world,P=w.provinces,A=goodsOf(w,i),B=goodsOf(w,j);let swap=0;for(const x of A)if(!B.has(x))swap++;for(const x of B)if(!A.has(x))swap++;
 return Math.min(6,(.4+swap*.3)*Math.sqrt(Math.max(0,P[i].population)*Math.max(0,P[j].population))/1000/hops);}
function near2(adj:number[][],i:number){const out=new Map<number,number>();for(const j of adj[i])out.set(j,1);for(const j of adj[i])for(const k of adj[j])if(k!==i&&!out.has(k))out.set(k,2);return out;}
export function linksOf(g:any,i:number):Link[]{return Object.values<Link>(g.links||{}).filter(l=>l.a===i||l.b===i);}
export function cityTradeMonth(s:any){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,adj=adjacency(w),L:Record<string,Link>=(g.links??={}),r=rng(w.settings.seed+'/citytrade/'+sim.day),qol=ensureGrowth(s).qol||[];
 // merchants spot openings
 for(let i=0;i<P.length;i++){if(P[i].population<100||r()>.08)continue;let best=-1,bw=0;for(const [j,h] of near2(adj,i)){if(P[j].population<100||L[key(i,j)]||sanctioned(g,sovereign(w,i),sovereign(w,j)))continue;const v=worth(s,i,j,h)*(.5+r());if(v>bw){bw=v;best=j;}}
  if(best>=0&&bw>.05)L[key(i,best)]={a:Math.min(i,best),b:Math.max(i,best),s:.02,since:sim.day,coin:0,moved:0,carry:0};}
 const hopsOf=(a:number,b:number)=>adj[a].includes(b)?1:2;const T=new Array(P.length).fill(0);
 /* this month's account of foreign trade for every crown: what its towns earn from it and what its customs take */
 const CT:Record<string,{links:number,earn:number,customs:number}>=g.cityCustoms={};const acc=(rt:string)=>CT[rt]??={links:0,earn:0,customs:0};
 for(const [k,l] of Object.entries(L)){const {a,b}=l;if(!P[a]||!P[b]||P[a].population<=0&&P[b].population<=0){delete L[k];continue;}
  if(sanctioned(g,sovereign(w,a),sovereign(w,b))){l.s*=.8;l.coin=0;if(l.s<.01)delete L[k];continue;}
  const target=worth(s,a,b,hopsOf(a,b))*access(s,a,b).f;l.s+=(target-l.s)*.05;if(l.s<.01){delete L[k];continue;}
  // coin for both towns' treasuries
  const c=l.s*4,ac=access(s,a,b);g.treasury[a]=(g.treasury[a]||0)+c;g.treasury[b]=(g.treasury[b]||0)+c;l.coin=c;
  /* customs go to each crown on what comes in */if(!ac.same){for(const [x,rr] of [[a,ac.ra],[b,ac.rb]] as [number,number][]){const rt=sovereign(w,x),A=acc(rt);A.links++;A.earn+=c;if(rr>0){const k=capitalOf(w,g,rt);g.treasury[k]=(g.treasury[k]||0)+c*rr*4;A.customs+=c*rr*4;}}}
  T[a]+=l.s;T[b]+=l.s;
  // a little of each other's ways, carried by traders who stay a while
  const n=Math.min(P[a].population,P[b].population)*.00008*Math.min(l.s,4);if(n>0){mixIn(w,g,a,b,n,true);mixIn(w,g,b,a,n,true);}
  // people move toward the better life
  const gap=(qol[b]??50)-(qol[a]??50),from=gap>0?a:b,to=gap>0?b:a;l.moved=0;
  if(Math.abs(gap)>=3&&P[from].population>100){l.carry+=P[from].population*.0003*Math.min(l.s,4)/4*Math.min(1,Math.abs(gap)/20);const m=Math.floor(l.carry);
   if(m>0){l.carry-=m;mixIn(w,g,from,to,m,true);P[from].population-=m;P[to].population+=m;sim.ledger.moveOut[from]+=m;sim.ledger.moveIn[to]+=m;l.moved=to===b?m:-m;}}}
 g.tradeSum=T.map((v:number)=>Math.round(v*100)/100);/* read by the quality of life: a town that loses its trade becomes a poorer place to live */}
export function setCustoms(s:any,rate:number){const w=s.world,g=s.sim.game,rt=playerRoot(w,g);if(!rt)throw Error('No campaign.');if(!CUSTOMS.includes(rate))throw Error('Choose one of the offered rates.');(g.customs??={})[rt]=rate;return rate===0?'No customs: foreign trade flows freely, and the crown takes nothing from it.':`Customs set to ${Math.round(rate*100)}%. Foreign trade into your towns shrinks by about ${Math.round(rate*200)}% over the coming months; the crown takes ${Math.round(rate*100)}% of what still comes in.`;}
export function cityTradeView(s:any,i:number){const w=s.world,g=s.sim.game,P=w.provinces,mine=goodsOf(w,i);
 return linksOf(g,i).map(l=>{const j=l.a===i?l.b:l.a,th=goodsOf(w,j),ac=access(s,i,j),sanc=sanctioned(g,sovereign(w,i),sovereign(w,j));
  return {ra:ac.ra,rb:ac.rb,j,name:P[j].name,realm:P[capitalOf(w,g,sovereign(w,j))].name,same:ac.same,s:l.s,sanc,customs:ac.customs,carriers:ac.carriers,buy:[...th].filter(x=>!mine.has(x)),sell:[...mine].filter(x=>!th.has(x)),coinYear:Math.round(l.coin*12),
   peopleMonth:(l.a===i?-1:1)*l.moved,years:Math.floor((s.sim.day-l.since)/360)};}).sort((x,y)=>y.s-x.s);}
