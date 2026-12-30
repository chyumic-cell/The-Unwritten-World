// Mending a save that a fault has poisoned with numbers that are not numbers (NaN or Infinity).
// One bad sum can spread: a town whose people became NaN feeds NaN births, food, coin and shares month after month.
// On opening a save, every such value is put back to something sensible, and each town's running totals are made to
// agree again with its people. Nothing that is already a proper number is touched.
import {setCalm} from './calm.ts';import {capacity} from './sim.ts';

const ok=(v:any)=>typeof v==='number'&&Number.isFinite(v);

// A list of numbers in which a saved NaN shows up as null (JSON writes NaN as null).
const numList=(o:any[])=>o.length>0&&o.some(v=>typeof v==='number')&&o.every(v=>v===null||typeof v==='number');
// Walk plain objects and arrays (never typed arrays or the map grids) and replace bad numbers.
function scrub(o:any,fix:(k:string)=>number,seen:Set<any>,depth=0):number{if(!o||typeof o!=='object'||seen.has(o)||depth>12||ArrayBuffer.isView(o))return 0;seen.add(o);let n=0;
 if(Array.isArray(o)){const numeric=numList(o);for(let i=0;i<o.length;i++){const v=o[i];if(typeof v==='number'){if(!ok(v)){o[i]=0;n++;}}else if(v===null&&numeric){o[i]=0;}/* a gap in a list of numbers: harmless, filled quietly */else if(v&&typeof v==='object')n+=scrub(v,fix,seen,depth+1);}return n;}
 for(const k of Object.keys(o)){const v=o[k];if(typeof v==='number'){if(!ok(v)){o[k]=fix(k);n++;}}else if(v&&typeof v==='object')n+=scrub(v,fix,seen,depth+1);}return n;}

// A list of shares (a people's mix in a town): bad entries dropped, the rest made to add up again.
function mendShares(m:any):boolean{if(!Array.isArray(m)||!numList(m))return false;if(m.every(ok))return false;
 for(let k=0;k<m.length;k++)if(!ok(m[k])||m[k]<0)m[k]=0;const t=m.reduce((a:number,b:number)=>a+b,0);if(t>0)for(let k=0;k<m.length;k++)m[k]/=t;else m[0]=1;return true;}

// Names that changed after a save was made: the good once called Furs is Leather.
const RENAMED:Record<string,string>={Furs:'Leather'};
export function renameOld(o:any,seen=new Set<any>(),depth=0):number{if(!o||typeof o!=='object'||seen.has(o)||depth>12||ArrayBuffer.isView(o))return 0;seen.add(o);let n=0;
 for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'){if(RENAMED[v]){o[k]=RENAMED[v];n++;}}else if(v&&typeof v==='object')n+=renameOld(v,seen,depth+1);if(!Array.isArray(o)&&RENAMED[k]){o[RENAMED[k]]=o[k];delete o[k];n++;}}return n;}
export function repairNumbers(s:any){if(s.sim?.game)renameOld(s.sim.game);const w=s.world,sim=s.sim,g=sim?.game;if(!w||!sim)return 0;const P=w.provinces;let n=0;
 // 1. towns whose people are not a number: a fair guess from how full the other towns are
 const fills=P.filter((p:any)=>ok(p.population)&&p.population>0).map((p:any)=>p.population/Math.max(1,capacity(p))).sort((a:number,b:number)=>a-b),fill=fills.length?fills[Math.floor(fills.length/2)]:.5;
 const lost:number[]=[];P.forEach((p:any,i:number)=>{if(!ok(p.population)||p.population<0){p.population=Math.max(50,Math.round(capacity(p)*fill));lost.push(i);n++;}else if(p.population!==Math.round(p.population)){p.population=Math.round(p.population);}});
 // 2. the mix of peoples in each town
 for(const p of P)for(const key of ['shares','populationShares']){const L=p[key];if(!Array.isArray(L))continue;L.forEach((m:any,d:number)=>{if(mendShares(m)){n++;if(m.length===1)L[d]=[1];}});}
 // 3. everything the court and the world keep: coin, food, order, records, faith shares, opinions
 if(g){const per=(k:string)=>k==='stab'?50:0;if(Array.isArray(g.stab))g.stab.forEach((v:any,i:number)=>{if(v===null||typeof v==='number'&&!ok(v)){setCalm(g,i,50);n++;}});for(const k of ['treasury','food','tax','works','devout'])if(Array.isArray(g[k])&&g[k].length===P.length)g[k].forEach((v:any,i:number)=>{if(v===null||v===undefined||typeof v==='number'&&!ok(v)){g[k][i]=k==='tax'?.1:0;n++;}});n+=scrub(g,per,new Set());
  for(const i of lost){if(Array.isArray(g.food))g.food[i]=Math.max(g.food[i]||0,P[i].population*2);if(Array.isArray(g.stab)&&!(g.stab[i]>0))setCalm(g,i,40);}
  if(g.rel?.f)for(const F of g.rel.f)for(const d of Object.keys(F||{}))if(!ok(F[d])||F[d]<0){delete F[d];n++;}}
 n+=scrub(sim.people,()=>0,new Set());n+=scrub(sim.leaders,()=>0,new Set());
 // 4. the running totals: births, deaths and moves agree again with the people who live there
 const L=sim.ledger;if(L&&Array.isArray(sim.initial)){P.forEach((p:any,i:number)=>{let bad=false;for(const k of ['births','deaths','moveIn','moveOut'])if(Array.isArray(L[k])&&!ok(L[k][i])){L[k][i]=0;bad=true;}if(!ok(sim.initial[i]))bad=true;
  if(bad||lost.includes(i)){n++;sim.initial[i]=p.population-L.births[i]+L.deaths[i]-L.moveIn[i]+L.moveOut[i];}});}
 if(n&&g){g.repaired=(g.repaired||0)+n;}
 return n;}
