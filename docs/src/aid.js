// Helping a court at war without (or before) joining it: war funds, grain, volunteers, or joining the war on its side.
// The helped court thinks better of you; every court it is fighting thinks worse. Volunteers fight under its banner and the
// survivors come home when it is at peace (or after three years), adding to your capital's people.
import {openOf} from './desk.js';
import {realm,playerRoot,capitalOf,notify,realmName} from './game.js';
import {ensureWar,atWar,declareWar,cameHome} from './war.js';
import {opinion,addOpinion} from './events.js';
import {yearlyIncome} from './trade.js';
import {met} from './sight.js';
import {clamp} from './core.js';
import {YEAR} from './sim.js';
const nm=(s    ,rt       )=>realmName(s.world,s.sim.game,rt);
export const foesOf=(g    ,rt       )=>[...new Set        (openOf(ensureWar(g).wars).filter((x    )=>x.open&&(x.a===rt||x.b===rt)).map((x    )=>x.a===rt?x.b:x.a))];
const coinOf=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.treasury[i]||0),0);
const grainOf=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.food[i]||0),0);
function take(s    ,rt       ,key                  ,n       ){const w=s.world,g=s.sim.game;let due=n;for(const i of [capitalOf(w,g,rt),...realm(w,rt)]){const t=Math.min(due,Math.max(0,g[key][i]||0));g[key][i]-=t;due-=t;if(due<=0)break;}}
const GAP=60;/* days between two shipments of funds or grain to the same court */
// Whether you can help this court, and if not, why.
export function aidView(s    ,f       ){const w=s.world,g=s.sim.game,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 if(!pr)return {ok:false,why:'No campaign.',foes:[]            };if(f===pr)return {ok:false,why:'That is your own realm.',foes:[]};
 if(!realm(w,f).length)return {ok:false,why:'That court is gone.',foes:[]};if(!met(s,f))return {ok:false,why:'You have not met that court.',foes:[]};
 if(atWar(g,pr,f))return {ok:false,why:'You are at war with them.',foes:[]};
 const foes=foesOf(g,f).filter(o=>o!==pr);if(!foes.length)return {ok:false,why:'They are not at war.',foes};
 const wait=Math.max(0,(g.aidAt?.[f]??-1e9)+GAP-s.sim.day);
 return {ok:true,why:'',foes,wait,coin:coinOf(s,pr),grain:grainOf(s,pr),income:yearlyIncome(s,f)};}
const angerFoes=(s    ,f       ,pr       ,n       )=>{for(const o of foesOf(s.sim.game,f))if(o!==pr)addOpinion(s.sim.game,o,pr,-n);};
// War funds: the gain is measured against the size of their treasury, so a small court is easier to win over.
export const fundsGain=(s    ,f       ,n       )=>Math.round(clamp(n/Math.max(150,yearlyIncome(s,f))*30,2,25));
export function sendFunds(s    ,f       ,n       ){const v    =aidView(s,f);if(!v.ok)throw Error(v.why);if(v.wait>0)throw Error(`You sent them help recently. Next shipment in ${v.wait} days.`);
 const w=s.world,g=s.sim.game,pr=playerRoot(w,g) ;n=Math.floor(n);if(!(n>=10))throw Error('Send at least 10 coin.');if(n>v.coin)throw Error(`You have only ${Math.floor(v.coin)} coin.`);
 take(s,pr,'treasury',n);g.treasury[capitalOf(w,g,f)]+=n;const gain=fundsGain(s,f,n);addOpinion(g,f,pr,gain);angerFoes(s,f,pr,4);(g.aidAt??={})[f]=s.sim.day;
 return `${n} coin went to ${nm(s,f)} for its war. They think better of you (+${gain}); ${v.foes.map((o       )=>nm(s,o)).join(', ')} think worse (−4).`;}
export const grainGain=(s    ,f       ,n       )=>{const need=realm(s.world,f).reduce((t       ,i       )=>t+s.world.provinces[i].population,0)/12;return Math.round(clamp(n/Math.max(50,need)*12,2,20));};
export function sendGrain(s    ,f       ,n       ){const v    =aidView(s,f);if(!v.ok)throw Error(v.why);if(v.wait>0)throw Error(`You sent them help recently. Next shipment in ${v.wait} days.`);
 const w=s.world,g=s.sim.game,pr=playerRoot(w,g) ;n=Math.floor(n);if(!(n>=10))throw Error('Send at least 10 grain.');if(n>v.grain)throw Error(`You hold only ${Math.floor(v.grain)} grain.`);
 take(s,pr,'food',n);g.food[capitalOf(w,g,f)]+=n;const gain=grainGain(s,f,n);addOpinion(g,f,pr,gain);angerFoes(s,f,pr,3);(g.aidAt??={})[f]=s.sim.day;
 return `${n} grain went to ${nm(s,f)}. They think better of you (+${gain}); their enemies think worse (−3).`;}
// Volunteers: soldiers split from one of your armies (it must be at rest, not at sea) to fight under the ally's banner.
export function volunteersFrom(s    ){const w=s.world,g=s.sim.game,pr=playerRoot(w,g) ;return ensureWar(g).armies.filter((a    )=>a.owner===pr&&!a.path.length&&a.str>=40&&a.kind==='army');}
export function sendVolunteers(s    ,f       ,armyId       ,n       ){const v    =aidView(s,f);if(!v.ok)throw Error(v.why);const w=s.world,g=s.sim.game,W=ensureWar(g),pr=playerRoot(w,g) ;
 const a=W.armies.find((x    )=>x.id===armyId);if(!a||a.owner!==pr)throw Error('That is not your army.');if(a.path.length)throw Error('That army is on the move.');n=Math.floor(n);
 if(n<20)throw Error('Send at least 20 soldiers.');if(a.str-n<20&&n!==a.str)throw Error('Leave at least 20 soldiers behind, or send them all.');if(n>a.str)throw Error(`That army has ${Math.floor(a.str)} soldiers.`);
 const cap=capitalOf(w,g,f),b={...a,id:W.nextArmy++,owner:f,home:cap,at:cap,str:n,path:[],left:0,siege:0,name:`${nm(s,pr)} Volunteers`,fought:0,ordered:undefined,training:false};
 a.str-=n;if(a.str<1)W.armies.splice(W.armies.indexOf(a),1);W.armies.push(b);(g.volunteers??=[]).push({army:b.id,from:pr,to:f,size:n,day:s.sim.day});
 const gain=Math.round(clamp(n/40,5,30));addOpinion(g,f,pr,gain);angerFoes(s,f,pr,10);
 return `${n} volunteers set out to fight for ${nm(s,f)}. They think better of you (+${gain}); their enemies think much worse (−10). The survivors come home when ${nm(s,f)} is at peace.`;}
export function joinIsDefence(s    ,f       ,foe       ){const g=s.sim.game,war=openOf(ensureWar(g).wars).find((x    )=>x.open&&(x.a===f&&x.b===foe||x.a===foe&&x.b===f)),land=new Set(realm(s.world,f));return war?.b===f||ensureWar(g).armies.some((a    )=>a.owner===foe&&land.has(a.at));}
// Joining the war on their side, against one of their enemies.
export function joinTheirWar(s    ,f       ,foe       ){const v    =aidView(s,f);if(!v.ok)throw Error(v.why);if(!v.foes.includes(foe))throw Error('They are not at war with that court.');const g=s.sim.game,pr=playerRoot(s.world,g) ;
 const war=openOf(ensureWar(g).wars).find((x    )=>x.open&&(x.a===f&&x.b===foe||x.a===foe&&x.b===f)),land=new Set(realm(s.world,f)),invaded=ensureWar(g).armies.some((a    )=>a.owner===foe&&land.has(a.at)),defending=war?.b===f||invaded;
 declareWar(s,pr,foe,'defend',defending);addOpinion(g,f,pr,25);
 return `You declared war on ${nm(s,foe)} to stand with ${nm(s,f)}. ${nm(s,f)} will not forget it (+25).${defending?' Other courts see it as the defence of an ally: no stain on your name.':' They started that war and are not invaded, so other courts see you as joining an attack.'}`;}
// Monthly: volunteers of a court now at peace (or after three years) come home, the survivors joining your capital's people.
export function aidMonth(s    ){const g=s.sim.game;if(!g.volunteers?.length)return;const w=s.world,W=ensureWar(g),keep      =[];
 for(const x of g.volunteers){const a=W.armies.find((y    )=>y.id===x.army&&y.owner===x.to),alive=realm(w,x.from).length;
  if(a&&alive&&realm(w,x.to).length&&foesOf(g,x.to).length&&s.sim.day-x.day<YEAR*3){keep.push(x);continue;}
  if(a){W.armies.splice(W.armies.indexOf(a),1);}
  if(alive){const home=capitalOf(w,g,x.from),back=Math.floor(a?a.str:0);w.provinces[home].population+=back;cameHome(g,home,back);s.sim.ledger.moveIn[home]+=back;
   if(g.player&&!g.player.over&&x.from===playerRoot(w,g))notify(g,s.sim,'war',home,back?`${back} of the ${x.size} volunteers who fought for ${realm(w,x.to).length?nm(s,x.to):'a fallen court'} came home.`:`None of the ${x.size} volunteers who fought for ${realm(w,x.to).length?nm(s,x.to):'a fallen court'} came home.`);}}
 g.volunteers=keep;}
