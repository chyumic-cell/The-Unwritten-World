// The defibrillator. A world where for thirty years hardly any land has changed hands, few wars have begun and nothing has
// broken away has gone still: great powers sit on what they hold. Then misfortune starts. The first shock falls on the
// biggest empire; every five years the world is checked again, and until wars are breaking out and land is moving again
// the next misfortune comes, each harder than the last. Then the count starts over.
import {sovereign,realm,capitalOf,realmName,playerRoot,notify,joinRealms} from './game.ts';
import {adjacency,addEvent,elect,YEAR} from './sim.ts';
import {command} from './politics.ts';
import {bondOf,kinship} from './bonds.ts';
import {landOf} from './sea.ts';
import {declareWar,atWar} from './war.ts';
import {governors} from './offices.ts';
import {topFaith} from './faith.ts';
import {rng,clamp} from './core.ts';
export const STILL_YEARS=30,RETRY_YEARS=5;
const top=(v:number[]|null|undefined)=>v?v.indexOf(Math.max(...v)):-1;
// the misfortunes, gentlest first; the stage picks which comes next, with a little chance in it
export const SHOCKS=['breakaway','plague','looted','blight','rival','civilwar','uprising'] as const;
// how alive the world is, a year at a time: districts that changed hands, wars begun (two each), breakaways (three each)
/* a lively year scores 3 or more; the world has gone still when fewer than 5 of the last 20 years were lively, and is
   moving again when 4 of the last 5 were */
export const LIVELY=3,WINDOW=20,MIN_LIVELY=5;
export function shakeupMonth(s:any){const sim=s.sim,g=sim.game;if(sim.day%YEAR!==0)return;const w=s.world,now=w.provinces.map((_:any,i:number)=>sovereign(w,i)),st=sim.stats||{};
 const was:string[]|undefined=g.ownWas,moved=was&&was.length===now.length?now.filter((x:string,i:number)=>x!==was[i]).length:0,wars=(st.war||0)-(g.pulseAt?.war??(st.war||0)),splits=(st.secession||0)-(g.pulseAt?.secession??(st.secession||0));
 g.ownWas=now;g.pulseAt={war:st.war||0,secession:st.secession||0};const P=(g.pulse??=[]);P.push(moved+2*wars+3*splits);if(P.length>STILL_YEARS)P.shift();
 const lively=(n:number)=>P.slice(-n).filter((v:number)=>v>=LIVELY).length;
 if(g.shock){if(lively(5)>=4){g.shock=null;return;}}                     // wars breaking out and land moving: the world is alive again
 else if(P.length<WINDOW||lively(WINDOW)>=MIN_LIVELY)return;              // not still yet
 const S=g.shock??=({stage:0,next:sim.day,log:[]} as any);if(sim.day<S.next)return;
 const roots=[...new Set<string>(now)].sort((a,b)=>realm(w,b).length-realm(w,a).length);if(!roots.length)return;
 if(roots.length>=w.provinces.length){g.shock=null;return;}  // every district its own country again: nothing left to break
 const r=rng(w.settings.seed+'/shakeup/'+sim.day);let kind=SHOCKS[(S.stage+(r()<.3?1:0))%SHOCKS.length],done='';/* one or two great powers left: what they need is borders that move, not only hardship */if(roots.length<=2&&['plague','looted','blight'].includes(kind)&&r()<.6)kind=(['breakaway','civilwar','uprising','rival'] as const)[Math.floor(r()*4)];const quiet=Math.round(P.length);
 for(let tries=0;tries<SHOCKS.length&&!done;tries++){done=strike(s,kind,roots,r,quiet);if(!done)kind=SHOCKS[(SHOCKS.indexOf(kind)+1)%SHOCKS.length];}
 S.log.push({day:sim.day,kind,done:!!done});S.stage++;/* round after round, and faster as it goes on: every five years at first, then four, three, two */S.next=sim.day+YEAR*Math.max(2,RETRY_YEARS-Math.floor(S.stage/SHOCKS.length));}
function tell(s:any,i:number,kind:string,text:string,rt:string){const g=s.sim.game,sim=s.sim;addEvent(sim,sim.day,kind,i,[],text);const pr=g.player&&!g.player.over?playerRoot(s.world,g):null;if(pr&&rt===pr)notify(g,sim,kind==='secession'?'secession':'revolt',i,text);return text;}
// carve some districts off a realm as a new country; true if it happened
function carve(s:any,group:number[],name:string){let w=s.world;const g=s.sim.game,seed=group[0];try{s.world=command(w,{type:'split',id:w.provinces[seed].id,name});w=s.world;g.capital[sovereign(w,seed)]=seed;
 for(const j of group.slice(1)){try{s.world=command(s.world,{type:'split',id:s.world.provinces[j].id,name:s.world.provinces[j].name});g.capital[sovereign(s.world,j)]=j;joinRealms(s,j,seed,`${s.world.provinces[j].name} and ${s.world.provinces[seed].name} broke away together`);}catch{}}
 for(const i of group){g.stab[i]=55;if(g.low)g.low[i]=0;}const P=s.world.provinces[seed];if(s.sim.leaders[P.id]?.placed)elect(s.world,s.sim,seed,false,'when the province broke away');return sovereign(s.world,seed);}catch{return null;}}
function strike(s:any,kind:string,roots:string[],r:()=>number,quiet:number):string{const w=s.world,sim=s.sim,g=sim.game,P=w.provinces,rt=roots[0],R=realm(w,rt),cap=capitalOf(w,g,rt),C=P[cap],me=g.player&&!g.player.over?g.player.prov:-1,adj=adjacency(w),L=landOf(w),name=realmName(w,g,rt);
 if(R.length<3&&kind!=='rival')return '';
 const far=(i:number)=>Math.hypot(P[i].x-C.x,P[i].y-C.y),maxFar=Math.max(1,...R.map(far));
 const loose=(i:number)=>far(i)/maxFar+(L[i]!==L[cap]?.8:0)+(1-kinship(w,g,i,cap))*.8+clamp((60-g.stab[i])/60,0,1)*.6+(1-bondOf(w,g,i,sim.day).bond)*.6+r()*.3;
 const grow=(seed:number,want:number,ok:(j:number)=>boolean)=>{const group=[seed];for(let k=0;k<group.length&&group.length<want;k++)for(const j of adj[group[k]])if(group.length<want&&sovereign(w,j)===rt&&j!==cap&&j!==me&&!group.includes(j)&&ok(j))group.push(j);return group;};
 const revenge=(nr:string|null)=>{if(nr&&sovereign(s.world,cap)===rt&&r()<.65&&!(g.player&&!g.player.over&&rt===playerRoot(s.world,g)))try{declareWar(s,rt,nr,'revenge');}catch{}};
 if(kind==='breakaway'){const pool=R.filter((i:number)=>i!==cap&&i!==me).sort((a:number,b:number)=>loose(b)-loose(a));if(!pool.length)return '';
  const group=grow(pool[0],clamp(Math.round(R.length*.12),2,5),()=>true),names=group.map(i=>P[i].name),nr=carve(s,group,P[pool[0]].name+' Free State');if(!nr)return '';revenge(nr);
  return tell(s,pool[0],'secession',`After years of quiet, ${names.join(', ')} broke away from ${name} and declared themselves a country of their own.`,rt);}
 if(kind==='plague'){const towns=R.slice().sort((a:number,b:number)=>P[b].population-P[a].population).slice(0,Math.max(2,Math.ceil(R.length/4)));let dead=0;
  for(const i of towns){const d=Math.floor(P[i].population*(.08+r()*.1));P[i].population-=d;sim.ledger.deaths[i]+=d;dead+=d;g.stab[i]=Math.max(0,g.stab[i]-12);}
  return tell(s,towns[0],'epidemic',`A great plague swept the cities of ${name}: about ${dead.toLocaleString()} died, from ${P[towns[0]].name} outwards.`,rt);}
 if(kind==='looted'){let lost=0;for(const i of R){const t=Math.floor(Math.max(0,g.treasury[i])*.5);g.treasury[i]-=t;lost+=t;g.stab[i]=Math.max(0,g.stab[i]-8);}if(lost<100)return '';
  return tell(s,cap,'revolt',`Officials of ${name} fled with ${lost.toLocaleString()} coin, half of everything the crown had put by. The streets are angry.`,rt);}
 if(kind==='blight'){const pool=R.filter((i:number)=>i!==cap).sort((a:number,b:number)=>loose(b)-loose(a));if(!pool.length)return '';const group=grow(pool[0],Math.max(3,Math.ceil(R.length/5)),()=>true);
  for(const i of group){g.food[i]=Math.floor(g.food[i]*.1);g.stab[i]=Math.max(0,g.stab[i]-10);}
  return tell(s,pool[0],'famine',`Blight rotted the grain stores of ${group.length>4?group.slice(0,3).map(i=>P[i].name).join(', ')+` and ${group.length-3} other towns`:group.map(i=>P[i].name).join(', ')} in ${name}. Hunger is coming.`,rt);}
 if(kind==='rival'){const foe=roots.slice(1).find(o=>!atWar(g,o,rt));if(!foe)return '';try{declareWar(s,foe,rt,'supremacy');}catch{return '';}
  return tell(s,capitalOf(w,g,foe),'war',`${realmName(w,g,foe)} would no longer live in the shadow of ${name}, and went to war to break it.`,rt);}
 if(kind==='civilwar'){const G=governors(w,g,rt).filter((v:any)=>v.seat!==cap&&!v.provs.includes(me)).sort((a:any,b:any)=>b.provs.length-a.provs.length)[0];
  const group=G?[G.seat,...G.provs.filter((i:number)=>i!==G.seat&&i!==cap)]:grow(R.filter((i:number)=>i!==cap&&i!==me).sort((a:number,b:number)=>loose(b)-loose(a))[0],Math.max(3,Math.ceil(R.length/4)),()=>true);
  if(!group.length||group[0]===undefined)return '';const nr=carve(s,group,P[group[0]].name+' Rebel Lords');if(!nr)return '';try{declareWar(s,nr,rt,'freedom');}catch{}
  return tell(s,group[0],'secession',`Civil war in ${name}: ${P[group[0]].name} and ${group.length-1} districts with it rose against the crown.`,rt);}
 if(kind==='uprising'){const mine=top(C.populationShares?.[0]),fc=topFaith(g,cap),other=R.filter((i:number)=>i!==cap&&i!==me&&(top(P[i].populationShares?.[0])!==mine||topFaith(g,i)!==fc));if(!other.length)return '';
  const seed=other.sort((a:number,b:number)=>loose(b)-loose(a))[0],group=grow(seed,Math.max(2,Math.ceil(R.length/6)),(j:number)=>other.includes(j)),nr=carve(s,group,P[seed].name+' Free League');if(!nr)return '';revenge(nr);
  return tell(s,seed,'secession',`The people of ${group.map(i=>P[i].name).join(', ')}, who never felt ${name} was theirs, rose together and left it.`,rt);}
 return '';}
