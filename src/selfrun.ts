// A ministry that runs itself. The player may tell a minister to find useful everyday work for every idle team, so that a
// large country does not mean hundreds of small orders. It is off until asked for. What a minister may choose alone is
// harmless and free: never more tax, spies abroad, claims, other people's faith, or anything that costs coin. An order from
// the player always comes first: a team busy with everyday work drops it at once.
import {realm,playerRoot,sovereign} from './game.ts';
import {neighboursOfRealm,atWar,ensureWar} from './war.ts';
import {opinion} from './events.ts';
import {bondOf} from './bonds.ts';
import {SEATS,officers,assign,orderRefusal,teamsOf,type Seat,type Work} from './council.ts';
import {desk} from './deepstate.ts';
export const SELF_TEXT:Record<string,string>={envoy:'Mends your name and wins over cool neighbours.',marshal:'Calms restless towns and drills the armies.',steward:'Builds up your least built towns.',spymaster:'Watches for foreign spies.',scholar:'Helps new towns settle in.'};
/** Everyday work this ministry could do now, the most needed first. */
export function chores(s:any,key:string):[string,number][]{const g=s.sim.game,w=s.world,rt=playerRoot(w,g);if(!rt)return [];const own=realm(w,rt) as number[],
 low=(v:(i:number)=>number,below:number)=>own.map(i=>[i,v(i)] as const).filter(([,x])=>x<below).sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(([i])=>i),of=(job:string,l:number[])=>l.map(i=>[job,i] as [string,number]);
 if(key==='marshal')return [...of('order',low(i=>g.stab[i],50)),...(ensureWar(g).armies.some((a:any)=>a.owner===rt)?[['drill',-1] as [string,number]]:[])];
 if(key==='steward')return of('works',low(i=>g.works[i],.45));
 if(key==='scholar')return of('bind',low(i=>bondOf(w,g,i,s.sim.day).bond,.75));
 if(key==='spymaster')return [['guard',-1]];
 if(key==='envoy')return [...((g.player.infamy||0)>=1?[['calm',-1] as [string,number]]:[]),...of('befriend',neighboursOfRealm(w,rt).filter((o:string)=>!atWar(g,o,rt)&&opinion(g,o,rt)<35).sort((a:string,b:string)=>opinion(g,a,rt)-opinion(g,b,rt)).map((o:string)=>realm(w,o)[0]))];
 return [];}
/** Is there still a reason to go on? A little past the point where the work began, so that teams do not run to and fro. */
function needed(s:any,q:Work){const g=s.sim.game,w=s.world,rt=playerRoot(w,g)!;switch(q.job){case 'order':return g.stab[q.at]<70;case 'works':return g.works[q.at]<.5;case 'bind':return bondOf(w,g,q.at,s.sim.day).bond<.9;case 'calm':return (g.player.infamy||0)>0;case 'befriend':return !atWar(g,sovereign(w,q.at),rt);case 'drill':return ensureWar(g).armies.some((a:any)=>a.owner===rt);}return true;}
export function selfRun(s:any,key:string){const x=officers(s.sim.game)[key];if(!x?.auto)return;x.works=x.works.filter(q=>!q.auto||needed(s,q));const T=teamsOf(s,key);
 for(const [job,at] of chores(s,key)){if(x.works.length>=T)break;if(x.works.filter(q=>q.job===job).length>=SEATS[key].jobs[job].max||at>=0&&x.works.some(q=>q.at===at)||orderRefusal(s,key,job,at))continue;assign(s,key,job,at);x.works[x.works.length-1].auto=true;}}
export function setSelfRun(s:any,key:string,on:boolean){const g=s.sim.game,x=officers(g)[key],m=SEATS[key]?.ministry;if(!x)throw Error('That ministry has no minister.');x.auto=on||undefined;(desk(g,key) as any).auto=on||undefined;
 if(!on){x.works=x.works.filter(q=>!q.auto);return `The ${m} waits for your orders again.`;}selfRun(s,key);return `The ${m} now runs itself. Your own orders still come first.`;}
/** Everyday work gives way to an order: drop just enough of it, the newest first. */
export function giveWay(x:Seat,job:string,max:number,teams:number){const drop=(ok:(q:Work)=>boolean)=>{const q=[...x.works].reverse().find(q=>q.auto&&ok(q));if(q)x.works=x.works.filter(z=>z!==q);return !!q;};
 while(x.works.filter(q=>q.job===job).length>=max&&drop(q=>q.job===job));while(x.works.length>=teams&&drop(()=>true));}
