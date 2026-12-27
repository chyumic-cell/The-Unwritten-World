// War drives people from their homes. They walk to the nearest border that is not at war with them, and whoever rules
// there must choose. Taking them in brings hunger, strange customs and sometimes fever. Turning them away costs lives, a
// good name, and the respect of your own people, most of all if the refugees are your own kind.
import {openOf} from './desk.js';
import {clamp,rng} from './core.js';
import {MONTH,YEAR,addEvent} from './sim.js';
import {routes} from './sea.js';
import {sovereign,realm,capitalOf,playerRoot,notify} from './game.js';
import {ensureWar,atWar,neighboursOfRealm} from './war.js';
import {addOpinion} from './events.js';
import {kinship} from './bonds.js';
import {mixIn} from './offices.js';
const fmt=(n       )=>Math.round(n).toLocaleString();
const purse=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.treasury[i]),0);
export const campCost=(n       )=>Math.round(n*2);
function move(s    ,i       ,j       ,n       ){const P=s.world.provinces,L=s.sim.ledger;mixIn(s.world,s.sim.game,i,j,n);P[i].population-=n;P[j].population+=n;L.moveOut[i]+=n;L.moveIn[j]+=n;}
function die(s    ,i       ,n       ){const p=s.world.provinces[i];n=Math.min(n,Math.max(0,p.population-200));if(n<=0)return 0;p.population-=n;s.sim.ledger.deaths[i]+=n;return n;}
export function refugeeChoices(s    ,i       ,j       ,n       ){const kin=kinship(s.world,s.sim.game,i,j);return [
 {key:'open',label:'Let them all in',detail:`${fmt(n)} people join the town and eat ${fmt(n*3)} grain at once. -${Math.round(4+(1-kin)*8)} stability there, tension between old and new residents, and a chance of fever.`},
 {key:'camps',label:`Keep them in camps (${fmt(campCost(n))} coin)`,detail:'Half are let in and fed by the government; the rest wait outside. -3 stability there, and fever is more likely in the camps.'},
 {key:'block',label:'Close the border',detail:`About a quarter of them die on the road. Their rulers will not forgive it, other countries think less of you, and your own people are ashamed (-${kin>.6?7:3} stability${kin>.6?', because these are their own kind':''}).`}];}
export function settleRefugees(s    ,i       ,j       ,n       ,key       ){const w=s.world,g=s.sim.game,sim=s.sim,P=w.provinces,host=sovereign(w,j),from=sovereign(w,i),kin=kinship(w,g,i,j),r=rng(w.settings.seed+'/refugees/'+sim.day+'/'+i);n=Math.min(n,Math.floor(P[i].population*.1));if(n<1||P[i].population<300)return 'The refugees had already gone home.';
 const hurt=(k       ,d       )=>{g.stab[k]=clamp(g.stab[k]-d,0,100);},cost=campCost(n);if(key==='camps'&&purse(s,host)<cost)key='open';
 if(key==='block'){const dead=die(s,i,Math.round(n*.25));for(const k of realm(w,host))hurt(k,kin>.6?7:3);if(from!==host){addOpinion(g,from,host,-25);for(const o of neighboursOfRealm(w,host))if(o!==from)addOpinion(g,o,host,-5);}
  const t=`${P[j].name} closed its border to people fleeing ${P[i].name}. ${fmt(dead)} died on the road.`;addEvent(sim,sim.day,'migration',j,[],t);return t;}
 const come=key==='camps'?Math.floor(n/2):n;move(s,i,j,come);let sick='';
 if(key==='camps'){let due=cost;for(const k of [capitalOf(w,g,host),...realm(w,host)]){const t=Math.min(due,Math.max(0,g.treasury[k]));g.treasury[k]-=t;due-=t;if(!due)break;}hurt(j,3);}
 else{g.food[j]=Math.max(0,g.food[j]-n*3);hurt(j,4+(1-kin)*8);}
 if(r()<(key==='camps'?.35:.18)){const dead=die(s,j,Math.round(P[j].population*.025));sick=` Fever came with them and killed ${fmt(dead)}.`;}
 if(from!==host)addOpinion(g,from,host,key==='camps'?8:20);
 const t=`${fmt(come)} people fleeing the war in ${P[i].name} found shelter in ${P[j].name}.${sick}`;addEvent(sim,sim.day,'migration',j,[],t);return t;}
export function refugeesMonth(s    ){const g=s.sim.game,W=ensureWar(g),sim=s.sim;if(!openOf(W.wars).some((x    )=>x.open))return;const w=s.world,P=w.provinces,r=rng(w.settings.seed+'/flight/'+sim.day),adj=routes(w),live=g.player&&!g.player.over,pr=live?playerRoot(w,g):null;
 const struck=new Set        (Object.keys(W.occ).map(Number));for(const a of W.armies)if(!a.path.length&&atWar(g,a.owner,sovereign(w,a.at)))struck.add(a.at);
 for(const i of [...struck].sort((a,b)=>a-b)){const own=sovereign(w,i);if(sim.day-((g.fled??={})[i]??-1e9)<MONTH*10||P[i].population<400||r()>.45)continue;
  // the nearest quiet land, first abroad, else deeper in their own realm
  const seen=new Set([i]);let ring=[i],away=-1,home=-1;for(let d=0;d<2&&away<0;d++){ring=[...new Set(ring.flatMap(k=>adj[k]))].filter(k=>!seen.has(k));for(const k of ring){seen.add(k);if(struck.has(k))continue;const o=sovereign(w,k);if(o===own){if(home<0)home=k;}else if(!atWar(g,o,own)&&away<0)away=k;}}
  const j=away>=0?away:home;if(j<0)continue;g.fled[i]=sim.day;const n=Math.floor(P[i].population*(.03+.05*r())),host=sovereign(w,j);
  if(host===pr&&!g.decisions.some((d    )=>d.status==='open'&&d.kind==='refugees')&&sim.day-(g.fledAsk??-1e9)>=YEAR*.75){g.fledAsk=sim.day;g.decisions.push({id:g.nextDecision++,kind:'refugees',prov:g.player.prov,src:i,dst:j,n,day:sim.day,deadline:sim.day+MONTH,status:'open',options:refugeeChoices(s,i,j,n),
    text:`${fmt(n)} people fleeing the war in ${P[i].name} have reached ${host===own?'':'your border at '}${P[j].name}. They have nothing left. What do you do?`});continue;}
  // other rulers, and small groups at your own border, are handled by whoever governs there
  const ld=sim.people[(sim.leaders[P[capitalOf(w,g,host)].id]?.id??0)-1],soft=ld?.tr.includes(1)||ld?.tr.includes(9),hard=ld?.tr.includes(3),kin=kinship(w,g,i,j),fed=g.food[j]>P[j].population*2;
  const key=host===own||host===pr?'open':soft&&fed||kin>.65&&fed&&!hard?'open':purse(s,host)>campCost(n)*6&&!hard?'camps':'block',t=settleRefugees(s,i,j,n,key);if(own===pr&&host!==pr)notify(g,sim,'migration',i,t);}}
export function resolveRefugees(s    ,d    ,key       ){return settleRefugees(s,d.src,d.dst,d.n,key);}
