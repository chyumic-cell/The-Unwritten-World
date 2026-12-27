// Plays the game the way a person has to: it reads each card, needs seconds for every click, looks the realm over only
// now and then, uses only what the screen shows, and keeps a stopwatch. Reports hours at the screen and every stall.
// node tools/human-run.mjs [seed] [provinces] [max years] [allround|fighter|schemer]
//  allround: diplomacy and generalship. fighter: no diplomacy. schemer: diplomacy, but no drill and scattered armies.
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,resolve,openDecisions,sovereign,realm,playerRoot,capitalOf,sendGift,giftOffer,setRealmTax} from '../src/game.ts';
import {peaceAsItStands,leastOffer,settle} from '../src/terms.ts';
import {disband,orderMove,pathTo,declareWar,makePeace,neighboursOfRealm,ensureWar,musterHost,sendHome,raiseArmy,maxRaise} from '../src/war.ts';
import {opinion} from '../src/events.ts';import {blur,insight,sendSpy,moveSpy,spiesOf,spyLimit,met} from '../src/sight.ts';import {command,children} from '../src/politics.ts';import {adjacency} from '../src/sim.ts';import {isSea,landOf} from '../src/sea.ts';
import {neutralsAttacked,outrageView,coalitionView,signTreaty,bribeOut,sowDiscord,demandSubmission,statecraftCost} from '../src/factions.ts';
import {proposeDeal,dealRefusal,forecast,playerSanction,sanctionRefusal,sanctionOn} from '../src/trade.ts';import {rivalView as rivalTrue,odds as oddsTrue} from '../src/rivals.ts';import {protectView,protect,sellable,buyProvince,jointView,jointWar,standAside,asideCost,isAside,lordOf} from '../src/deals.ts';import {SEATS,appoint,assign,recall,candidates,officers,teamsOf,orderRefusal,snubbed} from '../src/council.ts';import {gripOf,cleanOut,lookInto} from '../src/deepstate.ts';import {colonyView,setColonyPolicy} from '../src/colonies.ts';
const [,,seed='h1',N='100',Y='300',style='allround']=process.argv,talks=style!=='fighter',drills=style!=='schemer',years=Number(Y);
const s={world:generate({seed,count:Number(N)})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim),adj=adjacency(s.world),P0=s.world.provinces;
const start=P0.map((_,i)=>i).filter(i=>adj[i].length>=3).sort((a,b)=>P0[b].population-P0[a].population)[Number(process.env.PICK||0)];startCampaign(s,start,{lead:'council',succ:'election',defense:'levy'});setRealmTax(s,.16);
const pr=()=>playerRoot(s.world,g),mine=()=>realm(s.world,pr()),W=()=>ensureWar(g),coin=()=>mine().reduce((t,i)=>t+Math.max(0,g.treasury[i]),0),armies=()=>W().armies.filter(a=>a.owner===pr()),wars=()=>W().wars.filter(x=>x.open&&(x.a===pr()||x.b===pr()));
// what the screen would show: guesses about courts it cannot see into, and no word of their plans
const odds=(s,o)=>oddsTrue(s,o)*blur(s,pr(),o),rivalView=(s,o)=>{const v=rivalTrue(s,o);return v&&{...v,sus:insight(s,pr(),o)?v.sus:Math.min(v.sus,.25)};};
// the stopwatch
let clock=0,last=0,clicks=0;const gaps=[],used={};const touch=()=>{const q=clock-last;if(q>.5)gaps.push(q);last=clock;};const spend=(sec)=>{touch();clock+=sec;last=clock;};
const act=(k,f,sec=3)=>{try{const r=f();clicks++;used[k]=(used[k]||0)+1;spend(sec);return r||true;}catch{return null;}};
let nextNote=g.nextNotice,look=0,plan=null,cause={};const DEBUG=process.env.DBG;
const STOP=new Set(['war','battle','siege','coalition','rival','truce','treaty','faction','famine','revolt','dominion','tribute','death','union','leaderless','trade','sanction','succession','colony','secession']);
function cards(){for(const d of openDecisions(g)){if(!mine().includes(d.prov))continue;const val=o=>{const f=o.fx||{};return (f.coin||0)/60+(f.stab||0)/2+(f.pop||0)/20+(f.op||0)/8+(f.act==='war'?-5:0)+(f.act==='rulerdies'?-50:0);},has=k=>d.options.some(o=>o.key===k);let k;
  if(d.kind==='famine')k='buy';else if(d.kind==='raid')k='fight';else if(d.kind==='union')k='accept';else if(['trade','homage','join','protection'].includes(d.kind))k='accept';else if(d.kind==='honour')k='march';else if(d.kind==='jointwar')k=armies().length||odds(s,d.enemy)<.8?'accept':'decline';else if(d.kind==='terms')k='accept';else if(d.kind==='sanction')k='refuse';
  else if(d.kind==='bargain')k=plan?.foe===d.from?'refuse':'accept';else if(d.kind==='deepstate')k={claim:'deny',works:'keep',taxes:'keep',bind:'keep'}[d.job]||'deny';else if(d.kind==='colony')k='selfrule';else if(d.kind==='ultimatum')k=d.cede===undefined?'yield':'refuse';else if(d.kind==='faction')k=has('bribe')&&coin()>600?'bribe':'grant';
  else k=[...d.options].sort((a,b)=>val(b)-val(a))[0].key;try{resolve(s,d.id,has(k)?k:d.options[0].key);clicks++;used.cards=(used.cards||0)+1;spend(6);}catch{}}}
const truce=o=>W().wars.some(x=>!x.open&&x.end!==undefined&&s.sim.day-x.end<1800&&[x.a,x.b].includes(o)&&[x.a,x.b].includes(pr())),sworn=o=>(g.treaties?.[o]||0)>s.sim.day,name=o=>s.world.provinces[capitalOf(s.world,g,o)].name;
function organise(){const rt=pr(),P=s.world.provinces;if(children(s.world,rt).length<=6)return;const top=id=>{let n=s.world.nodes[id];while(n?.parent)n=s.world.nodes[n.parent];return n?.id;};
 for(let q=0;q<300;q++){const m=Object.values(s.world.nodes).find(n=>!n.archived&&n.kind!=='province'&&n.parent&&top(n.id)===rt);if(!m)break;s.world=command(s.world,{type:'dissolve',id:m.id});}
 let layer=mine().sort((a,b)=>Math.atan2(P[a].y-P[start].y,P[a].x-P[start].x)-Math.atan2(P[b].y-P[start].y,P[b].x-P[start].x)).map(i=>P[i].id);
 while(layer.length>6){const k=Math.ceil(layer.length/6),out=[];for(let q=0;q<k;q++){const ids=layer.slice(Math.round(q*layer.length/k),Math.round((q+1)*layer.length/k));if(ids.length<2){out.push(...ids);continue;}s.world=command(s.world,{type:'group',ids,name:'Region'});out.push('u'+s.world.revision);}layer=out;}spend(12);}
function court(){ // a look at the Diplomacy tab: at most five things done
 spend(6);let left=5;if(coin()>300){const dark=[plan?.foe,...neighboursOfRealm(s.world,pr())].filter(o=>o&&!insight(s,pr(),o))[0];if(dark){const mineS=spiesOf(g,pr()),to=capitalOf(s.world,g,dark);if(!mineS.some(x=>x.target===to)){if(mineS.length<spyLimit(s,pr()))act('spy',()=>sendSpy(s,pr(),to),4);else act('move spy',()=>moveSpy(s,pr(),mineS[0].id,to),4);}}}const co=coalitionView(s)?.members||[],mem=co.map(m=>m.root),nb=neighboursOfRealm(s.world,pr()),foe=plan?.foe;
 const go=(k,f)=>{if(left>0&&act(k,f,4))left--;};
 for(const o of nb)if(o!==foe&&protectView(s,pr(),o).ok)go('protect',()=>protect(s,pr(),o));
 for(const o of nb){const x=sellable(s,pr(),o).find(x=>x.ok&&x.price<coin()*.35);if(x)go('buy land',()=>buyProvince(s,o,x.prov));}
 if(foe&&plan.stage!=='war')for(const m of co.filter(m=>m.march&&m.root!==foe&&!isAside(g,m.root,foe,s.sim.day)))if(asideCost(s,m.root)<coin()*.15)go('stand aside',()=>standAside(s,m.root,foe));
 // small courts worth winning over without a war
 for(const o of nb.filter(o=>o!==foe&&realm(s.world,o).length<=4&&!lordOf(g,o)&&/trust/.test(protectView(s,pr(),o).why)).slice(0,2)){const z=['generous','token'].find(z=>giftOffer(s,o,z).cost<coin()*.15);if(z)go('court them',()=>sendGift(s,o,z));}
 for(const m of co.filter(m=>m.march&&m.root!==foe).sort((a,b)=>a.size-b.size)){if(statecraftCost.bribe(s,m.root)<coin()*.25)go('bribe',()=>bribeOut(s,m.root));}
 if(co.length>=2&&coin()>500)go('discord',()=>sowDiscord(s,mem[0],mem[1]));
 for(const o of nb.filter(o=>o!==foe).map(o=>[o,rivalView(s,o)?.sus||0,rivalView(s,o)?.ratio||1]).sort((a,b)=>a[2]-b[2]).map(x=>x[0])){if(left<=0)break;if(!dealRefusal(s,pr(),o))go('trade',()=>proposeDeal(s,o));if((rivalView(s,o)?.sus||0)<.25&&!mem.includes(o)&&opinion(g,pr(),o)>-10)continue;if(sworn(o))continue;const z=['generous','token'].find(z=>giftOffer(s,o,z).cost<coin()*.15);if(z)go('gift',()=>sendGift(s,o,z));if(statecraftCost.treaty(s,o)<coin()*.2)go('treaty',()=>signTreaty(s,o));}
 for(const m of co.filter(m=>m.march&&m.root!==foe)){if(sanctionOn(g,pr(),m.root)||sanctionRefusal(s,pr(),m.root,true))continue;const f=forecast(s,pr(),m.root,true);if(f.targetShare>=.08&&f.byShare<.05)go('sanctions',()=>playerSanction(s,m.root,true));}
 for(const o of nb)if(realm(s.world,o).length<=3&&(rivalView(s,o)?.ratio||0)>7&&opinion(g,pr(),o)>-20)go('demand',()=>demandSubmission(s,o));}
function choose(){const rt=pr(),L=landOf(s.world),home=L[g.player.prov],stab=mine().reduce((t,i)=>t+g.stab[i],0)/mine().length;if(stab<45||coin()<mine().length*50)return;
 const c=neighboursOfRealm(s.world,rt).filter(o=>!truce(o)&&!(sworn(o))&&lordOf(g,o)!==rt&&lordOf(g,rt)!==o).map(o=>({o,v:odds(s,o)*(realm(s.world,o).every(i=>L[i]!==home)?1.4:1)+(talks?(coalitionView(s)?.members||[]).filter(m=>m.march&&m.root!==o).length*.12:0)+(talks?outrageView(s,o).courts.filter(x=>x.p>=.35).length*.04:0)})).sort((a,b)=>a.v-b.v)[0];
 if(c&&c.v<(drills?.72:.6)){plan={foe:c.o,since:s.sim.day,stage:'muster'};}}
function camp(foe){const m=mine();return m.map(i=>[i,Math.min(...realm(s.world,foe).map(j=>Math.hypot(P0[i].x-P0[j].x,P0[i].y-P0[j].y)))]).sort((a,b)=>a[1]-b[1])[0][0];}
function peace(){if(!plan){if(armies().length&&!(Object.values(g.rivals||{}).some(q=>q.mood==='ready to strike')))act('send home',()=>sendHome(s));choose();if(plan&&DEBUG)console.log('  y'+(s.sim.day/360|0),'plans',name(plan.foe));if(!plan)return;}
 if(!neighboursOfRealm(s.world,pr()).includes(plan.foe)||sworn(plan.foe)){plan=null;return;}
 if(plan.stage==='muster'){if(drills){act('muster',()=>musterHost(s,g.player.prov,.8),6);act('drill',()=>{for(const a of armies())a.training=true;},3);}else for(const p of mine().slice(0,5))act('raise',()=>raiseArmy(s,p,Math.floor(maxRaise(s.world,g,s.sim,p)*.8)),6);plan.stage='ready';plan.at=s.sim.day;return;}
 if(plan.stage==='ready'&&(s.sim.day-plan.at>=(drills?240:30))){if(odds(s,plan.foe)>.95||!armies().length){plan=null;act('send home',()=>sendHome(s));return;} // they armed too well: call it off
  const mate=talks&&neighboursOfRealm(s.world,pr()).find(o=>o!==plan.foe&&jointView(s,pr(),o,plan.foe).ok);
  if(act(mate?'joint war':'declare war',()=>mate?jointWar(s,pr(),mate,plan.foe):declareWar(s,pr(),plan.foe,'border'),6)){for(const a of armies())a.training=false;plan.stage='war';}else plan=null;}}
function march(list,to){const at=new Set(list.map(a=>a.at));for(const p of at)act('march',()=>{for(const a of list)if(a.at===p&&p!==to)orderMove(s,a.id,to);},5);}
function war(){const rt=pr(),L=W(),ws=wars();
 for(const wr of ws){const foe=wr.a===rt?wr.b:wr.a,sc=wr.a===rt?wr.score:-wr.score,theirs=realm(s.world,foe),held=theirs.filter(i=>L.occ[i]===rt).length,mo=(s.sim.day-wr.start)/30;
  if(held>=theirs.length||sc>=60&&(!wr.great||held>=theirs.length*.5)&&(held>=Math.max(2,theirs.length*.25)||theirs.length<=3)||mo>(wr.great?54:26)||sc<=-30){act('peace',()=>{if(peaceAsItStands(s,wr).ok)return makePeace(s,wr.id);const d=leastOffer(s,wr);if(!d)throw Error('they refuse');return settle(s,wr,pr(),d);},8);continue;}}
 const foes=wars().map(x=>x.a===rt?x.b:x.a);if(!foes.length){plan=null;return;}
 if(!armies().length||armies().reduce((t,a)=>t+a.str,0)<mine().reduce((t,i)=>t+P0[i].population,0)*.03)act('muster',()=>musterHost(s,g.player.prov,1),6);
 if(g.player.general)return;const idle=armies().filter(a=>!a.path.length&&!(a.siege>0));if(!idle.length)return;const stacks=new Map();for(const a of idle){const l=stacks.get(a.at)||[];l.push(a);stacks.set(a.at,l);}
 const enemy=new Map();for(const a of L.armies)if(foes.includes(a.owner))enemy.set(a.at,(enemy.get(a.at)||0)+a.str);const big=Math.max(0,...enemy.values()),targets=new Set(armies().filter(a=>a.path.length||a.siege>0).map(a=>a.path.at(-1)??a.at));
 const all=armies().reduce((t,a)=>t+a.str,0);let moves=0;
 for(const [p,l] of stacks){if(moves>=4)break;const str=l.reduce((t,a)=>t+a.str,0);
  // the host stays together until it outweighs every enemy army, then splits to besiege
  if(drills&&str<all*.6&&str<big*1.1){const main=[...stacks].sort((a,b)=>b[1].reduce((t,a)=>t+a.str,0)-a[1].reduce((t,a)=>t+a.str,0))[0][0];if(main!==p){march(l,main);moves++;continue;}}
  const near=[...enemy].filter(([q,n])=>n<str*.95&&(mine().includes(q)||adj[p].includes(q))).sort((a,b)=>b[1]-a[1])[0];if(near&&near[0]!==p){march(l,near[0]);moves++;continue;}
  const parts=drills&&(str<big*2.2||l.length<2)?[l]:[l.filter((_,k)=>k%3===0),l.filter((_,k)=>k%3===1),l.filter((_,k)=>k%3===2)].filter(x=>x.length);
  for(const part of parts){const t=foes.flatMap(f=>realm(s.world,f)).filter(i=>L.occ[i]!==rt&&!targets.has(i)&&(enemy.get(i)||0)<part.reduce((q,a)=>q+a.str,0)*.9).map(i=>[i,Math.hypot(P0[i].x-P0[p].x,P0[i].y-P0[p].y)+(isSea(s.world,p,i)&&landOf(s.world)[i]!==landOf(s.world)[p]?20:0)]).sort((a,b)=>a[1]-b[1])[0];if(!t)continue;targets.add(t[0]);if(t[0]!==p){march(part,t[0]);moves++;}}}}
// The ministries: fill the empty chairs, then give every free team the most useful thing left to do. NOMIN=1 plays without them.
function ministries(){if(process.env.NOMIN||mine().length<2)return;const rt=pr(),near=neighboursOfRealm(s.world,rt).sort((a,b)=>realm(s.world,b).length-realm(s.world,a).length),low=(f)=>mine().slice().sort((a,b)=>f(a)-f(b)),keys=Object.keys(SEATS).filter(k=>talks||k!=='envoy');
 for(const k of keys)if(!officers(g)[k]){const want=snubbed(s,rt),c=candidates(s,k).filter(c=>c.loyal>=40).sort((a,b)=>b.skill+(want.includes(b.q.p)?3:0)-a.skill-(want.includes(a.q.p)?3:0))[0];if(c)act('minister',()=>appoint(s,k,c.q.id),8);}
 const wish={envoy:[...((g.player.infamy||0)>8?[['calm',-1]]:[]),...near.map(o=>['befriend',capitalOf(s.world,g,o)])],marshal:[['drill',-1],...low(i=>g.stab[i]).slice(0,3).filter(i=>g.stab[i]<55).map(i=>['order',i])],steward:low(i=>-P0[i].population).slice(0,6).map(i=>['works',i]),spymaster:[['guard',-1],...near.slice(0,3).map(o=>['network',capitalOf(s.world,g,o)])],scholar:low(i=>g.stab[i]).slice(0,6).map(i=>['bind',i])};
 for(const k of keys){const x=officers(g)[k];if(!x)continue;if(x.works.some(q=>q.secret))act('look into',()=>lookInto(s,k),4);if(gripOf(g,k)>60&&coin()>1500)act('clean out',()=>cleanOut(s,k),4);for(const [job,at] of wish[k]){if(x.works.length>=teamsOf(s,k))break;if(!orderRefusal(s,k,job,at))act('order',()=>assign(s,k,job,at),5);}}}
let teams=0,joined=0;const seenW=new Set();let peak=1,prev=1,lost=0,won=0;const at={},curve=[],n0=s.world.provinces.length;
while(s.sim.day<years*360&&!g.player.over){const inWar=wars().length>0,rate=inWar?12:90; // fast in war, skip-ahead in peace
 // run until something stops the clock, exactly as the Skip button does
 let days=0;const lim=inWar?30:Math.max(1,look-s.sim.day),idle0=armies().filter(a=>!a.path.length&&!(a.siege>0)).length;while(days<lim&&!g.player.over){advanceGame(s,1);days++;clock+=1/rate;if(openDecisions(g).some(d=>d.day===s.sim.day)||g.notices.some(x=>x.id>=nextNote&&STOP.has(x.kind))||armies().filter(a=>!a.path.length&&!(a.siege>0)).length>idle0)break;}
 for(const x of W().wars)if(!seenW.has(x.id)){seenW.add(x.id);if(x.b===pr()&&/defend|coalition/.test(x.why))teams++;}
 const news=g.notices.filter(x=>x.id>=nextNote);nextNote=g.nextNotice;if(news.length)spend(Math.min(10,news.length*2));if(g.player.over)break;
 cards();const now=mine().length;if(now<prev)lost+=prev-now;else won+=now-prev;prev=now;if(now>peak)peak=now;for(const t of [.1,.25,.5,.75])if(now>=n0*t&&!at[t])at[t]=s.sim.day/360|0;
 {const ws=wars(),big=ws.some(x=>x.great||odds(s,x.a===pr()?x.b:x.a)>.4);const want=drills&&ws.length>0&&!big;if(!!g.player.general!==want)act('general',()=>{g.player.general=want;return 1;},3);if(prev>=8)g.player.council=true;}
 if(wars().length)war();
 if(s.sim.day>=look||news.some(x=>['rival','coalition','truce'].includes(x.kind))){if(s.sim.day>=look)look=s.sim.day+180;if(!wars().length){peace();if(talks)court();}else if(talks)court();try{organise();}catch{}ministries();for(const c of colonyView(s))if(c.pull>70&&c.policy!=='selfrule')act('colony',()=>setColonyPolicy(s,c.key,'selfrule'));}
 {const c=s.sim.day/3600|0;if(c>curve.length)curve.push(now+':'+neutralsAttacked(s)+':'+Math.round(g.player.infamy||0)+':'+(g.coalition?.members.length||0));}}
const err=[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];gaps.sort((a,b)=>a-b);const q=p=>gaps.length?gaps[Math.floor(p*(gaps.length-1))].toFixed(1):0,rivalTop=(()=>{const z={};s.world.provinces.forEach((_,i)=>{const r=sovereign(s.world,i);z[r]=(z[r]||0)+1;});return Object.values(z).sort((a,b)=>b-a).slice(0,3).join('/');})();
console.log(`${seed}/${N} ${style}: ${g.player.won?'WON':g.player.over?'LOST':'alive '+prev} y${s.sim.day/360|0} peak ${peak}/${n0} ${JSON.stringify(at)} took ${won} lost ${lost} | wars ${W().wars.filter(x=>x.a===pr()).length} started, ${W().wars.filter(x=>x.b===pr()).length} suffered, ${teams} of them allied against me | world top ${rivalTop} | deep state ${Object.keys(SEATS).map(k=>Math.round(gripOf(g,k))).join('/')}, ${g.decisions.filter(d=>d.kind==='deepstate').length} affairs\n   every ten years, size:neutrals attacked:infamy:coalition  ${curve.join(' ')}\n   at the screen ${(clock/3600).toFixed(1)}h, ${clicks} clicks, waits: median ${q(.5)}s 90% ${q(.9)}s longest ${q(1)}s | ${JSON.stringify(used)}${g.player.over&&!g.player.won?'\n   '+g.player.reason.slice(0,110):''}${err.length?' ERR '+err.slice(0,2):''}`);void [disband,pathTo,camp,recall];
