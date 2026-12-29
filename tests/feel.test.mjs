// Every setting must be felt: these play the same country twice, with one thing changed.
import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,realm,advanceGame,validateGame,setRealmTax,setRealmAlloc} from '../src/game.ts';
import {ensureBudgets,setBudget,effectOf,effectOfTax,budgetView,SERVICES,settlersByLaw} from '../src/budgets.ts';
import {setControl} from '../src/control.ts';
function play(change,months=24){const s={world:generate({seed:'feel',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,5,{lead:'dynasty',succ:'eldest',defense:'levy'});const me=()=>playerRoot(s.world,g);
 setControl(s,me(),10,true);ensureBudgets(s);change(s,g);const i=g.player.prov,L=s.sim.ledger;let paid=0,income=0;for(let m=0;m<months&&!g.player.over;m++){g.treasury[i]=50000;advanceGame(s,30);paid+=g.last[i].works;income+=g.last[i].income;for(const x of g.war.wars)x.open=false;g.war.armies.length=0;}
 assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);return {pop:s.world.provinces[i].population,came:L.moveIn[i]-L.moveOut[i],born:L.births[i],died:L.deaths[i],calm:g.stab[i],paid,income,g,s,i};}
const none=play(()=>{});const with_=(k,share=1)=>play(s=>setBudget(s,'realm',k,SERVICES.find(x=>x.key===k).max*share));
test('settler incentives bring many people, and are paid for by the head',()=>{const a=with_('settlers');assert.ok(a.came-none.came>none.pop*.08,`${a.came} against ${none.came}`);assert.ok(a.paid>none.paid+(a.came-none.came)*1.2,'they cost far more than the bar alone');});
test('homes bring babies, healers save lives, markets bring coin',()=>{assert.ok(with_('housing').born>none.born*1.08);assert.ok(with_('health').died<none.died*.88);assert.ok(with_('markets').income>none.income*1.1);});
test('taxes are felt both ways',()=>{const low=play(s=>setRealmTax(s,.03),6),high=play(s=>setRealmTax(s,.35),6);/* before the town rises against it, which lets off steam */assert.ok(low.calm-high.calm>22,`${low.calm} ${high.calm}`);});
test('the more is paid for farms and workshops, the more there is',()=>{const half=with_('farms',.4),full=with_('farms');assert.ok(full.g.growth.farmland[full.i]>half.g.growth.farmland[half.i]+.15);});
test('a bar says what it will do, and says when it is too much',()=>{const {s}=none;for(const sv of SERVICES){const e=effectOf(s,'realm',sv.key,sv.max);assert.ok(e.cost>0);assert.ok(e.good.length+e.bad.length>0,sv.key);}assert.ok(effectOf(s,'realm','police',1.5).bad.some(x=>/calm/.test(x)));assert.ok(effectOfTax(s,'realm',.35).bad.length>0);assert.ok(settlersByLaw(s,[none.i],'time')>settlersByLaw(s,[none.i],'birth'));});
test('finished fields cost nothing more',()=>{const a=play((s,g)=>{g.works.fill(.5);setRealmAlloc(s,{granary:0,works:.5});},3);assert.equal(a.paid,0);});
test('settlers of the last year are counted exactly, and most of what the bar promises arrives',()=>{const a=with_('settlers'),T=a.g.settled,L=a.s.sim.ledger;assert.equal(T.ring.length,12);assert.equal(T.came[a.i],T.ring.flat().filter(x=>x[0]===a.i).reduce((t,x)=>t+x[1],0));
 const said=Number(effectOf(a.s,'realm','settlers',SERVICES.find(x=>x.key==='settlers').max).good.find(x=>/settlers/.test(x)).replace(/[^0-9]/g,''));assert.ok(T.came[a.i]>said*.6&&T.came[a.i]<said*1.6,`${T.came[a.i]} of ${said}`);});
