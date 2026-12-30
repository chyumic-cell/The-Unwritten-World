import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,capitalOf,realm,joinRealms,advanceGame,validateGame} from '../src/game.ts';
import {neighboursOfRealm} from '../src/war.ts';import {divide,governors} from '../src/offices.ts';
import {tree,actor,investigate,dismiss,officialOf} from '../src/governance.ts';
function big(){const s={world:generate({seed:'officials',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const rt=()=>playerRoot(s.world,g);let k=0;while(realm(s.world,rt()).length<16&&k++<60)joinRealms(s,capitalOf(s.world,g,neighboursOfRealm(s.world,rt())[0]),g.player.prov,'t');for(let i=0;i<100;i++)g.treasury[i]=50000;divide(s,rt(),1);return {s,g,rt};}
test('the realm is a tree down to every district, and each governor is a person with loyalty, popularity, ambition and two kinds of corruption',()=>{
 const {s,g,rt}=big(),T=tree(s,rt());const all=[];const walk=n=>{all.push(n);n.kids.forEach(walk);};walk(T);
 assert.equal(all.filter(n=>n.prov!==undefined).length,realm(s.world,rt()).length,'every district is a leaf');
 const govs=all.filter(n=>n.actor);assert.ok(govs.length>=1,'there are governors');const a=govs[0].actor;
 for(const k of ['competence','loyal','popular','ambition','corrupt','seen'])assert.ok(Number.isFinite(a[k]),k);assert.equal(a.checked,false);
 const msg=investigate(s,rt(),govs[0].seat);assert.match(msg,/corruption is \d+ of 10/);const b=actor(s,govs[0].seat,govs[0].provs);assert.equal(b.seen,b.corrupt,'once inspected the court knows the truth');
 assert.throws(()=>investigate(s,rt(),govs[0].seat),/already/);});
test('dismissing a governor has consequences that depend on the case, and loyalty drifts month by month',()=>{
 const {s,g,rt}=big(),v=governors(s.world,g,rt()).find(x=>!x.crown);assert.ok(v);const a=actor(s,v.seat,v.provs);
 const text=dismiss(s,rt(),v.id,true);assert.match(text,/dismissed/);const b=actor(s,v.seat,v.provs);assert.notEqual(b.q.id,a.q.id,'a new governor holds the seat');
 assert.throws(()=>dismiss(s,rt(),governors(s.world,g,rt()).find(x=>!x.crown).id),/recently/);
 const o=officialOf(s,b.q),l0=o.loyal;advanceGame(s,30*6);assert.notEqual(Math.round(o.loyal*100),Math.round(l0*100),'loyalty moves');
 assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);});

import {heading} from '../src/calm.ts';import {addEvent} from '../src/sim.ts';
test('the death of the ruler\'s heir or close family pauses the game and says what it means',()=>{
 const s={world:generate({seed:'mourning',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 advanceGame(s,30);const l=s.sim.people[s.sim.leaders[s.world.provinces[g.player.prov].id].id-1];const fam=[l.sp,...l.ch].filter(x=>x>=0).map(id=>s.sim.people[id-1]).find(q=>q&&q.d===null);if(!fam)return;
 fam.d=s.sim.day;addEvent(s.sim,s.sim.day,'death',fam.p,[fam.id],`${fam.n} ${fam.f} died.`);
 const before=g.notices.length;advanceGame(s,1);const n=g.notices.slice(before).find(x=>x.kind==='death');assert.ok(n,'a notice');assert.equal(n.urgent,true,'it pauses the game');assert.match(n.text,/was your /);});
test('dismissing a well liked governor angers their provinces, spares the rest, and leaves every loyalty a real number',()=>{const {s,g,rt}=big(),v=governors(s.world,g,rt()).find(x=>!x.crown);assert.ok(v);
 for(const i of v.provs){g.stab[i]=95;if(g.calmDue)delete g.calmDue[i];}const a=actor(s,v.seat,v.provs);a.q.sk[6]=9;assert.ok(actor(s,v.seat,v.provs).popular>=60);const far=realm(s.world,rt()).find(i=>!v.provs.includes(i)),was=far===undefined?0:heading(g,far),said=dismiss(s,rt(),v.id,true);
 assert.match(said,/well liked/);for(const i of v.provs)assert.ok(heading(g,i)<95,'their land is angry');if(far!==undefined)assert.equal(heading(g,far),was);for(const x of Object.values(g.officials))assert.ok(Number.isFinite(x.loyal),'loyalty is a number');
 const nq=actor(s,v.seat,v.provs);assert.ok(Number.isFinite(nq.loyal)&&nq.q.id!==a.q.id);});
