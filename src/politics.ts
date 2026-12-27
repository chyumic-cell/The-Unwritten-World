import {planFor,type Plan} from './divisions.ts';
import {rng} from './core.ts';
export function chain(world:any,id:string){const result:string[]=[],seen=new Set();while(id){if(seen.has(id))throw Error('Cycle in administration');seen.add(id);const n=world.nodes[id];if(!n||n.archived)throw Error('Missing active administrative node');result.push(id);id=n.parent;}return result;}
export function root(world:any,id:string){for(let k=0;k<200;k++){const n=world.nodes[id];if(!n||n.archived)throw Error('Missing active administrative node');if(!n.parent)return id;id=n.parent;}throw Error('Cycle in administration');}
// Who owns what, worked out once per political world. `command` never edits a world in place: it returns a new one, so
// an index can never go stale. Without this a 1,000-province world took a minute to simulate one year.
const index=new WeakMap<any,{sov:string[];realms:Map<string,number[]>;near:Map<string,string[]>}>();
export function owners(w:any){let x=index.get(w);if(!x){const sov=w.provinces.map((p:any)=>root(w,p.id)) as string[],realms=new Map<string,number[]>();sov.forEach((r,i)=>{const l=realms.get(r);if(l)l.push(i);else realms.set(r,[i]);});x={sov,realms,near:new Map()};index.set(w,x);}return x;}
// How many units answer to each office. For finished worlds only: `command` counts its own draft afresh.
const counts=new WeakMap<any,Map<string,number>>();
export function childCount(w:any,id:string){let m=counts.get(w);if(!m){m=new Map();for(const n of Object.values(w.nodes) as any[])if(!n.archived&&n.parent)m.set(n.parent,(m.get(n.parent)||0)+1);counts.set(w,m);}return m.get(id)||0;}
export function children(world:any,id:string){return Object.values(world.nodes).filter((n:any)=>!n.archived&&n.parent===id) as any[];}
export function descendants(world:any,id:string):string[]{return [id,...children(world,id).flatMap(n=>descendants(world,n.id))];}
export function validate(world:any){const ids=new Set(world.provinces.map((p:any)=>p.id)),kids=new Map<string,number>();for(const n of Object.values(world.nodes) as any[])if(!n.archived&&n.parent)kids.set(n.parent,(kids.get(n.parent)||0)+1);for(const n of Object.values(world.nodes) as any[]){if(n.archived)continue;chain(world,n.id);if(n.parent&&world.nodes[n.parent].kind==='province')throw Error('A province cannot contain administrative units');if(n.kind==='province'){if(!ids.has(n.id)||!n.parent)throw Error('Province must have exactly one government parent');}else{const count=kids.get(n.id)||0;if(!count)throw Error('Empty active office');if(n.parent&&count===1&&!n.provisional)throw Error('Single-child region must be provisional');}}for(const p of world.provinces)if(!world.nodes[p.id]||world.nodes[p.id].archived)throw Error('Lost permanent province');return true;}
function reconcile(w:any){let changed=true;while(changed){changed=false;const kids=new Map<string,number>();for(const n of Object.values(w.nodes) as any[])if(!n.archived&&n.parent)kids.set(n.parent,(kids.get(n.parent)||0)+1);for(const n of Object.values(w.nodes) as any[])if(!n.archived&&n.kind!=='province'){const count=kids.get(n.id)||0;if(!count){n.archived=true;n.parent=null;changed=true;}else n.provisional=!!n.parent&&count===1;}}}
function memberships(w:any){for(const p of w.provinces){const ancestry=chain(w,p.id).slice(1),open=p.membership.filter((m:any)=>m.to===null);for(const m of open)if(!ancestry.includes(m.unit)){m.to=w.revision;m.endDay=w.day;}for(const unit of ancestry)if(!open.some((m:any)=>m.unit===unit))p.membership.push({unit,from:w.revision,to:null,startDay:w.day,endDay:null});const previous=p.sovereignty;p.sovereignty=ancestry.at(-1);if(p.militaryControl===previous||p.militaryControl===null)p.militaryControl=p.sovereignty;}}
export function initPolitics(w:any){for(const p of w.provinces){const id='g'+p.index;w.nodes[id]={id,name:p.name+' Assembly',parent:null,kind:'government',color:p.index,provisional:false,archived:false};w.nodes[p.id]={id:p.id,name:p.name,parent:id,kind:'province',color:p.index,archived:false};}memberships(w);validate(w);}
export type Command={levels?:number;tidy?:boolean;type:string;ids?:string[];id?:string;target?:string;name?:string};
export function command(w:any,cmd:Command){
 // Copy only mutable politics. Geography and local populations are never touched.
 const draft={...w,nodes:structuredClone(w.nodes),provinces:w.provinces.map((p:any)=>({...p,membership:structuredClone(p.membership)})),history:[...w.history],revision:w.revision+1};
 const requireNode=(id:string)=>{const n=draft.nodes[id];if(!n||n.archived)throw Error('Choose an active unit');return n;};
 const make=(name:string,parent:string|null,kind='region')=>{const id='u'+draft.revision;draft.nodes[id]={id,name:name.trim().slice(0,80)||'Unnamed division',parent,kind,color:draft.revision%20,archived:false,provisional:false};return id;};
 const ids=[...new Set(cmd.ids||[])];
 if(cmd.type==='group'){
  if(ids.length<2)throw Error('A new region needs at least two distinct direct children.');
  const nodes=ids.map(requireNode),parent=nodes[0].parent;if(!parent||nodes.some(n=>n.parent!==parent))throw Error('Group siblings under the same parent. Unite countries first if necessary.');
  const id=make(cmd.name||'New region',parent);nodes.forEach(n=>n.parent=id);
 }else if(cmd.type==='transfer'){
  const n=requireNode(cmd.id!),target=requireNode(cmd.target!);if(!n.parent)throw Error('Use Unite for sovereign countries.');if(target.kind==='province')throw Error('Target must be a government or division.');if(descendants(draft,n.id).includes(target.id))throw Error('Transfer would create a cycle.');n.parent=target.id;
 }else if(cmd.type==='dissolve'){
  const n=requireNode(cmd.id!);if(n.kind==='province'||!n.parent)throw Error('Only intermediate divisions can be dissolved.');for(const c of children(draft,n.id))c.parent=n.parent;n.archived=true;n.parent=null;
 }else if(cmd.type==='unite'){
  if(ids.length<2)throw Error('Select at least two sovereign governments.');const nodes=ids.map(requireNode);if(nodes.some(n=>n.parent||n.kind==='province'))throw Error('Unite requires sovereign governments.');const id=make(cmd.name||'Common Assembly',null,'government');for(const n of nodes){for(const c of children(draft,n.id))c.parent=id;n.archived=true;}
 }else if(cmd.type==='split'){
  const n=requireNode(cmd.id!);if(!n.parent)throw Error('This unit is already sovereign.');if(n.kind==='province'){const id=make(cmd.name||n.name+' Assembly',null,'government');n.parent=id;}else{n.parent=null;n.kind='government';n.provisional=false;}
 }else if(cmd.type==='rename'){
  const n=requireNode(cmd.id!);if(!cmd.name?.trim())throw Error('Enter a name.');n.name=cmd.name.trim().slice(0,80);if(n.kind==='province')draft.provinces.find((p:any)=>p.id===n.id).name=n.name;
 }else if(cmd.type==='organise'){
  // Replaces every division below each named government with a fresh, balanced set. One revision, however many realms.
  const at=new Map<string,number>();w.provinces.forEach((p:any,i:number)=>at.set(p.id,i));let made=0;
  for(const id of ids){const top=requireNode(id);if(top.parent)throw Error('Only a sovereign government can be divided.');const under=descendants(draft,id).slice(1),set:number[]=[];for(const q of under){const n=draft.nodes[q];if(n.kind==='province')set.push(at.get(q)!);else{n.archived=true;n.parent=null;}}
   const build=(items:(Plan|number)[],parent:string)=>items.forEach((x,k)=>{if(typeof x==='number'){draft.nodes[w.provinces[x].id].parent=parent;return;}const nid='u'+draft.revision+'_'+(made++);draft.nodes[nid]={id:nid,name:x.name,parent,kind:'region',color:k,archived:false,provisional:false};build(x.items,nid);});
   set.sort((a,b)=>a-b);build(cmd.levels===undefined?planFor(w,set):planFor(w,set,cmd.levels),id);}
 }else if(cmd.type==='halve'){
  const n=requireNode(cmd.id!),kids=children(draft,n.id);if(!n.parent||n.kind==='province'||kids.length<2)throw Error('Only a division with several parts can be cut in two.');
  const at=new Map<string,number>();w.provinces.forEach((p:any,i:number)=>at.set(p.id,i));const mid=(id:string)=>{const l=descendants(draft,id).filter(q=>at.has(q)).map(q=>w.provinces[at.get(q)!]);return [l.reduce((t,p)=>t+p.x,0)/l.length,l.reduce((t,p)=>t+p.y,0)/l.length];},pos=kids.map(k=>[k.id,...mid(k.id)] as any[]),wide=Math.max(...pos.map(p=>p[1]))-Math.min(...pos.map(p=>p[1]))>Math.max(...pos.map(p=>p[2]))-Math.min(...pos.map(p=>p[2])),half=pos.sort((a,b)=>wide?a[1]-b[1]:a[2]-b[2]).slice(Math.ceil(kids.length/2));
  const id=make((draft.nodes[half[0][0]].name.replace(/ (District|Region|Province|State|Territory|Dominion|Viceroyalty|Federation|Commonwealth|Union)$/,''))+' '+(n.name.split(' ').at(-1)),n.parent);for(const h of half)draft.nodes[h[0]].parent=id;
 }else throw Error('Unknown command');
 reconcile(draft);
 // In play nobody keeps an office with a single district in it: the district answers to the next level up.
 if(cmd.tidy){let again=true;while(again){again=false;const kids=new Map<string,any[]>();for(const n of Object.values(draft.nodes) as any[])if(!n.archived&&n.parent){const l=kids.get(n.parent);if(l)l.push(n);else kids.set(n.parent,[n]);}
  for(const n of Object.values(draft.nodes) as any[])if(!n.archived&&n.parent&&n.kind!=='province'&&kids.get(n.id)?.length===1){kids.get(n.id)![0].parent=n.parent;n.archived=true;n.parent=null;again=true;break;}}}
 if(cmd.type!=='split')for(const n of Object.values(draft.nodes) as any[])if(!n.archived&&n.provisional&&!w.nodes[n.id]?.provisional)throw Error('Ordinary reorganization cannot leave a one-child division. Dissolve the division first; secession may leave a provisional office.');
 validate(draft);memberships(draft);
 // Old divisions are kept in the records only for the last dozen changes, or centuries of reorganising would bury the save.
 if(cmd.type==='organise'){const kept=new Set<string>();for(const p of draft.provinces){const old=p.membership.filter((m:any)=>m.to!==null);if(old.length>12){const drop=new Set(old.slice(0,old.length-12));p.membership=p.membership.filter((m:any)=>!drop.has(m));}for(const m of p.membership)kept.add(m.unit);}for(const n of Object.values(draft.nodes) as any[])if(n.archived&&n.kind==='region'&&!kept.has(n.id))delete draft.nodes[n.id];}
 draft.history.push({revision:draft.revision,day:draft.day,command:structuredClone(cmd)});return draft;
}
export function borderClass(w:any,a:number,b:number,depth=1){const ca=chain(w,w.provinces[a].id),cb=chain(w,w.provinces[b].id);if(ca.at(-1)!==cb.at(-1))return 'country';if(ca[1]!==cb[1]){const aa=[...ca].reverse(),bb=[...cb].reverse();return aa[depth]!==bb[depth]?'major':'internal';}return 'province';}
export function demonstrate(world:any){let w=world;const unite=(indices:number[],name:string)=>{w=command(w,{type:'unite',ids:indices.map(i=>root(w,'p'+i)),name});};unite([0,1,2,3,4,5,6,7],'Eight Shores Union');
 const group=(ids:string[],name:string)=>{w=command(w,{type:'group',ids,name});return 'u'+w.revision;};
 const north=group(['p1','p2'],'North County'),lake=group(['p3','p4'],'Lake County'),high=group([north,lake],'Highland State');group([high,'p5'],'Western Territory');group(['p6','p7'],'Autonomous Republic');
 unite([8,9,10,11,12,13,14,15],'Long Valley Compact');let prev=group(['p8','p9'],'First Circle');for(let i=10;i<=14;i++)prev=group([prev,'p'+i],`Circle ${i-8}`);
 Object.assign(world,w);
}

// Developer demonstration: realms absorb neighbours until a handful of large powers and some independents remain,
// so the political map, nested borders and administration views can be judged. Uses the ordinary `unite` command
// (so every invariant holds) and never runs inside a real campaign. `onUnion` receives each new root and its capital.
export function shiftControl(world:any,targetRealms=0,onUnion:(rootId:string,capital:number)=>void=()=>{}){
 let w=world;const n=w.provinces.length,r=rng(w.settings.seed+'/shift-control'),target=targetRealms||Math.max(4,Math.round(n/10));
 const adj:number[][]=w.provinces.map(()=>[]);for(const e of w.edges){adj[e.a].push(e.b);adj[e.b].push(e.a);}
 const caps=new Map<string,number>();
 for(let guard=0;guard<n*3;guard++){
  const groups=new Map<string,number[]>();w.provinces.forEach((p:any,i:number)=>{const id=root(w,p.id);if(!groups.has(id))groups.set(id,[]);groups.get(id)!.push(i);});
  if(groups.size<=target)break;
  const roots=[...groups.keys()],pop=(id:string)=>groups.get(id)!.reduce((t,i)=>t+w.provinces[i].population,0);
  const cap=Math.ceil(n/target*2),weights=roots.map(id=>(groups.get(id)!.length>cap&&roots.some(o=>groups.get(o)!.length<=cap)?0:Math.pow(pop(id),.5))+1e-6),total=weights.reduce((a,b)=>a+b,0);let pick=r()*total,A=roots[0];for(let k=0;k<roots.length;k++){pick-=weights[k];if(pick<=0){A=roots[k];break;}}
  const rootOf=new Map<number,string>();for(const [id,l] of groups)for(const i of l)rootOf.set(i,id);
  const near=new Set<string>();for(const i of groups.get(A)!)for(const j of adj[i]){const b=rootOf.get(j)!;if(b!==A)near.add(b);}
  if(!near.size)continue;
  const options=[...near].sort((a,b)=>pop(a)-pop(b)),B=options[Math.min(options.length-1,Math.floor(r()*r()*options.length))];
  const capA=caps.get(A)??groups.get(A)![0],big=groups.get(A)!.reduce((b,i)=>w.provinces[i].population>w.provinces[b].population?i:b,capA);
  w=command(w,{type:'unite',ids:[A,B],name:w.provinces[big].name+' '+['Republic','League','Dominion','Commonwealth','Union'][Math.floor(r()*5)]});
  const nr=root(w,w.provinces[big].id);caps.set(nr,capA);onUnion(nr,capA);}
 w.settings={...w.settings,demo:true};return w;}

// Which kind of line runs between two neighbouring districts: how high the smallest divisions that part them stand.
// How many levels each unit has below it. Taken from the whole unit, so its border is one kind of line all the way round.
const tall=new WeakMap<any,Map<string,number>>();
function heights(w:any){let m=tall.get(w);if(!m){m=new Map();for(const p of w.provinces)chain(w,p.id).forEach((id,h)=>{if((m!.get(id)??-1)<h)m!.set(id,h);});tall.set(w,m);}return m;}
export function borderTier(w:any,a:number,b:number){const ca=chain(w,w.provinces[a].id),cb=chain(w,w.provinces[b].id);if(ca.at(-1)!==cb.at(-1))return 'country';let k=1;while(k<ca.length&&k<cb.length&&ca[ca.length-1-k]===cb[cb.length-1-k])k++;const H=heights(w),height=Math.max(H.get(ca[ca.length-1-k])||0,H.get(cb[cb.length-1-k])||0);return height<=0?'province':height===1?'internal':height===2?'major':height===3?'state':'l'+Math.min(8,height);}
