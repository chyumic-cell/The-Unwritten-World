import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,startCampaign,playerRoot,sovereign} from '../src/game.ts';
import {ensureRel,startMission,foundReligion} from '../src/faith.ts';import {missionTowns} from '../src/faithui.ts';
test('missionaries can be sent to your own towns and to other countries, and the list offers both',()=>{const s={world:generate({seed:'preach',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});ensureRel(s);g.treasury.fill(5000);
 const me=playerRoot(s.world,g),L=missionTowns(s);assert.ok(L[0].own&&L[0].towns.includes(0));assert.ok(L.length>1,'other countries are offered');for(const c of L)for(const i of c.towns)assert.equal(sovereign(s.world,i)===me,c.own);
 const f=foundReligion(s,0,'a preacher'),abroad=L[1].towns[0];startMission(s,me,f.id,0);startMission(s,me,f.id,abroad);assert.deepEqual(g.rel.m.filter(m=>m.by===me).map(m=>m.at),[0,abroad]);});
