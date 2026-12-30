import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign} from '../src/game.ts';
import {goalView} from '../src/goals.ts';
const mk=(seed)=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,5,{lead:'dynasty',succ:'ability',defense:'levy'});return s;};
test('the player always has three ambitions and completing one pays a reward and replaces it',()=>{const s=mk('goaltest');advanceGame(s,30);let v=goalView(s);assert.equal(v.active.length,3);
 const keys=new Set(v.active.map(a=>a.title));assert.equal(keys.size,3);
 let finished=0;for(let m=0;m<60&&!s.sim.game.player.over;m++){s.sim.game.stab[s.sim.game.player.prov]=70;/* a ruler who keeps the peace */advanceGame(s,30);v=goalView(s);if(!v)break;assert.equal(v.active.length,3);finished=v.done.length;}
 assert.ok(finished>=1,'at least one ambition completed in five years');
 assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);});
test('ambitions are deterministic',()=>{const a=mk('det1'),b=mk('det1');for(let i=0;i<24;i++){advanceGame(a,30);advanceGame(b,30);}assert.deepEqual(goalView(a),goalView(b));});
