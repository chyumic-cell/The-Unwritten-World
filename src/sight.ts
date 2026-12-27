import {openOf} from './desk.ts';
import {shipment,shutTo} from './commerce.ts';
import {note} from './trace.ts';
import {embassies} from './missions.ts';
import {chartMarkets,mapQuotes} from './charts.ts';
// What each court can see. One rule for everyone, player and AI alike:
//  - two provinces out from your own land you see clearly;
//  - up to four out you know what is there, but not what is happening (fog of war);
//  - beyond that you know nothing, unless a spy, an army or a protected court is there to see it for you;
//  - while your merchants trade with a court, they see the road there and two provinces around its capital;
//  - a court that trusts you may swap maps: you get what it sees, as it was on the day.
// A sea crossing counts as two provinces. Places the player has once seen are remembered as they were on that day.
// Judging a rival's strength needs a clear view of its capital or a spy inside; otherwise the guess can be a third off.
import {rng,clamp,hash,W} from './core.ts';
import {adjacency} from './sim.ts';
import {routes,isSea,seaPath} from './sea.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.ts';
import {ensureWar,pathTo,legDays,atWar,neighboursOfRealm} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {warPower} from './rivals.ts';
import {wardsOf} from './deals.ts';
import {dealsOf} from './trade.ts';
export const CLEAR=2,KNOWN=4;
const MONTH=30,YEAR=360,UPKEEP=6;
export type Spy={who?:number;id:number;owner:string;at:number;path:number[];left:number;target:number;since:number};
export const ensureSpies=(g:any)=>{g.nextSpy??=1;return (g.spies??=[]) as Spy[];};
// Distance from a set of provinces, up to `max`; 99 where it is further.
export function spread(w:any,from:number[],max=KNOWN){const d=new Uint8Array(w.provinces.length).fill(99),ring:number[][]=Array.from({length:max+1},()=>[]),adj=routes(w);
 for(const i of from){d[i]=0;ring[0].push(i);}
 for(let k=0;k<=max;k++)for(const i of ring[k]){if(d[i]!==k)continue;for(const j of adj[i]){const n=k+(isSea(w,i,j)?2:1);if(n<=max&&n<d[j]){d[j]=n;ring[n].push(j);}}}return d;}
// The same distances as spread, from one place and only as far as max, touching only the places within reach.
export function near(w:any,from:number,max:number){const d=new Map<number,number>([[from,0]]),ring:number[][]=Array.from({length:max+1},()=>[]),adj=routes(w);ring[0].push(from);
 for(let k=0;k<=max;k++)for(const i of ring[k]){if(d.get(i)!==k)continue;for(const j of adj[i]){const n=k+(isSea(w,i,j)?2:1);if(n<=max&&n<(d.get(j)??99)){d.set(j,n);ring[n].push(j);}}}return d;}
// The same, as a list [place, distance, place, distance...] kept for good: the lie of the land never changes, and the same
// roads are looked at from thousands of times a year.
const around=new WeakMap<any,Map<number,number[]>>();
function nearList(w:any,from:number,max:number){const k=routes(w);let m=around.get(k);if(!m)around.set(k,m=new Map());const key=from*8+max;let l=m.get(key);if(!l){l=[];for(const [i,d] of near(w,from,max))l.push(i,d);m.set(key,l);}return l;}
const far=new WeakMap<any,Map<string,Uint8Array>>();
export function reachOf(w:any,rt:string){let m=far.get(w);if(!m)far.set(w,m=new Map());let d=m.get(rt);if(!d)m.set(rt,d=spread(w,realm(w,rt)));return d;}
export const spyIn=(s:any,a:string,b:string)=>((s.sim.game.spies||[]) as Spy[]).some(x=>x.owner===a&&!x.path.length&&sovereign(s.world,x.at)===b);
// Does a clear view of b's court exist for a?
export const insight=(s:any,a:string,b:string)=>a===b||embassies(s,a).some((x:any)=>x.host===b)||reachOf(s.world,a)[capitalOf(s.world,s.sim.game,b)]<=CLEAR||spyIn(s,a,b)||(s.sim.game.visits?.[b]||0)>s.sim.day&&!!s.sim.game.player&&playerRoot(s.world,s.sim.game)===a;
// Has a ever heard of b? Realms further than four provinces away are only known through spies.
export const knows=(s:any,a:string,b:string)=>{if(a===b)return true;const w=s.world,d=reachOf(w,a);if(realm(w,b).some((i:number)=>d[i]<=KNOWN)||spyIn(s,a,b))return true;const g=s.sim.game;if(realm(w,b).some((i:number)=>g.knowledge?.[a]?.[i]?.o===b))return true;return !!g.player&&!g.player.over&&playerRoot(w,g)===a&&met(s,b);};
// The error in a's guess about b: steady for a year, up to 30% either way.
export const blur=(s:any,a:string,b:string)=>insight(s,a,b)?1:.7+.6*hash(`${s.world.settings.seed}/${a}/${b}/${Math.floor(s.sim.day/YEAR)}`)/4294967296;
export const judged=(s:any,a:string,b:string)=>warPower(s,b)*blur(s,a,b);
// ---- the player's map -----------------------------------------------------------------------------------------------
export type Memory={cost?:number;o:string;c:number;n:string;d:number};
export type Sight={lv:Uint8Array;stale:Uint8Array;seen:(Memory|null)[]};
// Actor-specific charts are updated by simulation/actions, never by painting a map.
// A court's fog is kept until something that lifts or drops it changes: its land, its armies, spies, embassies, wards or trade roads.
const fog=new WeakMap<any,Map<string,{sig:string;lv:Uint8Array}>>();
export function directSight(s:any,rt:string,keep=false):Uint8Array {const w=s.world,g=s.sim.game,E=embassies(s,rt).map((x:any)=>({host:x.host,at:x.at,cap:capitalOf(w,g,x.host)})),A:number[]=[],S:number[][]=[],V=wardsOf(g,rt),T=tradeSight(s,rt,keep);
 for(const a of g.war?.armies||[])if(a.owner===rt)A.push(a.at);for(const x of g.spies||[])if(x.owner===rt)S.push([x.at,x.path.length?0:1]);
 const loose=T.some(x=>x.road&&x.road.n<0),sig=E.map((x:any)=>x.host+'.'+x.at+'.'+x.cap).join()+'|'+A.join()+'|'+S.join(';')+'|'+V.join()+'|'+T.map(x=>x.road?'r'+x.road.n:x.at).join();
 let M=fog.get(w);if(!M)fog.set(w,M=new Map());/* new borders make a new world, and so new fog */const old=M.get(rt);if(old&&!loose&&old.sig===sig)return old.lv.slice();
 const lv=Uint8Array.from(reachOf(w,rt),x=>x<=CLEAR?2:x<=KNOWN?1:0);
 // what one army, spy or caravan sees: only the few places around it are visited, not the whole map
 const looked=new Set<number>(),eye=(at:number,ring:number)=>{const key=at*8+ring;if(looked.has(key))return;looked.add(key);const L=nearList(w,at,ring+1);for(let k=0;k<L.length;k+=2){const v=L[k+1]<=ring?2:1;if(v>lv[L[k]])lv[L[k]]=v;}};
 for(const x of E){lv[x.cap]=2;lv[x.at]=2;for(const i of adjacency(w)[x.cap])if(sovereign(w,i)===x.host)lv[i]=Math.max(lv[i],1);}
 for(const at of A)eye(at,1);for(const [at,ring] of S)eye(at,ring);for(const o of V)for(const i of realm(w,o))lv[i]=2;
 for(const x of T)if(x.road)for(const i of x.road.p)eye(i,0);else eye(x.at,x.ring);
 if(!loose)M.set(rt,{sig,lv:lv.slice()});return lv;
}
export const sharingMaps=(s:any,a:string,b:string)=>!!s.sim.game.mapLinks?.some((l:any)=>l.a===a&&l.b===b||l.a===b&&l.b===a)&&!atWar(s.sim.game,a,b);
export function sharedSight(s:any,rt:string,keep=false){const lv=directSight(s,rt,keep);for(const l of s.sim.game.mapLinks||[]){const other=l.a===rt?l.b:l.b===rt?l.a:null;if(!other||!sharingMaps(s,rt,other)||!realm(s.world,other).length)continue;const eye=directSight(s,other,keep);for(let i=0;i<lv.length;i++)lv[i]=Math.max(lv[i],eye[i]);}return lv;}
export const memoryAt=(s:any,i:number):Memory=>{const w=s.world,g=s.sim.game,o=sovereign(w,i);return {o,c:w.nodes[o].color,n:realmName(w,g,o),d:s.sim.day};};
// One map of the whole world a day: who holds each place, its name and colour, found once for everyone. What each court
// gets is only the part its fog lets it see.
let whole:{w:any;g:any;d:number;at:Memory[]}|null=null;
function worldMap(s:any){const w=s.world,g=s.sim.game,d=s.sim.day;if(!whole||whole.w!==w||whole.g!==g||whole.d!==d)whole={w,g,d,at:[]};return whole.at;}
export function recordKnowledge(s:any,only?:string[]){const w=s.world,g=s.sim.game,K=g.knowledge??={},ids=only||[...new Set(w.provinces.map((_:any,i:number)=>sovereign(w,i)))] as string[];
 if(g.player&&g.seen&&!K[playerRoot(w,g)!])K[playerRoot(w,g)!]=Object.fromEntries(g.seen.map((q:any,i:number)=>[i,q]).filter((x:any)=>x[1]));
 for(const rt of ids){if(!realm(w,rt).length)continue;const M=worldMap(s);const chart=K[rt]??={},lv=sharedSight(s,rt,true);for(let i=0;i<lv.length;i++)if(lv[i]){const q=M[i]??=memoryAt(s,i),old=chart[i];if(old){old.o=q.o;old.c=q.c;old.n=q.n;old.d=q.d;}else chart[i]={...q,cost:undefined};if(g.fragments?.[i]&&g.player&&rt===playerRoot(w,g))delete g.fragments[i];}}
 g.mapLinks=(g.mapLinks||[]).filter((l:any)=>realm(w,l.a).length&&realm(w,l.b).length&&!atWar(g,l.a,l.b));
}
// While one screen is being drawn nothing in the world changes, so what you can see is worked out once for all of it.
let held:{s:any;v?:Sight|null}|null=null;
export function glance<T>(s:any,draw:()=>T):T{if(held?.s===s)return draw();const was=held;held={s};try{return draw();}finally{held=was;}}
export function playerSight(s:any):Sight|null{if(held?.s!==s)return lookOut(s);if(held!.v===undefined)held!.v=lookOut(s);return held!.v!;}
function lookOut(s:any):Sight|null {const w=s.world,g=s.sim.game;if(w.settings.demo||g.player?.over||!g.player&&g.start===undefined)return null;
 const rt=g.player?playerRoot(w,g):null,lv=rt?sharedSight(s,rt):Uint8Array.from(spread(w,[g.start]),d=>d<=CLEAR?2:d<=KNOWN?1:0),stale=new Uint8Array(lv.length),seen:(Memory|null)[]=new Array(lv.length).fill(null),chart=rt?g.knowledge?.[rt]:null;
 for(let i=0;i<lv.length;i++){const old=chart?.[i]||g.seen?.[i]||g.fragments?.[i];if(lv[i])seen[i]=memoryAt(s,i);else if(old){lv[i]=1;stale[i]=1;seen[i]=old;}}
 return {lv,stale,seen};
}
// Where a court's merchants are on the road: every province on the way to each partner they trade with, and the
// partner's capital, which they see two provinces around. Trade cut off by war or sanctions sees nothing.

// The road of a deal is found once and kept with the deal. It is looked for again only when it no longer serves: a capital has
// moved, or a land on the way is at war with, or closed to, one of the two. Only the simulation keeps roads (keep); a
// screen that asks changes nothing.
type Road={n:number;p:number[];t?:number};
function roadOf(s:any,x:any,a:string,b:string,keep:boolean,shut:Map<string,Set<string>>):Road|null{const w=s.world,g=s.sim.game,no=(p:string)=>{let v=shut.get(p);if(!v)shut.set(p,v=shutTo(g,p));return v;};if(no(a).has(b))return null;
 const r=x.road as Road|undefined;if(r){if(!r.p.length){if(s.sim.day-(r.t||0)<YEAR/2)return null;}else if(r.p[0]===capitalOf(w,g,a)&&r.p[r.p.length-1]===capitalOf(w,g,b)&&!r.p.some(i=>{const h=sovereign(w,i);return h!==a&&h!==b&&(no(a).has(h)||no(b).has(h));}))return r;}
 const p=shipment(s,a,b,1).path.slice(),v:Road={n:keep?(g.roadN=(g.roadN||0)+1):-1,p,t:s.sim.day};if(keep)x.road=v;return p.length?v:null;}
// Can goods still travel for this deal? The road kept with it is enough while it is open; only a broken one is looked for again.
export function roadOpen(s:any,x:any,a:string,b:string):boolean{const w=s.world,g=s.sim.game,r=x.road as Road|undefined;
 if(r?.p.length&&r.p[0]===capitalOf(w,g,a)&&r.p[r.p.length-1]===capitalOf(w,g,b)){const A=shutTo(g,a);if(A.has(b))return false;const B=shutTo(g,b);if(!A.size&&!B.size)return true;let ok=true;for(const i of r.p){const h=sovereign(w,i);if(h!==a&&h!==b&&(A.has(h)||B.has(h))){ok=false;break;}}if(ok)return true;}
 return shipment(s,a,b,1).path.length>0;}
export function tradeSight(s:any,rt:string,keep=false):{at:number;ring:number;road?:Road}[]{const w=s.world,g=s.sim.game,out:{at:number;ring:number;road?:Road}[]=[],shut=new Map<string,Set<string>>();
 for(const d of g.goods?.deals||[])if((d.from===rt||d.to===rt)&&d.delivered!==undefined&&s.sim.day-d.delivered<30){const r=roadOf(s,d,d.from,d.to,keep,shut);if(r)out.push({at:-1,ring:0,road:r});}
 for(const d of dealsOf(g,rt)){const r=roadOf(s,d,d.a,d.b,keep,shut);if(r){out.push({at:-1,ring:0,road:r});out.push({at:capitalOf(w,g,d.a===rt?d.b:d.a),ring:2});}}return out;}
// Swapping maps: they must trust you a little, not be at war with you, and not have swapped in the last three years.
export function mapRefusal(s:any,from:string,to:string):string|null{const g=s.sim.game;if(from===to)return 'Choose another country.';if(atWar(g,from,to))return 'You are at war with them.';if(!knows(s,from,to))return 'Your two countries have never met.';
 const last=g.mapSwaps?.[[from,to].sort().join('|')];if(last!==undefined&&s.sim.day-last<YEAR*3)return `You swapped maps with them ${Math.max(1,Math.round((s.sim.day-last)/YEAR))} year${Math.round((s.sim.day-last)/YEAR)===1?'':'s'} ago; they will not again for three years.`;
 const op=opinion(g,to,from);if(op<0)return `They do not trust you enough to show you their maps (opinion ${Math.round(op)}, needs 0).`;return null;}
export function swapMaps(s:any,to:string){const w=s.world,g=s.sim.game,pr=playerRoot(w,g);if(!pr)throw Error('No campaign');const no=mapRefusal(s,pr,to);if(no)throw Error(no);
 const {out,incoming}=mapQuotes(s,pr,to),net=incoming.coin-out.coin;
 if(!incoming.coin&&!out.coin)throw Error("Neither country has new places to exchange.");
 if(net&&!pay(s,net>0?pr:to,Math.abs(net)))throw Error(net>0?'You cannot afford this exchange.':'They cannot afford this exchange.');
 if(net)g.treasury[capitalOf(w,g,net>0?to:pr)]+=Math.abs(net);
 recordKnowledge(s,[pr,to]);const A=g.knowledge[pr],B=g.knowledge[to],a=structuredClone(A),b=structuredClone(B);let fresh=0,returned=0;
 for(const [i,q] of Object.entries(b) as [string,Memory][]){if(!A[i]||q.d>A[i].d){if(!A[i])fresh++;A[i]={...q};}}
 for(const [i,q] of Object.entries(a) as [string,Memory][]){if(!B[i]||q.d>B[i].d){if(!B[i])returned++;B[i]={...q};}}
 (g.mapSwaps??={})[[pr,to].sort().join('|')]=s.sim.day;g.mapSwapN=(g.mapSwapN||0)+1;addOpinion(g,to,pr,3);
 const name=realmName(w,g,to),msg=`Maps swapped with ${name} (balance ${-net} coin): ${fresh} new places on your chart; ${returned} on theirs. Newer reports replace older ones. This is a snapshot, not live sight.`;notify(g,s.sim,'diplomacy',g.player.prov,msg);return msg;}
export function shareMaps(s:any,to:string,enable:boolean){const g=s.sim.game,pr=playerRoot(s.world,g);if(!pr)throw Error('No campaign');
 if(!enable){recordKnowledge(s,[pr,to]);g.mapLinks=(g.mapLinks||[]).filter((l:any)=>!([l.a,l.b].includes(pr)&&[l.a,l.b].includes(to)));return 'Live map sharing ended. Your last reports remain on the chart.';}
 if(pr===to||!realm(s.world,to).length)throw Error('Choose another country.');if(atWar(g,pr,to))throw Error('You are at war.');if(!knows(s,pr,to)||opinion(g,to,pr)<20)throw Error('Live sharing needs a known country with opinion 20 or more.');
 if(!sharingMaps(s,pr,to))(g.mapLinks??=[]).push({a:pr,b:to,since:s.sim.day});recordKnowledge(s,[pr,to]);return 'Live map sharing agreed. Both countries see each other’s current reports until either ends it or war breaks out.';}
export const levelOf=(s:any,i:number)=>{const v=playerSight(s);return v?v.lv[i]:2;};
export const met=(s:any,rt:string)=>{const v=playerSight(s);return !v||realm(s.world,rt).some((i:number)=>v.lv[i]>0&&!v.stale[i]||v.stale[i]&&v.seen[i]!.o===rt);};
export function mustKnow(s:any,...list:string[]){for(const rt of list)if(!met(s,rt))throw Error('You have never met that country. Send diplomats or a spy to establish contact.');}
// ---- spies ----------------------------------------------------------------------------------------------------------
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
const wits=(s:any,rt:string)=>{const id=s.sim.leaders[s.world.provinces[capitalOf(s.world,s.sim.game,rt)].id]?.id;return s.sim.people[(id??0)-1]?.sk?.[3]??4;};
export const spyLimit=(s:any,rt:string)=>2+Math.floor(wits(s,rt)/3);
export const spiesOf=(g:any,rt:string)=>ensureSpies(g).filter(x=>x.owner===rt&&!x.who); // a spymaster in the field is not one of the paid spies
const days=(w:any,a:number,b:number)=>Math.max(1,Math.round(legDays(w,a,b)*.6));
const trip=(w:any,from:number,path:number[])=>{let t=0,p=from;for(const q of path){t+=days(w,p,q);p=q;}return t;};
export const purse=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
export function pay(s:any,rt:string,sum:number){const g=s.sim.game,w=s.world;if(purse(s,rt)<sum)return false;let due=sum;for(const i of [capitalOf(w,g,rt),...realm(w,rt)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}return true;}
export function spyOffer(s:any,rt:string,to:number,from?:number){const w=s.world,at=from??capitalOf(w,s.sim.game,rt),path=pathTo(w,at,to);if(!path)return null;return {path,days:trip(w,at,path),cost:from===undefined?40+path.length*6:0,upkeep:UPKEEP};}
export function sendSpy(s:any,rt:string,to:number){const g=s.sim.game,w=s.world,L=ensureSpies(g);if(!w.provinces[to])throw Error('No such place');if(sovereign(w,to)===rt)throw Error('That is your own land.');
 if(spiesOf(g,rt).length>=spyLimit(s,rt))throw Error(`Your ruler's intelligence allows ${spyLimit(s,rt)} spies. Recall one first.`);const q=spyOffer(s,rt,to);if(!q||!q.path.length)throw Error('There is no way to get there.');if(!pay(s,rt,q.cost))throw Error(`Sending a spy there costs ${q.cost} coin.`);
 const at=capitalOf(w,g,rt),x:Spy={id:g.nextSpy++,owner:rt,at,path:q.path,left:days(w,at,q.path[0]),target:to,since:s.sim.day};L.push(x);return {spy:x,...q};}
export function moveSpy(s:any,rt:string,id:number,to:number){const g=s.sim.game,w=s.world,x=ensureSpies(g).find(q=>q.id===id&&q.owner===rt);if(!x)throw Error('No such spy');if(x.at===to)throw Error('Your spy is already there.');const q=spyOffer(s,rt,to,x.at);if(!q||!q.path.length)throw Error('There is no way to get there.');x.path=q.path;x.left=days(w,x.at,q.path[0]);x.target=to;return q;}
export function recallSpy(s:any,rt:string,id:number){const L=ensureSpies(s.sim.game),k=L.findIndex(q=>q.id===id&&q.owner===rt);if(k<0)throw Error('No such spy');L.splice(k,1);return 'Your spy slipped away and came home.';}
// Chance each month that a spy is found out: a clever court catches more, a clever master loses fewer.
export function risk(s:any,x:Spy){const o=sovereign(s.world,x.at);if(o===x.owner||wardsOf(s.sim.game,x.owner).includes(o))return 0;const g=s.sim.game,watch=g.player&&!g.player.over&&playerRoot(s.world,g)===o&&(g.officers?.spymaster?.works||[]).some((q:any)=>q.job==='guard')?s.sim.people[g.officers.spymaster.id-1].sk[3]*.012:0;
 return watch+clamp(.03+wits(s,o)*.003-(x.who?s.sim.people[x.who-1].sk[3]*1.5:wits(s,x.owner))*.003+(atWar(s.sim.game,o,x.owner)?.02:0),.008,.08)*(x.path.length?.5:1);}
export function report(s:any,rt:string,i:number){const w=s.world,g=s.sim.game,o=sovereign(w,i),W=ensureWar(g),men=W.armies.filter((a:any)=>a.owner===o).reduce((t:number,a:any)=>t+a.str,0),foes=openOf(W.wars).filter((x:any)=>x.open&&(x.a===o||x.b===o)).map((x:any)=>x.a===o?x.b:x.a);
 return {root:o,name:nm(s,o),size:realm(w,o).length,soldiers:men,coin:Math.round(purse(s,o)),foes:foes.map((f:string)=>met(s,f)?nm(s,f):'a country you do not know'),opinion:Math.round(opinion(g,o,rt)),plots:(g.coalition?.members||[]).includes(o)};}
// Every court's charts are brought up to date once a month, a thirtieth of the courts each day, so no single day stalls the game.
const slot=(rt:string)=>{let h=0;for(let k=0;k<rt.length;k++)h=(h*31+rt.charCodeAt(k))|0;return Math.abs(h)%30;};
// Water the player's people have crossed stays on their map: each fleet's whole voyage, and the sea lanes their trade uses.
// Kept as a list of water cells (every third cell of each route); the renderer clears the fog a little way around them.
export function chartWater(s:any,a:number,b:number){const g=s.sim.game,w=s.world;g.wake??=[];g.wakeOf??={};const key=a<b?a+'/'+b:b+'/'+a;if(g.wakeOf[key])return;const p=seaPath(w,a,b);if(!p)return;g.wakeOf[key]=1;for(const [x,y] of p)g.wake.push(y*W+x);}
function wakeDay(s:any){const g=s.sim.game,w=s.world;if(!g.player||g.player.over)return;const pr=playerRoot(w,g);
 /* Fleets and merchants sail along the edge of the black and never lift it: only explorers chart the open sea (charts.ts). */
 void pr;}
export function spiesDay(s:any){wakeDay(s);const g=s.sim.game,today=s.sim.day%30,pr0=g.player&&!g.player.over?playerRoot(s.world,g):null;const watchers=[...new Set([/* your own map is refreshed every fifth day while you have spies or marching armies; the computers' once a month, like the rest of their affairs */...(g.spies||[]).map((x:any)=>x.owner).filter((o:string)=>o===pr0&&(slot(o)+s.sim.day)%5===0),...(g.war?.armies||[]).filter((x:any)=>x.owner===pr0&&x.path.length&&(slot(x.owner)+s.sim.day)%5===0/* daily, it froze the game in wartime */).map((x:any)=>x.owner),...[...new Set(s.world.provinces.map((_:any,i:number)=>sovereign(s.world,i)))].filter((rt:any)=>slot(rt)===today&&(rt===pr0||(Math.floor(s.sim.day/30)+slot(rt))%2===0/* other courts look at their maps every second month */))])] as string[];if(watchers.length)recordKnowledge(s,watchers);if(!g.spies?.length)return;const w=s.world,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 // eyes on the roads: a watched army that sets out for your land is reported once
 if(pr&&s.sim.day%3===0&&ensureWar(g).armies.some((a:any)=>a.owner!==pr&&a.path.length&&sovereign(w,a.path.at(-1))===pr)){const v=playerSight(s);g.told??={};for(const a of ensureWar(g).armies){const to=a.path.at(-1);if(a.owner===pr||to===undefined||sovereign(w,to)!==pr||!atWar(g,a.owner,pr)||v&&v.lv[a.at]<2||g.told[a.id]===to)continue;g.told[a.id]=to;notify(g,s.sim,'spy',a.at,`Seen on the road at ${w.provinces[a.at].name}: about ${(Math.round(a.str/50)*50).toLocaleString('en-US')} soldiers of ${nm(s,a.owner)}, marching for ${w.provinces[to].name}.`);}}
 for(const x of g.spies as Spy[]){if(!x.path.length||--x.left>0)continue;x.at=x.path.shift()!;if(x.path.length){x.left=days(w,x.at,x.path[0]);continue;}
  if(x.owner===pr){const o=sovereign(w,x.at);if(o!==pr){const q=report(s,pr!,x.at);notify(g,s.sim,'spy',x.at,`Your spy reached ${w.provinces[x.at].name}, land of ${q.name}: ${q.size} province${q.size===1?'':'s'}, ${q.soldiers?q.soldiers.toLocaleString('en-US')+' soldiers under arms':'no army standing'}, ${q.coin.toLocaleString('en-US')} coin${q.foes.length?', at war with '+q.foes.join(' and '):''}.`);}}}}
export function spiesMonth(s:any){const g=s.sim.game,w=s.world,sim=s.sim,L=ensureSpies(g),r=rng(w.settings.seed+'/spies/'+sim.day),pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const x of L.slice()){const drop=()=>{const k=L.indexOf(x);if(k>=0)L.splice(k,1);};if(!realm(w,x.owner).length){drop();continue;}
  if(!x.who&&!pay(s,x.owner,UPKEEP)){drop();if(x.owner===pr)notify(g,sim,'spy',g.player.prov,'A spy came home: there was no coin to pay for the work.');continue;}
  const o=sovereign(w,x.at);if(o===x.owner&&!x.path.length&&x.owner!==pr){drop();continue;}
  if(r()<risk(s,x)){drop();addOpinion(g,o,x.owner,-12);if(x.owner===pr)notify(g,sim,'spy',x.at,`Your spy was caught at ${w.provinces[x.at].name}. ${nm(s,o)} thinks less of you for it (−12).`);else if(o===pr)notify(g,sim,'spy',x.at,`Your guards caught a spy at ${w.provinces[x.at].name}. The spy was sent by ${nm(s,x.owner)}.`);continue;}
  // another court's spy that has watched for five years goes home
  if(x.owner!==pr&&sim.day-x.since>YEAR*5)drop();}
 // Other courts send spies too: at a rival next door whose capital they cannot see, or out into the dark.
 const roots=[...new Set(w.provinces.map((_:any,i:number)=>sovereign(w,i)))] as string[];
 for(const a of roots){if(a===pr||r()>.02)continue;if(purse(s,a)<250||spiesOf(g,a).length>=Math.min(2,spyLimit(s,a)))continue;
  const near=neighboursOfRealm(w,a).filter(o=>!insight(s,a,o)).sort((x,y)=>realm(w,y).length-realm(w,x).length)[0];let to=near?capitalOf(w,g,near):-1;
  if(to<0){const d=reachOf(w,a),edge=w.provinces.map((_:any,i:number)=>i).filter((i:number)=>d[i]===KNOWN);if(edge.length)to=edge[Math.floor(r()*edge.length)];}
  if(to>=0){note('spy',{a,to,target:sovereign(w,to)});try{sendSpy(s,a,to);}catch{}}}
 chartMarkets(s);}
export function validateSpies(w:any,g:any){return ((g.spies||[]) as Spy[]).filter(x=>!w.provinces[x.at]||!w.provinces[x.target]).map(x=>'spy place '+x.id);}
// ---- where a campaign begins ------------------------------------------------------------------------------------------
// Any independent town with neighbours will do, but never near the places the last few campaigns began. `past` holds
// earlier starts as fractions of the map.
export function pickStart(s:any,roll:()=>number,past:number[][]=[]){const w=s.world,[W,H]=w.grid,rt=routes(w),adj=adjacency(w),P=w.provinces,all=P.map((_:any,i:number)=>i),ok=(l:number[])=>l.length?l:null,
 fit=ok(all.filter((i:number)=>adj[i].length>=2&&sovereign(w,i)==='g'+i&&s.sim.leaders[P[i].id]))??ok(all.filter((i:number)=>rt[i].length&&sovereign(w,i)==='g'+i))??all;
 const gap=(i:number)=>past.length?Math.min(...past.map(([x,y])=>Math.hypot(P[i].x/W-x,P[i].y/H-y))):1;const away=fit.filter((i:number)=>gap(i)>.22),pool=away.length?away:fit.slice().sort((a:number,b:number)=>gap(b)-gap(a)).slice(0,Math.max(1,Math.ceil(fit.length/4)));
 return pool[Math.floor(roll()*pool.length)];}
