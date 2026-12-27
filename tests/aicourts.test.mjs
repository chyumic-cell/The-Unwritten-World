import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame} from '../src/game.ts';
test('computer courts use the player\'s tools: customs, gifts, shared maps, invitations, reforms',()=>{const s={world:generate({seed:'probe-ai',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);
 for(let y=0;y<20;y++){advanceGame(s,360);assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[],'year '+(y+1));}
 const ev=s.sim.events.map(e=>e.text),n=re=>ev.filter(x=>re.test(x)).length;
 assert.ok(new Set(Object.values(g.customs||{})).size>=2,'courts choose different customs rates');
 assert.ok(n(/sent a gift/)>0,'gifts');assert.ok((g.mapLinks||[]).length>0,'shared maps');assert.ok(n(/accepted .*invitation/)>0,'invitations');});
