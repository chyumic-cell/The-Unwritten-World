// Settlers from near and far. A town that offers land and tools, a promise of citizenship, cheap homes or very low taxes is
// talked about in other countries, and families set out for it, not only from the town next door. The better the offer the
// more come, up to about one newcomer a year for every ten people who live there. Land and tools are paid for every settler who arrives, so an offer that works is dear;
// when the chest is empty, those who would have needed them stay at home. Nobody is created: whoever arrives has left another town.
import {clamp,gap} from './core.ts';import {linkOf,tieOf} from './ripples.ts';
import {capacity,carryWays} from './sim.ts';
import {realm,sovereign,capitalOf} from './game.ts';
import {openOf} from './desk.ts';
import {townLaw} from './citizens.ts';
export const FEE=2;            // coin for each settler the incentives bring
export const FULL=.1;          // newcomers a year, as a share of the town, at full incentives
const LAW:Record<string,number>={grant:0,birth:.01,time:.03};
// newcomers a year as a share of the town: what the incentives bring, and what comes for other reasons
export function offerOf(s:any,i:number,level?:number,tax?:number,law?:string){const g=s.sim.game,p=s.world.provinces[i],B=g.budgets?.stock,x=p.population/Math.max(1,capacity(p));
 const k=(g.war?.occ?.[i]!==undefined||(g.stab[i]??50)<30?0:clamp((g.stab[i]-20)/40,.2,1))*clamp((1.02-x)/.2,0,1)*((g.food[i]||0)<p.population?.3:1);
 return {paid:FULL*(level??(B?.settlers?.[i]||0))*(level===undefined?tieOf(s,'settlers',i):linkOf(s,'settlers',i))*k,free:((LAW[law??townLaw(s.world,g,i)]||0)+.02*(B?.housing?.[i]||0)*tieOf(s,'housing',i)+Math.max(0,.1-(tax??g.tax[i]))*.25)*k};}
export function settlersMonth(s:any){const w=s.world,g=s.sim.game,P=w.provinces,n=P.length,L=s.sim.ledger;if(!g.budgets)return;
 /* came and paid are the last twelve months; ring holds each month, so that the oldest can be taken off again */const T=(g.settled??={came:[],paid:[],ring:[]});T.ring??=[];if(T.ring.length>=12)for(const [i,c,f] of T.ring.shift()){T.came[i]-=c;T.paid[i]-=f;}const now:[number,number,number][]=[];T.ring.push(now);for(let i=0;i<n;i++){T.came[i]=T.came[i]||0;T.paid[i]=T.paid[i]||0;}
 const own=P.map((_:any,i:number)=>sovereign(w,i)),wars=openOf(g.war?.wars).filter((x:any)=>x.open),left=P.map((p:any)=>Math.floor(p.population*.005)),siege=new Set<number>((g.war?.armies||[]).filter((a:any)=>a.siege>0).map((a:any)=>a.at));
 for(const rt of new Set<string>(own)){const R=realm(w,rt),foes=new Set(wars.flatMap((x:any)=>x.a===rt?[x.b]:x.b===rt?[x.a]:[])),cap=capitalOf(w,g,rt);
  const want=R.map((i:number)=>{const o=offerOf(s,i),k=P[i].population/12*(foes.size?.4:1);return {i,paid:o.paid*k,free:o.free*k,rate:o.paid+o.free};}).filter((x:any)=>x.paid+x.free>=1&&!siege.has(x.i));if(!want.length)continue;
  const rate=new Map<number,number>(want.map((x:any)=>[x.i,x.rate]));
  for(const x of want){let coin=Math.max(0,g.treasury[x.i])+(cap!==x.i?Math.max(0,g.treasury[cap]):0),room=Math.max(0,Math.round(capacity(P[x.i])*1.02)-P[x.i].population),due=Math.min(room,Math.floor(Math.min(x.paid,coin/FEE)+x.free));if(due<1)continue;
   // nearby, crowded or unhappy places are left first; a family moves inside its own country only for a much better offer
   const from:[number,number][]=[];let sum=0;for(let j=0;j<n;j++){if(j===x.i||left[j]<1||P[j].population<80||siege.has(j)||foes.has(own[j]))continue;const home=own[j]===rt;if(home&&(rate.get(j)||0)>x.rate*.6)continue;
    const d=gap(P[x.i].x,P[x.i].y,P[j].x,P[j].y),v=P[j].population*(home?.35:1)*(1.4-(g.growth?.qol?.[j]??50)/100)/(1+(d/30)**2);from.push([j,v]);}
   from.sort((a,b)=>b[1]-a[1]||a[0]-b[0]);const top=from.slice(0,14);for(const q of top)sum+=q[1];if(!(sum>0))continue;
   let came=0;for(const [j,v] of top){const m=Math.min(left[j],Math.ceil(due*v/sum),due-came);if(m<1)continue;carryWays(w,j,x.i,m,g);P[j].population-=m;P[x.i].population+=m;L.moveOut[j]+=m;L.moveIn[x.i]+=m;left[j]-=m;came+=m;if(came>=due)break;}
   if(!came)continue;const fee=Math.round(came*x.paid/Math.max(1e-9,x.paid+x.free)*FEE);let owe=fee;for(const k of [x.i,cap]){const t=Math.min(owe,Math.max(0,g.treasury[k]));if(t<=0)continue;g.treasury[k]-=t;owe-=t;if(g.last?.[k]){g.last[k].works=(g.last[k].works||0)+t;g.last[k].close-=t;}}
   T.came[x.i]+=came;T.paid[x.i]+=fee-owe;now.push([x.i,came,fee-owe]);}}}
