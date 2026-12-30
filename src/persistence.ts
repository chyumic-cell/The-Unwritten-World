import {VERSION,W,H,WRAP,setGrid,setWrap,wrapOf} from './core.ts';
import {validate} from './politics.ts';
// Saves hold the whole world, so worlds made by the previous generator still load.
const READS=[VERSION,'world-1.3','world-1.2'];
const types={Float32Array,Float64Array,Int32Array,Uint8Array};
// The shape of the land never changes once made, so it is packed once and the packed text kept for every later save.
const packed=new WeakMap<any,string>();
const base64=(v:any)=>{const bytes=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);let s='';for(let i=0;i<bytes.length;i+=8190)s+=btoa(String.fromCharCode(...bytes.subarray(i,i+8190)));return s;};
const typedText=(v:any)=>`{"$typed":"${v.constructor.name}","data":"${base64(v)}"}`;
// Typed arrays are written by a rule handed to this one call, so nothing the browser owns is changed. The rule is only used on
// pieces that hold a typed array: asking about every value is far slower.
const holds=(v:any,d=0):boolean=>{if(v===null||typeof v!=='object')return false;if(ArrayBuffer.isView(v))return true;if(d>12)return true;if(Array.isArray(v)){for(const x of v)if(x!==null&&typeof x==='object'&&holds(x,d+1))return true;return false;}for(const k in v){const x=v[k];if(x!==null&&typeof x==='object'&&holds(x,d+1))return true;}return false;};
const rule=(_:string,v:any)=>ArrayBuffer.isView(v)?{$typed:v.constructor.name,data:base64(v)}:v;
const inner=(v:any):string|undefined=>holds(v)?JSON.stringify(v,rule):JSON.stringify(v);
const landOf=(state:any)=>{const w=state?.world;return new Set<any>(w?[w.height,w.rain,w.biome,w.zones,...(Array.isArray(w.fields)?w.fields:[])].filter(x=>ArrayBuffer.isView(x)):[]);};
/** Packs a save piece by piece, pausing between pieces. Nothing in the world may change until it is done. */
function* pieces(state:any):Generator<void,string[],void>{const land=landOf(state),out:string[]=[];
 function* put(v:any,deep:number):Generator<void,void,void>{
  if(ArrayBuffer.isView(v)){if(!land.has(v)){out.push(typedText(v));return;}let t=packed.get(v);if(!t){yield;packed.set(v,t=typedText(v));yield;}out.push(t);return;}
  if(v===null||typeof v!=='object'||typeof v.toJSON==='function'){out.push(inner(v)??'null');return;}
  if(Array.isArray(v)){if([...land].some(x=>v.includes(x))){out.push('[');for(let i=0;i<v.length;i++){if(i)out.push(',');yield* put(v[i],deep+1);}out.push(']');return;}
   if(v.length<=60){out.push(inner(v)!);return;}
   out.push('[');for(let i=0;i<v.length;i+=60){if(i)out.push(',');out.push(inner(v.slice(i,i+60))!.slice(1,-1));yield;}out.push(']');return;}
  const keys=Object.keys(v);let first=true;out.push('{');
  if(deep<4&&keys.length<=300)for(const k of keys){const x=v[k];if(x===undefined||typeof x==='function'||typeof x==='symbol')continue;out.push((first?'':',')+JSON.stringify(k)+':');first=false;if(x!==null&&typeof x==='object'){yield* put(x,deep+1);yield;}else out.push(inner(x)!);}
  else for(let i=0;i<keys.length;i+=60){const part:any={};for(const k of keys.slice(i,i+60))Object.defineProperty(part,k,{value:v[k],enumerable:true});const t=inner(part)!.slice(1,-1);if(t){out.push((first?'':',')+t);first=false;}yield;}
  out.push('}');}
 out.push(`{"format":1,"generator":${JSON.stringify(VERSION)},"state":`);yield* put(state,0);out.push('}');return out;}
export function* packSteps(state:any):Generator<void,string,void>{const out=yield* pieces(state);yield;return out.join('');}
/** The same save as a file of bytes, made a megabyte at a time: storing one enormous text stops the screen, storing a file does not. */
export function* fileSteps(state:any):Generator<void,Blob,void>{const out=yield* pieces(state),parts:Blob[]=[],MB=1<<20;let hold:string[]=[],size=0;const flush=()=>{parts.push(new Blob(hold));hold=[];size=0;};
 for(const t of out)for(let i=0;i<t.length;i+=MB){const q=t.length>MB?t.slice(i,i+MB):t;hold.push(q);size+=q.length;if(size>=MB){flush();yield;}}
 if(hold.length)flush();return new Blob(parts,{type:'application/json'});}
export function encode(state:any){const it=packSteps(state);for(;;){const x=it.next();if(x.done)return x.value;}}
// Reads the text plainly and then swaps the packed land back in: asking about every single value on the way was slow.
function unpack(v:any):any{if(v===null||typeof v!=='object')return v;if(v.$typed){const C=(types as any)[v.$typed];if(!C||typeof v.data!=='string')throw Error('Invalid typed buffer');const raw=atob(v.data),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);const made=new C(bytes.buffer);/* the land comes with its packed text: no need to pack it again */if(raw.length>50000)packed.set(made,`{"$typed":"${v.$typed}","data":"${v.data}"}`);return made;}
 if(Array.isArray(v)){for(let i=0;i<v.length;i++){const x=v[i];if(x!==null&&typeof x==='object'){const y=unpack(x);if(y!==x)v[i]=y;}}return v;}
 for(const k in v){const x=v[k];if(x!==null&&typeof x==='object'){const y=unpack(x);if(y!==x)v[k]=y;}}return v;}
export const BIGGEST=400_000_000;
/** Opens a save. A file that is refused leaves the game in hand exactly as it was: the size and shape of its map are put back. */
export function decode(text:string){let save:any;try{save=unpack(JSON.parse(text));}catch{throw Error('This file is not a Blood & Border save, or it is damaged.');}
 if(!save||typeof save!=='object'||!save.state)throw Error('This file is not a Blood & Border save.');if(save.format!==1||!READS.includes(save.generator))throw Error('This save comes from another version of the game, which this one cannot read.');
 const s=save.state,was=[W,H,{...WRAP}] as const;if(!s?.world||!READS.includes(s.world.version)||!Array.isArray(s.world.grid)||s.world.height?.length!==s.world.grid[0]*s.world.grid[1]||s.world.zones?.length!==s.world.height.length)throw Error('Invalid world data');
 try{setGrid(s.world.grid[0],s.world.grid[1]);setWrap(wrapOf(s.world));validate(s.world);if(!s.camera||!s.view||!s.world.provinces.some((p:any)=>p.id===s.selected))throw Error('Invalid view or selection');return s;}
 catch(e){setGrid(was[0],was[1]);setWrap(was[2].x&&was[2].y?'both':was[2].x?'ew':was[2].y?'ns':'none');throw e;}}
// ---- the games kept in this browser ---------------------------------------------------------------------------------
// 'autosave' is the game in hand. When another game takes its place it is put on the shelf first, so starting anew never destroys
// a campaign: the last few are kept. A save the player makes by hand has a place of its own, one for each game, that autosaves never touch.
// The store keeps the game's first name: another name would be another, empty store, and every saved game would seem lost.
export type Slot={key:string;kind:'auto'|'old'|'hand';game:string;ruler:string;town:string;year:number;at:number};
export const SHELF=4;
const wait=<T>(q:IDBRequest<T>)=>new Promise<T>((res,rej)=>{q.onsuccess=()=>res(q.result);q.onerror=()=>rej(q.error);});
async function store<T>(mode:IDBTransactionMode,work:(o:IDBObjectStore)=>Promise<T>):Promise<T>{const request=indexedDB.open('unwritten-age',1);request.onupgradeneeded=()=>request.result.createObjectStore('saves');const db=await wait(request);
 try{const tx=db.transaction('saves',mode),end=new Promise<void>((res,rej)=>{tx.oncomplete=()=>res();tx.onerror=tx.onabort=()=>rej(tx.error||Error('The save could not be stored'));});end.catch(()=>{});let out:T;try{out=await work(tx.objectStore('saves'));}catch(e){try{tx.abort();}catch{}throw e;}await end;return out;}finally{db.close();}}
const index=async(o:IDBObjectStore):Promise<Slot[]>=>{const x=await wait(o.get('index'));return Array.isArray(x)?x:[];};
/** Which saves are left once a game is stored: pure, so that it can be tested. moves: what goes from one place to another; gone: what is dropped. */
export function shelve(L:Slot[],next:Slot):{list:Slot[];move:[string,string]|null;gone:string[]}{let list=L.filter(x=>x.key!==next.key),move:[string,string]|null=null;const was=L.find(x=>x.key===next.key);
 if(next.kind==='auto'){if(was&&was.game!==next.game){const key='old-'+was.at;move=[next.key,key];list=list.filter(x=>!(x.kind==='old'&&x.game===was.game));list.push({...was,key,kind:'old'});}
  /* a game taken up again leaves the shelf */list=list.filter(x=>!(x.kind==='old'&&x.game===next.game));}
 const old=list.filter(x=>x.kind==='old').sort((a,b)=>b.at-a.at);for(const x of old.slice(SHELF))list=list.filter(y=>y!==x);list.push(next);const keep=new Set(list.map(x=>x.key));return {list,move,gone:L.filter(x=>!keep.has(x.key)).map(x=>x.key)};}
/** A game kept by hand is squeezed to a small part of its size where the browser can do that; anywhere else it stays plain text. */
export async function squeeze(text:string|Blob):Promise<string|Blob>{try{if(typeof CompressionStream==='undefined')return text;return await new Response(new Blob([text]).stream().pipeThrough(new CompressionStream('gzip'))).blob();}catch{return text;}}
/** Reads a stored game, squeezed or not. */
export async function unsqueeze(v:string|Blob):Promise<string>{if(typeof v==='string')return v;const h=new Uint8Array(await v.slice(0,2).arrayBuffer());return h[0]===31&&h[1]===139?new Response(v.stream().pipeThrough(new DecompressionStream('gzip'))).text():v.text();}
export async function saveLocal(text:string|Blob,slot?:Omit<Slot,'key'>):Promise<void>{const go=(t:string|Blob)=>store('readwrite',async o=>{const key=!slot||slot.kind==='auto'?'autosave':'hand-'+slot.game;if(slot){let L=await index(o);/* a game saved before there was a list */if(key==='autosave'&&!L.some(x=>x.key===key)&&await wait(o.count('autosave')))L=[...L,{key,kind:'auto',game:'earlier',ruler:'An earlier game',town:'',year:0,at:1}];
   const r=shelve(L,{...slot,key});if(r.move){const v=await wait(o.get(r.move[0]));if(v!==undefined)await wait(o.put(v,r.move[1]));}for(const k of r.gone)await wait(o.delete(k));await wait(o.put(r.list,'index'));}await wait(o.put(t,key));});
 try{await go(text);}catch(e){/* a browser that cannot store files gets the text */if(typeof text==='string')throw e;await go(await unsqueeze(text));}}
export async function loadLocal(key='autosave'):Promise<string>{const got:any=await store('readonly',o=>wait(o.get(key)));if(!got)throw Error('No local save yet.');return unsqueeze(got);}
export const slots=():Promise<Slot[]>=>store('readonly',async o=>{const L=await index(o);if(!L.some(x=>x.key==='autosave')&&await wait(o.count('autosave')))L.push({key:'autosave',kind:'auto',game:'earlier',ruler:'Your last game',town:'',year:0,at:1});return L.sort((a,b)=>b.at-a.at);});
export const dropSlot=(key:string)=>store('readwrite',async o=>{await wait(o.put((await index(o)).filter(x=>x.key!==key),'index'));await wait(o.delete(key));});
