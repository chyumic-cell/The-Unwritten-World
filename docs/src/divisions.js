// How a large realm divides itself. Districts (the permanent provinces of the map) are gathered into regions, regions
// into provinces, provinces into states, and so on up to the country: at most ten levels, districts and country included.
// Divisions are compact and follow the land; an island joins the nearest part.
import {gap} from './core.js';
                                                                             
export const LEVEL_NAMES=['District','Region','Province','State','Territory','Dominion','Viceroyalty','Federation','Commonwealth'];
export const MAX_DIVISIONS=8;
// Every extra level needs about twice the districts, or it would have nobody under it.
export const mostLevels=(n       )=>n<4?0:Math.min(MAX_DIVISIONS,Math.max(1,Math.ceil(Math.log2(n)-1e-9)-1));
export const levelsFor=(n       )=>n<7?0:Math.max(n<20?1:n<50?2:3,Math.ceil(Math.log(n)/Math.log(5.5)-1e-9)-1);
const near=new WeakMap                ();
function neighbours(w    ){let a=near.get(w.edges);if(!a){a=w.provinces.map(()=>[])              ;for(const e of w.edges){a[e.a].push(e.b);a[e.b].push(e.a);}near.set(w.edges,a);}return a;}
// Cuts a set of districts into k compact parts of about equal size. The smallest part always takes the next neighbour.
export function cut(w    ,set         ,k       )           {const P=w.provinces,adj=neighbours(w),inside=new Set(set),d2=(a       ,b       )=>(P[a].x-P[b].x)**2+(P[a].y-P[b].y)**2;
 const cx=set.reduce((t,i)=>t+P[i].x,0)/set.length,cy=set.reduce((t,i)=>t+P[i].y,0)/set.length;let seeds=[set.reduce((a,b)=>(P[b].x-cx)**2+(P[b].y-cy)**2>(P[a].x-cx)**2+(P[a].y-cy)**2?b:a)];
 while(seeds.length<k)seeds.push(set.filter(i=>!seeds.includes(i)).reduce((a,b)=>Math.min(...seeds.map(s=>d2(s,b)))>Math.min(...seeds.map(s=>d2(s,a)))?b:a));
 let parts           =[];for(let round=0;round<4;round++){const own=new Map               ();parts=seeds.map((s,k)=>{own.set(s,k);return [s];});const stuck=new Set        ();
  while(own.size<set.length){let q=-1;for(let j=0;j<k;j++)if(!stuck.has(j)&&(q<0||parts[j].length<parts[q].length))q=j;
   if(q<0){let bi=-1,bq=0,bd=Infinity;for(const i of set)if(!own.has(i))for(let j=0;j<k;j++)for(const m of parts[j]){const d=d2(i,m);if(d<bd){bd=d;bi=i;bq=j;}}own.set(bi,bq);parts[bq].push(bi);stuck.clear();continue;}
   let best=-1,bd=Infinity;for(const m of parts[q])for(const i of adj[m])if(inside.has(i)&&!own.has(i)){const d=d2(i,seeds[q]);if(d<bd){bd=d;best=i;}}if(best<0){stuck.add(q);continue;}own.set(best,q);parts[q].push(best);}
  const next=parts.map(p=>{const x=p.reduce((t,i)=>t+P[i].x,0)/p.length,y=p.reduce((t,i)=>t+P[i].y,0)/p.length;return p.reduce((a,b)=>(P[b].x-x)**2+(P[b].y-y)**2<(P[a].x-x)**2+(P[a].y-y)**2?b:a);});
  if(next.every((s,j)=>s===seeds[j]))break;seeds=next;}
 return parts;}
// With many levels every cut counts, and a lone island must not use one up: the mainland is cut first and each island
// then joins the part nearest to it.
function cutWhole(w    ,set         ,k       ){const adj=neighbours(w),left=new Set(set),lands           =[];while(left.size){const q=[left.values().next().value          ];left.delete(q[0]);for(let n=0;n<q.length;n++)for(const j of adj[q[n]])if(left.delete(j))q.push(j);lands.push(q);}
 lands.sort((a,b)=>b.length-a.length);if(lands.length<2||lands[0].length<Math.max(k*2,set.length*.6))return cut(w,set,k);const P=w.provinces,parts=cut(w,lands[0].sort((a,b)=>a-b),k);for(const l of lands.slice(1)){let best=0,bd=Infinity;parts.forEach((p,n)=>{for(const a of p)for(const b of l){const d=gap(P[a].x,P[a].y,P[b].x,P[b].y)**2;if(d<bd){bd=d;best=n;}}});parts[best]=[...parts[best],...l];}return parts;}
export function planFor(w    ,set         ,levels=levelsFor(set.length),deep=levels>levelsFor(set.length))                {if(levels<=0||set.length<(deep?3:4))return set.slice();const k=Math.max(2,Math.min(6,Math.round(set.length**(1/(levels+1)))));
 return (deep?cutWhole(w,set,k):cut(w,set,k)).map(part=>{if(part.length<2)return part[0];const seat=part.reduce((a,b)=>w.provinces[b].population>w.provinces[a].population?b:a);return {kind:levels,name:`${w.provinces[seat].name} ${LEVEL_NAMES[Math.min(MAX_DIVISIONS,levels)]}`,seat,items:planFor(w,part,levels-1,deep)};});}
