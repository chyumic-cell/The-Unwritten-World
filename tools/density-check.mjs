import {generate} from '../src/world.ts';
import {validate} from '../src/politics.ts';
import {COUNTS} from '../src/core.ts';
for(const count of COUNTS){const t=performance.now(),w=generate({seed:'density',count}),ms=Math.round(performance.now()-t),areas=w.provinces.map(p=>p.footprint.length).sort((a,b)=>a-b),pick=q=>areas[Math.floor(q*(areas.length-1))];
 console.log(count,'provinces',w.provinces.length,ms+'ms','cells min/median/max',pick(0),pick(.5),pick(1),'ratio',(pick(1)/Math.max(1,pick(0))).toFixed(0)+'x','p10/p90',pick(.1),pick(.9),'valid',validate(w),'empty',areas.filter(a=>a===0).length);}
