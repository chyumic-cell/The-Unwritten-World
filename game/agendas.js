// What each country wants. Every government has one long aim: to bring the people who share its language, customs, descent
// or faith under one flag, to keep its land safe, to grow rich by trade, or, once it is strong, to rule the world. The aim
// decides whom it courts, whom it turns on and what it asks of the player, so a country is with you or against you for
// reasons of its own, and those reasons can be read. A country that reaches its aim finds another: only the player's own
// conquest of the world ends the game.
import {pic} from './icons.js';import {sameLeague} from './leagues.js';import {shift} from './calm.js';import {openOf} from './desk.js';
import {rng,clamp} from './core.js';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.js';
import {neighboursOfRealm,ensureWar,atWar,declareWar} from './war.js';
import {opinion,addOpinion} from './events.js';
import {topFaith,rootOf} from './faith.js';
import {identityNames} from './naming.js';
import {hasDeal,blocked} from './trade.js';
import {customsOf} from './citytrade.js';
import {lordOf} from './deals.js';
import {warPower,guardsOf} from './rivals.js';
import {breakOath,oathRefusal} from './oaths.js';
import {judged,met} from './sight.js';
import {subjectOf,grant} from './offices.js';
import {command} from './politics.js';
import {routes} from './sea.js';
import {addEvent} from './sim.js';
const MONTH=30,YEAR=360;
                                                                               
/** `k` is which language, custom, people or faith family; `by` the ruler who holds to it. */
                                                                                                        
const DIM                             ={customs:0,tongue:1,descent:2,faith:3};
const all=(g    )=>(g.agendas??={})                         ;
const nm=(s    ,rt       )=>realmName(s.world,s.sim.game,rt);
const fmt=(n       )=>Math.round(n).toLocaleString('en-US');
const pl=(s    )=>{const g=s.sim.game;return g.player&&!g.player.over?playerRoot(s.world,g):null;};
const roots=(w    )=>[...new Set        (w.provinces.map((_    ,i       )=>sovereign(w,i)))];
const busy=(g    ,rt       )=>openOf(ensureWar(g).wars).some((x    )=>x.open&&(x.a===rt||x.b===rt));

// What most people of each town are, in each of the four ways. Worked out once a month.
const PEOPLE=new WeakMap                             ();
const topOf=(v                        )=>{if(!v?.length)return -1;let b=0;for(let k=1;k<v.length;k++)if(v[k]>v[b])b=k;return v[b]>0?b:-1;};
export function peopleOf(s    )           {const g=s.sim.game,m=Math.floor(s.sim.day/MONTH);let c=PEOPLE.get(g);if(!c||c.m!==m||c.v[0].length!==s.world.provinces.length){const P=s.world.provinces;c={m,v:[0,1,2].map(d=>P.map((p    )=>topOf((p.populationShares||p.shares)?.[d])))};c.v.push(P.map((_    ,i       )=>{const t=topFaith(g,i);return t.share>=.25&&t.d>=0?rootOf(g,t.d):-1;}));PEOPLE.set(g,c);}return c.v;}
/** The towns of a unifier's people: its own, and those that live under others. */
export function kinTowns(s    ,rt       ,a                 =all(s.sim.game)[rt])                              {const d=a&&DIM[a.kind],mine         =[],away         =[];if(d===undefined)return {mine,away};peopleOf(s)[d].forEach((k,i)=>{if(k===a .k)(sovereign(s.world,i)===rt?mine:away).push(i);});return {mine,away};}
export function nameOfPeople(s    ,kind     ,k       )       {if(kind==='faith')return `followers of ${s.sim.game.faiths?.[k]?.name||'its faith'}`;const n=identityNames(s.world,DIM[kind] )[k]||'its own';return kind==='tongue'?`speakers of ${n}`:kind==='descent'?`${n} people`:`people of ${n} customs`;}
/** Who holds most of the people it wants. */
export function rivalsFor(s    ,rt       ,a                 =all(s.sim.game)[rt])                  {const m=new Map               ();for(const i of kinTowns(s,rt,a).away){const o=sovereign(s.world,i);m.set(o,(m.get(o)||0)+1);}return [...m].sort((x,y)=>y[1]-x[1]||(x[0]<y[0]?-1:1));}
const size=(s    ,rt       )=>realm(s.world,rt).reduce((t       ,i       )=>t+s.world.provinces[i].population,0);
const strongest=(s    ,rt       )=>neighboursOfRealm(s.world,rt).map(o=>[o,size(s,o)]                   ).sort((x,y)=>y[1]-x[1])[0];
const leader=(s    ,rt       )=>{const l=s.sim.leaders[s.world.provinces[capitalOf(s.world,s.sim.game,rt)].id];return l?s.sim.people[l.id-1]:null;};

// ---- choosing -----------------------------------------------------------------------------------------------------------
function choose(s    ,rt       ,r           ,not      )       {const w=s.world,g=s.sim.game,cap=capitalOf(w,g,rt),q=leader(s,rt),t=(k       )=>!!q?.tr?.includes(k),near=neighboursOfRealm(w,rt),V=peopleOf(s),own=new Set(near.flatMap(o=>realm(w,o)));
 const bag                       =[];for(const [kind,d] of Object.entries(DIM)                   ){const k=V[d][cap];if(k<0||kind===not)continue;let away=0;for(const i of own)if(V[d][i]===k)away++;if(!away)continue;
  bag.push([kind,k,(1+Math.min(3,away)*.4)*(kind==='faith'?(t(5)?2.2:.8)*(.5+(g.devout?.[cap]??.3)):1)*(t(0)||t(7)?1.3:1)]);}
 const top=strongest(s,rt);if(not!=='safety')bag.push(['safety',-1,1+(t(8)?1.4:0)+(t(1)?.5:0)+(top&&top[1]>size(s,rt)*2?.8:0)]);if(not!=='trade')bag.push(['trade',-1,.7+((q?.sk?.[3]??5)>=7?1.2:0)+(t(6)?.7:0)+(t(9)?.3:0)]);
 let x=r()*bag.reduce((a,b)=>a+b[2],0),got=bag[0];for(const b of bag){x-=b[2];got=b;if(x<=0)break;}return {kind:got[0],k:got[1],since:s.sim.day,by:q?.id??0};}
/** Strong enough to think of the whole world: a tenth of its towns, and among the three greatest. */
export function mayWantWorld(s    ,rt       ){const n=s.world.provinces.length,m=realm(s.world,rt).length;if(m<8||m<n*.1)return false;return roots(s.world).filter(o=>realm(s.world,o).length>m).length<3;}
const reached=(s    ,rt       ,a       )=>{if(DIM[a.kind]===undefined)return false;const {mine,away}=kinTowns(s,rt,a);return mine.length>=3&&away.length<=mine.length*.25;};

// ---- with whom, against whom ----------------------------------------------------------------------------------------------
                                                  
/** How `b` stands to what `a` wants, from -1 (in the way) to 1 (useful), and why. */
export function tie(s    ,a       ,b       )    {const g=s.sim.game,A=all(g)[a],none={v:0,why:''};if(!A||a===b)return none;const pr=pl(s),them=b===pr?'You':nm(s,b),is=b===pr?'are':'is',rule=b===pr?'rule':'rules',N=neighboursOfRealm(s.world,b);
 if(DIM[A.kind]!==undefined){const R=rivalsFor(s,a,A),held=R.find(x=>x[0]===b)?.[1]||0,B=all(g)[b],who=nameOfPeople(s,A.kind,A.k);
  if(held){/* a country whose own capital is of these people is kin, not a jailer: it wants them to join */if(peopleOf(s)[DIM[A.kind] ][capitalOf(s.world,g,b)]===A.k&&!(B&&B.kind===A.kind&&B.k===A.k))return {v:realm(s.world,b).length*2<=realm(s.world,a).length?-.35:-.2,why:`${them} ${is} of the same people, and it wants to rule them all`};if((A.quiet||0)>s.sim.day&&b===pr)return {v:.1,why:`You settled the matter of the ${who}, for now`};if(B&&B.kind===A.kind&&B.k===A.k)return {v:-.8,why:`${them} and it both want to unite the ${who}`};return {v:-.3-.4*Math.min(1,held/3),why:`${them} ${rule} ${held} town${held===1?'':'s'} of the ${who}`};}
  const T=R.find(x=>x[0]!==b)?.[0];if(!T)return none;const tn=T===pr?'you':nm(s,T);if(atWar(g,b,T)||opinion(g,b,T)<=-20)return {v:.7,why:`${them} ${is} against ${tn} too`,foe:T};if(N.includes(T))return {v:.35,why:`${them} ${b===pr?'share':'shares'} a border with ${tn}, and ${T===pr?'you rule':'that country rules'} people it wants`,foe:T};return none;}
 if(A.kind==='safety'){const T=strongest(s,a);if(!T||T[1]<size(s,a)*1.3)return none;if(T[0]===b)return {v:-.45,why:`${them} ${is} the strongest country on its border`};if(N.includes(T[0]))return {v:.5,why:`${them} ${b===pr?'have':'has'} ${T[0]===pr?'you':nm(s,T[0])} to fear as well`,foe:T[0]};return none;}
 if(A.kind==='trade'){if(blocked(g,a,b))return {v:-.4,why:`trade with ${b===pr?'you':them} is cut`};const c=customsOf(g,b);if(c>=.2)return {v:-.35,why:`${b===pr?'your':'its'} customs are high`};if(hasDeal(g,a,b))return {v:.55,why:`${them} ${b===pr?'trade':'trades'} with it`};return c<=.05?{v:.35,why:`${b===pr?'your':'its'} customs are low`}:none;}
 // the world: everyone is in the way in the end, but a smaller country beside its greatest rival is useful until then
 const T=roots(s.world).filter(o=>o!==a).map(o=>[o,realm(s.world,o).length]                   ).sort((x,y)=>y[1]-x[1])[0]?.[0];if(b!==T&&T&&N.includes(T)&&realm(s.world,b).length<realm(s.world,a).length*.6)return {v:.35,why:`${them} ${b===pr?'are':'is'} useful against ${T===pr?'you':nm(s,T)}, until that is done`,foe:T};
 return {v:-.7,why:`${them} ${b===pr?'stand':'stands'} between it and the world`};}
/** Used by the war planners: what a war on `b` would do for `a`'s aim, and the reason it would give. */
export function warWish(s    ,a       ,b       )                              {const A=all(s.sim.game)[a];if(!A)return null;if(A.kind==='world')return {pull:1,why:'supremacy'};if(DIM[A.kind]===undefined||b===pl(s)&&(A.quiet||0)>s.sim.day)return null;const n=rivalsFor(s,a,A).find(x=>x[0]===b)?.[1]||0;return n?{pull:1+Math.min(5,n)*.1,why:A.kind==='faith'?'faithful':'people'}:null;}
/** A country does not march on one it needs. */
export const needed=(s    ,a       ,b       )=>{if(sameLeague(s.sim.game,a,b)&&(Math.floor(s.sim.day/YEAR)+realm(s.world,a)[0])%9)return true;/* fellow members of a league are left alone, nearly always */const A=all(s.sim.game)[a];return !!A&&A.kind!=='world'&&tie(s,a,b).v>=.5;};
/** When a country goes to war for its aim, one that shares the enemy may march with it. */
export function comrades(s    ,a       ,foe       ){const g=s.sim.game,pr=pl(s),r=rng(s.world.settings.seed+'/comrades/'+s.sim.day+a);if(a===pr||s.sim.day<YEAR*4)return;for(const o of neighboursOfRealm(s.world,foe)){if(o===a||o===pr||busy(g,o)||lordOf(g,o)||guardsOf(g,foe,s.sim.day).includes(o)||opinion(g,o,a)<20)continue;const t=tie(s,o,a);if(t.v>=.5&&t.foe===foe&&!(foe===pr&&s.sim.day<YEAR*8)&&r()<.12){try{const x    =declareWar(s,o,foe,'agreed',true);x.joint=a;}catch{}return;}}}

// ---- once a month -----------------------------------------------------------------------------------------------------------
export function agendasMonth(s    ){const g=s.sim.game,day=s.sim.day,month=Math.floor(day/MONTH),w=s.world,A=all(g),pr=pl(s),R=roots(w),live=new Set(R),r=rng(w.settings.seed+'/agendas/'+month);for(const k of Object.keys(A))if(!live.has(k)||k===pr)delete A[k];
 R.forEach((rt,n)=>{if(rt===pr)return;const a=A[rt];if(!a){A[rt]=choose(s,rt,r);return;}if((month+n)%12)return;
  // once a year a government looks at its aim again; a new ruler may drop the old one
  const by=leader(s,rt)?.id??0;let next            =null,why='';
  if(a.kind==='world'){if(realm(w,rt).length<w.provinces.length*.07)next=choose(s,rt,r);}
  else if(reached(s,rt,a)){why='done';next=mayWantWorld(s,rt)?{kind:'world',k:-1,since:day,by}:choose(s,rt,r,a.kind);}
  else if(mayWantWorld(s,rt)&&r()<.12+(leader(s,rt)?.tr?.some((x       )=>x===0||x===7||x===3)?.18:0))next={kind:'world',k:-1,since:day,by};
  else if(by!==a.by){a.by=by;if(r()<.3)next=choose(s,rt,r);}else if(DIM[a.kind]!==undefined&&!kinTowns(s,rt,a).away.length||day-a.since>YEAR*40&&r()<.1)next=choose(s,rt,r,a.kind);
  if(!next)return;if(why==='done'){const t=`${nm(s,rt)} has united the ${nameOfPeople(s,a.kind,a.k)}.`;addEvent(s.sim,day,'diplomacy',capitalOf(w,g,rt),[],t);if(pr&&met(s,rt))notify(g,s.sim,'rival',capitalOf(w,g,rt),t+' Its government is looking for a new aim.');}
  const same=next.kind===a.kind&&next.k===a.k;if(a.asked)next.asked=a.asked;A[rt]=next;if(same)return;
  if(pr&&(neighboursOfRealm(w,pr).includes(rt)||next.kind==='world'&&met(s,rt)))notify(g,s.sim,'rival',capitalOf(w,g,rt),`${nm(s,rt)} has a new aim: ${aimOf(s,rt) .text}.${next.kind==='world'&&guardsOf(g,rt,day).includes(pr)?' Your defence pact will last only as long as it is useful to them.':''}`);});
 // shared aims bring countries together and opposed ones drive them apart, a little every season
 if(month%3===0)for(const a of R)for(const b of neighboursOfRealm(w,a)){if(a>=b&&live.has(b))continue;const v=tie(s,a,b).v+tie(s,b,a).v,o=opinion(g,a,b);if(Math.abs(v)<.2)continue;const step=Math.round(v*2.2)||Math.sign(v);/* an aim alone makes cool neighbours, not blood enemies: hatred that draws others into wars has to be earned by deeds */if(v>0?o<28:o>(v<=-1?-26:-16))addOpinion(g,a,b,step);}
 // two who need each other swear to help each other
 for(const a of R){if(a===pr||r()>=.02||guardsOf(g,a,day).length>=2)continue;const b=neighboursOfRealm(w,a).filter(o=>o!==pr&&!atWar(g,a,o)&&opinion(g,a,o)>=15&&guardsOf(g,o,day).length<2&&!guardsOf(g,a,day).includes(o)&&tie(s,a,o).v>=.35&&tie(s,o,a).v>=0).sort((x,y)=>opinion(g,a,y)-opinion(g,a,x))[0];if(b)(g.guards??=[]).push({a,b,until:day+YEAR*10});}
 if(pr)toPlayer(s,pr,r);}

// ---- what they ask of the player ------------------------------------------------------------------------------------------
function toPlayer(s    ,pr       ,r           ){const g=s.sim.game,w=s.world,day=s.sim.day,A=all(g),near=neighboursOfRealm(w,pr);
 // one that wants the world drops a friend it no longer needs, and says so first
 for(const rt of near){if(A[rt]?.kind==='world'&&guardsOf(g,rt,day).includes(pr)&&!busy(g,rt)&&warPower(s,rt)>judged(s,rt,pr)*1.3&&r()<.02){breakOath(s,rt,pr,'it wants the world for itself');notify(g,s.sim,'rival',capitalOf(w,g,rt),`${nm(s,rt)} ended its defence pact with you. It wants to rule the world, and you stand in the way.`);g.notices[g.notices.length-1].urgent=true;return;}}
 if(day<YEAR*3||day-(g.agendaAt??-1e9)<YEAR*1.5||g.decisions.some((d    )=>d.status==='open'&&d.kind==='agenda')||r()>.12)return;
 const push=(rt       ,ask       ,text       ,options      ,extra    ={})=>{g.agendaAt=day;A[rt].asked=day;g.decisions.push({id:g.nextDecision++,kind:'agenda',ask,prov:g.player.prov,from:rt,day,deadline:day+MONTH*2,status:'open',text,options,...extra});};
 const list=near.filter(o=>A[o]&&!atWar(g,o,pr)&&lordOf(g,o)!==pr&&lordOf(g,pr)!==o&&day-(A[o].asked??-1e9)>=YEAR*6).map(o=>({o,t:tie(s,o,pr)})).filter(x=>Math.abs(x.t.v)>=.3).sort((x,y)=>Math.abs(y.t.v)-Math.abs(x.t.v)||(x.o<y.o?-1:1));
 for(const {o,t} of list){const a=A[o],name=nm(s,o);
  if(t.v>0&&t.foe&&t.foe!==pr&&opinion(g,o,pr)>-10&&!atWar(g,o,t.foe)){const foe=t.foe,fn=nm(s,foe),sworn=guardsOf(g,o,day).includes(pr),opts      =[],aim=aimOf(s,o) .text;
   if(!sworn&&!oathRefusal(g,pr)&&!guardsOf(g,pr,day).includes(foe))opts.push({key:'pact',label:'Swear a defence pact',detail:`For ten years each defends the other. ${fn} will like you less (−10).`});
   if(day>=YEAR*8&&near.includes(foe)&&!busy(g,o)&&!busy(g,pr)&&!((g.treaties?.[foe]||0)>day)&&!guardsOf(g,pr,day).includes(foe)&&!guardsOf(g,o,day).includes(foe)&&(warPower(s,o)+warPower(s,pr))>judged(s,o,foe)*1.1)opts.push({key:'march',label:`Attack ${fn} together`,detail:'You both go to war now. Each keeps the towns it takes.'});
   if(!opts.length)continue;opts.push({key:'refuse',label:'Stay out of it',detail:`${name} will be a little disappointed (−4).`});push(o,'side',`${name} ${aim}. ${t.why.replace(/^You/,'It sees that you')}, and it wants you on its side.`,opts,{foe});return;}
  if(t.v<0&&DIM[a.kind]!==undefined){const {away}=kinTowns(s,o,a),yours=away.filter(i=>sovereign(w,i)===pr),cap=capitalOf(w,g,pr);if(!yours.length||peopleOf(s)[DIM[a.kind] ][cap]===a.k)continue;const who=nameOfPeople(s,a.kind,a.k),pop=yours.reduce((n,i)=>n+w.provinces[i].population,0),cost=Math.max(40,Math.round(pop*.15)),border=yours.filter(i=>i!==cap&&i!==g.player.prov&&realm(w,o).some((k       )=>near.length&&neighbours(w,i,k))).sort((x,y)=>w.provinces[x].population-w.provinces[y].population)[0];
   const opts      =[{key:'rights',label:`Give them rights (${fmt(cost)} coin)`,detail:`Schools, courts and offices for the ${who} in ${yours.length} of your towns; any who are subjects become citizens. Those towns are happier (+6), your capital grumbles (−4), and ${name} asks for nothing more for fifteen years.`}];
   if(border!==undefined&&realm(w,pr).length>2)opts.push({key:'town',label:`Hand over ${w.provinces[border].name}`,detail:`${name} becomes your friend (+45) and signs ten years of peace.`,town:border});
   opts.push({key:'refuse',label:'Refuse',detail:`${name} will be angry (−15) and call on the ${who} in your towns to resist. If it is strong enough it may come for them.`});push(o,'people',`${name} ${aimOf(s,o) .text}. You rule ${yours.length} town${yours.length===1?'':'s'} where most are ${who}: ${yours.slice(0,3).map(i=>w.provinces[i].name).join(', ')}${yours.length>3?' and others':''}. Its envoy asks what you mean to do about them.`,opts,{town:border,people:who});return;}
  if(a.kind==='world'&&t.v>0&&t.foe&&!((g.treaties?.[o]||0)>day)){const coin=Math.round(Math.min(size(s,o)*.05,Math.max(0,g.treasury[capitalOf(w,g,o)])*.4));if(coin<60)continue;push(o,'aside',`${name} ${aimOf(s,o) .text}. First it wants ${nm(s,t.foe)}, and it offers you ${fmt(coin)} coin to keep out of the way for five years.`,[{key:'accept',label:`Take ${fmt(coin)} coin`,detail:`Five years of peace with ${name}. ${nm(s,t.foe)} will hear of it (−10).`},{key:'refuse',label:'Refuse',detail:'They will remember it (−8).'}],{foe:t.foe,coin});return;}}}
const neighbours=(w    ,i       ,k       )=>routes(w)[i].includes(k);
export function resolveAgenda(s    ,d    ,key       )       {const g=s.sim.game,w=s.world,pr=playerRoot(w,g) ,o=d.from,day=s.sim.day,name=nm(s,o),a=all(g)[o];if(!realm(w,o).length||o===pr)return 'That country no longer exists.';if(atWar(g,o,pr))return `You are at war with ${name} now: the offer is void.`;
 if(d.ask==='side'){if(key==='pact'){if(!guardsOf(g,o,day).includes(pr))(g.guards??=[]).push({a:o,b:pr,until:day+YEAR*10});addOpinion(g,o,pr,12);if(realm(w,d.foe).length)addOpinion(g,d.foe,pr,-10);return `You and ${name} swore to defend each other for ten years.`;}
  if(key==='march'){if(!realm(w,d.foe).length||d.foe===pr)return 'Their enemy is gone already.';try{const x    =declareWar(s,pr,d.foe,'agreed');x.joint=o;}catch(e    ){return e.message;}if(!atWar(g,o,d.foe))try{const y    =declareWar(s,o,d.foe,'agreed',true);y.joint=pr;}catch{}addOpinion(g,o,pr,15);return `You and ${name} went to war against ${nm(s,d.foe)} together.`;}
  addOpinion(g,o,pr,-4);return `You stayed out of the plans of ${name}.`;}
 if(d.ask==='aside'){if(key!=='accept'){addOpinion(g,o,pr,-8);return `You sent the envoy of ${name} away.`;}const c=capitalOf(w,g,o),paid=Math.min(d.coin,Math.max(0,g.treasury[c]));g.treasury[c]-=paid;g.treasury[capitalOf(w,g,pr)]+=paid;(g.treaties??={})[o]=Math.max(g.treaties[o]||0,day+YEAR*5);if(realm(w,d.foe).length)addOpinion(g,d.foe,pr,-10);return `${name} paid ${fmt(paid)} coin. You will keep out of its way for five years.`;}
 const yours=a?kinTowns(s,o,a).away.filter(i=>sovereign(w,i)===pr):[],cap=capitalOf(w,g,pr);
 if(key==='rights'){const cost=Math.max(40,Math.round(yours.reduce((n,i)=>n+w.provinces[i].population,0)*.15));let owe=cost;if(realm(w,pr).reduce((n       ,i       )=>n+Math.max(0,g.treasury[i]),0)<cost)return `You could not pay the ${fmt(cost)} coin it would take, so nothing came of the promise.`;for(const i of [cap,...realm(w,pr)]){const x=Math.min(owe,Math.max(0,g.treasury[i]));g.treasury[i]-=x;owe-=x;if(owe<=0)break;}
  for(const i of yours){if(subjectOf(w,g,i))try{grant(s,pr,i);}catch{}shift(g,i,(6));}shift(g,cap,-(4));if(a)a.quiet=day+YEAR*15;addOpinion(g,o,pr,18);return `The ${d.people||'people'} in your towns have their own schools and courts. ${name} is content, for now.`;}
 if(key==='town'){const i=d.town;if(!(i>=0)||sovereign(w,i)!==pr||i===cap)return 'That town is no longer yours to give.';s.world=command(w,{tidy:true,type:'transfer',id:w.provinces[i].id,target:o});addOpinion(g,o,pr,45);(g.treaties??={})[o]=Math.max(g.treaties[o]||0,day+YEAR*10);if(a)a.quiet=day+YEAR*10;return `${w.provinces[i].name} went over to ${name}, which signed ten years of peace.`;}
 addOpinion(g,o,pr,-15);for(const i of yours)if(i!==cap)shift(g,i,-(5));
 if(day>=YEAR*8&&!busy(g,o)&&!((g.treaties?.[o]||0)>day)&&warPower(s,o)>judged(s,o,pr)*1.05&&rng(w.settings.seed+'/refused/'+day)()<.4){try{declareWar(s,o,pr,a?.kind==='faith'?'faithful':'people');comrades(s,o,pr);return `You refused, and ${name} came for them with an army.`;}catch{}}
 return `You refused. The radio of ${name} now calls on the ${d.people||'people'} in your towns to resist you.`;}

// ---- what the player can read ----------------------------------------------------------------------------------------------
export const AIM_ICON                    ={tongue:pic('tongue'),customs:pic('customs'),descent:pic('descent'),faith:pic('faith'),safety:pic('safety'),trade:pic('trade'),world:pic('world')};
export function aimOf(s    ,rt       )                                           {const a=all(s.sim.game)[rt];if(!a)return null;const icon=AIM_ICON[a.kind];if(a.kind==='safety')return {icon,text:'wants to keep its own land safe',part:''};if(a.kind==='trade')return {icon,text:'wants to grow rich by trade',part:''};if(a.kind==='world')return {icon,text:'wants to rule the whole world',part:`${realm(s.world,rt).length} of ${s.world.provinces.length} towns`};
 const {mine,away}=kinTowns(s,rt,a);return {icon,text:`wants all ${nameOfPeople(s,a.kind,a.k)} under its flag`,part:`${mine.length} of ${mine.length+away.length} towns`};}
/** For the player: what a country wants, and whether that sets it with them or against them. */
export function agendaView(s    ,rt       ){const pr=pl(s),x=aimOf(s,rt);if(!pr||!x)return null;const t=tie(s,rt,pr);return {...x,side:t.v>=.3?'with':t.v<=-.3?'against':'',why:t.why}                                                                             ;}
export function validateAgendas(g    ){const e         =[];for(const [k,a] of Object.entries(g.agendas||{})                     )if(!(a.kind in AIM_ICON)||!(a.since>=0))e.push('bad agenda '+k);return e;}
