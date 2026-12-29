// The defibrillator. When five years pass in which hardly any land changes hands, no wars begin and nothing breaks away, or
// only a few of the last twenty years were lively, great powers are sitting on what they hold. Then misfortune starts, and
// goes on until the world is moving again. The records of 43 long games showed what works: hardship alone wakes nobody,
// but a new country on the map does. So somebody always leaves: a
// region, the great cities all together and in arms, or peoples who share a tongue, a descent, customs or a faith. Plague, looting, blight
// and one more war between the same two giants did next to nothing, and are gone.
import {setCalm} from './calm.js';import {sovereign,realm,capitalOf,realmName,playerRoot,notify,joinRealms} from './game.js';
import {adjacency,addEvent,elect,YEAR} from './sim.js';
import {command} from './politics.js';
import {bondOf,kinship} from './bonds.js';
import {landOf,routes} from './sea.js';
import {declareWar,atWar,raiseArmy} from './war.js';
import {governors} from './offices.js';
import {topFaith} from './faith.js';
import {rng,clamp} from './core.js';
import {addOpinion} from './events.js';
import {ensureWards,lordOf} from './deals.js';
import {identityNames} from './naming.js';
export const STILL_YEARS=30,RETRY_YEARS=5,QUIET_YEARS=5,EARLIEST=10;
const top=(v                        )=>v?v.indexOf(Math.max(...v)):-1;
// what happens, in turn, with a little chance in it. The turn is remembered from one quiet spell to the next, so a world
// that wakes after one blow meets the next kind the next time it falls asleep, not the same one again
export const SHOCKS=['breakaway','civilwar','uprising','cities','homeland','language','ethnicity','culture','faith']         ;
const REASON                      ={culture:0,language:1,ethnicity:2,faith:3};
// how alive the world is, a year at a time: districts that changed hands, wars begun (two each), breakaways (three each)
/* a lively year scores 3 or more; the world has gone still when none of the last 5 years were lively, or fewer than 5 of the
   last 20, and is moving again when 3 of the last 5 were */
export const LIVELY=3,WINDOW=20,MIN_LIVELY=5;
export function shakeupMonth(s    ){const it=shakeupSteps(s);while(!it.next().done);}
export function* shakeupSteps(s    )                          {const sim=s.sim,g=sim.game;if(sim.day%YEAR!==0)return;const w=s.world,now=w.provinces.map((_    ,i       )=>sovereign(w,i)),st=sim.stats||{};
 const was                   =g.ownWas,moved=was&&was.length===now.length?now.filter((x       ,i       )=>x!==was[i]).length:0,wars=(st.war||0)-(g.pulseAt?.war??(st.war||0)),splits=(st.secession||0)-(g.pulseAt?.secession??(st.secession||0));
 g.ownWas=now;g.pulseAt={war:st.war||0,secession:st.secession||0};const P=(g.pulse??=[]);P.push(moved+2*wars+3*splits);if(P.length>STILL_YEARS)P.shift();
 const lively=(n       )=>P.slice(-n).filter((v       )=>v>=LIVELY).length;
 if(g.shock){if(lively(5)>=3){g.shock=null;return;}}                     // wars breaking out and land moving: the world is alive again
 else if(P.length<EARLIEST||lively(QUIET_YEARS)>0&&(P.length<WINDOW||lively(WINDOW)>=MIN_LIVELY))return;              // not still yet
 const S=g.shock??=({stage:0,next:sim.day,log:[]}       );if(sim.day<S.next)return;
 const roots=[...new Set        (now)].sort((a,b)=>realm(w,b).length-realm(w,a).length);if(!roots.length)return;
 if(roots.length>=w.provinces.length){g.shock=null;return;}  // every district its own country again: nothing left to break
 const r=rng(w.settings.seed+'/shakeup/'+sim.day);let kind       =SHOCKS[((g.shockTurn||0)+(r()<.3?1:0))%SHOCKS.length],done='';
 for(let tries=0;tries<SHOCKS.length&&!done;tries++){done=yield* strike(s,kind,roots,r,S.stage);if(!done)kind=SHOCKS[(SHOCKS.indexOf(kind       )+1)%SHOCKS.length];}
 S.log.push({day:sim.day,kind,done:!!done});if(done)g.shockTurn=SHOCKS.indexOf(kind       )+1;S.stage++;/* round after round, and faster as it goes on: every five years at first, then four, three, two */S.next=sim.day+YEAR*Math.max(2,RETRY_YEARS-Math.floor(S.stage/SHOCKS.length));}
function tell(s    ,i       ,kind       ,text       ,rt       ){const g=s.sim.game,sim=s.sim;addEvent(sim,sim.day,kind,i,[],text);const pr=g.player&&!g.player.over?playerRoot(s.world,g):null;if(pr&&rt===pr)notify(g,sim,kind==='secession'?'secession':'revolt',i,text);return text;}
// carve some districts off a realm as a new country; true if it happened
function* carve(s    ,group         ,name       )                                 {let w=s.world;const g=s.sim.game,seed=group[0];try{s.world=command(w,{type:'split',id:w.provinces[seed].id,name});w=s.world;g.capital[sovereign(w,seed)]=seed;
 for(const j of group.slice(1)){yield;try{s.world=command(s.world,{type:'split',id:s.world.provinces[j].id,name:s.world.provinces[j].name});g.capital[sovereign(s.world,j)]=j;joinRealms(s,j,seed,`${s.world.provinces[j].name} and ${s.world.provinces[seed].name} broke away together`);}catch{}}
 for(const i of group){setCalm(g,i,55);if(g.low)g.low[i]=0;}const P=s.world.provinces[seed];if(s.sim.leaders[P.id]?.placed)elect(s.world,s.sim,seed,false,'when the province broke away');return sovereign(s.world,seed);}catch{return null;}}
// ---- peoples ---------------------------------------------------------------------------------------------------
// what most of a town's people are: 0 customs, 1 tongue, 2 descent, 3 faith
const mostly=(s    ,d       )=>s.world.provinces.map((p    ,i       )=>d===3?topFaith(s.sim.game,i).d:top(p.populationShares?.[d]));
export function peopleName(s    ,d       ,k       ){if(d===3)return `followers of ${s.sim.game.faiths?.[k]?.name||'an old faith'}`;const n=identityNames(s.world,d)[k];return d===1?`speakers of ${n}`:d===2?`${n} people`:`keepers of ${n} customs`;}
const list=(a         )=>a.length>4?a.slice(0,3).join(', ')+` and ${a.length-3} other towns`:a.length>1?a.slice(0,-1).join(', ')+' and '+a[a.length-1]:a[0];
// no country loses its seat, the player's own town, or more than two towns in five to one misfortune
const spare=(s    )=>{const w=s.world,g=s.sim.game,me=g.player&&!g.player.over?g.player.prov:-1,left=new Map               ();return {may:(i       )=>{const rt=sovereign(w,i);if(i===me||i===capitalOf(w,g,rt))return false;if(!left.has(rt))left.set(rt,Math.floor(realm(w,rt).length*.4));return left.get(rt) >0;},take:(i       )=>{const rt=sovereign(w,i);left.set(rt,left.get(rt) -1);}};};
function born(s    ,nr       ,parents         ,r           ){const w=s.world,g=s.sim.game,pr=g.player&&!g.player.over?playerRoot(w,g):null,alive=(x       )=>realm(s.world,x).length>0;
 // a newcomer finds a protector among the old owners' rivals if it can, and has to be answered for: that is how it lives
 const others=[...new Set        (w.provinces.map((_    ,i       )=>sovereign(w,i)))].filter(o=>o!==nr&&o!==pr&&!parents.includes(o)&&!lordOf(g,o)).sort((a,b)=>realm(w,b).length-realm(w,a).length),lord=(r()<.6?others.find(o=>realm(w,o).length>realm(w,nr).length*1.5):undefined);
 if(lord&&lord!==pr&&alive(lord)&&!lordOf(g,nr)){ensureWards(g).push({lord,ward:nr,since:s.sim.day});addOpinion(g,nr,lord,35);addEvent(s.sim,s.sim.day,'treaty',capitalOf(w,g,nr),[],`${realmName(w,g,nr)} accepted the protection of ${realmName(w,g,lord)}.`);}
 for(const p of parents)if(p!==pr&&alive(p)&&r()<.65)try{declareWar(s,p,nr,'revenge');}catch{}}
function told(s    ,i       ,text       ,parents         ){const g=s.sim.game,pr=g.player&&!g.player.over?playerRoot(s.world,g):null;tell(s,i,'secession',text,pr&&parents.includes(pr)?pr:'');}
// Peoples leave many countries at once: in each, the largest group of neighbouring towns whose people are not the capital's.
function* scatter(s    ,roots         ,r           ,dims         ,most       )                                                  {const out                             =[],g=s.sim.game,share=spare(s);
 const big=roots.filter(rt=>realm(s.world,rt).length>=6),turns=[...big,...big,...big];
 for(const rt of turns){if(out.length>=most)break;yield;const w=s.world,P=w.provinces,R=realm(w,rt);if(R.length<6)continue;const cap=capitalOf(w,g,rt),adj=routes(w),want=clamp(Math.round(R.length*.12),2,6);let best         =[],bd=-1,bk=-1;
  for(const d of dims){const M=mostly(s,d),seen=new Set        ();for(const i of R){if(seen.has(i)||M[i]<0||M[i]===M[cap]||!share.may(i))continue;const q=[i];seen.add(i);for(let n=0;n<q.length;n++)for(const j of adj[q[n]])if(!seen.has(j)&&sovereign(w,j)===rt&&M[j]===M[i]&&share.may(j)){seen.add(j);q.push(j);}if(q.length>best.length){best=q;bd=d;bk=M[i];}}if(best.length>=2)break;}
  if(!best.length)continue;const group         =[];for(const i of best){if(group.length>=want||!share.may(i))break;group.push(i);share.take(i);}if(!group.length)continue;
  const names=group.map(i=>P[i].name),old=realmName(w,g,rt),nr=yield* carve(s,group,names[0]+' Free State');if(!nr)continue;out.push({nr,group});
  told(s,group[0],`The ${peopleName(s,bd,bk)} of ${list(names)} would no longer be ruled from ${P[cap].name}: they left ${old} and founded ${realmName(s.world,g,nr)}.`,[rt]);born(s,nr,[rt],r);}
 return out;}
// One people, divided between two countries, makes a country of its own out of both. Each old owner wants its towns back
// and blames the other.
function* homeland(s    ,roots         ,r           )                            {const w=s.world,g=s.sim.game,P=w.provinces,adj=routes(w),most=clamp(Math.round(P.length*.16),4,30),pr=g.player&&!g.player.over?playerRoot(w,g):null;let best    =null;
 for(const d of [2,1,0,3]){const M=mostly(s,d),bias=.85+r()*.3;for(let i=0;i<P.length;i++){if(i%60===59)yield;if(M[i]<0)continue;const a=sovereign(w,i),share=spare(s);if(!share.may(i)||!adj[i].some((j       )=>M[j]===M[i]&&sovereign(w,j)!==a&&share.may(j)))continue;
   const group         =[],seen=new Set([i]),q=[i];for(let n=0;n<q.length&&group.length<most;n++){const x=q[n];if(!share.may(x))continue;group.push(x);share.take(x);for(const j of adj[x])if(!seen.has(j)&&M[j]===M[i]){seen.add(j);q.push(j);}}
   const by=new Map               ();for(const x of group)by.set(sovereign(w,x),(by.get(sovereign(w,x))||0)+1);const l=[...by.entries()].sort((x,y)=>y[1]-x[1]);if(l.length<2||group.length<3)continue;
   const ruling=l.filter(([rt])=>M[capitalOf(w,g,rt)]===M[i]).length,score=(l[1][1]*3+l[0][1])*bias/(1+ruling);if(!best||score>best.score)best={score,group,d,k:M[i],parents:l.map(x=>x[0])};}yield;}
 if(!best)return '';const names=best.group.map((i       )=>P[i].name),old=best.parents.map((x       )=>realmName(w,g,x)),nr=yield* carve(s,best.group,names[0]+' Free State');if(!nr)return '';
 const text=`The ${peopleName(s,best.d,best.k)}, long divided between ${old.length>2?old.slice(0,2).join(', ')+' and others':old.join(' and ')}, made one country of their own: ${realmName(s.world,g,nr)}, with ${best.group.length} towns.`;
 told(s,best.group[0],text,best.parents);const [a,b]=best.parents;addOpinion(g,a,b,-35);born(s,nr,best.parents,r);
 if(a!==pr&&b!==pr&&r()<.5&&realm(s.world,a).length&&realm(s.world,b).length&&!atWar(g,a,b))try{declareWar(s,a,b,'border');}catch{}
 return text;}
// The great cities of every country rise on one day and make a country of their own, however far apart they lie, at war with
// every country they left. Together they field about as many soldiers as the strongest of those already has: enough to
// hold their own, not enough to roll over everybody.
export const CITY_SHARE=.15,LEAST=.04,EVERYBODY=.3; // at least 4 and at most 30 of every 100 of their people take up arms
function* cities(s    )                            {const w=s.world,g=s.sim.game,P=w.provinces,me=g.player&&!g.player.over?g.player.prov:-1,mid=P.reduce((t       ,p    )=>t+p.population,0)/P.length;
 const group=P.map((_    ,i       )=>i).filter((i       )=>i!==me&&capitalOf(w,g,sovereign(w,i))!==i&&P[i].population>mid*1.15&&P[i].population>=1000).sort((a       ,b       )=>P[b].population-P[a].population).slice(0,Math.max(4,Math.round(P.length*CITY_SHARE)));if(group.length<3)return '';
 const parents=[...new Set        (group.map((i       )=>sovereign(w,i)))],names=group.map((i       )=>P[i].name),nr=yield* carve(s,group,names[0]+' League of Cities');if(!nr)return '';
 const inField=(x       )=>g.war.armies.reduce((t       ,a    )=>t+(a.owner===x?a.str:0),0),foe=parents.slice().sort((a,b)=>inField(b)-inField(a))[0],folk=group.reduce((t       ,i       )=>t+s.world.provinces[i].population,0),share=clamp(inField(foe)/Math.max(1,folk),LEAST,EVERYBODY);
 let men=0;for(const i of group){yield;if(sovereign(s.world,i)!==nr)continue;try{const a    =raiseArmy(s,i,Math.floor(Math.max(20,s.world.provinces[i].population*share)),`${s.world.provinces[i].name} Rising`,true);a.morale=100;a.drill=Math.max(a.drill??10,35);men+=a.str;}catch{}}
 const text=`The great cities have risen together: ${list(names)} threw out their governors and made a country of their own, ${realmName(s.world,g,nr)}. ${men.toLocaleString('en-US')} of their people have taken up arms.`;
 told(s,group[0],text,parents);for(const p of parents)if(realm(s.world,p).length&&!atWar(g,nr,p))try{declareWar(s,nr,p,'freedom');}catch{}
 return text;}
function* strike(s    ,kind       ,roots         ,r           ,stage       )                            {const w=s.world,sim=s.sim,g=sim.game,P=w.provinces,rt=roots[0],R=realm(w,rt),cap=capitalOf(w,g,rt),C=P[cap],me=g.player&&!g.player.over?g.player.prov:-1,adj=adjacency(w),L=landOf(w),name=realmName(w,g,rt);
 if(R.length<3)return '';
 const far=(i       )=>Math.hypot(P[i].x-C.x,P[i].y-C.y),maxFar=Math.max(1,...R.map(far));
 const loose=(i       )=>far(i)/maxFar+(L[i]!==L[cap]?.8:0)+(1-kinship(w,g,i,cap))*.8+clamp((60-g.stab[i])/60,0,1)*.6+(1-bondOf(w,g,i,sim.day).bond)*.6+r()*.3;
 const grow=(seed       ,want       ,ok                    )=>{const group=[seed];for(let k=0;k<group.length&&group.length<want;k++)for(const j of adj[group[k]])if(group.length<want&&sovereign(w,j)===rt&&j!==cap&&j!==me&&!group.includes(j)&&ok(j))group.push(j);return group;};
 const revenge=(nr            )=>{if(nr&&sovereign(s.world,cap)===rt&&r()<.65&&!(g.player&&!g.player.over&&rt===playerRoot(s.world,g)))try{declareWar(s,rt,nr,'revenge');}catch{}};
 if(kind==='breakaway'){const pool=R.filter((i       )=>i!==cap&&i!==me).sort((a       ,b       )=>loose(b)-loose(a));if(!pool.length)return '';
  const group=grow(pool[0],clamp(Math.round(R.length*.12),2,5),()=>true),names=group.map(i=>P[i].name),nr=yield* carve(s,group,P[pool[0]].name+' Free State');if(!nr)return '';revenge(nr);
  return tell(s,pool[0],'secession',`After years of quiet, ${names.join(', ')} broke away from ${name} and declared themselves a country of their own.`,rt);}
 if(kind==='cities')return yield* cities(s);
 if(kind==='homeland')return yield* homeland(s,roots,r);
 if(kind in REASON){const d=REASON[kind],n=yield* scatter(s,roots,r,[d],2+Math.min(4,stage));return n.length?tell(s,n[0].group[0],'revolt',`${['Peoples who keep their own customs','Peoples who speak their own tongue','Peoples of their own descent','Peoples who keep their own faith'][d]} are leaving the empires: ${n.length===1?'one new state has':n.length+' new states have'} been declared.`,rt):'';}

 if(kind==='civilwar'){const G=governors(w,g,rt).filter((v    )=>v.seat!==cap&&!v.provs.includes(me)).sort((a    ,b    )=>b.provs.length-a.provs.length)[0];
  const group=G?[G.seat,...G.provs.filter((i       )=>i!==G.seat&&i!==cap)]:grow(R.filter((i       )=>i!==cap&&i!==me).sort((a       ,b       )=>loose(b)-loose(a))[0],Math.max(3,Math.ceil(R.length/4)),()=>true);
  if(!group.length||group[0]===undefined)return '';const nr=yield* carve(s,group,P[group[0]].name+' Rebel Warlords');if(!nr)return '';try{declareWar(s,nr,rt,'freedom');}catch{}
  return tell(s,group[0],'secession',`Civil war in ${name}: ${P[group[0]].name} and ${group.length-1} districts with it rose against the government.`,rt);}
 if(kind==='uprising'){const mine=top(C.populationShares?.[0]),fc=topFaith(g,cap),other=R.filter((i       )=>i!==cap&&i!==me&&(top(P[i].populationShares?.[0])!==mine||topFaith(g,i)!==fc));if(!other.length)return '';
  const seed=other.sort((a       ,b       )=>loose(b)-loose(a))[0],group=grow(seed,Math.max(2,Math.ceil(R.length/6)),(j       )=>other.includes(j)),nr=yield* carve(s,group,P[seed].name+' Free League');if(!nr)return '';revenge(nr);
  return tell(s,seed,'secession',`The people of ${group.map(i=>P[i].name).join(', ')}, who never felt ${name} was theirs, rose together and left it.`,rt);}
 return '';}
