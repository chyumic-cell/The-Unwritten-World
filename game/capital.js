// The seat of power. Orders, taxes and soldiers all come from the capital, so land far from it is held more loosely, and
// how much a people feel part of the realm is measured against the people of the capital. The seat can be moved: in peace
// to rule better from the middle, or in flight when the enemy is at the gates. Neither is free, and a court that settles
// among strangers rules them as a minority until it marries in, or until an heir is born there.
import {openOf} from './desk.js';
import {clamp} from './core.js';
import {YEAR,MONTH,addEvent,elect} from './sim.js';
import {realm,capitalOf,playerRoot,sovereign,notify} from './game.js';
import {kinship,bondOf} from './bonds.js';
import {routes} from './sea.js';
import {ensureWar} from './war.js';
import {fitOf} from './offices.js';
export const NEAR=3,FAR_COIN=.02,FAR_CALM=.6;
// Days of travel do not matter, borders crossed do: how many districts an order passes through on its way out.
const memo=new WeakMap                                    ();
export function reachFrom(w    ,rt       ,cap       ){let m=memo.get(w);if(!m)memo.set(w,m=new Map());const key=rt+':'+cap;let d=m.get(key);if(d)return d;const mine=new Set(realm(w,rt)),R=routes(w);d=new Map([[cap,0]]);let ring=[cap];while(ring.length){const next         =[];for(const a of ring)for(const b of R[a])if(mine.has(b)&&!d.has(b)){d.set(b,d.get(a) +1);next.push(b);}ring=next;}
 let far=0;for(const v of d.values())far=Math.max(far,v);for(const i of mine)if(!d.has(i          ))d.set(i          ,far+2);m.set(key,d);return d;}
// What distance costs a district. Every level of government brings the capital one step closer.
export function farness(w    ,g    ,i       ,depth       ){const rt=sovereign(w,i),far=Math.max(0,(reachFrom(w,rt,capitalOf(w,g,rt)).get(i)||0)-NEAR-depth);return {far,coin:1-Math.min(.2,far*FAR_COIN),calm:Math.min(6,far*FAR_CALM)};}
export const meanReach=(w    ,rt       ,cap       )=>{const d=reachFrom(w,rt,cap),l=realm(w,rt);return l.reduce((t       ,i       )=>t+(d.get(i)||0),0)/Math.max(1,l.length);};
// A ruler among strangers. `fit` is how much the ruler is one of the capital's own people, 0 to 1.
export function minority(s    ,rt       ){const w=s.world,g=s.sim.game,cap=capitalOf(w,g,rt),l=s.sim.leaders[w.provinces[cap].id],q=l?s.sim.people[l.id-1]:null;if(!q||q.home===undefined||q.home===cap)return null;const fit=fitOf(w,g,q,cap,s.sim.day);if(fit>=.6)return null;const sp=q.sp>=0?s.sim.people[q.sp-1]:null,wed=!!sp&&sp.d===null&&(sp.home??sp.from??-1)===cap,anger=(1-fit)*12*(wed?.4:1);return {q,cap,fit,wed,here:anger,wide:anger*.25};}
                                                
export function danger(s    ,rt       )       {const w=s.world,g=s.sim.game,W=ensureWar(g),cap=capitalOf(w,g,rt);if(W.occ[cap]!==undefined&&W.occ[cap]!==rt)return 'lost';const foe=(o       )=>openOf(W.wars).some((x    )=>x.open&&(x.a===rt&&x.b===o||x.b===rt&&x.a===o)),A=W.armies.filter((a    )=>foe(a.owner));if(A.some((a    )=>a.at===cap))return 'siege';return A.some((a    )=>routes(w)[cap].includes(a.at))?'near':'none';}
const purse=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.treasury[i]),0);
// Everything the move would do, worked out before anyone agrees to it.
export function movePlan(s    ,rt       ,to       ,coup=false){const w=s.world,g=s.sim.game,cap=capitalOf(w,g,rt),l=realm(w,rt),D       =coup?'siege':danger(s,rt),flight=D!=='none',W=ensureWar(g),pop=l.reduce((t       ,i       )=>t+w.provinces[i].population,0),steps=reachFrom(w,rt,cap).get(to)||0,cost=flight?0:Math.round(pop*.06*(1+steps*.08)),like=kinship(w,g,to,cap),last=g.movedAt?.[rt],day=s.sim.day;
 let no            =null;if(!l.includes(to))no='You can only move to a place in your own country.';else if(to===cap)no='This is your capital already.';else if(W.occ[to]!==undefined&&W.occ[to]!==rt)no='The enemy holds that place.';else if(W.armies.some((a    )=>a.at===to&&openOf(W.wars).some((x    )=>x.open&&(x.a===rt&&x.b===a.owner||x.b===rt&&x.a===a.owner))))no='An enemy army stands there.';else if(!flight&&last!==undefined&&day-last<YEAR*15)no=`You moved it ${Math.floor((day-last)/YEAR)} years ago. Wait fifteen years, unless enemies come near.`;else if(!flight&&purse(s,rt)<cost)no=`It costs ${cost.toLocaleString()} coin and you have ${Math.floor(purse(s,rt)).toLocaleString()}.`;
 const old=l.reduce((t       ,i       )=>t+(i===cap?0:kinship(w,g,i,cap)),0)/Math.max(1,l.length-1),now=l.reduce((t       ,i       )=>t+(i===to?0:kinship(w,g,i,to)),0)/Math.max(1,l.length-1);
 return {to,cap,no,danger:D,flight,cost,lost:D==='lost'?.8:D==='siege'?.4:D==='near'?.15:0,like,strangers:like<.6,before:meanReach(w,rt,cap),after:meanReach(w,rt,to),kinBefore:old,kinAfter:now,shock:flight?7:3,oldShock:flight?14:12};}
export function moveCapital(s    ,rt       ,to       ,coup=false){const v=movePlan(s,rt,to,coup);if(v.no)throw Error(v.no);const w=s.world,sim=s.sim,g=sim.game,P=w.provinces,from=v.cap,A=P[from].id,B=P[to].id,seat=sim.leaders[A],q=seat?sim.people[seat.id-1]:null;if(!q)throw Error('Nobody rules here.');
 let due=v.cost;for(const i of [from,...realm(w,rt).filter((i       )=>i!==from)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(due<=0)break;}
 // the treasure travels with the court; in flight much of it is left behind
 const chest=Math.max(0,g.treasury[from]);g.treasury[from]-=chest;g.treasury[to]+=chest*(1-v.lost);if(v.danger==='lost'){const h=ensureWar(g).occ[from],hc=h?capitalOf(w,g,h):-1;if(hc>=0)g.treasury[hc]+=chest*v.lost;}
 const ch=sim.charters[A];sim.charters[A]=sim.charters[B];sim.charters[B]=ch;sim.leaders[A]=null;
 for(const p of [q,...(q.sp>=0?[sim.people[q.sp-1]]:[]),...q.ch.map((id       )=>sim.people[id-1])])if(p&&p.d===null&&!p.x&&p.p===from&&!Object.values     (sim.leaders).some(z=>z?.id===p.id&&p!==q)){p.home??=from;p.p=to;}
 sim.leaders[B]={...seat};g.capital[rt]=to;if(g.player&&g.player.prov===from)g.player.prov=to;elect(w,sim,from,false,'founding');
 if(g.subject?.[to])delete g.subject[to];
 // years lived together still count, but a new centre has to earn part of them again
 g.bond??=[];for(const i of realm(w,rt)){const b=g.bond[i];if(i===to)continue;const years=i===from?Math.max(30,...realm(w,rt).map((k       )=>g.bond[k]?.cap===from?(sim.day-g.bond[k].since)/YEAR:0)):b?(sim.day-b.since)/YEAR*.75:0;g.bond[i]={cap:to,since:sim.day-Math.round(years*YEAR),was:from,wasYears:0};}
 for(const i of realm(w,rt))g.stab[i]=clamp(g.stab[i]-(i===from?v.oldShock:i===to?-6:v.shock),0,100);(g.movedAt??={})[rt]=sim.day;
 const text=`${q.n} ${q.f} ${v.flight?`fled ${P[from].name} and made ${P[to].name} the capital`:`moved the capital from ${P[from].name} to ${P[to].name}`}.${v.strangers?' The court now sits among people who are not its own.':''}`;addEvent(sim,sim.day,'capital',to,[q.id],text);return text;}
// The best places to rule from: near everything, among people like the rest of the realm, and not at the enemy's door.
export function bestSeats(s    ,rt       ,n=5){return realm(s.world,rt).map((i       )=>movePlan(s,rt,i)).filter((v    )=>v.to!==v.cap&&(!v.no||!/holds|stands/.test(v.no))).sort((a    ,b    )=>(a.after-a.kinAfter*3)-(b.after-b.kinAfter*3)||a.to-b.to).slice(0,n);}
// Once a month: the player is asked to flee in time; other rulers move to the middle of what they have grown into.
export function capitalMonth(s    ){const w=s.world,sim=s.sim,g=sim.game,pr=g.player&&!g.player.over?playerRoot(w,g) :null;
 if(pr&&realm(w,pr).length>1){const D=danger(s,pr);if((D==='siege'||D==='lost')&&!g.decisions.some((d    )=>d.status==='open'&&d.kind==='flight')&&sim.day-(g.fledAsk??-1e9)>=MONTH*6){const L=bestSeats(s,pr,3).filter((v    )=>!v.no),name=w.provinces[g.player.prov].name;if(L.length){g.fledAsk=sim.day;g.decisions.push({id:g.nextDecision++,kind:'flight',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',text:D==='lost'?`${name} has fallen, but you got out. If the war ends with your capital in enemy hands you may lose everything.`:`An enemy army is besieging ${name}. If your capital falls you may lose the whole country.`,options:[...L.map((v    )=>({key:'to'+v.to,label:`Flee to ${w.provinces[v.to].name}`,detail:`You keep ruling from there. You lose ${Math.round(v.lost*100)}% of the coin in the capital, and people everywhere lose heart (-${v.shock} stability).${v.strangers?' The people there are strangers to you: you would rule as a minority.':' The people there are much like your own.'}`})),{key:'stay',label:'Stay and fight',detail:'Your people are proud of you (+5 stability in the capital). If it falls, you can still try to flee.'}]});}}}
 if(sim.day%YEAR!==0)return;for(const rt of new Set        (w.provinces.map((_    ,i       )=>sovereign(w,i)))){if(rt===pr||realm(w,rt).length<12||(g.movedAt?.[rt]??-1e9)>sim.day-YEAR*50||danger(s,rt)!=='none')continue;const v=bestSeats(s,rt,1)[0];if(v&&!v.no&&!v.strangers&&v.after<v.before*.65)try{moveCapital(s,rt,v.to);}catch{}}}
export function resolveFlight(s    ,d    ,key       ){const g=s.sim.game,rt=playerRoot(s.world,g) ;if(key==='stay'){g.stab[g.player.prov]=clamp(g.stab[g.player.prov]+5,0,100);return 'The government stayed, and the walls are manned.';}try{return moveCapital(s,rt,Number(key.slice(2)));}catch(e    ){return e.message;}}
void notify;void bondOf;
