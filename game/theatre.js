// When the enemy is in the player's towns on a shore where the player has no army at all, the general does not raise one
// on his own: the player is asked, with what it would cost and what is lost by waiting.
import {realm,playerRoot} from './game.js';
import {ensureWar,atWar,raiseArmy,maxRaise} from './war.js';
const RAISE=.5; /* coin per soldier raised, as in war.ts */
import {landOf,routes} from './sea.js';
const MONTH=30;

function threatsByShore(s    ){const w=s.world,g=s.sim.game,W=ensureWar(g),me=playerRoot(w,g) ,L=landOf(w),mineLand=new Set(realm(w,me)),R=routes(w);
 const out=new Map                                                          ();
 for(const b of W.armies){if(!atWar(g,me,b.owner))continue;const near=mineLand.has(b.at)?[b.at]:R[b.at].filter((j       )=>mineLand.has(j));if(!near.length)continue;
  const k=L[b.at];let t=out.get(k);if(!t)out.set(k,t={enemy:0,towns:new Set(),held:new Set()});t.enemy+=b.str;if(mineLand.has(b.at))t.towns.add(b.at);}
 for(const [p,o] of Object.entries(W.occ||{})){const i=Number(p);if(mineLand.has(i)&&o!==me&&out.has(L[i]))out.get(L[i]) .held.add(i);}
 return out;}

export function theatreMonth(s    ){const w=s.world,sim=s.sim,g=sim.game;if(!g.player||g.player.over)return;const me=playerRoot(w,g) ,W=ensureWar(g),L=landOf(w);
 g.theatreAsk??={};
 for(const [k,t] of threatsByShore(s)){
  if(W.armies.some((a    )=>a.owner===me&&L[a.at]===k))continue; /* there is an army of ours on that shore already */
  if(g.decisions.some((d    )=>d.status==='open'&&d.kind==='theatre'&&d.shore===k)||sim.day-(g.theatreAsk[k]??-1e9)<MONTH*3)continue;
  const ours=realm(w,me).filter((i       )=>L[i]===k&&W.occ[i]===undefined&&!t.towns.has(i));
  const from=ours.slice().sort((x       ,y       )=>maxRaise(w,g,sim,y)-maxRaise(w,g,sim,x))[0];
  if(from===undefined||Math.min(maxRaise(w,g,sim,from),Math.floor(realm(w,me).reduce((n       ,i       )=>n+Math.max(0,g.treasury[i]||0),0)/RAISE))<20)continue; /* nothing to choose: the advice line says what is left to try */
  const named=[...t.towns,...t.held].slice(0,3).map(i=>w.provinces[i].name),where=named.length?named.join(', '):(ours.length===1?w.provinces[ours[0]].name:'your towns there'),near=!named.length/* they stand at the border, in none of our towns yet */;
  const people=[...new Set(near?ours:[...t.towns,...t.held])].reduce((n,i)=>n+w.provinces[i].population,0);
  // how soon the besieged towns fall: each siege runs to 8, at the pace the besiegers' numbers allow
  const soon=Math.min(...[...t.towns].map(i=>{const here=W.armies.filter((a    )=>a.at===i&&atWar(g,me,a.owner)),done=Math.max(0,...here.map((a    )=>a.siege||0)),str=here.reduce((n       ,a    )=>n+a.str,0),rate=Math.min(.12,str/Math.max(1,w.provinces[i].population*2+2500));return rate>0?(8-done)/rate:Infinity;}));
  const want=Math.ceil(t.enemy*2/10)*10,can=from===undefined?0:maxRaise(w,g,sim,from),purse=realm(w,me).reduce((n       ,i       )=>n+Math.max(0,g.treasury[i]||0),0),size=Math.max(0,Math.min(want,can,Math.floor(purse/RAISE)));
  g.theatreAsk[k]=sim.day;
  const options      =[];
  if(from!==undefined&&size>=20)options.push({key:'raise:'+from+':'+size,label:`Raise ${size.toLocaleString()} in ${w.provinces[from].name}`,detail:`Costs ${Math.round(size*RAISE).toLocaleString()} coin now, and their pay every month. The enemy there has about ${t.enemy.toLocaleString()} soldiers${size<want?`; ${w.provinces[from].name} can only give ${size.toLocaleString()}, fewer than the ${want.toLocaleString()} it would take to be sure`:''}. Your general takes command of them.`});
  options.push({key:'wait',label:'Not now',detail:`Nobody defends ${where}.${isFinite(soon)?` The next town falls in about ${Math.max(1,Math.round(soon))} days.`:''} ${t.held.size?`${t.held.size} town${t.held.size>1?'s are':' is'} already held by the enemy and can be taken from you for good when the war ends. `:''}About ${people.toLocaleString()} of your people are at stake. You will be asked again in three months.`});
  g.decisions.push({id:g.nextDecision++,kind:'theatre',shore:k,cat:'War',prov:g.player.prov, /* the ruler decides this, not a governor */day:sim.day,deadline:sim.day+MONTH,status:'open',
   text:`${near?`The enemy stands at the border of ${where}, and you have no army there`:`The enemy is in ${where}, and you have no army on that shore`}: ${t.enemy.toLocaleString()} enemy soldiers face nobody.${from===undefined?' None of your towns there can raise soldiers now.':''}`,options});}}

export function resolveTheatre(s    ,d    ,key       ){if(!key.startsWith('raise:'))return 'The towns there are left to hold out on their own.';
 const [,p,n]=key.split(':');try{raiseArmy(s,Number(p),Number(n));return `${Number(n).toLocaleString()} soldiers were raised in ${s.world.provinces[Number(p)].name}. Your general has them.`;}catch(e    ){return e.message;}}

