import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {advanceGame,initGame,validateGame} from '../src/game.ts';
import {ensureRoads,roadList,levelOf,ROAD_AT,ROAD_NAMES,TOP,validateRoads,traffic} from '../src/roads.ts';
import {legDays} from '../src/war.ts';
const start=()=>{const s={world:generate({seed:'roads',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);return s;};
const count=s=>{const n=ROAD_NAMES.map(()=>0);for(const r of roadList(s))n[r.level]++;return n;};
test('a new world starts with tracks and dirt roads, nothing paved',()=>{const s=start();ensureRoads(s);const n=count(s),all=n.reduce((a,b)=>a+b,0);
 assert.ok(n[1]+n[2]>all*.6,'mostly tracks and dirt roads '+n);assert.equal(n[4]+n[5]+n[6]+n[7],0,'nothing paved at the start '+n);});
test('roads are built for need: they grow, follow traffic, keep their best as ruins, and stay valid',()=>{const s=start();ensureRoads(s);const paved=()=>roadList(s).filter(r=>r.level>=4).length,p0=paved();
 advanceGame(s,360*60);assert.ok(paved()>p0,'more paved roads after 60 years');assert.deepEqual(validateRoads(s.world,s.sim.game),[]);assert.deepEqual(validateGame(s.world,s.sim),[]);
 for(const r of roadList(s))assert.ok(r.peak>=r.level,'a road remembers the best it was');
 // the kind a way settles at is set by its traffic, not by its age
 const e=s.world.edges,t=e.map(x=>traffic(s,x.a,x.b)),lo=e[t.indexOf(Math.min(...t.filter(v=>v>0)))],R=s.sim.game.roads,k=Math.min(lo.a,lo.b)+'-'+Math.max(lo.a,lo.b);
 assert.ok(levelOf(R.wear[k]||0)<=3,'the quietest way is never paved, however old');});
test('levels follow the wear and a good road makes a march quicker',()=>{assert.equal(levelOf(0),0);assert.equal(levelOf(ROAD_AT[2]),2);assert.equal(levelOf(1e9),TOP);assert.equal(ROAD_NAMES[TOP],'big highway');
 const s=start(),R=ensureRoads(s),e=s.world.edges[0],k=Math.min(e.a,e.b)+'-'+Math.max(e.a,e.b);R.wear[k]=0;R.peak[k]=0;const slow=legDays(s.world,e.a,e.b);R.wear[k]=1e6;assert.ok(legDays(s.world,e.a,e.b)<=slow);});
