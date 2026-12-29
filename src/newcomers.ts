// People who fled a war and have not found their feet yet. Until they have homes and work they crowd the town: more crime,
// less calm, less left over from the taxes, and quarrels with those who were there before, worst where the two are least
// alike. Homes, poor relief, schools and time settle them; when their own land is at peace again, some go home.
import {clamp} from './core.ts';
export type Fled={at:number;from:number;n:number;open:number;since:number;camp:boolean;unlike:number;asked?:number};
/** n came, open is how many of them are not settled yet. */
export const fledAt=(g:any,i:number)=>((g.newcomers||[]) as Fled[]).filter(x=>x.at===i);
export const openShare=(s:any,i:number)=>{const L=s.sim.game.newcomers;if(!L?.length)return 0;let t=0;for(const x of L)if(x.at===i)t+=x.open;return t?Math.min(.5,t/Math.max(1,s.world.provinces[i].population)):0;};
const weigh=(s:any,i:number,f:(x:Fled)=>number)=>{const L=s.sim.game.newcomers;if(!L?.length)return 0;let t=0;for(const x of L)if(x.at===i)t+=x.open*f(x);return t/Math.max(1,s.world.provinces[i].population);};
export const fledCrime=(s:any,i:number)=>clamp(weigh(s,i,x=>x.camp?2.4:1.6),0,.35),fledCalm=(s:any,i:number)=>-clamp(weigh(s,i,x=>40+80*x.unlike),0,12),fledCost=(s:any,i:number)=>clamp(weigh(s,i,x=>x.camp?1.6:1),0,.2);
export function arrive(s:any,at:number,from:number,n:number,camp:boolean,unlike:number){if(n<1)return;const L=(s.sim.game.newcomers??=[]) as Fled[],x=L.find(q=>q.at===at&&q.from===from&&q.camp===camp);if(x){x.n+=n;x.open+=n;x.since=s.sim.day;}else L.push({at,from,n,open:n,since:s.sim.day,camp,unlike});}
/** How many of a hundred who are not settled find homes and work in a year, with the services the town has. */
export const settleRate=(camp:boolean,relief:number,housing:number,schools:number,calm:number)=>camp?.04:clamp(.09+.12*relief+.14*housing+.06*schools+(calm-50)/500,.04,.45);
