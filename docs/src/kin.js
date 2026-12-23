// Blood: the family everyone was born into before history began, how any two people are related, and what a claim by
// blood is worth. People keep real records: every parent, grandparent, aunt and cousin named here exists in the world.
import {rng,rollSkill} from './core.js';
const YEAR=360;
const by=(sim    ,id       )=>id>0?sim.people[id-1]:null;
// ---- Before Year 1. Adds the parents and grandparents of everyone alive, so brothers, sisters and cousins are real, in
// the same town and across borders, and some ruling houses share a grandparent. Uses its own dice: nobody alive changes
// in age or skill, only in who their parents were (a brother takes his brother's family name).
export function addAncestry(w    ,sim    ,names                                                   ,adj           ){const r=rng(w.settings.seed+'/ancestry'),pick=(n       )=>Math.floor(r()*n),living=sim.people.slice(),rulers=new Set((Object.values(sim.leaders)         ).filter(Boolean).map(l=>l.id));
 const rename=(q    ,f       )=>{if(!q.s||q.f===f)return;const old=q.f;q.f=f;const wife=by(sim,q.sp);if(wife&&wife.f===old)wife.f=f;for(const id of q.ch){const c=by(sim,id);if(c.f===old){if(c.s)rename(c,f);else if(c.sp<0)c.f=f;}}};
 const adopt=(c    ,fa    ,mo    )=>{c.fa=fa.id;c.mo=mo.id;fa.ch.push(c.id);mo.ch.push(c.id);mo.lb=Math.max(mo.lb,c.b);if(c.s)rename(c,fa.f);};
 // 1. young couples whose own parents still live in the town
 const homes        =w.provinces.map(()=>[]);for(const q of living)homes[q.p].push(q);
 for(const l of homes)for(const c of l){if(c.fa>=0||rulers.has(c.id)&&r()<.5)continue;const old=l.filter(m=>!m.s&&m.sp>=0&&m.id!==c.sp&&m.ch.length<6&&c.b-m.b>=18*YEAR&&c.b-m.b<=42*YEAR&&c.b-by(sim,m.sp).b>=18*YEAR&&!m.ch.includes(c.sp)&&m.sp!==c.sp);if(old.length&&r()<.6){const mo=old[pick(old.length)];adopt(c,by(sim,mo.sp),mo);}}
 // 2. and 3. the dead: parents, then grandparents. Children are gathered into families first; then the couple is written.
                                                       
 const generation=(folk      ,same       ,away       ,royal            )=>{const fams      =[],at        =w.provinces.map(()=>[]),of=new Map         (),made      =[];
  const fits=(f    ,q    )=>f.kids.length<5&&Math.max(f.hi,q.b)-Math.min(f.lo,q.b)<=15*YEAR&&!f.kids.some(k=>k.id===q.sp||Math.abs(k.b-q.b)<300)&&(!q.s||!f.kids.some(k=>k.s&&k.f!==q.f&&k.ch.length+q.ch.length>8)),join=(f    ,q    )=>{f.kids.push(q);f.lo=Math.min(f.lo,q.b);f.hi=Math.max(f.hi,q.b);of.set(q,f);},fresh=(q    )=>{const f={kids:[q],prov:q.p,lo:q.b,hi:q.b};fams.push(f);at[q.p].push(f);of.set(q,f);};
  for(const [a,b] of royal){if(of.has(b)||a===b)continue;if(!of.has(a))fresh(a);const f=of.get(a) ;if(fits(f,b))join(f,b);}
  for(const q of folk){if(of.has(q))continue;const roll=r(),near=roll<same?at[q.p]:roll<same+away?at[adj[q.p][pick(adj[q.p].length||1)]??q.p]:[],l=near.filter(f=>fits(f,q));if(l.length)join(l[pick(l.length)],q);else fresh(q);}
  const make=(s       ,b       ,prov       ,c         ,f        )=>{const bank=names(c[s?0:1]),d=b+Math.floor((44+r()*40)*YEAR),q    ={id:sim.nextId++,n:bank.given[pick(200)],f:f??bank.family[pick(200)],s,b,d,p:prov,c,fa:-1,mo:-1,sp:-1,ch:[],sk:Array.from({length:10},()=>rollSkill(r)),tr:[pick(10),pick(10)],lb:b};sim.people.push(q);made.push(q);return q;};
  for(const f of fams){const son=f.kids.find(k=>k.s),mb=Math.floor(f.lo-(18+r()*9)*YEAR),fb=Math.floor(mb-(r()*9-2)*YEAR),k=f.kids[0],fa=make(1,fb,f.prov,[k.c[0],k.c[0]],son?.f),mo=make(0,mb,f.prov,[k.c[1],k.c[1]],fa.f);fa.sp=mo.id;mo.sp=fa.id;for(const c of f.kids)adopt(c,fa,mo);
   // they died before Year 1, and not before their youngest was born
   for(const q of [fa,mo])q.d=Math.max(f.hi+YEAR,Math.min(-Math.floor(r()*4*YEAR)-1,q.d));if(fa.d>=0)fa.d=-1;if(mo.d>=0)mo.d=-1;}
  return made;};
 const seats=w.provinces.map((p    )=>by(sim,sim.leaders[p.id]?.id??0)),pairs=(up             ,chance       )=>{const out            =[];w.edges.forEach((e    )=>{const a=seats[e.a]&&up(seats[e.a]),b=seats[e.b]&&up(seats[e.b]);if(a&&b&&a.fa<0&&b.fa<0&&r()<chance)out.push([a,b]);});return out;};
 const parents=generation(living.filter((q    )=>q.fa<0),.42,.16,pairs(q=>q,.05));
 // a parent of one ruler and a parent of the ruler next door were brother and sister: the two are cousins
 const grand=generation(parents,.3,.18,pairs(q=>by(sim,r()<.5?q.fa:q.mo),.22));
 // ruling houses remember one generation more
 const royalOld=new Set        ();for(const q of seats)if(q)for(const a of [by(sim,q.fa),by(sim,q.mo)])if(a)for(const id of [a.fa,a.mo])if(id>0)royalOld.add(id);generation(grand.filter(q=>royalOld.has(q.id)),.1,.1,[]);}
// ---- How two people are related
function above(sim    ,q    ,up=4){const m=new Map               ([[q.id,0]]);let ring=[q];for(let k=1;k<=up;k++){const next      =[];for(const x of ring)for(const id of [x.fa,x.mo])if(id>0&&!m.has(id)){m.set(id,k);next.push(by(sim,id));}ring=next;}return m;}
// Steps up from a, and from b, to their nearest shared ancestor; null when they share no blood within four generations.
export function blood(sim    ,a    ,b    )                     {const A=above(sim,a),B=above(sim,b);let best                     =null;for(const [id,x] of A){const y=B.get(id);if(y!==undefined&&(!best||x+y<best[0]+best[1]))best=[x,y];}return best;}
// What b is to a: "cousin", "uncle" and so on.
export function kinWord(sim    ,a    ,b    )            {if(a.id===b.id)return 'the same person';const m=!!b.s,k=blood(sim,a,b);if(a.sp===b.id)return m?'husband':'wife';if(k){const [x,y]=k,g=(n       )=>n>1?'great-'.repeat(n-1):'';
  if(x===0)return y===1?(m?'son':'daughter'):g(y-1)+(m?'grandson':'granddaughter');if(y===0)return x===1?(m?'father':'mother'):g(x-1)+(m?'grandfather':'grandmother');if(x===1&&y===1)return m?'brother':'sister';
  if(x===1)return g(y-1)+(m?'nephew':'niece');if(y===1)return g(x-1)+(m?'uncle':'aunt');if(x===2&&y===2)return 'cousin';if(x===y)return x===3?'second cousin':'distant cousin';return Math.min(x,y)===2?(x<y?"cousin's child":"parent's cousin"):'distant relative';}
 const s=by(sim,a.sp);if(s){const q=blood(sim,s,b);if(q&&q[0]+q[1]<=2&&q[0]+q[1]>0)return `${m?'father':'mother'}-in-law`.replace(/^(fa|mo)ther/,z=>q[1]===0?z:q[0]===1?(m?'brother':'sister'):(m?'stepson':'stepdaughter')).replace(/^(step\w+)-in-law/,'$1');}
 const t=by(sim,b.sp);if(t){const q=blood(sim,a,t);if(q&&q[0]+q[1]<=2&&q[0]+q[1]>0)return q[0]===0?(m?'son-in-law':'daughter-in-law'):q[1]===0?(m?'stepfather':'stepmother'):(m?'brother-in-law':'sister-in-law');}
 return null;}
export const closeKin=(sim    ,a    ,b    )=>{const k=blood(sim,a,b);return !!k&&k[0]+k[1]<=3;};
// The whole family of one person, nearest first, living and dead.
export function relatives(sim    ,q    ){const seen=new Set        ([q.id]),out                      =[],put=(id       )=>{const x=by(sim,id);if(!x||seen.has(id))return;seen.add(id);const word=kinWord(sim,q,x);if(word)out.push({q:x,word});};
 put(q.sp);const fa=by(sim,q.fa),mo=by(sim,q.mo);put(q.fa);put(q.mo);for(const id of q.ch)put(id);for(const id of q.ch)for(const k of by(sim,id).ch)put(k);const kids=(x    )=>x?x.ch:[];for(const id of [...kids(fa),...kids(mo)])put(id);
 const grand=[fa?.fa,fa?.mo,mo?.fa,mo?.mo].filter((x    )=>x>0)            ;for(const id of grand)put(id);for(const id of [...kids(fa),...kids(mo)])for(const k of by(sim,id).ch)put(k);
 const aunts=grand.flatMap(id=>by(sim,id).ch            );for(const id of aunts)put(id);for(const id of aunts)for(const k of by(sim,id).ch)put(k);for(const id of grand)for(const g of [by(sim,id).fa,by(sim,id).mo])if(g>0)put(g);return out;}
// ---- Royal blood. How good a claim someone has to a throne, 0 to 100, from being related to whoever sits or sat on it.
export function claimWorth(sim    ,q    ,ruler    ){if(!q||!ruler||q.id===ruler.id)return 0;const k=blood(sim,q,ruler);if(!k){if(q.sp===ruler.id)return 30;const sp=q.sp>=0?sim.people[q.sp-1]:null,kb=sp&&sp.d===null?blood(sim,sp,ruler):null;return kb&&kb[1]===0?Math.round(claimWorth(sim,sp,ruler)*.5):0;}const [up,down]=k;if(down===0)return up===1?100:up===2?80:55;if(up===0)return down===1?60:45;if(up===1&&down===1)return 85;if(down===1)return up===2?70:40;if(up===1)return down===2?50:30;if(up===2&&down===2)return 50;return Math.max(0,45-(up+down-4)*12);}
