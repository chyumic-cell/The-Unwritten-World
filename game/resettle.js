// Forced resettlement: the ruler moves people from one district of the realm to another to change who lives there.
// They carry their culture, language and ethnicity (see mixIn), and they stay where they were put, whoever later rules the place.
// It costs coin (carts, grain on the road, new houses) and unsettles both places. No limit on how many or how often.
import {mixIn,isDecree} from './offices.js';import {qolOf} from './growth.js';
import {realm,playerRoot,capitalOf} from './game.js';
import {addEvent} from './sim.js';
import {hurtPeople} from './guardians.js';import {updateBuildings} from './cities.js';import {citShare} from './citizens.js';
export const RESETTLE_SHARES=[.02,.05,.1,.25,.5,.75,1];
export function resettleCost(n       ){return Math.round(n*.4);}
export function resettleSources(s    ,to       ){const w=s.world,g=s.sim.game,rt=playerRoot(w,g),R=realm(w,rt),last=g.resettled||{};
 return R.filter((i       )=>i!==to&&w.provinces[i].population>=1).map((i       )=>({i,pop:w.provinces[i].population})).sort((a    ,b    )=>b.pop-a.pop);}
// Two ways to move people. Encouraged: the crown pays for land, houses and the road, and only those who want to go,
// go; nobody is angered. Forced: cheap and certain, but citizens driven from their homes resent it deeply, unless the
// ruler governs by decree. Subjects can be moved with far less trouble.
export const ENCOURAGE_COST=2.5;
export function willingShare(s    ,from       ,to       ){const v=.3+(qolOf(s,to).score-qolOf(s,from).score)/40;return Number.isFinite(v)?Math.min(.9,Math.max(.1,v)):.3;}
export function forcedAnger(s    ,from       ,share       ){const w=s.world,g=s.sim.game,rt=playerRoot(w,g) ;const cit=citShare(w,g,from),dec=isDecree(g,rt);return {cit,dec,stab:Math.round(4+(dec?3:22)*cit*Math.min(1,share*3)),capital:dec?0:Math.round(6*cit*Math.min(1,share*3))};}
export function resettlePlan(s    ,from       ,to       ,share       ){const P=s.world.provinces,asked=Math.floor(P[from].population*share),will=willingShare(s,from,to),a=forcedAnger(s,from,share);
 return {asked,willing:Math.floor(asked*will),encourageCost:Math.round(Math.floor(asked*will)*ENCOURAGE_COST),forcedCost:resettleCost(asked),anger:a};}
export function resettle(s    ,from       ,to       ,share       ,mode                      ='forced'){if(mode==='encouraged')return encourage(s,from,to,share);const w=s.world,g=s.sim.game,sim=s.sim,rt=playerRoot(w,g),R=realm(w,rt),P=w.provinces;
 if(!R.includes(from)||!R.includes(to))throw Error('Both places must be in your country.');if(from===to)throw Error('Choose two different places.');
 const last=(g.resettled??={});
 const n=Math.floor(P[from].population*Math.min(1,Math.max(0,share)));if(!Number.isFinite(n))throw Error('Something went wrong counting the people; nobody was moved.');if(n<1)throw Error(`${P[from].name} has too few people to spare.`);
 const cap=capitalOf(w,g,rt),cost=resettleCost(n);if((g.treasury[cap]||0)<cost)throw Error(`Moving ${n.toLocaleString()} people costs ${cost.toLocaleString()} coin; the capital holds ${Math.floor(g.treasury[cap]||0).toLocaleString()}.`);
 const an=forcedAnger(s,from,share);if(Math.max(0,share)>=.05&&n>=20)hurtPeople(s,rt ,from,`You moved ${n.toLocaleString()} people out of ${P[from].name} by force.`,8);g.treasury[cap]-=cost;mixIn(w,g,from,to,n);P[from].population-=n;P[to].population+=n;sim.ledger.moveOut[from]+=n;sim.ledger.moveIn[to]+=n;last[from]=sim.day;
 g.stab[from]=Math.max(0,g.stab[from]-an.stab);g.stab[to]=Math.max(0,g.stab[to]-2);if(an.capital)g.stab[cap]=Math.max(0,g.stab[cap]-an.capital);updateBuildings(s);/* the newcomers' houses go up at once, not at the month's end */
 addEvent(sim,sim.day,'migration',to,[],`By order of the government, ${n.toLocaleString()} people of ${P[from].name} were resettled in ${P[to].name}.`);
 const cs=(i       )=>Math.round(citShare(w,g,i)*100);return `${n.toLocaleString()} people of ${P[from].name} were moved to ${P[to].name} (${cost.toLocaleString()} coin). They bring their ways with them, and keep their standing: ${P[to].name} is now ${cs(to)}% citizens, ${100-cs(to)}% subjects. ${P[from].name} −${an.stab} stability${an.capital?`, your capital −${an.capital} (citizens hear of citizens driven from their homes)`:''}, ${P[to].name} −2, and newcomers unlike the locals stir unrest there for a while.`;}
function encourage(s    ,from       ,to       ,share       ){const w=s.world,g=s.sim.game,sim=s.sim,rt=playerRoot(w,g) ,R=realm(w,rt),P=w.provinces;
 if(!R.includes(from)||!R.includes(to))throw Error('Both places must be in your country.');if(from===to)throw Error('Choose two different places.');
 const plan=resettlePlan(s,from,to,share),n=plan.willing;if(!Number.isFinite(n)||!Number.isFinite(plan.encourageCost))throw Error('Something went wrong working out who would go; nobody was moved.');if(n<1)throw Error(`Nobody in ${P[from].name} wants to go.`);
 const purse=R.reduce((t       ,i       )=>t+Math.max(0,g.treasury[i]),0);if(purse<plan.encourageCost)throw Error(`Land, houses and the road for ${n.toLocaleString()} willing settlers cost ${plan.encourageCost.toLocaleString()} coin; the country holds ${Math.floor(purse).toLocaleString()}.`);
 let due=plan.encourageCost;for(const i of [capitalOf(w,g,rt),...R.slice().sort((a       ,b       )=>g.treasury[b]-g.treasury[a])]){const x=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=x;due-=x;if(due<=0)break;}
 mixIn(w,g,from,to,n);P[from].population-=n;P[to].population+=n;sim.ledger.moveOut[from]+=n;sim.ledger.moveIn[to]+=n;updateBuildings(s);
 addEvent(sim,sim.day,'migration',to,[],`${n.toLocaleString()} settlers from ${P[from].name} took the government\'s offer of land in ${P[to].name}.`);
 const cs=(i       )=>Math.round(citShare(w,g,i)*100);return `${n.toLocaleString()} of the ${plan.asked.toLocaleString()} asked took the offer and moved from ${P[from].name} to ${P[to].name} (${plan.encourageCost.toLocaleString()} coin). Nobody was forced, so nobody is angry. ${P[to].name} is now ${cs(to)}% citizens.`;}
