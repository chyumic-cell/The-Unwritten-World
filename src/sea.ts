// Sea lanes. The world is several landmasses; without a way across the water no realm could ever rule them all.
// Lanes are worked out once from the finished geography, never stored, and never change the land borders: people,
// languages and sickness still spread only over land. Merchants and armies may use them. Crossing is slow and hard.
import {adjacency} from './sim.ts';
export type Lane={a:number;b:number;d:number};
const memos=new WeakMap<any,any>();const memo=(w:any,k:string,f:()=>any)=>{let m=memos.get(w.edges);if(!m)memos.set(w.edges,m={});return m[k]??=f();};
export function seaLanes(w:any):Lane[]{return memo(w,'_lanes',()=>{const P=w.provinces,adj=adjacency(w),comp=new Array(P.length).fill(-1);let n=0;
 for(let i=0;i<P.length;i++){if(comp[i]>=0)continue;const q=[i];comp[i]=n;for(const u of q)for(const v of adj[u])if(comp[v]<0){comp[v]=n;q.push(v);}n++;}
 const all:Lane[]=[];for(let a=0;a<P.length;a++)for(let b=a+1;b<P.length;b++)if(comp[a]!==comp[b]&&P[a].harbor!==false&&P[b].harbor!==false)all.push({a,b,d:Math.hypot(P[a].x-P[b].x,P[a].y-P[b].y)});
 all.sort((x,y)=>x.d-y.d||x.a-y.a||x.b-y.b);const top=Array.from({length:n},(_,i)=>i),find=(i:number):number=>top[i]===i?i:(top[i]=find(top[i])),out:Lane[]=[],ends=new Map<number,number>();
 const use=(l:Lane)=>{out.push(l);ends.set(l.a,(ends.get(l.a)||0)+1);ends.set(l.b,(ends.get(l.b)||0)+1);};
 for(const l of all){const x=find(comp[l.a]),y=find(comp[l.b]);if(x!==y){top[x]=y;use(l);}} // the shortest lanes that join every shore
 const pairs=new Map<string,number>(),reach=1.6*Math.max(12,out.reduce((t,l)=>t+l.d,0)/Math.max(1,out.length));
 for(const l of all){if(l.d>reach)break;const k=[comp[l.a],comp[l.b]].sort().join();if((pairs.get(k)||0)>=3||ends.get(l.a)||ends.get(l.b))continue;pairs.set(k,(pairs.get(k)||0)+1);use(l);} // and a few more short crossings
 return out;});}
export function routes(w:any):number[][]{return memo(w,'_routes',()=>{const r=adjacency(w).map(l=>[...l]);for(const l of seaLanes(w)){r[l.a].push(l.b);r[l.b].push(l.a);}return r;});}
export const isSea=(w:any,a:number,b:number)=>!adjacency(w)[a].includes(b);
// Which landmass each province stands on.
export function landOf(w:any):number[]{return memo(w,'_land',()=>{const adj=adjacency(w),c=new Array(adj.length).fill(-1);let n=0;for(let i=0;i<c.length;i++){if(c[i]>=0)continue;const q=[i];c[i]=n;for(const u of q)for(const v of adj[u])if(c[v]<0){c[v]=n;q.push(v);}n++;}return c;});}
