// What each court can see. One rule for everyone, player and AI alike:
//  - two provinces out from your own land you see clearly;
//  - up to four out you know what is there, but not what is happening (fog of war);
//  - beyond that you know nothing, unless a spy, an army or a protected court is there to see it for you.
// A sea crossing counts as two provinces. Places the player has once seen are remembered as they were on that day.
// Judging a rival's strength needs a clear view of its capital or a spy inside; otherwise the guess can be a third off.
import {rng,clamp,hash} from './core.js';
import {adjacency} from './sim.js';
import {routes,isSea} from './sea.js';
import {realm,sovereign,capitalOf,playerRoot,notify} from './game.js';
import {ensureWar,pathTo,legDays,atWar,neighboursOfRealm} from './war.js';
import {opinion,addOpinion} from './events.js';
import {warPower} from './rivals.js';
import {wardsOf} from './deals.js';
export const CLEAR=2,KNOWN=4;
const MONTH=30,YEAR=360,UPKEEP=6;
                                                                                                                    
export const ensureSpies=(g    )=>{g.nextSpy??=1;return (g.spies??=[])         ;};
// Distance from a set of provinces, up to `max`; 99 where it is further.
export function spread(w    ,from         ,max=KNOWN){const d=new Uint8Array(w.provinces.length).fill(99),ring           =Array.from({length:max+1},()=>[]),adj=routes(w);
 for(const i of from){d[i]=0;ring[0].push(i);}
 for(let k=0;k<=max;k++)for(const i of ring[k]){if(d[i]!==k)continue;for(const j of adj[i]){const n=k+(isSea(w,i,j)?2:1);if(n<=max&&n<d[j]){d[j]=n;ring[n].push(j);}}}return d;}
const far=new WeakMap                            ();
export function reachOf(w    ,rt       ){let m=far.get(w);if(!m)far.set(w,m=new Map());let d=m.get(rt);if(!d)m.set(rt,d=spread(w,realm(w,rt)));return d;}
export const spyIn=(s    ,a       ,b       )=>((s.sim.game.spies||[])         ).some(x=>x.owner===a&&!x.path.length&&sovereign(s.world,x.at)===b);
// Does a clear view of b's court exist for a?
export const insight=(s    ,a       ,b       )=>a===b||reachOf(s.world,a)[capitalOf(s.world,s.sim.game,b)]<=CLEAR||spyIn(s,a,b)||(s.sim.game.visits?.[b]||0)>s.sim.day&&!!s.sim.game.player&&playerRoot(s.world,s.sim.game)===a;
// Has a ever heard of b? Realms further than four provinces away are only known through spies.
export const knows=(s    ,a       ,b       )=>{if(a===b)return true;const w=s.world,d=reachOf(w,a);if(realm(w,b).some((i       )=>d[i]<=KNOWN)||spyIn(s,a,b))return true;const g=s.sim.game;return !!g.player&&!g.player.over&&playerRoot(w,g)===a&&met(s,b);};
// The error in a's guess about b: steady for a year, up to 30% either way.
export const blur=(s    ,a       ,b       )=>insight(s,a,b)?1:.7+.6*hash(`${s.world.settings.seed}/${a}/${b}/${Math.floor(s.sim.day/YEAR)}`)/4294967296;
export const judged=(s    ,a       ,b       )=>warPower(s,b)*blur(s,a,b);
// ---- the player's map -----------------------------------------------------------------------------------------------
                                                         
                                                                        
const memo=new WeakMap                                                ();
// 2 clear, 1 fog, 0 never seen. null means nothing is hidden (observing, a finished campaign, or the developer demo).
export function playerSight(s    )           {const w=s.world,g=s.sim.game,sim=s.sim;if(w.settings.demo||g.player?.over||!g.player&&g.start===undefined)return null;
 const key=(g.player?'p':'s'+g.start)+(g.spies||[]).length,m=memo.get(g);if(m&&m.w===w&&m.day===sim.day&&m.key===key)return m.v;
 const n=w.provinces.length,rt=g.player?playerRoot(w,g) :null,base=rt?reachOf(w,rt):spread(w,[g.start]),lv=new Uint8Array(n),stale=new Uint8Array(n),adj=adjacency(w);
 for(let i=0;i<n;i++)lv[i]=base[i]<=CLEAR?2:base[i]<=KNOWN?1:0;
 const eye=(i       ,ring       )=>{const d=spread(w,[i],ring+1);for(let j=0;j<n;j++)if(d[j]<=ring)lv[j]=2;else if(d[j]<=ring+1)lv[j]=Math.max(lv[j],1);};
 if(rt){for(const a of ensureWar(g).armies)if(a.owner===rt&&lv[a.at]<2||a.owner===rt&&adj[a.at].some((j       )=>lv[j]<2))eye(a.at,1);
  for(const x of (g.spies||[])         )if(x.owner===rt)eye(x.at,x.path.length?0:1);for(const o of wardsOf(g,rt))for(const i of realm(w,o))lv[i]=2;}
 const seen=(g.seen??=new Array(n).fill(null))                   ;
 for(let i=0;i<n;i++){if(lv[i]){const o=sovereign(w,i);seen[i]={o,c:w.nodes[o].color,n:w.provinces[capitalOf(w,g,o)].name,d:sim.day};}else if(seen[i]){lv[i]=1;stale[i]=1;}}
 const v={lv,stale,seen};memo.set(g,{w,day:sim.day,key,v});return v;}
export const levelOf=(s    ,i       )=>{const v=playerSight(s);return v?v.lv[i]:2;};
export const met=(s    ,rt       )=>{const v=playerSight(s);return !v||realm(s.world,rt).some((i       )=>v.lv[i]>0&&!v.stale[i]||v.stale[i]&&v.seen[i] .o===rt);};
export function mustKnow(s    ,...list         ){for(const rt of list)if(!met(s,rt))throw Error('You have never met that court. Send a spy to find out who lives there.');}
// ---- spies ----------------------------------------------------------------------------------------------------------
const nm=(s    ,rt       )=>s.world.provinces[capitalOf(s.world,s.sim.game,rt)].name;
const wits=(s    ,rt       )=>{const id=s.sim.leaders[s.world.provinces[capitalOf(s.world,s.sim.game,rt)].id]?.id;return s.sim.people[(id??0)-1]?.sk?.[3]??4;};
export const spyLimit=(s    ,rt       )=>2+Math.floor(wits(s,rt)/3);
export const spiesOf=(g    ,rt       )=>ensureSpies(g).filter(x=>x.owner===rt&&!x.who); // a spymaster in the field is not one of the paid spies
const days=(w    ,a       ,b       )=>Math.max(1,Math.round(legDays(w,a,b)*.6));
const trip=(w    ,from       ,path         )=>{let t=0,p=from;for(const q of path){t+=days(w,p,q);p=q;}return t;};
const purse=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+Math.max(0,s.sim.game.treasury[i]),0);
function pay(s    ,rt       ,sum       ){const g=s.sim.game,w=s.world;if(purse(s,rt)<sum)return false;let due=sum;for(const i of [capitalOf(w,g,rt),...realm(w,rt)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}return true;}
export function spyOffer(s    ,rt       ,to       ,from        ){const w=s.world,at=from??capitalOf(w,s.sim.game,rt),path=pathTo(w,at,to);if(!path)return null;return {path,days:trip(w,at,path),cost:from===undefined?40+path.length*6:0,upkeep:UPKEEP};}
export function sendSpy(s    ,rt       ,to       ){const g=s.sim.game,w=s.world,L=ensureSpies(g);if(!w.provinces[to])throw Error('No such place');if(sovereign(w,to)===rt)throw Error('That is your own land.');
 if(spiesOf(g,rt).length>=spyLimit(s,rt))throw Error(`Your ruler's intelligence allows ${spyLimit(s,rt)} spies. Recall one first.`);const q=spyOffer(s,rt,to);if(!q||!q.path.length)throw Error('There is no way to get there.');if(!pay(s,rt,q.cost))throw Error(`Sending a spy there costs ${q.cost} coin.`);
 const at=capitalOf(w,g,rt),x    ={id:g.nextSpy++,owner:rt,at,path:q.path,left:days(w,at,q.path[0]),target:to,since:s.sim.day};L.push(x);return {spy:x,...q};}
export function moveSpy(s    ,rt       ,id       ,to       ){const g=s.sim.game,w=s.world,x=ensureSpies(g).find(q=>q.id===id&&q.owner===rt);if(!x)throw Error('No such spy');if(x.at===to)throw Error('Your spy is already there.');const q=spyOffer(s,rt,to,x.at);if(!q||!q.path.length)throw Error('There is no way to get there.');x.path=q.path;x.left=days(w,x.at,q.path[0]);x.target=to;return q;}
export function recallSpy(s    ,rt       ,id       ){const L=ensureSpies(s.sim.game),k=L.findIndex(q=>q.id===id&&q.owner===rt);if(k<0)throw Error('No such spy');L.splice(k,1);return 'Your spy slipped away and came home.';}
// Chance each month that a spy is found out: a clever court catches more, a clever master loses fewer.
export function risk(s    ,x    ){const o=sovereign(s.world,x.at);if(o===x.owner||wardsOf(s.sim.game,x.owner).includes(o))return 0;const g=s.sim.game,watch=g.player&&!g.player.over&&playerRoot(s.world,g)===o&&(g.officers?.spymaster?.works||[]).some((q    )=>q.job==='guard')?s.sim.people[g.officers.spymaster.id-1].sk[3]*.012:0;
 return watch+clamp(.03+wits(s,o)*.003-(x.who?s.sim.people[x.who-1].sk[3]*1.5:wits(s,x.owner))*.003+(atWar(s.sim.game,o,x.owner)?.02:0),.008,.08)*(x.path.length?.5:1);}
export function report(s    ,rt       ,i       ){const w=s.world,g=s.sim.game,o=sovereign(w,i),W=ensureWar(g),men=W.armies.filter((a    )=>a.owner===o).reduce((t       ,a    )=>t+a.str,0),foes=W.wars.filter((x    )=>x.open&&(x.a===o||x.b===o)).map((x    )=>x.a===o?x.b:x.a);
 return {root:o,name:nm(s,o),size:realm(w,o).length,soldiers:men,coin:Math.round(purse(s,o)),foes:foes.map((f       )=>met(s,f)?nm(s,f):'a realm you do not know'),opinion:Math.round(opinion(g,o,rt)),plots:(g.coalition?.members||[]).includes(o)};}
export function spiesDay(s    ){const g=s.sim.game;if(!g.spies?.length)return;const w=s.world,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 // eyes on the roads: a watched army that sets out for your land is reported once
 if(pr&&s.sim.day%3===0&&ensureWar(g).armies.some((a    )=>a.owner!==pr&&a.path.length&&sovereign(w,a.path.at(-1))===pr)){const v=playerSight(s);g.told??={};for(const a of ensureWar(g).armies){const to=a.path.at(-1);if(a.owner===pr||to===undefined||sovereign(w,to)!==pr||!atWar(g,a.owner,pr)||v&&v.lv[a.at]<2||g.told[a.id]===to)continue;g.told[a.id]=to;notify(g,s.sim,'spy',a.at,`Seen on the road at ${w.provinces[a.at].name}: about ${(Math.round(a.str/50)*50).toLocaleString('en-US')} soldiers of ${nm(s,a.owner)}, marching for ${w.provinces[to].name}.`);}}
 for(const x of g.spies         ){if(!x.path.length||--x.left>0)continue;x.at=x.path.shift() ;if(x.path.length){x.left=days(w,x.at,x.path[0]);continue;}
  if(x.owner===pr){const o=sovereign(w,x.at);if(o!==pr){const q=report(s,pr ,x.at);notify(g,s.sim,'spy',x.at,`Your spy reached ${w.provinces[x.at].name}, land of ${q.name}: ${q.size} province${q.size===1?'':'s'}, ${q.soldiers?q.soldiers.toLocaleString('en-US')+' soldiers under arms':'no army standing'}, ${q.coin.toLocaleString('en-US')} coin${q.foes.length?', at war with '+q.foes.join(' and '):''}.`);}}}}
export function spiesMonth(s    ){const g=s.sim.game,w=s.world,sim=s.sim,L=ensureSpies(g),r=rng(w.settings.seed+'/spies/'+sim.day),pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const x of L.slice()){const drop=()=>{const k=L.indexOf(x);if(k>=0)L.splice(k,1);};if(!realm(w,x.owner).length){drop();continue;}
  if(!x.who&&!pay(s,x.owner,UPKEEP)){drop();if(x.owner===pr)notify(g,sim,'spy',g.player.prov,'A spy came home: there was no coin to pay for the work.');continue;}
  const o=sovereign(w,x.at);if(o===x.owner&&!x.path.length&&x.owner!==pr){drop();continue;}
  if(r()<risk(s,x)){drop();addOpinion(g,o,x.owner,-12);if(x.owner===pr)notify(g,sim,'spy',x.at,`Your spy was caught at ${w.provinces[x.at].name}. ${nm(s,o)} thinks less of you for it (−12).`);else if(o===pr)notify(g,sim,'spy',x.at,`Your guards caught a spy at ${w.provinces[x.at].name}. The spy was sent by ${nm(s,x.owner)}.`);continue;}
  // another court's spy that has watched for five years goes home
  if(x.owner!==pr&&sim.day-x.since>YEAR*5)drop();}
 // Other courts send spies too: at a rival next door whose capital they cannot see, or out into the dark.
 const roots=[...new Set(w.provinces.map((_    ,i       )=>sovereign(w,i)))]            ;
 for(const a of roots){if(a===pr||r()>.02)continue;if(purse(s,a)<250||spiesOf(g,a).length>=Math.min(2,spyLimit(s,a)))continue;
  const near=neighboursOfRealm(w,a).filter(o=>!insight(s,a,o)).sort((x,y)=>realm(w,y).length-realm(w,x).length)[0];let to=near?capitalOf(w,g,near):-1;
  if(to<0){const d=reachOf(w,a),edge=w.provinces.map((_    ,i       )=>i).filter((i       )=>d[i]===KNOWN);if(edge.length)to=edge[Math.floor(r()*edge.length)];}
  if(to>=0)try{sendSpy(s,a,to);}catch{}}
 playerSight(s);}
export function validateSpies(w    ,g    ){return ((g.spies||[])         ).filter(x=>!w.provinces[x.at]||!w.provinces[x.target]).map(x=>'spy place '+x.id);}
// ---- where a campaign begins ------------------------------------------------------------------------------------------
// Any independent town with neighbours will do, but never near the places the last few campaigns began. `past` holds
// earlier starts as fractions of the map.
export function pickStart(s    ,roll           ,past           =[]){const w=s.world,[W,H]=w.grid,rt=routes(w),adj=adjacency(w),P=w.provinces,all=P.map((_    ,i       )=>i),ok=(l         )=>l.length?l:null,
 fit=ok(all.filter((i       )=>adj[i].length>=2&&sovereign(w,i)==='g'+i&&s.sim.leaders[P[i].id]))??ok(all.filter((i       )=>rt[i].length&&sovereign(w,i)==='g'+i))??all;
 const gap=(i       )=>past.length?Math.min(...past.map(([x,y])=>Math.hypot(P[i].x/W-x,P[i].y/H-y))):1;const away=fit.filter((i       )=>gap(i)>.22),pool=away.length?away:fit.slice().sort((a       ,b       )=>gap(b)-gap(a)).slice(0,Math.max(1,Math.ceil(fit.length/4)));
 return pool[Math.floor(roll()*pool.length)];}
