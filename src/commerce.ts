// Commercial permissions are directional. Neither permission moves an army.
import {Heap} from './core.ts';
import {openOf} from './desk.ts';
import {routes} from './sea.ts';
import {legDays} from './war.ts';
import {capitalOf,sovereign,realm,playerRoot,realmName} from './game.ts';import {atWar} from './war.ts';import {knows} from './sight.ts';
import {blocked} from './trade.ts';
import {opinion} from './events.ts';

type Access={carriers?:boolean;freeTrade?:boolean};
export function grant(s:any,host:string,guest:string,terms:Access){
 const g=s.sim.game,until=s.sim.day+1800;g.marketRevision=(g.marketRevision||0)+1;
 const x=((g.commercial??={})[host]??={})[guest]??={};
 if(terms.carriers)x.carriers=until;
 if(terms.freeTrade)x.freeTrade=until;
}
export function rights(s:any,host:string,guest:string,extra:Access={}){
 const x=s.sim.game.commercial?.[host]?.[guest],day=s.sim.day;
 return {carriers:!!extra.carriers||x?.carriers>day,freeTrade:!!extra.freeTrade||x?.freeTrade>day};
}
// Reuse paths within one month. Keep charges outside the cache
// because they depend on cargo, and never cache a negotiation preview.
const paths=new WeakMap<object,{stamp:string;entries:Map<string,number[]>;flags:Map<string,any>;fstamp:string}>();
/* Everyone this court will not trade with now, by war or sanctions: the same answer as asking blocked() about each in turn,
   but the wars and sanctions are read once for the whole journey. */
export function shutTo(g:any,p:string){const out=new Set<string>();for(const x of openOf(g.war?.wars)){if(x.a===p)out.add(x.b);else if(x.b===p)out.add(x.a);}
 for(const x of g.trade?.sanctions||[]){if(p===x.target){out.add(x.by);for(const f of x.followers)out.add(f);}if(p===x.by){out.add(x.target);for(const f of x.refusers)out.add(f);}else{if(x.followers.includes(p))out.add(x.target);if(x.refusers.includes(p))out.add(x.by);}}return out;}
export function shipment(s:any,from:string,to:string,value:number,extra:Access={}){
 const w=s.world,g=s.sim.game,adj=routes(w);
 const empty={path:[] as number[],legs:[] as any[],customs:0,shipping:0,total:0,days:0};
 if(from===to||blocked(g,from,to)||!realm(w,from).length||!realm(w,to).length)return empty;
 const start=capitalOf(w,g,from),end=capitalOf(w,g,to);
 const fees=new Map<string,any>();
 // routes and each country's rights are kept until borders, sanctions or rights change, or a year passes: redrawing thousands each month froze the game
 const stamp=[Math.floor(s.sim.day/30),w.revision,g.roads?.ver,g.marketRevision,g.trade?.sanctions?.length,Object.keys(g.commercial||{}).length,openOf(g.war?.wars).length].join('/');/* everything a route depends on, and the month: a game loaded from a save at the month's turn finds the very same routes *//* a route through a land now at war or under sanctions is checked on every use below */
 let cache=paths.get(g);
 if(!cache||cache.stamp!==stamp){cache={stamp,entries:new Map(),flags:new Map(),fstamp:''};paths.set(g,cache);}
 {const fs=[s.sim.day,w.revision].join('/');/* charges follow borders; the road itself is kept */if(cache.fstamp!==fs){cache.fstamp=fs;cache.flags=new Map();}}/* who may pass changes with every war: checked monthly and whenever a war starts or ends */
 let shutA:Set<string>|null=null,shutB:Set<string>|null=null;
 const plain=!extra.carriers&&!extra.freeTrade;
 function quote(host:string){
  if(!fees.has(host)){
   const fk=host+'>'+from+'>'+to,keep=plain||host!==from;let ff=keep?cache!.flags.get(fk):undefined;
   if(!ff){ff={flags:rights(s,host,to,host===from?extra:{})};if(keep)cache!.flags.set(fk,ff);}
   const flags=ff.flags,stop=host!==from&&host!==to&&((shutA??=shutTo(g,from)).has(host)||(shutB??=shutTo(g,to)).has(host));/* war changes daily: checked fresh */
   fees.set(host,{host,...flags,stop,customs:flags.freeTrade?0:Math.ceil(value*.04),shipping:flags.carriers?0:Math.ceil(value*.03)});
  }
  return fees.get(host);
 }
 const token=from+'>'+to+'@'+start+'/'+end;
 const reusable=!extra.carriers&&!extra.freeTrade;
 const rk=token+'|'+value;if(reusable){const hit=cache.flags.get(rk);if(hit&&!hit.legs.some((q:any)=>q.host!==from&&q.host!==to&&(blocked(g,q.host,from)||blocked(g,q.host,to))))return hit;}/* the same shipment asked twice in a month is answered from memory: it used to be worked out again thousands of times */
 let path=reusable?cache.entries.get(token):undefined;
 if(!path||path.some(i=>quote(sovereign(w,i)).stop)){
 const cost=new Float64Array(adj.length).fill(Infinity),prev=new Int32Array(adj.length).fill(-1),heap=new Heap();
 cost[start]=0;heap.push([0,start]);
 while(heap.length){
  const [d,i]=heap.pop();if(cost[i]!==d)continue;if(i===end)break;
  const a=sovereign(w,i);
  for(const j of adj[i]){
   const b=sovereign(w,j),q=quote(b);if(q.stop)continue;
   const penalty=a===b||b===to?0:(!q.carriers?5:0)+(!q.freeTrade?7:0);
   const next=d+legDays(w,i,j)+penalty;
   if(next<cost[j]){cost[j]=next;prev[j]=i;heap.push([next,j]);}
  }
 }
 if(!Number.isFinite(cost[end]))return empty;
 path=[];for(let i=end;i!==-1;i=prev[i])path.push(i);path.reverse();
 if(reusable)cache.entries.set(token,path);
 }
 const legs:any[]=[],seen=new Set<string>();let customs=0,shipping=0,days=0;
 for(let k=0;k<path.length;k++){
  const i=path[k],host=sovereign(w,i);
  if(k)days+=legDays(w,path[k-1],i);
  if(host===to||seen.has(host))continue;
  seen.add(host);const q=quote(host);legs.push({...q,i});customs+=q.customs;shipping+=q.shipping;
 }
 const out={path,legs,customs,shipping,total:customs+shipping,days};if(reusable)cache.flags.set(rk,out);return out;
}
/** Why goods cannot get through, and who to talk to about it. Only for the player's own trade: a court that is not yours never reads it. */
export function noWay(s:any,from:string,to:string):string{const w=s.world,g=s.sim.game,pr=g.player&&!g.player.over?playerRoot(w,g):null,plain='No safe trade route.';if(!pr||pr!==from&&pr!==to)return plain;
 const adj=routes(w),A=shutTo(g,from),B=shutTo(g,to),start=capitalOf(w,g,from),end=capitalOf(w,g,to),shut=(h:string)=>h!==from&&h!==to&&(A.has(h)||B.has(h)),n=adj.length,cost=new Int32Array(n).fill(1e9),prev=new Int32Array(n).fill(-1),q=new Heap();
 cost[start]=0;q.push([0,start]);while(q.length){const [d,i]=q.pop();if(d!==cost[i])continue;if(i===end)break;for(const j of adj[i]){const v=d+1+(shut(sovereign(w,j))?1000:0);if(v<cost[j]){cost[j]=v;prev[j]=i;q.push([v,j]);}}}
 if(prev[end]<0)return 'No road or ship reaches them yet.';
 const H:string[]=[];for(let i=end;i!==-1;i=prev[i]){const h=sovereign(w,i);if(shut(h)&&!H.includes(h))H.unshift(h);}if(!H.length)return plain;const h=H[0],mine=(pr===from?A:B).has(h),nm=(x:string)=>knows(s,pr,x)?realmName(w,g,x):'A country you have not met',war=atWar(g,h,mine?pr:pr===from?to:from);
 return `${nm(h)} blocks the way: ${war?'it is at war with':'sanctions stand between it and'} ${mine?'you':'them'}. ${mine?(war?'Make peace with them':'Settle the sanctions with them'):'Wait until that ends'} or trade with someone nearer.`;}
export function book(s:any,rt:string){
 const g=s.sim.game;
 return (g.business??={})[rt]??={firms:1,balance:40,turnover:0,customs:0,tax:0,fees:0,loads:0,lux:0,imports:0};
}
export function creditShipment(s:any,r:ReturnType<typeof shipment>,value:number){
 const w=s.world,g=s.sim.game;
 if(!r.path.length||!value)return;
 const buyer=sovereign(w,r.path.at(-1)!),seller=sovereign(w,r.path[0]),b=book(s,buyer);
 b.fees+=r.total;b.imports++;b.turnover+=Math.ceil(value*.15);
 book(s,seller).turnover+=Math.ceil(value*.12);
 for(const q of r.legs){
  g.treasury[capitalOf(w,g,q.host)]+=q.customs;
  const a=book(s,q.host);a.customs+=q.customs;a.turnover+=q.shipping;a.loads++;
  if(q.carriers)b.turnover+=Math.ceil(value*.03);
 }
}
export function beginCommerce(s:any){
 for(const a of Object.values(s.sim.game.business||{}) as any[]){
  a.turnover=0;a.customs=0;a.tax=0;a.fees=0;a.loads=0;a.imports=0;a.lux=0;
 }
}
export function closeCommerce(s:any){
 const w=s.world,g=s.sim.game;
 for(const rt of Object.keys(g.business||{})){
  if(!realm(w,rt).length){delete g.business[rt];continue;}
  const a=book(s,rt),cap=capitalOf(w,g,rt);
  const access=Object.keys(g.commercial||{}).reduce((n,h)=>{
   if(h===rt||!g.commercial[h]?.[rt]||!realm(w,h).length||blocked(g,h,rt))return n;/* only hosts that ever granted this court anything */
   const f=rights(s,h,rt);return n+Number(f.carriers)+Number(f.freeTrade);
  },0);
  a.access=access;
  const target=Math.min(30,1+Math.floor(Math.sqrt(a.turnover)+access*.5));
  a.firms+=Math.sign(target-a.firms);
  const production=a.turnover?Math.min(a.turnover,Math.max(0,a.firms-1)*2):0;
  a.revenue=a.turnover+production;
  a.tax=Math.floor(a.revenue*g.tax[cap]);
  g.treasury[cap]+=a.tax;
  a.balance=Math.min(5000,a.balance+a.revenue-a.tax);
 }
}
export function routeText(s:any,r:ReturnType<typeof shipment>,why=''){
 if(!r.path.length)return why||'No safe trade route.';
 const w=s.world,g=s.sim.game,pr=playerRoot(w,g),K=g.knowledge?.[pr]||{};
 const count=r.legs.length-1;
 const list=r.legs.map((q,k)=>{
  const report=K[q.i]?.o===q.host?K[q.i]:Object.values(K).find((x:any)=>x.o===q.host) as any;
  const label=k===0?'Seller':report?.n||'Unidentified transit country';
  return label+' ('+q.customs+' customs, '+q.shipping+' shipping)';
 });
 const buyer=sovereign(w,r.path.at(-1)!);
 return [count+' transit '+(count===1?'country':'countries')+' · '+r.days+' travel days · '+(buyer===pr?'you pay':'buyer pays')+' '+r.total+' coin in fees',list.join(' → ')+' → Buyer'].join('\n');
}
export function canContract(s:any,a:string,b:string){
 return opinion(s.sim.game,a,b)>=0&&opinion(s.sim.game,b,a)>=0&&!blocked(s.sim.game,a,b);
}

export function activeRoutes(s:any){
 const g=s.sim.game,pr=playerRoot(s.world,g);
 if(!pr)return [];
 const out:{id:string,from:string,to:string}[]=[];
 for(const d of g.goods?.deals||[])if(d.from===pr||d.to===pr)out.push({id:'g'+d.id,from:d.from,to:d.to});
 for(const d of g.trade?.deals||[])if(d.a===pr||d.b===pr){
  const f=d.a===pr?d.b:d.a;
  out.push({id:'p'+f,from:f,to:pr},{id:'p'+f,from:pr,to:f});
 }
 return out;
}
