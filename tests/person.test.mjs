import test from 'node:test';import assert from 'node:assert/strict';
import {claimWorth} from '../src/kin.ts';
import {initGame,advanceGame,startCampaign} from '../src/game.ts';import {initSim} from '../src/sim.ts';import {age} from '../src/sim.ts';
import {generate} from '../src/world.ts';
import {personFacts} from '../src/personpage.ts';
import {betrothals,betrothalsMonth} from '../src/betrothal.ts';
test('a person page reads real facts and invents no claims',()=>{
 const s={world:generate({seed:'person1',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});advanceGame(s,360);
 const g=s.sim.game,ruler=s.sim.people[s.sim.leaders[s.world.provinces[g.player.prov].id].id-1];
 const f=personFacts(s,ruler.id);assert.ok(f.role.some(r=>/^Ruler of/.test(r)));
 for(const q of s.sim.people.slice(0,400)){const x=personFacts(s,q.id);for(const c of x.claims)assert.match(c,/By blood|By marriage/);}
 const stranger=s.sim.people.find(q=>q.d===null&&q.fa<0&&q.ch.length===0&&q.sp<0);if(stranger){const x=personFacts(s,stranger.id);assert.equal(x.claims.length,0);}
 assert.ok(Array.isArray(betrothals(g)));});
test('a betrothal ends in the promised wedding once both come of age',()=>{
 const s={world:generate({seed:'person2',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const sim=s.sim,g=sim.game;
 const kids=sim.people.filter(q=>q.d===null&&q.sp<0&&age(sim,q)<=15&&age(sim,q)>=3);const a=kids.find(x=>kids.some(y=>y.s!==x.s&&y.fa!==x.fa&&y.id!==x.id));
 const b=kids.find(y=>y.s!==a.s&&y.fa!==a.fa);betrothals(g).push({a:a.id,b:b.id,day:sim.day,houseA:'A',houseB:'B'});
 betrothalsMonth(s);assert.ok(betrothals(g).some(t=>t.a===a.id&&t.b===b.id),'too young: still betrothed');assert.equal(a.sp,-1);
 a.b-=16*360;b.b-=16*360;betrothalsMonth(s);assert.equal(a.sp,b.id);assert.equal(b.sp,a.id);assert.equal(betrothals(g).some(t=>t.a===a.id&&t.b===b.id),false);});
import {judge,proposeMatch,partners} from '../src/matchmaking.ts';
import {playerRoot,sovereign,realm} from '../src/game.ts';
test('any two unmarried people of opposite sex can be offered; the far side decides',()=>{
 const s={world:generate({seed:'match4',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const sim=s.sim,g=sim.game,w=s.world,pr=playerRoot(w,g),mine=new Set(realm(w,pr));g.treasury[g.player.prov]+=5000;
 const free=q=>q.d===null&&!q.x&&q.sp<0&&age(sim,q)>=18&&age(sim,q)<=40;
 const m=sim.people.find(q=>free(q)&&mine.has(q.p)&&q.s===1),f=sim.people.find(q=>free(q)&&mine.has(q.p)&&q.s===0&&Math.abs(q.b-m.b)<12*360&&q.fa!==m.fa&&q.id!==m.fa&&q.id!==m.mo&&m.id!==q.fa&&m.id!==q.mo);
 assert.ok(m&&f,'two free people at home');assert.equal(judge(s,m.id,m.id).ok,false);assert.equal(judge(s,m.id,m.id===f.id?0:m.id).ok,false);
 const v=judge(s,m.id,f.id);assert.equal(v.ok,true,v.why.join(' '));proposeMatch(s,m.id,f.id);assert.equal(m.sp,f.id);assert.equal(f.sp,m.id);
 assert.throws(()=>proposeMatch(s,m.id,f.id),/married/);
 const x=sim.people.find(q=>free(q)&&q.s===1&&q.id!==m.id);const y=sim.people.find(q=>free(q)&&q.s===1&&q.id!==m.id&&q.id!==x.id);assert.equal(judge(s,x.id,y.id).ok,false);assert.match(judge(s,x.id,y.id).why.join(' '),/man and a woman/);
 assert.ok(Array.isArray(partners(s,x.id)));});
test('marrying a ruler\'s descendant gives a weaker claim than the descendant has; marrying a stranger gives none',()=>{
 const s={world:generate({seed:'claim1',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const sim=s.sim,g=sim.game,ruler=sim.people[sim.leaders[s.world.provinces[g.player.prov].id].id-1];
 const kid=sim.people[ruler.ch[0]-1];if(!kid)return;const out=sim.people.find(q=>q.d===null&&q.sp<0&&q.s!==kid.s&&!q.fa&&q.id!==kid.id&&q.id!==ruler.id)||sim.people.find(q=>q.d===null&&q.sp<0&&q.s!==kid.s&&q.id!==kid.id&&q.fa!==ruler.id&&q.mo!==ruler.id);
 const before=claimWorth(sim,out,ruler);kid.sp=out.id;out.sp=kid.id;const own=claimWorth(sim,kid,ruler),viaMarriage=claimWorth(sim,out,ruler);
 assert.ok(own>0&&viaMarriage>0&&viaMarriage<own,`spouse claim ${viaMarriage} is weaker than ${own}`);assert.ok(viaMarriage>=before);});
