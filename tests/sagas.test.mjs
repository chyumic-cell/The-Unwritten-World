import test from 'node:test';import assert from 'node:assert/strict';
import {sagaList,checkSaga,pickVersion,turn,overLimit} from '../src/sagas.ts';import {SAGA_BOOKS} from '../src/sagabook.ts';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,advanceGame,validateGame} from '../src/game.ts';import {validateSim} from '../src/sim.ts';
test('every saga is well formed: ten chapters at most, endings for every dial, every slot filled in every variation',()=>{
 assert.ok(sagaList().length>=5);for(const sg of sagaList())assert.deepEqual(checkSaga(sg),[],sg.id);});
test('every way through a saga reaches an ending: 20,000 random walks per saga, none runs past its last chapter',()=>{
 for(const sg of sagaList()){const ends=new Set();for(let k=0;k<20000;k++){const d={...sg.dials},m={};let end='';let x=k*2654435761>>>0;const rnd=()=>((x=(x*1103515245+12345)>>>0)/4294967296);
  for(let c=0;c<sg.ch.length&&!end;c++){const v=pickVersion(sg.ch[c],d,m),o=v.o[Math.floor(rnd()*v.o.length)];turn(o[4],d,m);end=o[5]||overLimit(sg,d)||(c===sg.ch.length-1?'done':'');}
  assert.ok(end&&sg.ends[end],sg.id+' path ends at '+end);ends.add(end);}
  assert.ok(ends.size>=3,sg.id+' only reaches '+[...ends]);}});
test('sagas are lived by the computer courts: over 40 years chapters are answered and sagas finish, with no errors',()=>{
 const s={world:generate({seed:'saga-t',count:100,pattern:'Mixed continents'})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);
 for(let m=0;m<480;m++)advanceGame(s,30);const g=s.sim.game,ch=g.decisions.filter(d=>d.saga);
 assert.ok(ch.length>=20,'chapters '+ch.length);assert.ok((g.sagaDone||[]).length>=3,'finished '+(g.sagaDone||[]).length);
 assert.ok(ch.every(d=>d.status==='done'||d.status==='open'));assert.ok(!ch.some(d=>/\{[a-zA-Z]+\}/.test(d.text+d.options.map(o=>o.label+o.detail).join(''))),'unfilled slot');
 assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);});
