export const VERSION='world-1.4';
export const COUNTS=[100,200,300,500,750,1000];
export const COUNT_NAMES:Record<number,string>={100:'Few · 100 provinces',200:'200 provinces',300:'300 provinces',500:'500 provinces',750:'Many · 750 provinces',1000:'Teeming · 1,000 provinces'};
export let W=360,H=240,FW=91,FH=61;
// The grid grows with the province count, so a crowded world is physically larger (10 km per cell) rather than more cluttered.
const GRID_SCALE:Record<number,number>={100:1,200:1.3,300:1.5,500:1.8,750:2.1,1000:2.35};
// A planet of small islands is drawn on a bigger globe, so its people have as much room as anybody.
const ROOM:Record<string,number>={'Water world':1.4,'Island chains':1.4,Hothouse:1.18,Archipelago:1.12};
export function gridFor(count:number,pattern=''){const s=Math.min(2.9,(GRID_SCALE[count]||1)*(ROOM[pattern]||1));return [Math.round(360*s/4)*4,Math.round(240*s/4)*4] as [number,number];}
export function setGrid(w:number,h:number){W=w;H=h;FW=Math.ceil(w/4)+1;FH=Math.ceil(h/4)+1;}
// How the world closes on itself, chosen once when it is made: east to west, north to south, both, or neither.
// Distances, neighbours, sea lanes, marches and trade all go the short way across a joined edge.
export const WRAPS:Record<string,string>={none:'No: the edges are the end of the world',ew:'East and west meet',ns:'North and south meet',both:'North and south meet, and east and west meet'};
export const WRAP={x:false,y:false};
export function setWrap(mode:string='none'){WRAP.x=mode==='ew'||mode==='both';WRAP.y=mode==='ns'||mode==='both';}
export const wrapOf=(w:any)=>w?.settings?.wrap||'none';
export const wdx=(d:number)=>WRAP.x?d-W*Math.round(d/W):d;
export const wdy=(d:number)=>WRAP.y?d-H*Math.round(d/H):d;
export const gap=(ax:number,ay:number,bx:number,by:number)=>Math.hypot(wdx(bx-ax),wdy(by-ay));
export const clamp=(n:number,a=0,b=1)=>Math.max(a,Math.min(b,n));
export const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
export function hash(s:string){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
export function rng(seed:string){let a=hash(seed);return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
export function noise(seed:string){const r=rng(seed),t=Float32Array.from({length:65536},r);return (x:number,y:number)=>{let i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);const at=(a:number,b:number)=>t[(a&255)+(b&255)*256];return lerp(lerp(at(i,j),at(i+1,j),u),lerp(at(i,j+1),at(i+1,j+1),u),v)*2-1;};}
export function sample(a:ArrayLike<number>,x:number,y:number,w=W,h=H){x=clamp(x,0,w-1.001);y=clamp(y,0,h-1.001);const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j;return lerp(lerp(a[j*w+i],a[j*w+i+1],u),lerp(a[(j+1)*w+i],a[(j+1)*w+i+1],u),v);}
/* Twenty colours that are easy to tell apart, so every people, tongue and faith reads as its own patch on the map. */
export const palette=['#b8443a','#5a9450','#dcb040','#4a72b0','#cf7a34','#7c4580','#78bcc4','#bb6692','#a6b04c','#e0a8a4','#2c726c','#a696cc','#7f5330','#ece0b4','#64242e','#a4cfa2','#5f5b26','#cba274','#2a3c6c','#8c8e8e'];/* weathered paints: far enough apart to tell, none of them neon */
export function rgb(hex:string){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
export function nationalColor(index:number){const hue=(index*137.50776405)%360,s=.32,l=.54;const f=(n:number)=>{const k=(n+hue/30)%12;return 255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)));};return [f(0),f(8),f(4)];}
export const names=['Avara','Beren','Ceyra','Daven','Esral','Faerin','Gareth','Hesha','Istren','Joval','Kaeri','Lethan','Meren','Nerai','Oshal','Pavel','Querin','Ruvan','Seyla','Taren'];
export const dims=['Culture','Language','Ethnicity','Religion'];
export type Settings={seed:string;count:number;size:number;pattern:string;ocean:number;fragmentation:number;isolation:number;mountains:number;climate:number;resources:number;islands:number;variation:number;variety:number;warmth:number;age:string;demo:boolean;wrap?:string};
export const defaults:Settings={seed:'unwritten-832',count:100,size:10,pattern:'Mixed continents',ocean:.5,fragmentation:.5,isolation:.5,mountains:.55,climate:.5,resources:.5,islands:.5,variation:.6,variety:.7,warmth:.5,age:'mature',demo:false,wrap:'none'};
export class Heap {items:any[]=[];push(v:any){let i=this.items.length;this.items.push(v);while(i){const p=(i-1)>>1;if(this.items[p][0]<=v[0])break;this.items[i]=this.items[p];i=p;}this.items[i]=v;}pop(){const top=this.items[0],v=this.items.pop();if(this.items.length){let i=0;while(i*2+1<this.items.length){let c=i*2+1;if(c+1<this.items.length&&this.items[c+1][0]<this.items[c][0])c++;if(this.items[c][0]>=v[0])break;this.items[i]=this.items[c];i=c;}this.items[i]=v;}return top;}get length(){return this.items.length;}}
export function neighbors(i:number){const x=i%W,y=Math.floor(i/W);return [x>0?i-1:WRAP.x?i+W-1:-1,x<W-1?i+1:WRAP.x?i-W+1:-1,y>0?i-W:WRAP.y?i+W*(H-1):-1,y<H-1?i+W:WRAP.y?x:-1].filter(v=>v>=0);}

// A talent on a bell curve, 0 to beyond 10 (shown as 1 to 100+): most people sit near 50. With a spread of 20 points,
// about 1 in 4 reaches 64, 1 in 10 reaches 76, 1 in 20 reaches 83 and 1 in 100 reaches 97. The worst are as rare as the best, and nothing caps it.
export const rollSkill=(r:()=>number)=>{const z=Math.sqrt(-2*Math.log(Math.max(1e-9,r())))*Math.cos(2*Math.PI*r());return Math.max(.1,5+z*2);};
export const pts=(v:number)=>Math.min(100,Math.max(1,Math.round(v*10)));
// How rare a score is, in words. Thresholds come from the bell curve above.
export const rarity=(v:number)=>{const p=pts(v);return p>=96?'top 1%, a unicorn':p>=83?'top 5%':p>=76?'top 10%':p>=63?'top 25%':p<=3?'bottom 1%':p<=17?'bottom 5%':p<=24?'bottom 10%':p<=37?'bottom 25%':'middling';};
export const rareTag=(v:number)=>{const r=rarity(v);return r==='middling'?'':r.replace(', a unicorn',' ★');};
