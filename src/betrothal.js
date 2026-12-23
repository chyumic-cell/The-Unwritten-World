// Betrothals are real: two named people, promised to each other, who are wed when both have come of age.
// Nothing is invented: both must be alive, unmarried, unrelated by blood, and of the right age.
import {age,addEvent} from './sim.js';
import {blood} from './kin.js';
                                                                                 
export const WED_AGE=18;
export const betrothals=(g    )=>(g.betrothals??=[])               ;
export const betrothalOf=(g    ,id       )=>betrothals(g).find(x=>x.a===id||x.b===id)||null;
const free=(sim    ,g    ,q    )=>q&&q.d===null&&!q.x&&q.sp<0&&!betrothalOf(g,q.id);
// Promise the ruler's youngest unmarried child (or, failing that, any unmarried kin at court) to someone of another realm's court.
export function betroth(s    ,from       ,other       ,sovereignOf                   ,realmOf                     ,capitalOf                   )       {
 const sim=s.sim,g=sim.game,w=s.world,l=sim.leaders[w.provinces[from].id];if(!l)return '';const ruler=sim.people[l.id-1];if(!ruler)return '';
 const mine=ruler.ch.map((id       )=>sim.people[id-1]).filter((q    )=>free(sim,g,q)).sort((x    ,y    )=>age(sim,x)-age(sim,y));const a=mine[0];if(!a)return 'There was no unmarried child of yours to promise, so only goodwill was exchanged.';
 const places=[capitalOf(other),...realmOf(other)],cand=sim.people.filter((q    )=>free(sim,g,q)&&q.s!==a.s&&places.includes(q.p)&&Math.abs(age(sim,q)-age(sim,a))<=10&&!blood(sim,a,q)).sort((x    ,y    )=>Math.abs(age(sim,x)-age(sim,a))-Math.abs(age(sim,y)-age(sim,a))||x.id-y.id);
 const b=cand[0];if(!b)return 'Their court had no suitable match of the right age, so only goodwill was exchanged.';
 betrothals(g).push({a:a.id,b:b.id,day:sim.day,houseA:w.provinces[from].name,houseB:w.provinces[b.p].name});
 addEvent(sim,sim.day,'betrothal',from,[a.id,b.id],`${a.n} ${a.f}, child of ${ruler.n} ${ruler.f}, was betrothed to ${b.n} ${b.f} of ${w.provinces[b.p].name}. They will wed when both are ${WED_AGE}.`);
 return `${a.n} ${a.f} was betrothed to ${b.n} ${b.f}`;}
export function betrothalsMonth(s    ){const sim=s.sim,g=sim.game,L=betrothals(g);if(!L.length)return;
 g.betrothals=L.filter((t          )=>{const a=sim.people[t.a-1],b=sim.people[t.b-1];if(!a||!b)return false;
  if(a.d!==null||b.d!==null){addEvent(sim,sim.day,'betrothal',a.p,[a.id,b.id],`The betrothal of ${a.n} ${a.f} and ${b.n} ${b.f} ended with a death.`);return false;}
  if(a.sp>=0||b.sp>=0)return false;
  if(age(sim,a)>=WED_AGE&&age(sim,b)>=WED_AGE){a.sp=b.id;b.sp=a.id;b.p=a.p;addEvent(sim,sim.day,'marriage',a.p,[a.id,b.id],`${a.n} ${a.f} and ${b.n} ${b.f} were wed, as promised when they were betrothed.`);return false;}
  return true;});}
