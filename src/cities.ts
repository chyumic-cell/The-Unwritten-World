// Towns as they stand on the map, and how they fill up. Every so many residents add a home, in this order:
//   1. small houses, spread through the district round the town and its hamlets, for as long as there are plots;
//   2. then multi-floor blocks replace houses, from the middle outwards;
//   3. when every plot that can carry a block has one, two things begin together: skyscrapers go up, and people start
//      moving into the neighbouring districts (see towns.ts), where they live, count and build like anyone else, first
//      of all next to the city they came from.
// A plot is always dry land inside its own district, and nothing that stands on it may cover water behind it.
import {W,H,clamp} from './core.ts';
import {ground as drawn} from './ground.ts';
const UP=51.6; // how far a height lifts the land on screen at the usual tilt, in map units
export type Plot={x:number;y:number;id:number;tall:number;hub?:number};
type Lay={size:number;own:Plot[][];hubs:{x:number;y:number}[][];site:{x:number;y:number}[];per:number;tier:number[][];start:number[]};
const memo=new WeakMap<object,Lay>(),near=new WeakMap<object,Map<string,Plot[]>>();
export const BLOCK=3,TOWER=9; // homes in a block and in a skyscraper, against one in a house
const ROOM=.34,noise=(n:number)=>{const v=Math.sin(n*12.9898)*43758.5453;return v-Math.floor(v);};
function lay(w:any):Lay{let L=memo.get(w.height);if(L)return L;const gr=drawn(w),P=w.provinces,hh=w.height as Float32Array,n=P.length,land=P.reduce((t:number,p:any)=>t+p.footprint.length,0),size=clamp(Math.sqrt(land/n)*.08,.32,1.35),dx=1.42*size,dy=1.5*size;
 const zone=(x:number,y:number)=>{x=Math.round(x);y=Math.round(y);return x<1||y<1||x>=W-1||y>=H-1||hh[y*W+x]<=0?-1:w.zones[y*W+x];},eye=(x:number,y:number)=>y*.819-Math.max(0,gr[clamp(Math.round(y),0,H-1)*W+clamp(Math.round(x),0,W-1)])*UP;
 const own:Plot[][]=P.map(()=>[]);let id=0;for(let y=2,r=0;y<H-2;y+=dy,r++)for(let x=2+(r%2)*dx/2;x<W-2;x+=dx){id++;const q:Plot={tall:0,x:x+(noise(id)-.5)*.42*size,y:y+(noise(id+.5)-.5)*.42*size,id},z=zone(q.x,q.y);if(z<0)continue;const m=.55*size;
  // wholly inside its own district, and not on the water's edge
  if(zone(q.x-m,q.y)!==z||zone(q.x+m,q.y)!==z||zone(q.x,q.y+m)!==z||zone(q.x,q.y-m)!==z||zone(q.x-m-.7,q.y+.5)<0||zone(q.x+m+.7,q.y+.5)<0||zone(q.x,q.y-m-.8)<0||zone(q.x,q.y+m+.8)<0)continue;
  // judged as the eye sees it, slopes included: nothing behind a ridge, no roof in front of water
  const at=eye(q.x,q.y);let hidden=false;for(let v=1;v<=10;v++)if(eye(q.x,q.y+v)<at-.5)hidden=true;if(hidden)continue;let room=99;for(let v=1;v<=16;v++)for(const u of [-m,0,m]){const X=Math.round(q.x+u),Y=Math.round(q.y-v);if(X>=0&&X<W&&Y>=0&&hh[Y*W+X]<=0)room=Math.min(room,at-eye(X,Y));}
  q.tall=Math.floor((room-.5-.5*size)/(.23*size));if(q.tall>=1)own[z].push(q);}
 // the middle of town, near the district's centre, and two or three hamlets around it
 const site=P.map((p:any,i:number)=>{let best={x:p.x,y:p.y},bs=1e9;for(const q of own[i]){const s=Math.hypot(q.x-p.x,q.y-p.y)/size+(q.tall<10?2:0);if(s<bs){bs=s;best=q;}}return {x:best.x,y:best.y};});
 const hubs:{x:number;y:number}[][]=[];own.forEach((l,i)=>{const seeds:{x:number;y:number;o:number}[]=[{...site[i],o:0}];for(let k=0;k<3&&l.length>12;k++){let far:Plot|null=null,fd=0;for(const q of l){const d=Math.min(...seeds.map(s=>Math.hypot(s.x-q.x,s.y-q.y)))*(.6+.4*noise(q.id*2.1));if(d>fd){fd=d;far=q;}}if(far&&fd>4*size)seeds.push({x:far.x,y:far.y,o:(2.2+k*1.1)*size});}
  hubs[i]=seeds.map(q=>({x:q.x,y:q.y}));for(const q of l){let b=1e9;seeds.forEach((s,k)=>{const d=Math.hypot(s.x-q.x,s.y-q.y);if(d<b){b=d;q.hub=k;}});}
  const key=new Map(l.map(q=>[q.id,Math.min(...seeds.map(s=>Math.hypot(s.x-q.x,s.y-q.y)*(s.o?1.5:1)+s.o))+noise(q.id*5.3)*1.5*size]));l.sort((a,b)=>key.get(a.id)!-key.get(b.id)!||a.id-b.id);if(l.length>4)l.length=Math.max(4,Math.round(l.length*ROOM));if(!l.length)l.push({x:P[i].x,y:P[i].y,id:-1-i,tall:1});});
 const people=P.reduce((t:number,p:any)=>t+(p.initialPopulation??p.population),0),each=n<=200?13:13*(200/n)**.4;L={size,own,site,hubs,start:P.map((p:any)=>p.initialPopulation??p.population),per:Math.max(20,people/n/each),tier:own.map(l=>[l.length,l.filter(q=>q.tall>=3).length,l.filter(q=>q.tall>=9).length])};memo.set(w.height,L);return L;}
// For the map picture only: the size of a house, every plot of a district in the order it fills, and the middle of each cluster.
export const plotsOf=(w:any)=>{const L=lay(w);return {size:L.size,own:L.own,hubs:L.hubs,site:L.site};};
export const siteOf=(w:any,p:any)=>lay(w).site[p.index];
// How many residents stand behind one home on the map.
export const perHome=(w:any)=>lay(w).per;
export const homes=(w:any,p:any)=>Math.max(1,Math.round(p.population/lay(w).per));
// How many people a district can house before skyscrapers are the only way left. No district starts out nearly full.
export const roomFor=(w:any,p:any)=>{const [n,b]=lay(w).tier[p.index];return Math.max((n+b*(BLOCK-1))*lay(w).per,lay(w).start[p.index]*1.8);};
export type Built=Plot&{kind:0|1|2;rank:number};
// What stands where: 0 a house, 1 a block, 2 a skyscraper.
export function cityPlots(w:any,count?:(i:number)=>number):Built[][]{const L=lay(w);return w.provinces.map((p:any,i:number)=>{const l=L.own[i],u=count?count(i):homes(w,p),n=Math.min(u,l.length);let order=l;
  // newcomers from a full city next door settle on the side facing it
  const from=Object.entries(p.suburbs||{}) as [string,number][];if(from.length){const used=new Set<number>(),first:Plot[]=[];let c=near.get(w.height);if(!c)near.set(w.height,c=new Map());for(const [k,people] of from){const key=i+':'+k;let s=c.get(key);if(!s){const o=L.site[Number(k)];c.set(key,s=l.slice().sort((a,b)=>Math.hypot(a.x-o.x,a.y-o.y)-Math.hypot(b.x-o.x,b.y-o.y)||a.id-b.id));}let left=Math.min(Math.round(people/L.per),n-first.length);for(const q of s){if(left<=0)break;if(!used.has(q.id)){used.add(q.id);first.push(q);left--;}}}
   const rest=l.filter(q=>!used.has(q.id)),mixed:Plot[]=[];const own=n-first.length;mixed.push(...rest.slice(0,own),...first,...rest.slice(own));order=mixed;}
  const out:Built[]=order.slice(0,n).map((q,rank)=>({...q,kind:0,rank}));let more=u-n;
  if(more>0)for(const q of out){if(more<=0)break;if(q.tall>=3){q.kind=1;more-=BLOCK-1;}}
  if(more>0&&(count?u*L.per:p.population)>roomFor(w,p))for(const q of out){if(more<=0)break;if(q.tall>=9){q.kind=2;more-=TOWER-BLOCK;}}
  return out;});}
// The cultures of a town's 24 parts, in proportion to its people.
export function townMix(p:any,parts=24):number[]{const s=p.shares?.[0];if(!s)return [0];const out:number[]=[],want=s.map((v:number)=>v*parts);while(out.length<parts){let k=0;for(let i=1;i<want.length;i++)if(want[i]>want[k])k=i;out.push(k);want[k]-=1;}return out;}
// Physical buildings are saved per plot. Views never update this history.
export type Structure={kind:number;since:number|null};
export function updateBuildings(s:any,decay=false){{const it=buildingSteps(s,decay);while(!it.next().done);}}
export function* buildingSteps(s:any,decay=false):Generator<void,void,void>{const w=s.world,g=s.sim.game,day=s.sim.day;
 let changed=false;const desired=cityPlots(w),history=g.structures??=(desired.map(()=>({})) as Record<string,Structure>[]);
 // Older saves have only town-level capacity; retain those structures during migration.
 const legacy=g.built?cityPlots(w,i=>Math.max(homes(w,w.provinces[i]),g.built[i]||0)):desired;
 yield;for(let i=0;i<desired.length;i++){if(i%80===79)yield;const plots=desired[i];const H=history[i]??={};if(!Object.keys(H).length)for(const q of legacy[i]){H[q.id]={kind:q.kind,since:null};changed=true;}
  const want=new Map(plots.map(q=>[String(q.id),q.kind]));
  for(const q of plots){const old=H[q.id];if(!old||q.kind>=old.kind){if(!old||old.kind!==q.kind||old.since!==null)changed=true;H[q.id]={kind:q.kind,since:null};}}
  for(const [id,b] of Object.entries(H) as [string,Structure][]){const need=want.get(id)??-1;if(need>=b.kind)continue;
   if(b.since===null){b.since=day;changed=true;}
   if(decay&&day-b.since>=720){b.kind--;b.since=b.kind>need?day:null;changed=true;if(b.kind<0)delete H[id];}
  }
 }
 if(changed||g.buildingVersion===undefined)g.buildingVersion=(g.buildingVersion||0)+1; // the map is only redrawn when a building really changed
}
export function townsYear(s:any){updateBuildings(s,true);}
export function cityBuildings(w:any,g?:any){const L=lay(w),out:{x:number;y:number;kind:string;size:number;condition:string;id:number;prov:number}[]=[],now=cityPlots(w);
 now.forEach((plots,i)=>{const mix=townMix(w.provinces[i]),desired=new Map(plots.map(q=>[q.id,q.kind])),H=g?.structures?.[i];
  const standing=H?L.own[i].filter(q=>H[q.id]).map(q=>({...q,kind:H[q.id].kind})):plots;
  for(const q of standing){const target=desired.get(q.id)??-1,worn=target<q.kind?1:0,v=noise(Math.abs(q.id)*3.7),f=q.kind===0?1:q.kind===1?Math.min(q.tall,3+Math.floor(v*3)):Math.min(q.tall,9+Math.floor(v*6));
   out.push({x:q.x,y:q.y,kind:`h${mix[Math.floor(noise(Math.abs(q.id)*7.9)*mix.length)]}.${f}.${Math.floor(noise(Math.abs(q.id)*1.3)*5)}${worn?'.1':''}`,size:L.size,id:q.id,prov:i,condition:worn?'Needs repair':'Maintained'});
  }
 });return out;
}
