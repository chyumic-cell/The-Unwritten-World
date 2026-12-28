import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,startCampaign,playerRoot,realm} from '../src/game.ts';import {command} from '../src/politics.ts';
import {citShare,citLaw,setCitLaw,setTownLaw,townLaw,ownLaw,citizensYear,subjectHope,lawDraw,setShare} from '../src/citizens.ts';import {neighboursOfRealm} from '../src/war.ts';import {rekeyRealm} from '../src/ids.ts';
import {ensureBudgets,setBudget,budgetOf} from '../src/budgets.ts';
function setup(){const s={world:generate({seed:'cit-town',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const o=neighboursOfRealm(s.world,playerRoot(s.world,g))[0],j=realm(s.world,o)[0];s.world=command(s.world,{tidy:true,type:'transfer',id:s.world.provinces[j].id,target:playerRoot(s.world,g)});return {s,g,w:s.world,rt:playerRoot(s.world,g),j};}
test('one town can have its own way to citizenship',()=>{const {s,g,w,rt,j}=setup();setShare(w,g,0,.5);setShare(w,g,j,.5);setTownLaw(s,rt,j,'time');assert.equal(citLaw(g,rt),'grant');assert.equal(townLaw(w,g,j),'time');assert.equal(townLaw(w,g,0),'grant');
 citizensYear(s,rt,s.sim.day);assert.ok(citShare(w,g,j)>.5);assert.equal(citShare(w,g,0),.5);assert.ok(subjectHope(w,g,j)<subjectHope(w,g,0));assert.ok(lawDraw(w,g,j)>lawDraw(w,g,0));
 setTownLaw(s,rt,j,'grant');setCitLaw(s,rt,'time');const v=citShare(w,g,j);citizensYear(s,rt,s.sim.day);assert.equal(citShare(w,g,j),v,'a town can be stricter than the country');assert.ok(citShare(w,g,0)>.5);
 setTownLaw(s,rt,j,'');assert.equal(townLaw(w,g,j),'time');});
test('a rule of its own works in a conquered town too, and lapses when the town changes hands',()=>{const {s,g,w,rt,j}=setup();g.subject={[j]:{of:rt,since:s.sim.day}};citizensYear(s,rt,s.sim.day);assert.equal(citShare(w,g,j),0);
 setTownLaw(s,rt,j,'birth');citizensYear(s,rt,s.sim.day);assert.ok(citShare(w,g,j)>0);rekeyRealm(g,rt,'zz');assert.equal(g.citTown[j].of,'zz');assert.equal(ownLaw(w,g,j),null);});
test('settler incentives can be set for one town alone without being a dictator',()=>{const {s,j}=setup();ensureBudgets(s);setBudget(s,j,'settlers',.75);assert.ok(budgetOf(s,j).settlers>.4);assert.ok(budgetOf(s,0).settlers<.1);});
