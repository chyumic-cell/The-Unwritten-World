// Towns follow power and trade. The seat of a large realm, the seat of a governor and a busy port draw people in from
// the country around; a forgotten border town slowly empties. Nothing jumps: a town takes about fifteen years to go half
// the way to the size its place in the world supports.
import {clamp,gap} from './core.js';
import {adjacency} from './sim.js';
import {seaLanes} from './sea.js';
import {realm,sovereign,capitalOf} from './game.js';
import {governors,mixIn} from './offices.js';
import {roomFor} from './cities.js';
import {dealsOf} from './trade.js';
export const centreOf=(p    )=>p.pull??1;
// What a town's place in the world supports, against 1 for an ordinary district, with the reasons.
export function centrality(s    ){const w=s.world,g=s.sim.game,adj=adjacency(w),n=w.provinces.length,mean=adj.reduce((t,l)=>t+l.length,0)/n||1,port=new Array(n).fill(0),out                              =[];for(const l of seaLanes(w)){port[l.a]++;port[l.b]++;}
 const seats=new Map               (),deals=new Map               ();for(const rt of new Set        (w.provinces.map((_    ,i       )=>sovereign(w,i)))){deals.set(rt,dealsOf(g,rt).length);for(const v of governors(w,g,rt))seats.set(v.seat,v.provs.length);}
 for(let i=0;i<n;i++){const p=w.provinces[i],rt=sovereign(w,i),size=realm(w,rt).length,cap=capitalOf(w,g,rt),c=w.provinces[cap],why         =[];let v=.95;const add=(d       ,t       )=>{v+=d;if(Math.abs(d)>=.05)why.push(t);};
  if(i===cap){if(size>1)add(Math.min(2.2,.22*Math.sqrt(size-1)),`seat of a realm of ${size}`);}else{if(seats.has(i))add(Math.min(.6,.13*Math.sqrt(seats.get(i) )),'seat of a governor');const far=gap(p.x,p.y,c.x,c.y);add(clamp(.12-far/160*.25,-.22,.12),far<77?'close to the capital':'far from the capital');}
  add(clamp((adj[i].length/mean-1)*.3,-.15,.2),adj[i].length>mean?'many roads meet here':'few roads lead here');if(port[i])add(Math.min(.24,port[i]*.08),'port');
  const d=deals.get(rt)||0;if(d&&(i===cap||port[i]))add(Math.min(.3,d*.07),'trade treaties');{const tr=g.tradeSum?.[i]||0;if(tr>0)add(Math.min(.6,tr*.06),'trade with nearby towns: imported food and work feed more people');}if(g.stab[i]<35)add(-.15,'unrest');if(g.war?.occ?.[i]!==undefined)add(-.3,'occupied by an enemy');
  out.push({value:clamp(v,.55,3.4),why});}
 return out;}
export function townsMonth(s    ){const c=centrality(s);s.world.provinces.forEach((p    ,i       )=>{const now=centreOf(p);p.pull=now+(c[i].value-now)*.004;});spillMonth(s);}
// A town with no plot left builds skyscrapers and sends people over its border at once, one for each it houses in a tower. They become residents of the neighbouring district, with
// their own ways, and settle first beside the city they left. Few cross into another realm.
export function spillMonth(s    ){const w=s.world,g=s.sim.game,P=w.provinces,L=s.sim.ledger,adj=adjacency(w),full=P.map((p    )=>roomFor(w,p));for(let i=0;i<P.length;i++){const p=P[i],gone=adj[i].reduce((t       ,j       )=>t+(P[j].suburbs?.[i]||0),0),over=p.population-full[i]-gone;if(over<=0)continue;const mine=sovereign(w,i),to=adj[i].map((j       )=>[j,Math.max(0,full[j]-P[j].population)*(sovereign(w,j)===mine?1:.12)]),sum=to.reduce((t       ,x         )=>t+x[1],0);if(sum<=0)continue;const move=Math.min(over*.03,sum*.02);
  for(const [j,v] of to){const n=Math.floor(move*v/sum);if(n<1)continue;mixIn(w,g,i,j,n);p.population-=n;P[j].population+=n;L.moveOut[i]+=n;L.moveIn[j]+=n;P[j].suburbs={...(P[j].suburbs||{}),[i]:(P[j].suburbs?.[i]||0)+n};}}}
