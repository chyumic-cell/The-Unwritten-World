// Betrothals are real: two named people, promised to each other, who are wed when both have come of age.
// Nothing is invented: both must be alive, unmarried, unrelated by blood, and of the right age.
import {age,addEvent} from './sim.ts';
import {blood} from './kin.ts';import {wedPair} from './weddings.ts';
export type Betrothal={a:number;b:number;day:number;houseA:string;houseB:string;hold?:boolean};
export const WED_AGE=18;
export const betrothals=(g:any)=>(g.betrothals??=[]) as Betrothal[];
export const betrothalOf=(g:any,id:number)=>betrothals(g).find(x=>x.a===id||x.b===id)||null;
const free=(sim:any,g:any,q:any)=>q&&q.d===null&&!q.x&&q.sp<0&&!betrothalOf(g,q.id);
// Promise the ruler's youngest unmarried child (or, failing that, any unmarried kin at court) to someone of another realm's court.
export function betroth(s:any,from:number,other:string,sovereignOf:(i:number)=>string,realmOf:(r:string)=>number[],capitalOf:(r:string)=>number):string{
 const sim=s.sim,g=sim.game,w=s.world,l=sim.leaders[w.provinces[from].id];if(!l)return '';const ruler=sim.people[l.id-1];if(!ruler)return '';
 const mine=ruler.ch.map((id:number)=>sim.people[id-1]).filter((q:any)=>free(sim,g,q)).sort((x:any,y:any)=>age(sim,x)-age(sim,y));const a=mine[0];if(!a)return 'There was no unmarried child of yours to promise, so only goodwill was exchanged.';
 const places=[capitalOf(other),...realmOf(other)],cand=sim.people.filter((q:any)=>free(sim,g,q)&&q.s!==a.s&&places.includes(q.p)&&Math.abs(age(sim,q)-age(sim,a))<=10&&!blood(sim,a,q)).sort((x:any,y:any)=>Math.abs(age(sim,x)-age(sim,a))-Math.abs(age(sim,y)-age(sim,a))||x.id-y.id);
 const b=cand[0];if(!b)return 'Their government had no suitable match of the right age, so only goodwill was exchanged.';
 betrothals(g).push({a:a.id,b:b.id,day:sim.day,houseA:w.provinces[from].name,houseB:w.provinces[b.p].name});
 addEvent(sim,sim.day,'betrothal',from,[a.id,b.id],`${a.n} ${a.f}, child of ${ruler.n} ${ruler.f}, was betrothed to ${b.n} ${b.f} of ${w.provinces[b.p].name}. They will wed when both are ${WED_AGE}.`);
 return `${a.n} ${a.f} was betrothed to ${b.n} ${b.f}`;}
export function betrothalsMonth(s:any){const sim=s.sim,g=sim.game,L=betrothals(g).slice();if(!L.length)return;const drop=(t:Betrothal)=>{g.betrothals=betrothals(g).filter(x=>x!==t);},full=(q:any)=>`${q.n} ${q.f}`;
 for(const t of L){const a=sim.people[t.a-1],b=sim.people[t.b-1];if(!a||!b){drop(t);continue;}const end=(why:string)=>{drop(t);addEvent(sim,sim.day,'betrothal',a.p,[a.id,b.id],`The betrothal of ${full(a)} and ${full(b)} ended ${why}.`);};
  if(a.d!==null||b.d!==null){end('with a death');continue;}if(a.x||b.x){end('when one of them was banished');continue;}
  if(a.sp===b.id){drop(t);continue;}if(a.sp>=0||b.sp>=0){end(`when ${full(a.sp>=0?a:b)} married another`);continue;}
  if(t.hold&&sim.day-t.day<1800)continue;/* a storyline sets the day */
  if(age(sim,a)>=WED_AGE&&age(sim,b)>=WED_AGE)wedPair(s,[a.id,b.id],'They were promised to each other when they were betrothed.');}}
