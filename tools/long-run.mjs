import {generate} from '../src/world.ts';
import {initSim,advance,validateSim,simSummary,YEAR} from '../src/sim.ts';
const w=generate({seed:'long',count:100}),sim=initSim(w),start=w.provinces.reduce((s,p)=>s+p.population,0);
for(const y of [10,50,100,200,400]){const t=performance.now();advance(w,sim,(y-Math.floor(sim.day/YEAR))*YEAR);const s=simSummary(w,sim);console.log(y,'pop',s.population,'x',(s.population/start).toFixed(2),'named',s.namedLiving,'mig',s.migrations,'errors',validateSim(w,sim).length,Math.round(performance.now()-t)+'ms',JSON.stringify(s.events));}
