import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,capitalOf,realm,joinRealms,setRealmTax,setRealmAlloc,setLocalPolicy,followRealm,ownRules,advanceGame} from '../src/game.ts';
import {neighboursOfRealm} from '../src/war.ts';
test('a single place can be given its own tax and spending, which realm-wide changes then leave alone',()=>{
 const s={world:generate({seed:'local',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const rt=()=>playerRoot(s.world,g);let k=0;while(realm(s.world,rt()).length<4&&k++<20)joinRealms(s,capitalOf(s.world,g,neighboursOfRealm(s.world,rt())[0]),g.player.prov,'t');
 const cap=g.player.prov,i=realm(s.world,rt()).find(x=>x!==cap),j=realm(s.world,rt()).find(x=>x!==cap&&x!==i);
 setLocalPolicy(s,i,{tax:.05,alloc:{granary:.5,works:.1}});assert.ok(ownRules(g,i));
 setRealmTax(s,.3);setRealmAlloc(s,{granary:.1,works:.4});
 assert.equal(g.tax[i],.05);assert.equal(g.alloc[i].granary,.5);assert.equal(g.tax[j],.3);assert.equal(g.alloc[j].works,.4);assert.equal(g.tax[cap],.3);
 assert.throws(()=>setLocalPolicy(s,cap,{tax:.1}),/capital/);
 advanceGame(s,60);assert.equal(g.tax[i],.05,'the month does not undo it');
 followRealm(s,i);assert.ok(!ownRules(g,i));assert.equal(g.tax[i],.3);});
