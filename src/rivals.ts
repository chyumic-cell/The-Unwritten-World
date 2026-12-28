// What the courts around the player think is coming. Each neighbour watches for real signs of attack (soldiers near its
// border, recent conquests, a growing gap in strength, broken or missing ties), judges whether it could survive a war,
// and acts on that judgement: strike first if it could win, arm and find an ally if it could hold, or buy time if it
// would be crushed. Nothing is hidden from the player: every number here can be read in the Diplomacy tab.
import {openOf} from './desk.ts';
import {defiance} from './factions.ts';
import {vigour} from './worn.ts';
import {judged,insight} from './sight.ts';
import {rng,clamp} from './core.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.ts';
import {declareWar,raiseArmy,maxRaise,neighboursOfRealm,ensureWar,atWar} from './war.ts';
import {opinion} from './events.ts';
import {hasDeal,yearlyIncome} from './trade.ts';
import {routes} from './sea.ts';
import {isAside,lordOf} from './deals.ts';
const MONTH=30,YEAR=360;
export type Rival={sus:number;mood:'calm'|'arming'|'buying time'|'ready to strike';since:number;offerAt?:number;arming?:boolean};
export type Guard={a:string;b:string;until:number;cover?:string};
export function ensureRivals(g:any){g.rivals??={};g.guards??=[];return g.rivals as Record<string,Rival>;}
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
const fmt=(n:number)=>Math.round(n).toLocaleString('en-US');
const inWar=(g:any,rt:string,except?:string)=>openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt)&&x.a!==except&&x.b!==except);
// People who could still be called up, plus soldiers already standing, who count for more the better they are drilled.
export function warPower(s:any,rt:string){const w=s.world,g=s.sim.game;return realm(w,rt).reduce((t:number,i:number)=>t+w.provinces[i].population*(g.stab[i]/100+.3)*vigour(g,i),0)+ensureWar(g).armies.filter((a:any)=>a.owner===rt).reduce((t:number,a:any)=>t+a.str*3*(.85+(a.drill??10)/300)*(.55+.45*a.morale/100)/.83,0);}
// A one-sided oath covers `b`, the one it was sworn to. (Older saves can hold a `cover` naming an id that country no longer has.)
export const guardsOf=(g:any,rt:string,day:number)=>(g.guards||[]).filter((x:Guard)=>x.until>day&&(x.a===rt||x.b===rt)&&(!x.cover||x.b===rt)).map((x:Guard)=>x.a===rt?x.b:x.a) as string[];
// The signs, each from 0 to 1. The sum is what suspicion drifts toward.
export function signs(s:any,m:string){const w=s.world,g=s.sim.game,sim=s.sim,pr=playerRoot(w,g)!,adj=routes(w),mine=new Set(realm(w,m)),W=ensureWar(g);
 const near=W.armies.filter((a:any)=>a.owner===pr&&(mine.has(a.at)||adj[a.at].some((j:number)=>mine.has(j)))).reduce((t:number,a:any)=>t+a.str,0),pop=[...mine].reduce((t,i)=>t+w.provinces[i].population,0);
 const ratio=judged(s,m,pr)/Math.max(1,warPower(s,m)),begun=W.wars.filter((x:any)=>x.a===pr&&sim.day-x.start<YEAR*8).length;
 const border=clamp(near/Math.max(40,pop*.12),0,1),record=clamp(begun*.16+(g.player.infamy||0)/80,0,1),gap=clamp((ratio-1)/3,0,1);
 const trust=clamp(((g.treaties?.[m]||0)>sim.day?.35:0)+(hasDeal(g,m,pr)?.12:0)+opinion(g,m,pr)/160,-.35,.7);
 return {border,record,gap,trust,ratio,total:clamp((border*.4+record*.4+gap*.3-trust)*(ratio<.9?.4:1),0,1)};}
// Could it live through a war with the player? Friends sworn to it count, and so does the player being busy elsewhere.
export function odds(s:any,m:string){const g=s.sim.game,pr=playerRoot(s.world,g)!,friends=guardsOf(g,m,s.sim.day).filter(o=>o!==pr&&!inWar(g,o));
 return defiance(s).all*(warPower(s,m)+friends.reduce((t,o)=>t+warPower(s,o)*.7,0))/Math.max(1,judged(s,m,pr)*(inWar(g,pr,m)?.65:1));}
function arm(s:any,m:string,share:number){const w=s.world,g=s.sim.game,sim=s.sim,rl=realm(w,m),A=ensureWar(g).armies.filter((a:any)=>a.owner===m),have=A.reduce((t:number,a:any)=>t+a.str,0),purse=rl.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);
 for(const a of A)a.training=(a.drill??10)<90&&purse>200;
 // it keeps only what it can pay for: a share of its income, plus savings spread over three years
 let want=Math.floor((yearlyIncome(s,m)/12*share+purse/36)/.18)-have;if(want<40)return 0;let raised=0;
 for(const p of rl.slice().sort((x:number,y:number)=>w.provinces[y].population-w.provinces[x].population)){if(want<40)break;const n=Math.min(want,maxRaise(w,g,sim,p),Math.floor(purse*.3/.5));if(n<40)continue;try{raiseArmy(s,p,n);raised+=n;want-=n;}catch{}}
 return raised;}
export function rivalsMonth(s:any){const g=s.sim.game,sim=s.sim;if(!g.player||g.player.over)return;const w=s.world,pr=playerRoot(w,g);if(!pr)return;const R=ensureRivals(g),W=ensureWar(g),cap=capitalOf(w,g,pr),r=rng(w.settings.seed+'/rivals/'+sim.day);
 const alive=(m:string)=>w.provinces.some((_:any,i:number)=>sovereign(w,i)===m);g.guards=g.guards.filter((x:Guard)=>x.until>sim.day&&x.a!==x.b&&alive(x.a)&&alive(x.b));
 const near=neighboursOfRealm(w,pr);for(const k of Object.keys(R))if(!alive(k)||k===pr)delete R[k];else if(!near.includes(k)){R[k].sus*=.8;if(R[k].sus<.05)delete R[k];else{R[k].arming=false;R[k].mood='calm';}}
 for(const x of W.wars)if(!x.open&&x.end!==undefined&&(x.a===pr||x.b===pr)&&sim.day-x.end>=YEAR*5&&sim.day-x.end<YEAR*5+MONTH){const o=x.a===pr?x.b:x.a;if(alive(o)&&near.includes(o))notify(g,sim,'truce',capitalOf(w,g,o),`Your truce with ${nm(s,o)} has ended.`);}
 for(const m of near){if(lordOf(g,m)===pr||lordOf(g,pr)===m){delete R[m];continue;}const q=(R[m]??={sus:0,mood:'calm',since:sim.day}),sg=signs(s,m);q.sus=clamp(q.sus+(sg.total-q.sus)*.2,0,1);
  if(atWar(g,m,pr)){q.mood='ready to strike';q.arming=true;continue;}
  const treaty=(g.treaties?.[m]||0)>sim.day,o=odds(s,m),was=q.mood;
  // a court that bought time uses it: it keeps arming behind the treaty while the gap stays dangerous
  const alarmed=q.sus>=.4||q.mood==='buying time'&&treaty&&sg.ratio>1.4;
  if(!alarmed){if(q.sus<.3&&q.mood!=='calm'){q.mood='calm';q.arming=false;for(const a of W.armies)if(a.owner===m)a.training=false;}continue;}
  if(inWar(g,m)){q.arming=false;continue;}
  q.mood=o>=1.05&&!treaty?'ready to strike':o>=.45?'arming':'buying time';q.arming=true;if(q.mood!==was)q.since=sim.day;
  const raised=arm(s,m,q.mood==='arming'?.55:.4);
  if(q.mood!==was&&insight(s,pr,m)&&(q.mood==='arming'||q.mood==='ready to strike'))notify(g,sim,'rival',capitalOf(w,g,m),q.mood==='arming'?`${nm(s,m)} believes you mean to attack. It is arming${raised?` (${fmt(raised)} new soldiers)`:''} and will not move first.`:`${nm(s,m)} believes you mean to attack, and thinks it could win if it moves first.`);
  // strike first: only when it expects to win, after at least three months of preparation
  if(q.mood==='ready to strike'){if(sim.day-q.since>=MONTH*3&&sim.day>=YEAR*8&&r()<.1+(inWar(g,pr)?.12:0)&&!W.wars.some((x:any)=>!x.open&&x.end!==undefined&&sim.day-x.end<YEAR*5&&(x.a===m&&x.b===pr||x.a===pr&&x.b===m))){try{declareWar(s,m,pr,'fear');}catch{}}continue;}
  // look for a friend who is just as worried
  if(!guardsOf(g,m,sim.day).length&&r()<.08){const mate=neighboursOfRealm(w,m).filter(x=>x!==pr&&!atWar(g,m,x)&&opinion(g,m,x)>-30&&guardsOf(g,x,sim.day).length<2&&!((g.treaties?.[x]||0)>sim.day)&&((R[x]?.sus||0)>=.3||(g.coalition?.members||[]).includes(x))).sort((x,y)=>opinion(g,m,y)-opinion(g,m,x))[0];
   if(mate){g.guards.push({a:m,b:mate,until:sim.day+YEAR*10});if(insight(s,pr,m)||insight(s,pr,mate))notify(g,sim,'rival',capitalOf(w,g,m),`${nm(s,m)} and ${nm(s,mate)} swore to defend each other against you for ten years.`);}}
  // too weak to fight and no one to help: offer coin for ten quiet years
  if(q.mood==='buying time'&&!treaty&&sim.day-(q.offerAt??-1e9)>=YEAR*6&&!g.decisions.some((d:any)=>d.status==='open'&&d.kind==='bargain')&&r()<.2){q.offerAt=sim.day;const coin=Math.round(Math.min(realm(w,m).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0)*.5,yearlyIncome(s,m)*.8));if(coin>=60)
   g.decisions.push({id:g.nextDecision++,kind:'bargain',prov:cap,day:sim.day,deadline:sim.day+MONTH*2,from:m,coin,status:'open',text:`${nm(s,m)} can see your strength and expects an attack it could not survive. It offers ${fmt(coin)} coin for a ten-year treaty. It will surely use the time to arm.`,
    options:[{key:'accept',label:`Take ${fmt(coin)} coin and sign`,detail:'Ten years of peace with them. Breaking the treaty by war costs you 25 infamy.'},{key:'refuse',label:'Send the envoy away',detail:'They will know what it means: their suspicion rises sharply and they arm at once.'}]});}}}
export function resolveBargain(s:any,d:any,key:string){const w=s.world,g=s.sim.game,sim=s.sim,R=ensureRivals(g),q=R[d.from];if(!w.provinces.some((_:any,i:number)=>sovereign(w,i)===d.from))return 'That country no longer exists.';
 if(key!=='accept'){if(q)q.sus=clamp(q.sus+.25,0,1);return `The envoy of ${nm(s,d.from)} left without an answer. They will prepare for war.`;}
 const ps=realm(w,d.from),have=ps.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);if(have<d.coin)return 'Their treasury can no longer pay what was offered.';let due=d.coin;for(const i of ps){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}g.treasury[capitalOf(w,g,playerRoot(w,g)!)]+=d.coin;
 g.treaties??={};g.treaties[d.from]=sim.day+YEAR*10;if(g.coalition)g.coalition.members=g.coalition.members.filter((x:string)=>x!==d.from);return `${nm(s,d.from)} paid ${fmt(d.coin)} coin for ten years of peace.`;}
// When the player attacks, sworn friends come if together they have a real chance.
export function callGuards(s:any,victim:string){const g=s.sim.game,pr=playerRoot(s.world,g)!,came:string[]=[],stayed:string[]=[];
 for(const o of guardsOf(g,victim,s.sim.day)){if(o===pr||atWar(g,o,pr))continue;if(isAside(g,o,victim,s.sim.day))continue;const joint=(warPower(s,victim)+warPower(s,o))/Math.max(1,warPower(s,pr));if(!inWar(g,o)&&!((g.treaties?.[o]||0)>s.sim.day)&&joint>=.6){try{declareWar(s,o,pr,'defend',true);came.push(nm(s,o));continue;}catch{}}stayed.push(nm(s,o));}
 if(came.length||stayed.length)notify(g,s.sim,'rival',capitalOf(s.world,g,victim),(came.length?`${came.join(', ')} kept the oath and marched to help ${nm(s,victim)}.`:'')+(stayed.length?` ${stayed.join(', ')} did not dare to come.`:''));}
// When someone attacks the player, sworn defenders come if they can.
export function callPlayerGuards(s:any,attacker:string,victim:string){const g=s.sim.game,pr=victim,came:string[]=[],stayed:string[]=[];
 for(const o of guardsOf(g,victim,s.sim.day)){if(o===attacker||atWar(g,o,attacker))continue;if(!inWar(g,o)&&!((g.treaties?.[attacker]||0)>s.sim.day)&&warPower(s,o)>=warPower(s,attacker)*.25){try{declareWar(s,o,attacker,'defend',true);came.push(nm(s,o));continue;}catch{}}stayed.push(nm(s,o));}
 if(came.length||stayed.length)notify(g,s.sim,'rival',capitalOf(s.world,g,pr),(came.length?`${came.join(', ')} kept their oath and joined the war on your side. `:'')+(stayed.length?`${stayed.join(', ')} swore to defend you but did not come.`:''));}
export function rivalView(s:any,m:string){const g=s.sim.game,q=ensureRivals(g)[m];if(!q)return null;const sg=signs(s,m),W=ensureWar(g),reasons:string[]=[];if(sg.border>.25)reasons.push('your soldiers are near its border');if(sg.record>.3)reasons.push('your recent wars');if(sg.gap>.3)reasons.push('your strength');
 return {seen:insight(s,playerRoot(s.world,g)!,m),sus:q.sus,mood:q.mood,reasons,soldiers:W.armies.filter((a:any)=>a.owner===m).reduce((t:number,a:any)=>t+a.str,0),friends:guardsOf(g,m,s.sim.day).map(o=>nm(s,o)),odds:odds(s,m),ratio:sg.ratio};}
export function validateRivals(g:any){const e:string[]=[];for(const k of Object.keys(g.rivals||{}))if(!(g.rivals[k].sus>=0&&g.rivals[k].sus<=1))e.push('rival suspicion '+k);for(const x of g.guards||[])if(x.a===x.b)e.push('guard with itself');return e;}
