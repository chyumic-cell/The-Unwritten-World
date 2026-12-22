// Roads that grow out of use. Every pair of neighbouring provinces builds up traffic each month, from how many
// people live at both ends and how their rulers get on: one realm, trade partners, plain peace, or war. Traffic
// that keeps coming wears a dirt path into a road, then a paved road, then a highway; a road nobody uses fades.
import {sovereign,capitalOf} from './game.ts';
import {atWar,ensureWar,pathTo} from './war.ts';
import {hasDeal,blocked,dealValue,ensureTrade} from './trade.ts';
import {opinion} from './events.ts';import {ensureGoods,contractWorth} from './goods.ts';

export const ROAD_NAMES=['no road','field track','dirt road','gravel road','small paved road','main road','highway','big highway'];
export const TOP=ROAD_NAMES.length-1;
// The worn traffic at which each kind of road appears, and how much quicker each makes a march by land.
export const ROAD_AT=[0,15,70,220,520,1100,2000,3600];
export const ROAD_PACE=[1,.95,.9,.85,.78,.72,.64,.58];
const FADE=.99,PER=300;
// wear: the traffic worn into each way now. peak: the best road ever built there; it is never lost, only left to
// crumble, so a highway on a border that closed stays as a broken highway with a track running over it.
export type Roads={wear:Record<string,number>;peak:Record<string,number>;ver:number;passages?:Record<string,number>};
const key=(a:number,b:number)=>a<b?a+'-'+b:b+'-'+a;
// Each world remembers its game's roads, so a march can be timed from the world alone.
const BY_WORLD=new WeakMap<object,Roads>();

export const levelOf=(v:number)=>{let l=0;while(l<TOP&&v>=ROAD_AT[l+1])l++;return l;};
export function roadLevel(w:any,a:number,b:number){const R=BY_WORLD.get(w);if(!R)return 0;const k=key(a,b);return Math.max(levelOf(R.wear[k]||0),(R.peak[k]||0)>=4?1:0);} // a broken road still helps a little
export const roadPace=(w:any,a:number,b:number)=>ROAD_PACE[roadLevel(w,a,b)];

// How much a month of ordinary life sends along the way between provinces a and b.
// A road never crosses into a realm that is hostile to you: across a border it is kept up only by realms that are not at war or on cold terms
// (trade partners most of all), and when a realm splits, the roads between its halves are left to crumble while each half builds its own.
export const friendly=(g:any,ra:string,rb:string)=>ra===rb||!atWar(g,ra,rb)&&!blocked(g,ra,rb)&&(hasDeal(g,ra,rb)||opinion(g,ra,rb)>-25&&opinion(g,rb,ra)>-25);
export function traffic(s:any,a:number,b:number){const w=s.world,g=s.sim.game,P=w.provinces,ra=sovereign(w,a),rb=sovereign(w,b);
 const k=ra===rb?1:!friendly(g,ra,rb)?0:hasDeal(g,ra,rb)?.8:.25;return k*Math.sqrt(Math.max(0,P[a].population)*Math.max(0,P[b].population))/PER;}

// A new world starts with a fifth of the wear its traffic would bring: tracks and dirt roads, a little gravel.
export function ensureRoads(s:any):Roads{const g=s.sim.game,w=s.world;let R=g.roads as Roads|undefined;
 if(!R){R={wear:{},peak:{},ver:0};for(const e of w.edges){const v=Math.round(traffic(s,e.a,e.b)*20);if(v>0)R.wear[key(e.a,e.b)]=v;}g.roads=R;}
 R.peak??={};for(const [k,v] of Object.entries(R.wear)){const l=levelOf(v);if(l>(R.peak[k]||0))R.peak[k]=l;}
 BY_WORLD.set(w,R);return R;}

// A road is built for need, not for age: the best road a way can reach is set by the traffic it carries every
// month (wear settles near 100 months of it); the years only decide how soon it gets there, about ten.
// Goods of every running trade deal go along the real route between the two capitals, so a busy trade corridor
// becomes a highway and a quiet border stays a dirt path however old it is.
const tradeRoutes=new WeakMap<any,Map<string,number[]>>();
export function roadsMonth(s:any){const w=s.world,g=s.sim.game,R=ensureRoads(s),marched=new Map<string,number>();
 let TR=tradeRoutes.get(g);if(!TR)tradeRoutes.set(g,TR=new Map());const year=Math.floor(s.sim.day/360);
 const route=(x:string,y:string)=>{const ca=capitalOf(w,g,x),cb=capitalOf(w,g,y),k=ca+'>'+cb+'@'+year+'/'+w.revision+'/'+R.ver;let p=TR.get(k);if(!p){p=pathTo(w,ca,cb,(i:number)=>{const r=sovereign(w,i);return r!==x&&r!==y&&!(friendly(g,x,r)&&friendly(g,y,r));})||[];TR.set(k,p);}return {p,ca};};
 const haul=(x:string,y:string,goods:number)=>{const {p,ca}=route(x,y);let at=ca;for(const n of p){marched.set(key(at,n),(marched.get(key(at,n))||0)+goods);at=n;}};
 for(const d of ensureTrade(g).deals){if(blocked(g,d.a,d.b))continue;haul(d.a,d.b,dealValue(s,d.a,d.b)/8);}
 // what the contracts carry, goods for coin or goods for goods, travels the same way: the bigger the shipment, the busier the road
 for(const d of ensureGoods(g,w).deals){if(blocked(g,d.from,d.to))continue;haul(d.from,d.to,contractWorth(s,d)/8);}
 for(const [k,n] of Object.entries(R.passages||{}))marched.set(k,(marched.get(k)||0)+n);R.passages={};
 let changed=false;
 for(const e of w.edges){const k=key(e.a,e.b),old=R.wear[k]||0;const tr=traffic(s,e.a,e.b),closed=tr===0&&sovereign(w,e.a)!==sovereign(w,e.b),v=old*(closed?.9:FADE)+tr+(marched.get(k)||0);
  if(levelOf(v)!==levelOf(old))changed=true;if(v<1)delete R.wear[k];else R.wear[k]=Math.round(v*10)/10;if(levelOf(v)>(R.peak[k]||0))R.peak[k]=levelOf(v);}
 if(changed)R.ver++;
 return changed;}

// Every way that has a road, with its kind: for drawing.
// level: the road as it is used now; peak: the best it was built to. peak above level means the rest lies broken.
export function roadList(s:any){const R=s.sim.game.roads as Roads|undefined,out:{a:number;b:number;level:number;peak:number}[]=[];if(!R)return out;
 for(const [k,p] of Object.entries(R.peak)){if(!p)continue;const l=levelOf(R.wear[k]||0),[a,b]=k.split('-').map(Number);out.push({a,b,level:l,peak:Math.max(p,l)});}return out;}

// The best road leaving a province, in words, and how many of each kind it has.
export function roadsOf(s:any,i:number){const w=s.world,R=ensureRoads(s),n=ROAD_NAMES.map(()=>0);for(const e of w.edges)if(e.a===i||e.b===i)n[levelOf(R.wear[key(e.a,e.b)]||0)]++;return n;}

export function validateRoads(w:any,g:any){const e:string[]=[],R=g.roads;if(!R)return e;const ok=new Set(w.edges.map((x:any)=>key(x.a,x.b)));
 for(const [k,p] of Object.entries(R.peak||{}))if(!ok.has(k)||!(p>=0&&p<=TOP))e.push('A built road is wrong: '+k);
 for(const [k,v] of Object.entries(R.wear)){if(!ok.has(k))e.push('A road joins provinces that do not touch: '+k);if(!(typeof v==='number'&&v>=0&&isFinite(v)))e.push('A road has a bad wear: '+k);}return e;}

export function recordRoadPassage(s:any,a:number,b:number,people:number){if(!s.world.edges.some((e:any)=>e.a===a&&e.b===b||e.a===b&&e.b===a))return;const R=ensureRoads(s),k=key(a,b);R.passages??={};R.passages[k]=(R.passages[k]||0)+people/200;}
