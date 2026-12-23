// Forced resettlement: the ruler moves people from one district of the realm to another to change who lives there.
// They carry their culture, language and ethnicity (see mixIn), and they stay where they were put, whoever later rules the place.
// It costs coin (carts, grain on the road, new houses) and unsettles both places. No limit on how many or how often.
import {mixIn} from './offices.js';
import {realm,playerRoot,capitalOf} from './game.js';
import {addEvent} from './sim.js';
import {updateBuildings} from './cities.js';import {citShare} from './citizens.js';
export const RESETTLE_SHARES=[.02,.05,.1,.25,.5,.75,1];
export function resettleCost(n       ){return Math.round(n*.4);}
export function resettleSources(s    ,to       ){const w=s.world,g=s.sim.game,rt=playerRoot(w,g),R=realm(w,rt),last=g.resettled||{};
 return R.filter((i       )=>i!==to&&w.provinces[i].population>=1).map((i       )=>({i,pop:w.provinces[i].population})).sort((a    ,b    )=>b.pop-a.pop);}
export function resettle(s    ,from       ,to       ,share       ){const w=s.world,g=s.sim.game,sim=s.sim,rt=playerRoot(w,g),R=realm(w,rt),P=w.provinces;
 if(!R.includes(from)||!R.includes(to))throw Error('Both places must be in your realm.');if(from===to)throw Error('Choose two different places.');
 const last=(g.resettled??={});
 const n=Math.floor(P[from].population*Math.min(1,Math.max(0,share)));if(n<1)throw Error(`${P[from].name} has too few people to spare.`);
 const cap=capitalOf(w,g,rt),cost=resettleCost(n);if((g.treasury[cap]||0)<cost)throw Error(`Moving ${n.toLocaleString()} people costs ${cost.toLocaleString()} coin; the capital holds ${Math.floor(g.treasury[cap]||0).toLocaleString()}.`);
 g.treasury[cap]-=cost;mixIn(w,g,from,to,n);P[from].population-=n;P[to].population+=n;sim.ledger.moveOut[from]+=n;sim.ledger.moveIn[to]+=n;last[from]=sim.day;
 g.stab[from]=Math.max(0,g.stab[from]-4);g.stab[to]=Math.max(0,g.stab[to]-2);updateBuildings(s);/* the newcomers' houses go up at once, not at the month's end */
 addEvent(sim,sim.day,'migration',to,[],`By order of the court, ${n.toLocaleString()} people of ${P[from].name} were resettled in ${P[to].name}.`);
 const cs=(i       )=>Math.round(citShare(w,g,i)*100);return `${n.toLocaleString()} people of ${P[from].name} were moved to ${P[to].name} (${cost.toLocaleString()} coin). They bring their ways with them, and keep their standing: ${P[to].name} is now ${cs(to)}% citizens, ${100-cs(to)}% subjects. ${P[from].name} −4 stability, ${P[to].name} −2, and newcomers unlike the locals stir unrest there for a while.`;}
