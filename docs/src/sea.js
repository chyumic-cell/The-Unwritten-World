// Sea lanes. The world is several landmasses; without a way across the water no realm could ever rule them all.
// Lanes are worked out once from the finished geography, never stored, and never change the land borders: people,
// languages and sickness still spread only over land. Merchants and armies may use them. Crossing is slow and hard.
import {adjacency} from './sim.js';import {gap,neighbors,W,wdx,wdy} from './core.js';
                                              
const memos=new WeakMap         ();const memo=(w    ,k       ,f        )=>{let m=memos.get(w.edges);if(!m)memos.set(w.edges,m={});return m[k]??=f();};
export function seaLanes(w    )       {return memo(w,'_lanes',()=>{const P=w.provinces,adj=adjacency(w),comp=new Array(P.length).fill(-1);let n=0;
 for(let i=0;i<P.length;i++){if(comp[i]>=0)continue;const q=[i];comp[i]=n;for(const u of q)for(const v of adj[u])if(comp[v]<0){comp[v]=n;q.push(v);}n++;}
 const all       =[];for(let a=0;a<P.length;a++)for(let b=a+1;b<P.length;b++)if(comp[a]!==comp[b]&&P[a].harbor!==false&&P[b].harbor!==false)all.push({a,b,d:gap(P[a].x,P[a].y,P[b].x,P[b].y)});
 all.sort((x,y)=>x.d-y.d||x.a-y.a||x.b-y.b);const top=Array.from({length:n},(_,i)=>i),find=(i       )       =>top[i]===i?i:(top[i]=find(top[i])),out       =[],ends=new Map               ();
 const use=(l     )=>{out.push(l);ends.set(l.a,(ends.get(l.a)||0)+1);ends.set(l.b,(ends.get(l.b)||0)+1);};
 for(const l of all){const x=find(comp[l.a]),y=find(comp[l.b]);if(x!==y){top[x]=y;use(l);}} // the shortest lanes that join every shore
 const pairs=new Map               (),reach=1.6*Math.max(12,out.reduce((t,l)=>t+l.d,0)/Math.max(1,out.length));
 for(const l of all){if(l.d>reach)break;const k=[comp[l.a],comp[l.b]].sort().join();if((pairs.get(k)||0)>=3||ends.get(l.a)||ends.get(l.b))continue;pairs.set(k,(pairs.get(k)||0)+1);use(l);} // and a few more short crossings
 return out;});}
export function routes(w    )           {return memo(w,'_routes',()=>{const r=adjacency(w).map(l=>[...l]);for(const l of seaLanes(w)){r[l.a].push(l.b);r[l.b].push(l.a);}return r;});}
// Shores. Every stretch of connected water is one sea; a province is on it if its land touches it. Any army on that sea's
// coast can take ship to any other harbour on the same sea, whoever holds the land between: closed borders bar marching, never sailing.
export function seas(w    )                                            {return memo(w,'_seas',()=>{const h=w.height,z=w.zones,n=h.length,body=new Int32Array(n).fill(-1),on           =[];let k=0;
 for(let i=0;i<n;i++){if(h[i]>0||body[i]>=0)continue;const q=[i];body[i]=k;for(let t=0;t<q.length;t++)for(const j of neighbors(q[t]))if(h[j]<=0&&body[j]<0){body[j]=k;q.push(j);}k++;}
 const of           =w.provinces.map(()=>[]);for(let i=0;i<n;i++){const p=z[i];if(p<0)continue;for(const j of neighbors(i)){const b=body[j];if(b>=0&&!of[p].includes(b))of[p].push(b);}}
 for(let b=0;b<k;b++)on.push([]);of.forEach((l,p)=>l.forEach(b=>on[b].push(p)));
 const to=of.map((l,p)=>[...new Set(l.flatMap(b=>on[b]))].filter(q=>q!==p)); // every harbour reachable by ship, worked out once
 return {of,on,to};});}
export const isSea=(w    ,a       ,b       )=>!adjacency(w)[a].includes(b);
// Which landmass each province stands on.
export function landOf(w    )         {return memo(w,'_land',()=>{const adj=adjacency(w),c=new Array(adj.length).fill(-1);let n=0;for(let i=0;i<c.length;i++){if(c[i]>=0)continue;const q=[i];c[i]=n;for(const u of q)for(const v of adj[u])if(c[v]<0){c[v]=n;q.push(v);}n++;}return c;});}
// The way a ship really goes from one province's coast to another's: through the water, around the land, never across it.
// Points in map cells, every few cells along the way; null if no water joins them. Worked out once for each pair.
/* kept beside the world, never inside it, so it is not written into saves (a saved Map comes back as a plain object) */const SEA_PATHS=new WeakMap                     ();export function seaPath(w    ,a       ,b       )                       {const key=a<b?a+'/'+b:b+'/'+a;let M=SEA_PATHS.get(w);if(!M){M=new Map();SEA_PATHS.set(w,M);}if(w._seaPath)delete w._seaPath;let r=M.get(key);
 if(r===undefined){r=null;const h=w.height,z=w.zones,n=h.length,from=new Int32Array(n).fill(-2),q         =[];
  for(let i=0;i<n;i++)if(z[i]===(a<b?a:b))for(const j of neighbors(i))if(h[j]<=0&&from[j]===-2){from[j]=-1;q.push(j);}
  const goal=a<b?b:a;let end=-1;for(let t=0;t<q.length&&end<0;t++){const u=q[t];for(const j of neighbors(u)){if(z[j]===goal){end=u;break;}if(h[j]<=0&&from[j]===-2){from[j]=u;q.push(j);}}}
  if(end>=0){const cells         =[];for(let u=end;u>=0;u=from[u])cells.push(u);cells.reverse();r=cells.filter((_,k)=>k%3===0||k===cells.length-1).map(c=>[c%W,Math.floor(c/W)]                   );}
  M.set(key,r);}
 return r&&a>b?r.slice().reverse():r;}
// What the player has charted at sea, cell by cell (1 = charted), handed over by the map whenever the black changes.
// Ships drawn on the map keep to charted water: the shortest way through it, hugging the edge of the black, never into it.
// Only explorers lift the black. Kept outside the world, so the game itself and the computer's countries never depend on it.
let SIGHT                =null,SKEY='';const CHARTED=new WeakMap                     ();
export function seaSight(m                ,key       ){if(key===SKEY&&(m===null)===(SIGHT===null))return;SIGHT=m;SKEY=key;}
function chartedPath(w    ,a       ,b       )                       {const S=SIGHT;if(!S)return seaPath(w,a,b);let M=CHARTED.get(w);if(!M||(M       )._k!==SKEY){M=new Map();(M       )._k=SKEY;CHARTED.set(w,M);}const key=a<b?a+'/'+b:b+'/'+a;let r=M.get(key);
 if(r===undefined){r=null;const h=w.height,z=w.zones,n=h.length,from=new Int32Array(n).fill(-2),q         =[],lo=a<b?a:b,goal=a<b?b:a;
  for(let i=0;i<n;i++)if(z[i]===lo)for(const j of neighbors(i))if(h[j]<=0&&from[j]===-2){from[j]=-1;q.push(j);}
  let end=-1;for(let t=0;t<q.length&&end<0;t++){const u=q[t];for(const j of neighbors(u)){if(z[j]===goal){end=u;break;}if(h[j]<=0&&from[j]===-2&&S[j]===1){from[j]=u;q.push(j);}}}
  if(end>=0){const cells         =[];for(let u=end;u>=0;u=from[u])cells.push(u);cells.reverse();r=cells.filter((_,k)=>k%3===0||k===cells.length-1).map(c=>[c%W,Math.floor(c/W)]                   );}
  else r=seaPath(w,lo,goal); /* no charted way joins them: the old way, rather than no ship at all */
  M.set(key,r);}
 return r&&a>b?r.slice().reverse():r;}
// A point part way along a voyage, from the site of one province to the site of another through the water (wrap-aware).
export function alongSea(w    ,a       ,b       ,A                    ,B                    ,prog       )                                    {const P=chartedPath(w,a,b);if(!P)return null;
 const pts                  =[[A.x,A.y]];for(const q of [...P,[B.x,B.y]                   ]){const l=pts[pts.length-1];pts.push([l[0]+wdx(q[0]-l[0]),l[1]+wdy(q[1]-l[1])]);}
 const seg=pts.slice(1).map((q,k)=>Math.hypot(q[0]-pts[k][0],q[1]-pts[k][1])),total=seg.reduce((t,x)=>t+x,0)||1;let d=Math.max(0,Math.min(1,prog))*total;
 for(let k=0;k<seg.length;k++){if(d<=seg[k]||k===seg.length-1){const f=seg[k]?Math.min(1,d/seg[k]):0,p=pts[k],q=pts[k+1];return {x:p[0]+(q[0]-p[0])*f,y:p[1]+(q[1]-p[1])*f,dir:q[0]>=p[0]?1:-1};}d-=seg[k];}
 return null;}
