// War drives people from their homes. They walk to the nearest border that is not at war with them, and whoever rules
// there must choose. Taking them in brings hunger, strange customs and sometimes fever. Turning them away costs lives, a
// good name, and the respect of your own people, most of all if the refugees are your own kind.
import {arrive,fledCrime,settleRate,         } from './newcomers.js';import {openOf} from './desk.js';
import {clamp,rng} from './core.js';
import {MONTH,YEAR,addEvent} from './sim.js';
import {routes} from './sea.js';
import {sovereign,realm,capitalOf,playerRoot,notify} from './game.js';
import {ensureWar,atWar,neighboursOfRealm} from './war.js';
import {addOpinion} from './events.js';
import {kinship} from './bonds.js';
import {mixIn} from './offices.js';import {mainOf,shareOf,hurtPeople,KINDS} from './guardians.js';import {peopleOf,nameOfPeople} from './agendas.js';import {rootOf} from './faith.js';
const fmt=(n       )=>Math.round(n).toLocaleString();
const purse=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.treasury[i]),0);
export const campCost=(n       )=>Math.round(n*2);
function move(s    ,i       ,j       ,n       ){const P=s.world.provinces,L=s.sim.ledger;mixIn(s.world,s.sim.game,i,j,n);P[i].population-=n;P[j].population+=n;L.moveOut[i]+=n;L.moveIn[j]+=n;}
function die(s    ,i       ,n       ){const p=s.world.provinces[i];n=Math.min(n,Math.max(0,p.population-200));if(n<=0)return 0;p.population-=n;s.sim.ledger.deaths[i]+=n;return n;}
const after=(s    ,j       ,n       ,camp        )=>{const u=n/(s.world.provinces[j].population+n);return `Until they have homes and work: more crime (about +${Math.round(Math.min(.35,u*(camp?2.4:1.6))*100)}%) and quarrels.${camp?' In camps they hardly settle, but more go home after the war.':' Homes, poor relief and schools settle them faster.'}`;};
export function refugeeChoices(s    ,i       ,j       ,n       ){const kin=kinship(s.world,s.sim.game,i,j);return [
 {key:'open',label:'Let them all in',detail:`${fmt(n)} people join the town and eat ${fmt(n*3)} grain at once. -${Math.round(4+(1-kin)*8)} stability there, tension between old and new residents, and a chance of fever. ${after(s,j,n,false)}`},
 {key:'camps',label:`Keep them in camps (${fmt(campCost(n))} coin)`,detail:`Half are let in and fed by the government; the rest wait outside. -3 stability there, and fever is more likely in the camps. ${after(s,j,n/2,true)}`},
 {key:'block',label:'Close the border',detail:`About a quarter of them die on the road. Their rulers will not forgive it, other countries think less of you, and your own people are ashamed (-${kin>.6?7:3} stability${kin>.6?', because these are their own kind':''}).`}];}
// ---- Who may come in ---------------------------------------------------------------------------------------------------
// The player cannot shut the door on everybody, but can say who comes: those who share the country's faith, language,
// descent or customs. Each of the four is off, "enough" (any one of these is enough) or "must" (all of these are needed).
                          
export const RULE_NAMES=['Culture','Language','Ethnicity','Faith'];
export const ruleOf=(g    )     =>(g.refugeeRule??=[0,0,0,0]);
export const turnRule=(g    ,d       )=>{const R=ruleOf(g);R[d]=(R[d]+1)%3;};
/** What part of the people of town i passes the rule. Those who share one thing mostly share the others, so the parts overlap. */
export function passes(s    ,i       ,rt       ,R     )       {const M=mainOf(s,rt);R=R.map((v,d)=>M[d]<0?0:v);/* a country without a main faith cannot ask for it */const p=(d       )=>shareOf(s,i,d,M[d]),must=[0,1,2,3].filter(d=>R[d]===2),any=[0,1,2,3].filter(d=>R[d]===1);return Math.min(1,...must.map(p),...(any.length?[Math.max(...any.map(p))]:[]));}
export function ruleWords(s    ,rt       ,R     )       {const M=mainOf(s,rt);R=R.map((v,d)=>M[d]<0?0:v);const L=(v       )=>[0,1,2,3].filter(d=>R[d]===v).map(d=>nameOfPeople(s,KINDS[d],M[d])),must=L(2),any=L(1);if(!must.length&&!any.length)return 'Everyone may come in.';return `Only ${must.length?must.join(' who are also ')+(any.length?', if they are also ':''):''}${any.join(' or ')}.`;}
/** Those who come in are the ones who passed: what the rule asks of them they all have. */
function chosen(s    ,i       ,rt       ,R     ){const M=mainOf(s,rt),P=s.world.provinces[i],any=[0,1,2,3].filter(d=>R[d]===1);const all=[0,1,2,3].filter(d=>R[d]===2||R[d]===1&&any.length===1);if(!all.length)return null;const old={shares:P.shares,populationShares:P.populationShares,f:s.sim.game.rel?.f?.[i]};for(const key of ['shares','populationShares']         )if(P[key])P[key]=P[key].map((v    ,d       )=>d<3&&v&&all.includes(d)&&M[d]>=0?v.map((_       ,k       )=>k===M[d]?1:0):v);if(all.includes(3)&&old.f&&M[3]>=0){const f    ={};let t=0;for(const k in old.f)if(rootOf(s.sim.game,+k)===M[3]){f[k]=old.f[k];t+=old.f[k];}if(t>0){for(const k in f)f[k]/=t;s.sim.game.rel.f[i]=f;}}return ()=>{P.shares=old.shares;P.populationShares=old.populationShares;if(old.f)s.sim.game.rel.f[i]=old.f;};}
export function settleRefugees(s    ,i       ,j       ,n       ,key       ,R          =null){if(!R||!R.some(x=>x))return settleAll(s,i,j,n,key);const w=s.world,g=s.sim.game,P=w.provinces,host=sovereign(w,j),from=sovereign(w,i);n=Math.min(n,Math.floor(P[i].population*.1));if(n<1||P[i].population<300)return 'The refugees had already gone home.';
 const part=passes(s,i,host,R),come=Math.floor(n*part),out=n-come;let t='';if(come>0){const back=chosen(s,i,host,R);try{t=settleAll(s,i,j,come,key);}finally{back?.();}}
 if(out>0){const dead=die(s,i,Math.round(out*.12));if(from!==host)addOpinion(g,from,host,-Math.round(12*out/n));hurtPeople(s,host,i,`You turned ${fmt(out)} of them away at ${P[j].name}.`,6);g.stab[j]=clamp(g.stab[j]-1,0,100);const x=`${come?fmt(out)+' others':'All '+fmt(out)} were turned away at ${P[j].name}${dead?`, and ${fmt(dead)} of them died on the road`:''}.`;t=t?t+' '+x:x;addEvent(s.sim,s.sim.day,'migration',j,[],x);}return t;}
function settleAll(s    ,i       ,j       ,n       ,key       ){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,host=sovereign(w,j),from=sovereign(w,i),kin=kinship(w,g,i,j),r=rng(w.settings.seed+'/refugees/'+sim.day+'/'+i);n=Math.min(n,Math.floor(P[i].population*.1));if(n<1||P[i].population<300)return 'The refugees had already gone home.';
 const hurt=(k       ,d       )=>{g.stab[k]=clamp(g.stab[k]-d,0,100);},cost=campCost(n);if(key==='camps'&&purse(s,host)<cost)key='open';
 if(key==='block'){const dead=die(s,i,Math.round(n*.25));for(const k of realm(w,host))hurt(k,kin>.6?7:3);if(from!==host){addOpinion(g,from,host,-25);for(const o of neighboursOfRealm(w,host))if(o!==from)addOpinion(g,o,host,-5);}
  const t=`${P[j].name} closed its border to people fleeing ${P[i].name}. ${fmt(dead)} died on the road.`;addEvent(sim,sim.day,'migration',j,[],t);return t;}
 const come=key==='camps'?Math.floor(n/2):n;move(s,i,j,come);arrive(s,j,i,come,key==='camps',1-kin);let sick='';
 if(key==='camps'){let due=cost;for(const k of [capitalOf(w,g,host),...realm(w,host)]){const t=Math.min(due,Math.max(0,g.treasury[k]));g.treasury[k]-=t;due-=t;if(!due)break;}hurt(j,3);}
 else{g.food[j]=Math.max(0,g.food[j]-n*3);hurt(j,4+(1-kin)*8);}
 if(r()<(key==='camps'?.35:.18)){const dead=die(s,j,Math.round(P[j].population*.025));sick=` Fever came with them and killed ${fmt(dead)}.`;}
 if(from!==host)addOpinion(g,from,host,key==='camps'?8:20);
 const t=`${fmt(come)} people fleeing the war in ${P[i].name} found shelter in ${P[j].name}.${sick}`;addEvent(sim,sim.day,'migration',j,[],t);return t;}
/** The question is asked when a people arrives that you have not been asked about, or when four years have passed. */
const tellOf=(s    ,i       )=>peopleOf(s).map((v,d)=>d+'/'+v[i]);
const newPeople=(s    ,i       )=>{const g=s.sim.game;return s.sim.day-(g.fledAsk??-1e9)>=YEAR*4||tellOf(s,i).some(k=>!(g.refugeePeoples||[]).includes(k));};
const peopleLine=(s    ,i       ,rt       )=>{const M=mainOf(s,rt),V=peopleOf(s),other=[1,2,3,0].filter(d=>V[d][i]!==M[d]&&V[d][i]>=0);return other.length?`Most are ${other.slice(0,3).map(d=>nameOfPeople(s,KINDS[d],V[d][i])).join(', ')}, unlike your own people.`:'Most are like your own people.';};
/** The answers as they stand now, counted for those the rule lets in. */
export function choicesNow(s    ,d    ){const rt=sovereign(s.world,d.dst);if(sovereign(s.world,d.src)===rt)return d.options;const n=Math.floor(d.n*passes(s,d.src,rt,ruleOf(s.sim.game)));return n<1?[{key:'open',label:'Turn them away',detail:'None of them fits what you ask for. Their own country and those who watch over them will take it badly.'}]:playerChoices(s,d.src,d.dst,n);}
export function playerChoices(s    ,i       ,j       ,n       ){return [refugeeChoices(s,i,j,n)[1],refugeeChoices(s,i,j,n)[0]].map(o=>({...o,label:o.key==='open'?'Let them in':o.label}));}
export function refugeesMonth(s    ){const g=s.sim.game,W=ensureWar(g),sim=s.sim;if(!openOf(W.wars).some((x    )=>x.open))return;const w=s.world,P=w.provinces,r=rng(w.settings.seed+'/flight/'+sim.day),adj=routes(w),live=g.player&&!g.player.over,pr=live?playerRoot(w,g):null;
 const struck=new Set        (Object.keys(W.occ).map(Number));for(const a of W.armies)if(!a.path.length&&atWar(g,a.owner,sovereign(w,a.at)))struck.add(a.at);
 for(const i of [...struck].sort((a,b)=>a-b)){const own=sovereign(w,i);if(sim.day-((g.fled??={})[i]??-1e9)<MONTH*6||P[i].population<400||r()>.6)continue;
  // the nearest quiet land, first abroad, else deeper in their own realm
  const seen=new Set([i]);let ring=[i],away=-1,home=-1;for(let d=0;d<2&&away<0;d++){ring=[...new Set(ring.flatMap(k=>adj[k]))].filter(k=>!seen.has(k));for(const k of ring){seen.add(k);if(struck.has(k))continue;const o=sovereign(w,k);if(o===own){if(home<0)home=k;}else if(!atWar(g,o,own)&&away<0)away=k;}}
  const j=away>=0?away:home;if(j<0)continue;g.fled[i]=sim.day;const n=Math.floor(P[i].population*(.04+.06*r())),host=sovereign(w,j);
  if(host===pr&&!g.decisions.some((d    )=>d.status==='open'&&d.kind==='refugees')&&newPeople(s,i)){g.fledAsk=sim.day;g.decisions.push({id:g.nextDecision++,kind:'refugees',prov:g.player.prov,src:i,dst:j,n,day:sim.day,deadline:sim.day+MONTH,status:'open',options:playerChoices(s,i,j,n),
    text:`${fmt(n)} people fleeing the war in ${P[i].name} have reached ${host===own?'':'your border at '}${P[j].name}. They have nothing left. ${peopleLine(s,i,pr)} Who may come in?`});continue;}
  // other rulers, and small groups at your own border, are handled by whoever governs there
  const ld=sim.people[(sim.leaders[P[capitalOf(w,g,host)].id]?.id??0)-1],soft=ld?.tr.includes(1)||ld?.tr.includes(9),hard=ld?.tr.includes(3),kin=kinship(w,g,i,j),fed=g.food[j]>P[j].population*2;
  const key=host===own?'open':host===pr?(g.refugeeWay||'open'):soft&&fed||kin>.65&&fed&&!hard?'open':purse(s,host)>campCost(n)*6&&!hard?'camps':'block',t=settleRefugees(s,i,j,n,key,host===pr&&own!==pr?ruleOf(g):null);if(own===pr&&host!==pr)notify(g,sim,'migration',i,t);else if(host===pr&&own!==pr)notify(g,sim,'migration',j,`${t} Your officials did as you decided last time.`);}}
/** Every month, in every country: they settle, go home, or quarrel with their neighbours. */
export function newcomersMonth(s    ){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,L=(g.newcomers||[])          ;if(!L.length)return;const r=rng(w.settings.seed+'/newcomers/'+sim.day),pr=g.player&&!g.player.over?playerRoot(w,g):null,hit=new Set        (Object.keys(ensureWar(g).occ).map(Number));for(const a of ensureWar(g).armies)if(!a.path.length&&atWar(g,a.owner,sovereign(w,a.at)))hit.add(a.at);
 for(const x of L){x.open=Math.min(x.open,Math.floor(P[x.at].population*.5));const some=(v       )=>Math.min(x.open,Math.floor(v+r()));const st=g.budgets?.stock,rate=settleRate(x.camp,st?.relief?.[x.at]||0,st?.housing?.[x.at]||0,st?.schools?.[x.at]||0,g.stab[x.at]);x.open-=some(x.open*rate/12);
  const calmHome=!hit.has(x.from)&&!openOf(ensureWar(g).wars).some((q    )=>q.open&&[q.a,q.b].includes(sovereign(w,x.from)))&&g.stab[x.from]>=35;if(calmHome&&sovereign(w,x.from)!==undefined){const m=some(x.open*(x.camp?.05:.012));if(m>0&&P[x.at].population-m>100){move(s,x.at,x.from,m);x.open-=m;x.n-=m;}}
  if(x.unlike>.12){(g.mixing??={})[x.at]=Math.min(100,(g.mixing[x.at]||0)+x.open/Math.max(1,P[x.at].population)*x.unlike*12);}
  const host=sovereign(w,x.at);if(host===pr&&x.open/P[x.at].population>=.03&&sim.day-x.since>=MONTH*4&&sim.day-(x.asked??-1e9)>=YEAR*1.5&&!g.decisions.some((d    )=>d.status==='open'&&d.kind==='refugees')&&r()<.25){x.asked=sim.day;quarrel(s,x);}}
 g.newcomers=L.filter(x=>x.open>=3);}
function quarrel(s    ,x     ){const g=s.sim.game,P=s.world.provinces,there=P[x.at].name,home=P[x.from].name,cost=Math.max(40,Math.round(x.open*1.5/10)*10),crime=Math.round(fledCrime(s,x.at)*100);g.decisions.push({id:g.nextDecision++,kind:'refugees',quarrel:1,src:x.from,dst:x.at,camp:x.camp,cost,prov:g.player.prov,day:s.sim.day,deadline:s.sim.day+MONTH*2,status:'open',text:`${there} blames the people who fled ${home}. ${fmt(x.open)} of them still have no home or work, crime is up by about ${crime}%, and there was a fight in the market last night.`,options:[
 {key:'homes',label:`Homes and work: ${fmt(cost)} coin`,detail:'Half of those without a place get one now. Tension falls. Some older residents say you put strangers first (−2 stability).'},
 {key:'guard',label:'Send the police in',detail:'Crime falls back for the ones they arrest: a quarter are driven out of town and go home or die on the way. The rest feel hunted, and tension rises.'},
 {key:'expel',label:'Send them all back',detail:`Everyone without a home goes back to ${home}, war or not, and one in ten dies on the road. Older residents are relieved (+4 stability), but other countries think less of you.`},
 {key:'leave',label:'Leave it alone',detail:'Nothing is paid. The quarrel gets worse (−4 stability, more tension).'}]});}
function resolveQuarrel(s    ,d    ,key       ){const g=s.sim.game,w=s.world,P=w.provinces,x=((g.newcomers||[])          ).find(q=>q.at===d.dst&&q.from===d.src&&q.camp===d.camp),j=d.dst,mix=(v       )=>{(g.mixing??={})[j]=clamp((g.mixing[j]||0)+v,0,100);},calm=(v       )=>{g.stab[j]=clamp(g.stab[j]+v,0,100);};if(!x)return 'They have found their place by now.';
 const host=sovereign(w,j),back=(n       ,dead       )=>{n=Math.min(n,x.open,Math.max(0,P[j].population-100));if(n<1)return 0;const lost=Math.min(n,Math.round(n*dead));hurtPeople(s,host,d.src,`You drove ${fmt(n)} of them out of ${P[j].name}.`,key==='expel'?10:6);move(s,j,d.src,n);x.open-=n;x.n-=n;return die(s,d.src,lost);};
 if(key==='homes'){if(purse(s,host)<d.cost){calm(-3);return `You promised homes and could not pay for them. ${P[j].name} noticed.`;}let due=d.cost;for(const k of [capitalOf(w,g,host),...realm(w,host)]){const t=Math.min(due,Math.max(0,g.treasury[k]));g.treasury[k]-=t;due-=t;if(due<=0)break;}const n=Math.floor(x.open/2);x.open-=n;if(x.camp&&x.open<x.n*.4)x.camp=false;mix(-12);calm(-2);return `${fmt(n)} people got a home and work in ${P[j].name}. They pay taxes now like everybody else.`;}
 if(key==='guard'){const n=Math.floor(x.open/4),dead=back(n,.08);mix(8);return `The police cleared the streets of ${P[j].name}. ${fmt(n)} were driven out${dead?`, and ${fmt(dead)} died on the road`:''}.`;}
 if(key==='expel'){const n=x.open,dead=back(n,.1);calm(4);mix(-10);const from=sovereign(w,d.src);if(from!==host)addOpinion(g,from,host,-20);for(const o of neighboursOfRealm(w,host))if(o!==from)addOpinion(g,o,host,-6);return `${fmt(n)} people were sent back to ${P[d.src].name}. ${fmt(dead)} died on the road.`;}
 calm(-4);mix(10);return `You left it alone. The windows of the refugees' street in ${P[j].name} are broken again.`;}
export function resolveRefugees(s    ,d    ,key       ){if(d.quarrel)return resolveQuarrel(s,d,key);const g=s.sim.game;g.refugeeWay=key;(g.refugeePeoples??=[]).push(...tellOf(s,d.src).filter(k=>!g.refugeePeoples.includes(k)));return settleRefugees(s,d.src,d.dst,d.n,key,sovereign(s.world,d.src)===sovereign(s.world,d.dst)?null:ruleOf(g));}
