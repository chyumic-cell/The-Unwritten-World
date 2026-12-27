import {VERSION,setGrid,setWrap,wrapOf} from './core.js';
import {validate} from './politics.js';
// Saves hold the whole world, so worlds made by the previous generator still load.
const READS=[VERSION,'world-1.3','world-1.2'];
const types={Float32Array,Float64Array,Int32Array,Uint8Array};
// The shape of the land never changes once made, so it is packed once and the packed text kept for every later save.
const packed=new WeakMap            ();
const base64=(v    )=>{const bytes=new Uint8Array(v.buffer,v.byteOffset,v.byteLength);let s='';for(let i=0;i<bytes.length;i+=8190)s+=btoa(String.fromCharCode(...bytes.subarray(i,i+8190)));return s;};
const typedText=(v    )=>`{"$typed":"${v.constructor.name}","data":"${base64(v)}"}`;
// Typed arrays are taught how to be written only while a piece is being written: asking about every value is far slower.
const TYPED=Object.getPrototypeOf(Uint8Array.prototype);
const inner=(v    )                 =>{TYPED.toJSON=function(){return {$typed:this.constructor.name,data:base64(this)};};try{return JSON.stringify(v);}finally{delete TYPED.toJSON;}};
const landOf=(state    )=>{const w=state?.world;return new Set     (w?[w.height,w.rain,w.biome,w.zones,...(Array.isArray(w.fields)?w.fields:[])].filter(x=>ArrayBuffer.isView(x)):[]);};
/** Packs a save piece by piece, pausing between pieces. Nothing in the world may change until it is done. */
function* pieces(state    )                              {const land=landOf(state),out         =[];
 function* put(v    ,deep       )                          {
  if(ArrayBuffer.isView(v)){if(!land.has(v)){out.push(typedText(v));return;}let t=packed.get(v);if(!t){yield;packed.set(v,t=typedText(v));yield;}out.push(t);return;}
  if(v===null||typeof v!=='object'||typeof v.toJSON==='function'){out.push(inner(v)??'null');return;}
  if(Array.isArray(v)){if([...land].some(x=>v.includes(x))){out.push('[');for(let i=0;i<v.length;i++){if(i)out.push(',');yield* put(v[i],deep+1);}out.push(']');return;}
   if(v.length<=60){out.push(inner(v) );return;}
   out.push('[');for(let i=0;i<v.length;i+=60){if(i)out.push(',');out.push(inner(v.slice(i,i+60)) .slice(1,-1));yield;}out.push(']');return;}
  const keys=Object.keys(v);let first=true;out.push('{');
  if(deep<4&&keys.length<=300)for(const k of keys){const x=v[k];if(x===undefined||typeof x==='function'||typeof x==='symbol')continue;out.push((first?'':',')+JSON.stringify(k)+':');first=false;if(x!==null&&typeof x==='object'){yield* put(x,deep+1);yield;}else out.push(inner(x) );}
  else for(let i=0;i<keys.length;i+=60){const part    ={};for(const k of keys.slice(i,i+60))Object.defineProperty(part,k,{value:v[k],enumerable:true});const t=inner(part) .slice(1,-1);if(t){out.push((first?'':',')+t);first=false;}yield;}
  out.push('}');}
 out.push(`{"format":1,"generator":${JSON.stringify(VERSION)},"state":`);yield* put(state,0);out.push('}');return out;}
export function* packSteps(state    )                            {const out=yield* pieces(state);yield;return out.join('');}
/** The same save as a file of bytes, made a megabyte at a time: storing one enormous text stops the screen, storing a file does not. */
export function* fileSteps(state    )                          {const out=yield* pieces(state),parts       =[],MB=1<<20;let hold         =[],size=0;const flush=()=>{parts.push(new Blob(hold));hold=[];size=0;};
 for(const t of out)for(let i=0;i<t.length;i+=MB){const q=t.length>MB?t.slice(i,i+MB):t;hold.push(q);size+=q.length;if(size>=MB){flush();yield;}}
 if(hold.length)flush();return new Blob(parts,{type:'application/json'});}
export function encode(state    ){const it=packSteps(state);for(;;){const x=it.next();if(x.done)return x.value;}}
// Reads the text plainly and then swaps the packed land back in: asking about every single value on the way was slow.
function unpack(v    )    {if(v===null||typeof v!=='object')return v;if(v.$typed){const C=(types       )[v.$typed];if(!C||typeof v.data!=='string')throw Error('Invalid typed buffer');const raw=atob(v.data),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);const made=new C(bytes.buffer);/* the land comes with its packed text: no need to pack it again */if(raw.length>50000)packed.set(made,`{"$typed":"${v.$typed}","data":"${v.data}"}`);return made;}
 if(Array.isArray(v)){for(let i=0;i<v.length;i++){const x=v[i];if(x!==null&&typeof x==='object'){const y=unpack(x);if(y!==x)v[i]=y;}}return v;}
 for(const k in v){const x=v[k];if(x!==null&&typeof x==='object'){const y=unpack(x);if(y!==x)v[k]=y;}}return v;}
export function decode(text       ){const save=unpack(JSON.parse(text));if(save.format!==1||!READS.includes(save.generator))throw Error('Unsupported save version; this build accepts format 1 / '+VERSION+'. No silent migration.');const s=save.state;if(!s?.world||!READS.includes(s.world.version)||!Array.isArray(s.world.grid)||s.world.height.length!==s.world.grid[0]*s.world.grid[1]||s.world.zones.length!==s.world.height.length)throw Error('Invalid world data');setGrid(s.world.grid[0],s.world.grid[1]);setWrap(wrapOf(s.world));validate(s.world);if(!s.camera||!s.view||!s.world.provinces.some((p    )=>p.id===s.selected))throw Error('Invalid view or selection');return s;}
export function saveLocal(text            )              {return keep(text).catch(async e=>{/* a browser that cannot store files gets the text */if(typeof text==='string')throw e;return keep(await text.text());});}
// The store keeps the game's first name: another name would be another, empty store, and every saved game would seem lost.
function keep(text            ){return new Promise      ((resolve,reject)=>{const request=indexedDB.open('unwritten-age',1);request.onupgradeneeded=()=>request.result.createObjectStore('saves');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('saves','readwrite');tx.objectStore('saves').put(text,'autosave');tx.oncomplete=()=>{db.close();resolve();};tx.onerror=tx.onabort=()=>{db.close();reject(tx.error||Error('The save could not be stored'));};};});}
export function loadLocal(){return new Promise        ((resolve,reject)=>{const request=indexedDB.open('unwritten-age',1);request.onupgradeneeded=()=>request.result.createObjectStore('saves');request.onerror=()=>reject(request.error);request.onsuccess=()=>{const db=request.result,tx=db.transaction('saves'),get=tx.objectStore('saves').get('autosave');get.onsuccess=()=>{db.close();const got=get.result;got?typeof got==='string'?resolve(got):got.text().then(resolve,reject):reject(Error('No local save yet.'));};get.onerror=()=>reject(get.error);};});}
