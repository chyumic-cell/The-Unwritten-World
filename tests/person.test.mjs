import test from 'node:test';import assert from 'node:assert/strict';
import {initGame,advanceGame,startCampaign} from '../src/game.ts';import {initSim} from '../src/sim.ts';import {age} from '../src/sim.ts';
import {generate} from '../src/world.ts';
import {personFacts} from '../src/personpage.ts';
import {betrothals} from '../src/betrothal.ts';
test('a person page reads real facts and invents no claims',()=>{
 const s={world:generate({seed:'person1',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});advanceGame(s,360);
 const g=s.sim.game,ruler=s.sim.people[s.sim.leaders[s.world.provinces[g.player.prov].id].id-1];
 const f=personFacts(s,ruler.id);assert.ok(f.role.some(r=>/^Ruler of/.test(r)));
 for(const q of s.sim.people.slice(0,400)){const x=personFacts(s,q.id);for(const c of x.claims)assert.match(c,/By blood|By marriage/);}
 const stranger=s.sim.people.find(q=>q.d===null&&q.fa<0&&q.ch.length===0&&q.sp<0);if(stranger){const x=personFacts(s,stranger.id);assert.equal(x.claims.length,0);}
 assert.ok(Array.isArray(betrothals(g)));});
test('a betrothal ends in the promised wedding once both come of age',()=>{
 const s={world:generate({seed:'person2',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);const sim=s.sim,g=sim.game;
 const kids=sim.people.filter(q=>q.d===null&&q.sp<0&&age(sim,q)<=15&&age(sim,q)>=3);const a=kids.find(x=>kids.some(y=>y.s!==x.s&&y.fa!==x.fa&&y.id!==x.id));
 const b=kids.find(y=>y.s!==a.s&&y.fa!==a.fa);betrothals(g).push({a:a.id,b:b.id,day:sim.day,houseA:'A',houseB:'B'});
 advanceGame(s,360*16);if(a.d===null&&b.d===null){assert.equal(a.sp,b.id);}const mine=betrothals(g).some(t=>t.a===a.id&&t.b===b.id);assert.equal(mine,false);});
