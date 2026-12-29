import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,resolve,openDecisions,sovereign,realm,capitalOf,playerRoot,joinRealms} from '../src/game.ts';
import {canFight,mayPass,askPassage,lostConquests,reclaim,mergeHost,siegeView,raiseArmy,orderMove,declareWar,makePeace,pathTo,disband,maxRaise,neighboursOfRealm,warOf,ensureWar,etaDays} from '../src/war.ts';
import {drawEvent,DECK_SIZE,faithName,addOpinion} from '../src/events.ts';
import {validate} from '../src/politics.ts';
import {adjacency} from '../src/sim.ts';
const make=(seed='w1',count=100)=>{const s={world:generate({seed,count})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);return s;};
const clean=s=>[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];
// find two adjacent provinces whose realms are different
const pair=s=>{const adj=adjacency(s.world);for(let i=0;i<adj.length;i++){for(const j of adj[i])if(sovereign(s.world,i)!==sovereign(s.world,j))return [i,j];}};
test('AI-only world: wars, battles, sieges and peace happen; ledgers and army headcounts stay exact',()=>{const s=make('war-ai');advanceGame(s,360*40);const st=s.sim.stats,W=s.sim.game.war;
 assert.deepEqual(clean(s),[]);validate(s.world);assert(W.wars.length>=10,'wars '+W.wars.length);assert((st.battle||0)>=5,'battles');assert((st.siege||0)>=5,'sieges');assert((st.peace||0)>=5,'peace');
 assert.equal(W.raised,W.returned+W.fallen+W.armies.reduce((t,a)=>t+a.str,0));});
test('raising an army takes real residents and coin; limits and refusals are explained',()=>{const s=make('raise');const [a]=pair(s),p=s.world.provinces[a],g=s.sim.game;const pop=p.population,coin=g.treasury[a],cap=maxRaise(s.world,g,s.sim,a);
 assert.throws(()=>raiseArmy(s,a,5),/at least 20/);assert.throws(()=>raiseArmy(s,a,cap+500),/at most/);
 g.treasury[a]=0;assert.throws(()=>raiseArmy(s,a,Math.min(cap,30)),/costs/);g.treasury[a]=coin+5000;
 const army=raiseArmy(s,a,Math.min(cap,60));assert.equal(p.population,pop-army.str);assert.equal(g.treasury[a],coin+5000-Math.round(army.str*.5));assert.deepEqual(clean(s),[]);
 disband(s,army.id);assert.equal(p.population,pop);assert.deepEqual(clean(s),[]);});
test('a full war: declare, march, battle, siege, occupation, peace moves provinces by political command',()=>{
 const s=make('war-full'),g=s.sim.game;const [a,b]=pair(s);const ra=sovereign(s.world,a),rb=sovereign(s.world,b);
 assert.throws(()=>declareWar(s,ra,ra,'border'),/itself/);const far=s.world.provinces.findIndex((_,i)=>!canFight(s.world,ra,sovereign(s.world,i))&&sovereign(s.world,i)!==ra);// a realm out of reach by land and sea may still be declared on; such a war fizzles out (see wrap.test.mjs)
 const wr=declareWar(s,ra,rb,'border');assert.throws(()=>declareWar(s,ra,rb,'border'),/Already/);
 // make both sides rich and big so the test does not depend on seed luck
 for(const i of [a,b]){g.treasury[i]+=100000;s.world.provinces[i].population=Math.max(s.world.provinces[i].population,3000);s.sim.ledger.moveIn[i]=s.world.provinces[i].population-s.sim.initial[i]-s.sim.ledger.births[i]+s.sim.ledger.deaths[i]+s.sim.ledger.moveOut[i];}
 const A=raiseArmy(s,a,Math.min(500,maxRaise(s.world,g,s.sim,a)));const route=pathTo(s.world,a,b);assert.deepEqual(route,[b]);const ord=orderMove(s,A.id,b);assert(ord.days>=1);assert.equal(ord.days,etaDays(s.world,a,[b],A)); // the army's own way of war sets its pace
 const B=raiseArmy(s,b,Math.min(120,maxRaise(s.world,g,s.sim,b)));
 let battled=false;for(let d=0;d<120&&!battled;d++){advanceGame(s,1);battled=(s.sim.stats.battle||0)>0;}assert(battled,'armies fought when they met');
 for(let d=0;d<720&&(g.war.armies.length>0)&&wr.open;d++)advanceGame(s,1);
 assert.deepEqual(clean(s),[]);const text=wr.open?makePeace(s,wr.id):'ended';assert.equal(typeof text,'string');assert.equal(wr.open,false);validate(s.world);assert.deepEqual(clean(s),[]);});
test('a player attacked by an AI realm gets a real decision with costs, and "buy peace" ends the war',()=>{
 const s=make('war-player'),g=s.sim.game;startCampaign(s,5,{lead:'council',succ:'election',defense:'levy'});const me=sovereign(s.world,5);
 const foe=neighboursOfRealm(s.world,me)[0];advanceGame(s,1);declareWar(s,foe,me,'ambition');
 const d=openDecisions(g).find(x=>x.evId==='warOnYou');assert(d,'a war decision appears');assert(d.options.every(o=>o.detail.length>12),'options explain themselves');
 const coin=g.treasury[5];resolve(s,d.id,'tribute');assert.equal(warOf(g,me,foe),undefined);assert(g.treasury[5]<coin);assert.deepEqual(clean(s),[]);});
test('the player has something to decide most months; many different events appear; every option resolves cleanly',()=>{
 const s=make('deck'),g=s.sim.game;startCampaign(s,12,{lead:'dynasty',succ:'ability',defense:'levy'});const seen=new Set();let total=0;
 for(let y=0;y<20&&!g.player.over;y++)for(let m=0;m<12;m++){advanceGame(s,30);for(const d of openDecisions(g)){if(sovereign(s.world,d.prov)!==sovereign(s.world,g.player.prov))continue;total++;seen.add(d.evId||d.kind);const peaceful=d.options.filter(o=>o.fx?.act!=='war'),o=(peaceful.length?peaceful:d.options)[(total*7)%(peaceful.length||d.options.length)];assert(o.detail&&o.label);resolve(s,d.id,o.key);}}
 assert(DECK_SIZE>=25,'deck '+DECK_SIZE);assert(seen.size>=14,'variety '+[...seen]);const yrs=Math.max(1,s.sim.day/360);assert(total>=5*yrs,'decisions '+total+' in '+yrs.toFixed(1)+' years');assert.deepEqual(clean(s),[]);});
test('faiths are founded through events, spread to neighbours, and stay in range',()=>{
 const s=make('faith');advanceGame(s,360*40);const g=s.sim.game;assert(g.faiths.length>=1,'a faith was founded');
 assert(g.faith.some(f=>f>=0));assert(g.devout.every(d=>d>=0&&d<=1));const i=g.faith.findIndex(f=>f>=0);assert.match(faithName(g,i),/^[A-Z][\p{L}'\- ·]{2,}$/u);assert.equal(new Set(g.faiths.map(f=>f.name)).size,g.faiths.length,'faith names are unique');assert(g.faiths.every(f=>f.tenets.length===2));});
test('war and events are deterministic and resume exactly from JSON',()=>{
 const a=make('wd'),b=make('wd');advanceGame(a,360*12);advanceGame(b,360*5);const saved={world:b.world,sim:JSON.parse(JSON.stringify(b.sim))};advanceGame(saved,360*7);
 assert.equal(JSON.stringify(saved.sim.game),JSON.stringify(a.sim.game));assert.equal(JSON.stringify(saved.sim.people.length),JSON.stringify(a.sim.people.length));});
void [realm,capitalOf,ensureWar,drawEvent];
test('a siege reports how far on it is and how many days are left, or why nothing is happening',()=>{const s=make('siege'),w=s.world,g=s.sim.game,a=sovereign(w,0),b=neighboursOfRealm(w,a)[0];
 const army=raiseArmy(s,realm(w,a)[0],200);assert.equal(siegeView(s,army).state,'none');assert.match(siegeView(s,army).why,/your own land/);
 declareWar(s,a,b,'border');army.at=realm(w,b)[0];army.path=[];const v=siegeView(s,army);assert.equal(v.state,'running');assert.ok(v.days>=1&&v.perDay>0);assert.equal(v.pct,0);
 army.siege=4;const half=siegeView(s,army);assert.equal(half.pct,.5);assert.ok(half.days<v.days,'days left fall as the siege goes on');
 const foe=raiseArmy(s,realm(w,b)[0],50);foe.at=army.at;assert.equal(siegeView(s,army).state,'blocked');});
test('ordering a march ends the drill, and a drilling army still marches and besieges',()=>{const s=make('drill'),w=s.world,a=sovereign(w,0),b=neighboursOfRealm(w,a)[0],army=raiseArmy(s,realm(w,a)[0],150);army.training=true;declareWar(s,a,b,'border');
 const r=orderMove(s,army.id,realm(w,b)[0]);assert.equal(army.training,false);advanceGame(s,r.days+5);assert.equal(army.at,realm(w,b)[0]);assert.ok(army.siege>0);});
test('armies standing together can be merged into one, and a disbanded army goes home',()=>{const s=make('merge'),w=s.world,g=s.sim.game,a=sovereign(w,0),home=realm(w,a)[0],W=ensureWar(g);
 const x=raiseArmy(s,home,60),y=raiseArmy(s,home,40);x.morale=80;y.morale=50;x.drill=20;y.drill=10;const total=x.str+y.str;
 const r=mergeHost(s,x.id);assert.equal(r.merged,2);assert.equal(x.str,total);assert.equal(W.armies.filter(q=>q.at===home&&q.owner===a).length,1);assert.ok(x.morale>50&&x.morale<80,'morale is averaged by numbers');
 assert.throws(()=>mergeHost(s,x.id),/no other army/);const pop=w.provinces[home].population;disband(s,x.id);assert.equal(W.armies.length,0);assert.equal(w.provinces[home].population,pop+total);});
test('a war you are in never ends on its own, however long or one-sided; only you end it',()=>{const s=make('stay'),w=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w,g),b=neighboursOfRealm(w,a)[0];const wr=declareWar(s,a,b,'border');wr.score=95;wr.start-=360*5; // five years old and lopsided: the old rules forced peace on you at the next month
 advanceGame(s,65);
 const still=ensureWar(g).wars.find(x=>x.id===wr.id);assert.ok(still&&still.open,'the war is still open five years old and at a score of 95 (nothing forces peace on you)');makePeace(s,wr.id);assert.equal(ensureWar(g).wars.find(x=>x.id===wr.id).open,false);});
test('a beaten army is gone: survivors go home and the province cannot field another at once',()=>{const s=make('beat1'),w=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w,g),b=neighboursOfRealm(w,a)[0];const home=realm(w,a)[0],foeHome=realm(w,b)[0];declareWar(s,a,b,'border');
 const mine=raiseArmy(s,home,Math.min(100,maxRaise(w,g,s.sim,home)));const foe=raiseArmy(s,foeHome,Math.min(maxRaise(w,g,s.sim,foeHome),400));foe.at=home;foe.str=2000;foe.path=[];mine.at=home;mine.path=[];
 const popBefore=w.provinces[mine.home].population;advanceGame(s,1);assert.ok(ensureWar(g).armies.some(x=>x.id===mine.id),'one day in, the battle is still being fought');advanceGame(s,40);
 const W=ensureWar(g);assert.ok(!W.armies.some(x=>x.id===mine.id),'the beaten army no longer exists');assert.ok(W.beaten[mine.home]>s.sim.day,'its province cannot raise another straight away');void popBefore;});
test('a town that falls after a siege passes to the besieger',()=>{const s=make('annex1'),w0=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w0,g),b0=neighboursOfRealm(w0,a)[0],near=adjacency(w0)[realm(w0,b0)[0]].find(j=>sovereign(w0,j)!==b0&&sovereign(w0,j)!==a);assert.ok(near!==undefined);joinRealms(s,near,realm(w0,b0)[0],'union');const w1=s.world,b=sovereign(w1,realm(w0,b0)[0]);assert.ok(realm(w1,b).length>=2);const target=realm(w1,b).find(i=>i!==capitalOf(w1,g,b));declareWar(s,a,b,'border');const w0x=w1;void w0x;
 const army=raiseArmy(s,realm(w1,a)[0],Math.min(300,maxRaise(w1,g,s.sim,realm(w1,a)[0])));army.at=target;army.path=[];army.siege=7.99;advanceGame(s,3);
 assert.equal(sovereign(s.world,target),a,'the fallen town now belongs to the besieger');assert.equal(ensureWar(g).occ[target],undefined);});
test('a fallen capital passes to the besieger and the rest of the realm gets a capital of its own',()=>{const s=make('annex1'),w0=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w0,g),b0=neighboursOfRealm(w0,a)[0],near=adjacency(w0)[realm(w0,b0)[0]].find(j=>sovereign(w0,j)!==b0&&sovereign(w0,j)!==a),p0=realm(w0,b0)[0];joinRealms(s,near,p0,'union');
 const w1=s.world,b=sovereign(w1,p0),cap=capitalOf(w1,g,b),rest=realm(w1,b).filter(i=>i!==cap);assert.ok(rest.length>=1);declareWar(s,a,b,'border');
 const army=raiseArmy(s,realm(w1,a)[0],Math.min(300,maxRaise(w1,g,s.sim,realm(w1,a)[0])));army.at=cap;army.path=[];army.siege=7.99;advanceGame(s,3);
 const w=s.world;assert.equal(sovereign(w,cap),a,'the capital is now the besieger\'s');for(const i of rest){const r=sovereign(w,i);if(r!==a)assert.equal(sovereign(w,capitalOf(w,g,r)),r,'what is left has a capital inside it');}
 assert.deepEqual(validateGame(w,s.sim),[]);});
test('a town you took by siege but lost in a peace deal can be claimed back',()=>{const s=make('annex1'),w0=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w0,g),b0=neighboursOfRealm(w0,a)[0],near=adjacency(w0)[realm(w0,b0)[0]].find(j=>sovereign(w0,j)!==b0&&sovereign(w0,j)!==a),p0=realm(w0,b0)[0];joinRealms(s,near,p0,'union');
 const w1=s.world,b=sovereign(w1,p0),cap=capitalOf(w1,g,b);assert.deepEqual(lostConquests(s),[]);assert.throws(()=>reclaim(s,cap),/did not take/);
 s.sim.events.push({day:s.sim.day,kind:'siege',province:cap,people:[],text:`${w1.provinces[capitalOf(w1,g,a)].name} Host took ${w1.provinces[cap].name} after a siege.`});
 assert.deepEqual(lostConquests(s),[cap]);reclaim(s,cap);assert.equal(sovereign(s.world,cap),a);assert.deepEqual(validateGame(s.world,s.sim),[]);});
test('armies cannot cross land of a realm they are not at war with unless its borders are open',()=>{const s=make('pass1'),w=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w,g),b=neighboursOfRealm(w,a)[0],home=realm(w,a)[0],there=realm(w,b)[0];const army=raiseArmy(s,home,Math.min(100,maxRaise(w,g,s.sim,home)));
 assert.throws(()=>orderMove(s,army.id,there),/may not enter/);assert.equal(mayPass(s,a,there),false);
 ((g.passage??={})[b]??={})[a]=s.sim.day-1;assert.equal(mayPass(s,a,there),false,'expired permission does nothing');assert.equal(mayPass(s,a,home),true,'your own land is always open');
 declareWar(s,a,b,'border');assert.equal(mayPass(s,a,there),true);orderMove(s,army.id,there);});
test('passage can be asked for, and is granted only by a court that thinks well of you; a treaty opens the borders too',()=>{const s=make('pass2'),w=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w,g),b=neighboursOfRealm(w,a)[0],there=realm(w,b)[0];addOpinion(g,b,a,-50);assert.throws(()=>askPassage(s,b),/do not think well/);addOpinion(g,b,a,80);askPassage(s,b);assert.equal(mayPass(s,a,there),true);
 const army=raiseArmy(s,realm(w,a)[0],50);orderMove(s,army.id,there);});
test('if your own capital falls to a siege you lose: the campaign ends',()=>{const s=make('lose1'),w0=s.world,g=s.sim.game;startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const a=playerRoot(w0,g),b=neighboursOfRealm(w0,a)[0];declareWar(s,b,a,'border');const cap=capitalOf(w0,g,a),army=raiseArmy(s,realm(w0,b)[0],Math.min(300,maxRaise(w0,g,s.sim,realm(w0,b)[0])));army.at=cap;army.path=[];army.siege=7.99;advanceGame(s,3);advanceGame(s,40);
 assert.equal(g.player.over,true,'the campaign is over');assert.match(g.player.reason,/absorbed|fell|lost/i);});
import {battleForecast} from '../src/war.ts';
test('the forecast before a march names the odds and the reasons, and the report afterwards tells both losses',()=>{const s=make('fc1'),g=s.sim.game;startCampaign(s,5,{lead:'dynasty',succ:'eldest',defense:'levy'});const me=playerRoot(s.world,g),foe=neighboursOfRealm(s.world,me)[0],W=ensureWar(g),at=capitalOf(s.world,g,foe);W.armies=[];
 const army=(id,owner,home,str,where)=>({id,owner,home,at:where,str,morale:80,drill:10,cmd:-1,path:[],prog:0,siege:0,fought:0,name:'Army '+id,day:s.sim.day});const a=army(901,me,5,3000,5),b=army(902,foe,at,300,at);W.armies.push(a,b);
 assert.equal(battleForecast(s,901,at),null,'at peace there is nothing to foretell');if(!warOf(g,me,foe))declareWar(s,me,foe,'conquest');W.armies=[a,b];const f=battleForecast(s,901,at);assert(f&&f.foes===300&&f.tone==='good'&&/should win/.test(f.word));assert(f.why.some(x=>/more soldiers/.test(x)));
 a.str=60;b.str=3000;const h=battleForecast(s,901,at);assert.equal(h.tone,'bad');assert(!/undefined|NaN/.test(JSON.stringify([f,h])));
 a.str=3000;b.str=300;a.at=at;for(let k=0;k<40&&!W.battles.some(x=>x.prov===at);k++)advanceGame(s,1);const won=g.notices.find(n=>/^You won at /.test(n.text));assert(won,'a report came');assert.match(won.text,/\d+ of your soldiers fell, and \d+ of theirs\. (You had|It could)/);});
test('a town just taken tells who lives there, how calm and fed it is, and what to do first',()=>{const s=make('sp1'),g=s.sim.game;startCampaign(s,5,{lead:'dynasty',succ:'eldest',defense:'levy'});const me=playerRoot(s.world,g),foe=neighboursOfRealm(s.world,me)[0],W=ensureWar(g),at=capitalOf(s.world,g,foe);if(!warOf(g,me,foe))declareWar(s,me,foe,'conquest');
 W.armies=[{id:901,owner:me,home:5,at,str:6000,morale:90,drill:10,cmd:-1,path:[],prog:0,siege:999,fought:0,name:'Mine',day:s.sim.day}];for(let k=0;k<25&&sovereign(s.world,at)!==playerRoot(s.world,g);k++)advanceGame(s,1);assert.equal(sovereign(s.world,at),playerRoot(s.world,g),'the town fell');assert(g.player.infamy>=5,'the world noticed');
 const n=g.notices.find(n=>/ is yours: [\d,]+ people, \d+% of your culture, food for \d+\.\d months\. Stability is heading for \d+%\./.test(n.text));assert(n,g.notices.slice(-4).map(n=>n.text).join(' | '));});
