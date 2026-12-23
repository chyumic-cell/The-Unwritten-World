// The people of the world as the player meets them: who is in the family, whom they can marry, and who lives where.
import {minority} from './capital.ts';
import {relatives,closeKin} from './kin.ts';
import {age,YEAR,addEvent,rulesElsewhere,score} from './sim.ts';
import {realm,playerRoot,sovereign,capitalOf} from './game.ts';
import {ensureWar} from './war.ts';
import {opinion} from './events.ts';
import {chain} from './politics.ts';
import {levelOf,met} from './sight.ts';
import {weddingCost,joinHouses,officers,SEATS} from './council.ts';
const alive=(q:any)=>!!q&&q.d===null&&!q.x,by=(s:any,id:number)=>id>0?s.sim.people[id-1]:null;
export const myRuler=(s:any)=>{const g=s.sim.game;if(!g.player||g.player.over)return null;const q=by(s,s.sim.leaders[s.world.provinces[g.player.prov].id]?.id??0);return alive(q)?q:null;};
export type Kin={q:any;rel:string};
export function household(s:any):Kin[]{const l=myRuler(s);if(!l)return [];const out:Kin[]=[{q:l,rel:'You, the ruler'}],add=(q:any,rel:string)=>{if(alive(q)&&!out.some(x=>x.q===q))out.push({q,rel});};
 add(by(s,l.sp),'Your spouse');for(const id of l.ch)add(by(s,id),'Your child');for(const id of l.ch)for(const k of by(s,id)?.ch||[])add(by(s,k),'Your grandchild');if(l.fa>=0)for(const id of by(s,l.fa)?.ch||[])add(by(s,id),'Your brother or sister');add(by(s,l.fa),'Your father');add(by(s,l.mo),'Your mother');for(const x of relatives(s.sim,l))add(x.q,'Your '+x.word);return out;}
// Why someone cannot marry now, in plain words; null when they can.
export function unready(s:any,q:any):string|null{const a=age(s.sim,q);if(q.sp>=0)return 'Married already';if(a<18)return `Too young. Can marry in ${Math.ceil(18-a)} year${Math.ceil(18-a)===1?'':'s'}`;if(a>60)return 'Too old to marry';return null;}
const related=(simOf:any,a:any,b:any)=>a.id===b.id||a.fa>=0&&a.fa===b.fa||a.mo>=0&&a.mo===b.mo||[a.fa,a.mo].includes(b.id)||[b.fa,b.mo].includes(a.id)||closeKin(simOf,a,b);
export const homeWedding=(s:any)=>Math.round(s.world.provinces[s.sim.game.player.prov].population*.05)+10;
export type Suitor={q:any;from:string|null;place:string;cost:number;gain:string;no:string|null;high:boolean};
// Everyone a member of the family could marry: ruling families you have met first, then people of your own realm.
export function suitors(s:any,id:number):Suitor[]{const w=s.world,g=s.sim.game,sim=s.sim,l=myRuler(s),kin=household(s),a=kin.find(k=>k.q.id===id)?.q;if(!l||!a||unready(s,a))return [];const pr=playerRoot(w,g)!,mine=new Set<number>(realm(w,pr));if(!mine.has(a.p))return [];const wars=ensureWar(g).wars,out:Suitor[]=[],fits=(b:any)=>alive(b)&&b.sp<0&&b.s!==a.s&&!related(sim,a,b)&&age(sim,b)>=16; // no upper age and no limit on the gap: a political match can join any two adults
 for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))){if(rt===pr||!met(s,rt))continue;const o=by(s,sim.leaders[w.provinces[capitalOf(w,g,rt)].id]?.id??0);if(!alive(o))continue;const name=w.provinces[capitalOf(w,g,rt)].name,war=wars.some((x:any)=>x.open&&(x.a===pr&&x.b===rt||x.a===rt&&x.b===pr)),op=opinion(g,rt,pr),cost=weddingCost(s,rt),ids=new Set<number>([o.id,...o.ch,...(o.fa>=0?by(s,o.fa)?.ch||[]:[])]);
  for(const b of [...ids].map(x=>by(s,x)))if(fits(b)&&sovereign(w,b.p)===rt){const need=(b.id===o.id?15:0)-(a.id===l.id?10:0);if(rulesElsewhere(sim,b)&&rulesElsewhere(sim,a)&&b.id!==o.id)continue;out.push({q:b,from:rt,place:`${b.id===o.id?'Ruler':'Ruling family'} of ${name}`,cost,high:true,gain:`Ten years of friendship with ${name}, and they think much better of you.`,no:war?`You are at war with ${name}.`:op<need?`${name} does not like you enough (${Math.round(op)}, needs ${need}). Send a gift first.`:null});}}
 out.sort((x,y)=>Number(!!x.no)-Number(!!y.no)||Math.abs(x.q.b-a.b)-Math.abs(y.q.b-a.b));const own=new Set(kin.map(k=>k.q.id)),cost=homeWedding(s);
 const near=sim.people.filter((b:any)=>mine.has(b.p)&&!own.has(b.id)&&fits(b)&&!(rulesElsewhere(sim,b)&&rulesElsewhere(sim,a))).sort((x:any,y:any)=>(minority(s,pr)?Number((y.home??y.p)===g.player.prov)-Number((x.home??x.p)===g.player.prov):0)||score(y)-score(x)||x.id-y.id).slice(0,6).map((q:any)=>({q,from:null,place:w.provinces[q.p].name,cost,high:false,gain:(q.home??q.p)===g.player.prov&&a.id===l.id&&minority(s,pr)?`The people of ${w.provinces[q.p].name} will accept you far sooner: their anger at a foreign ruler falls by more than half.`:'A quiet match at home. No alliance, but capable parents tend to raise capable children.',no:null}));
 const purse=realm(w,pr).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);return [...out.slice(0,10),...near].map(x=>x.no||purse>=x.cost?x:{...x,no:`Needs ${x.cost} coin; you have ${Math.floor(purse)}.`});}
export function wed(s:any,aId:number,bId:number){const w=s.world,g=s.sim.game,m=suitors(s,aId).find(x=>x.q.id===bId);if(!m)throw Error('That match is no longer possible.');if(m.no)throw Error(m.no);const a=by(s,aId),b=m.q,pr=playerRoot(w,g)!;
 let due=m.cost;for(const i of [g.player.prov,...realm(w,pr).filter((q:number)=>q!==g.player.prov)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(due<=0)break;}
 if(m.from)return joinHouses(s,m.from,{a,b,high:m.high});
 b.home??=b.p;a.sp=b.id;b.sp=a.id;if(rulesElsewhere(s.sim,b))a.p=b.p;else b.p=a.p;const text=`${a.n} ${a.f} married ${b.n} ${b.f} of ${m.place}.`;addEvent(s.sim,s.sim.day,'marriage',g.player.prov,[a.id,b.id],text);return text;}
// ---- Who lives where. Only places you can see: your own land, and foreign land in sight.
export function divisionsOf(s:any){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!,at=new Map<string,number[]>();for(const i of realm(w,rt))for(const id of chain(w,w.provinces[i].id).slice(1,-1)){const l=at.get(id);if(l)l.push(i);else at.set(id,[i]);}return [...at].map(([id,provs])=>({id,name:w.nodes[id].name as string,provs})).sort((a,b)=>b.provs.length-a.provs.length||a.name.localeCompare(b.name));}
export type Sort='able'|'old'|'young'|'single';
export function folk(s:any,o:{text:string;where:string;sort:Sort}){const w=s.world,g=s.sim.game,sim=s.sim,rt=playerRoot(w,g)!,mine=new Set(realm(w,rt));let ok:(i:number)=>boolean;
 if(o.where==='mine')ok=i=>mine.has(i);else if(o.where==='all')ok=i=>mine.has(i)||levelOf(s,i)===2;else if(o.where.startsWith('d:')){const d=new Set(divisionsOf(s).find(x=>x.id===o.where.slice(2))?.provs||[]);ok=i=>d.has(i);}else{const n=Number(o.where);ok=i=>i===n&&(mine.has(i)||levelOf(s,i)===2);}
 /* one answer per district, not per person: in a large world this check ran 20,000 times and froze the marriage search */const seen=new Map<number,boolean>(),inside=ok;ok=i=>{let v=seen.get(i);if(v===undefined){v=inside(i);seen.set(i,v);}return v;};
 const t=o.text.trim().toLowerCase(),L=sim.people.filter((q:any)=>alive(q)&&ok(q.p)&&(!t||`${q.n} ${q.f}`.toLowerCase().includes(t))&&(o.sort!=='single'||q.sp<0&&age(sim,q)>=18));
 return L.sort((a:any,b:any)=>o.sort==='old'?a.b-b.b:o.sort==='young'?b.b-a.b:(age(sim,b)>=16?1:0)-(age(sim,a)>=16?1:0)||score(b)-score(a)||a.id-b.id);}
export function roleOf(s:any,q:any){const w=s.world,g=s.sim.game,r:string[]=[],k=household(s).find(k=>k.q.id===q.id);if(k)r.push(k.rel);for(const [key,x] of Object.entries<any>(officers(g)))if(x?.id===q.id)r.push('Your '+SEATS[key].title);
 if(!k||!k.rel.startsWith('You,'))for(const [pid,l] of Object.entries<any>(s.sim.leaders))if(l?.id===q.id){const i=w.provinces.findIndex((p:any)=>p.id===pid);r.push((capitalOf(w,g,sovereign(w,i))===i?'Ruler of ':'Mayor of ')+w.provinces[i].name);}return r.join(' · ');}
// ---- How the next ruler is found, said plainly, with the name of whoever would win today.
export function succession(s:any){const w=s.world,sim=s.sim,g=sim.game,l=myRuler(s),prov=g.player.prov,here=w.provinces[prov],ch=sim.charters[here.id],cur=sim.leaders[here.id],vote=ch.lead!=='dynasty';if(!l)return null;
 const pool=sim.people.filter((q:any)=>alive(q)&&q.p===prov&&age(sim,q)>=25&&age(sim,q)<=75).sort((a:any,b:any)=>score(b)-score(a)||a.id-b.id),next=pool.filter((q:any)=>q.id!==l.id);
 return {vote,kind:ch.lead as string,rule:ch.succ as string,capital:here.name,ruler:l,score,pool:next.slice(0,5),reelected:pool[0]?.id===l.id,years:ch.lead==='council'?Math.max(0,8-(sim.day-(cur?.since??sim.day))/YEAR):null};}
