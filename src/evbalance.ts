// Every event passes through here before it is shown, so that no answer is plainly right and none plainly wrong, and so that
// the answers touch more than the stability of one town. Each answer ends with something gained and something paid; the
// answers of one event end close in worth; and part of what they move is the thing the event is about: the army's spirit
// in a matter of war, grain and coin on the land, the mayor's loyalty or his hand in the till at court, the whole realm's
// calm in matters of faith and law. Written answers keep their own effects; this only adds and evens out.
export type BFx={coin?:number;food?:number;stab?:number;pop?:number;works?:number;op?:number;mood?:any;morale?:number;nat?:number;loyal?:number;graft?:number;risk?:{p:number;fx:BFx;text:string};act?:string;pair?:number[];skill?:{k:number;v:number};next?:any};
type Opt={key:string;label:string;detail:string;fx:BFx;tone?:string};
const ACTS:Record<string,number>={drill:3,drilllight:1.5,morale:3,desert:-3,muster:2,taxcut:1,fervour:1.5,exile:-1};
// worth of an effect, in points of one town's stability; pop is the town's people, so coin and grain scale with its size
export function worth(fx:BFx,pop:number):number{const P=Math.max(200,pop);let v=0;
 v+=(fx.stab||0)+(fx.nat||0)*3+(fx.coin||0)/(P*.01)+(fx.food||0)/(P*.05)+(fx.works||0)*100+(fx.pop||0)/(P*.01)+(fx.op||0)*.2+(fx.morale||0)*.15+(fx.loyal||0)*.2-(fx.graft||0)*.8+(fx.skill?.v||0)*4;
 if(fx.mood)for(const k of Object.keys(fx.mood))v+=(fx.mood[k]||0)*.3;
 if(fx.act)v+=ACTS[fx.act]??0;if(fx.risk)v+=fx.risk.p*worth(fx.risk.fx,pop);return v;}
// the levers each kind of event may pull, best fitting first
const LEVERS:Record<string,string[]>={War:['morale','coin','nat','loyal'],Court:['loyal','graft','nat','coin'],Land:['food','coin','works','loyal'],Faith:['nat','loyal','coin','morale'],
 People:['loyal','food','graft','nat'],Diplomacy:['op','coin','morale','nat'],Trade:['coin','graft','works','food'],Learning:['works','coin','loyal','nat']};
// one unit of each lever, worth about one point
const UNIT=(k:string,P:number):number=>({coin:P*.01,food:P*.05,works:.01,morale:7,nat:.34,loyal:5,graft:-1.25,op:5,stab:1}as any)[k];
const roundTo=(k:string,v:number)=>k==='coin'||k==='food'?Math.round(v):k==='works'?Math.round(v*1000)/1000:k==='nat'?Math.round(v):Math.round(v);
function add(fx:BFx,k:string,pts:number,P:number){const u=UNIT(k,P);let v=roundTo(k,pts*u);if(!v&&k!=='coin'&&k!=='food'&&k!=='works'&&Math.abs(pts)>=.7)v=Math.sign(pts*u);if(!v)return;(fx as any)[k]=((fx as any)[k]||0)+v;}
const usable=(k:string,c:any)=>k==='morale'?c.armies>0:k==='op'?!!c.other:k==='loyal'||k==='graft'?c.mayor!==false:true;
export function balance(opts:Opt[],cat:string,c:any,seed:number):Opt[]{if(!opts.length)return opts;const P=Math.max(200,c.pop||1000);
 const levers=(LEVERS[cat]||LEVERS.People).filter(k=>usable(k,c));if(!levers.length)return opts;
 const out=opts.map(o=>({...o,fx:structuredClone(o.fx)}));
 out.forEach((o,n)=>{const fx=o.fx,lv=levers[(n+seed)%levers.length];
  // part of a large stability swing goes to the matter itself
  if(Math.abs(fx.stab||0)>=3){const moved=Math.trunc((fx.stab as number)/2);fx.stab=(fx.stab as number)-moved;if(!fx.stab)delete fx.stab;add(fx,lv,moved,P);}
  // something gained and something paid
  const parts=partsOf(fx,P);if(!parts.some(x=>x>.4))add(fx,lv,1.5,P);if(!parts.some(x=>x<-.4)&&!fx.risk)add(fx,levers[(n+seed+1)%levers.length],-1.5,P);});
 // and close in worth: answers far behind the best are given a little more of what they stand for
 const W=out.map(o=>worth(o.fx,P)),top=Math.max(...W);
 out.forEach((o,n)=>{const gap=top-W[n];if(gap>2.5)add(o.fx,levers[(n+seed+2)%levers.length],Math.min(6,gap-1.5),P);});
 return out;}
function partsOf(fx:BFx,P:number):number[]{const L:number[]=[];for(const k of ['stab','nat','coin','food','works','pop','op','morale','loyal','graft']){const v=(fx as any)[k];if(v)L.push(worth({[k]:v} as any,P));}
 if(fx.mood)for(const k of Object.keys(fx.mood))if(fx.mood[k])L.push(fx.mood[k]*.3);if(fx.act&&ACTS[fx.act])L.push(ACTS[fx.act]);if(fx.skill)L.push(fx.skill.v*4);if(fx.risk)L.push(fx.risk.p*worth(fx.risk.fx,P));return L;}
