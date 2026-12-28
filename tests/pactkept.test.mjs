import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,startCampaign,playerRoot,advanceGame,sovereign,joinRealms} from '../src/game.ts';
import {declareWar,atWar,neighboursOfRealm} from '../src/war.ts';import {guardsOf,warPower} from '../src/rivals.ts';import {rekeyRealm} from '../src/ids.ts';
function setup(){const s={world:generate({seed:'pact-kept',count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});advanceGame(s,30);
 const pr=playerRoot(s.world,g),all=[...new Set(s.world.provinces.map((_,i)=>sovereign(s.world,i)))].filter(r=>r!==pr),near=neighboursOfRealm(s.world,pr),ally=all.sort((a,b)=>warPower(s,b)-warPower(s,a))[0],small=near.find(r=>r!==ally),att=all.filter(r=>r!==ally&&r!==small).sort((a,b)=>warPower(s,a)-warPower(s,b))[0];
 (g.guards??=[]).push({a:ally,b:pr,until:s.sim.day+3600,cover:pr});return {s,g,pr,ally,att,small};}
test('an ally still comes after your country has grown and has a new id, and you are told',()=>{const {s,g,pr,ally,att,small}=setup();
 joinRealms(s,s.world.provinces.findIndex((_,i)=>sovereign(s.world,i)===small),g.player.prov,'test');const now=playerRoot(s.world,g);assert.notEqual(now,pr,'the id changed');
 assert.deepEqual(guardsOf(g,now,s.sim.day),[ally]);assert.equal(g.guards[0].cover,now);declareWar(s,att,now,'border');assert.ok(atWar(g,ally,att),'the ally is in the war');
 assert.ok(g.notices.some(n=>/kept its defence pact with you/.test(n.text)));});
test('a pact in an older save, naming an id that is gone, is honoured too',()=>{const {s,g,pr,ally,att}=setup();g.guards[0].cover='u999';declareWar(s,att,pr,'border');assert.ok(atWar(g,ally,att));});
test('an ally that does not come says so, and no longer claims a pact',()=>{const {s,g,pr,ally,att,small}=setup();declareWar(s,ally,small,'border');declareWar(s,att,pr,'border');assert.ok(!atWar(g,ally,att));
 assert.ok(g.notices.some(n=>/broke its defence pact and will not help you: it is busy with another war/.test(n.text)));assert.ok(!g.guards.some(x=>[x.a,x.b].includes(ally)&&[x.a,x.b].includes(pr)));});
test('a one-sided oath does not bind the other side',()=>{const {s,g,pr,ally}=setup();assert.deepEqual(guardsOf(g,ally,s.sim.day),[]);assert.deepEqual(guardsOf(g,pr,s.sim.day),[ally]);});
test('a country that grows keeps its customs, laws, passage and good name',()=>{const g={customs:{a:.2},citLaw:{a:'time'},citLawAt:{a:5},control:{a:8},controlAt:{a:9},oaths:{a:{kept:2,broke:0}},rel:{law:{a:{off:3}},pers:{a:{id:1}}},passage:{a:{b:90},b:{a:80}},seatClaims:{a:{over:'c'},c:{over:'a'}}};rekeyRealm(g,'a','n');
 assert.equal(g.customs.n,.2);assert.equal(g.citLaw.n,'time');assert.equal(g.citLawAt.n,5);assert.equal(g.control.n,8);assert.equal(g.controlAt.n,9);assert.equal(g.oaths.n.kept,2);assert.equal(g.rel.law.n.off,3);assert.equal(g.rel.pers.n.id,1);assert.equal(g.passage.n.b,90);assert.equal(g.passage.b.n,80);assert.equal(g.seatClaims.c.over,'n');assert.ok(!JSON.stringify(g).includes('"a"'));});
test('a sworn ally calls up soldiers the same day and marches, instead of waiting at home',()=>{const {s,g,pr}=setup();g.guards=[];/* an ally next door, and an attacker both can reach */
 const near=neighboursOfRealm(s.world,pr),pair=near.flatMap(a=>near.filter(b=>b!==a&&neighboursOfRealm(s.world,a).includes(b)).map(b=>[a,b])).sort((x,y)=>warPower(s,y[0])/warPower(s,y[1])-warPower(s,x[0])/warPower(s,x[1]))[0],[ally,att]=pair;
 g.guards.push({a:ally,b:pr,until:s.sim.day+3600,cover:pr});declareWar(s,att,pr,'border');assert.ok(g.war.armies.some(a=>a.owner===ally),'soldiers called up at once');
 let moved=false;for(let d=0;d<120&&!moved;d+=5){advanceGame(s,5);moved=g.war.armies.some(a=>a.owner===ally&&(a.path.length||a.at!==a.home))||g.war.battles.some(b=>b.winner===ally||b.loser===ally);}assert.ok(moved,'the ally marched');});
