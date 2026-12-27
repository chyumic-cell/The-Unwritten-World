import {PLANETS} from '../src/maps.ts';
import {generate,components} from '../src/world.ts';
for(const pattern of PLANETS.map(p=>p.id))for(const count of [100,500]){
 const w=generate({seed:'pat-'+pattern,pattern,count});const g=components(w.height).groups.map(x=>x.length).sort((a,b)=>b-a);
 const small=g.filter(n=>n<=1500&&n>=15).length;
 console.log(pattern.padEnd(18),count,'landmasses',g.length,'largest',g[0],'islands(<=400 cells)',small,'valid',w.provinces.length===count);}
