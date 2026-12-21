import {generate} from '../src/world.ts';
const names=['grass','forest','desert','highland','ice','tundra','taiga','steppe','badlands','jungle','savanna','marsh'];
for(const [seed,pattern] of [['a1','Mixed continents'],['b2','Supercontinent'],['c3','Archipelago'],['d4','Two continents'],['e5','Many continents']]){const w=generate({seed,count:100,pattern});const c=new Array(12).fill(0);let land=0;for(let i=0;i<w.height.length;i++)if(w.height[i]>0){c[w.biome[i]]++;land++;}
 console.log(pattern.padEnd(18),names.map((n,k)=>n+':'+Math.round(c[k]/land*100)).join(' '));}
