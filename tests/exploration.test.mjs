import test from 'node:test';
import assert from 'node:assert/strict';
import {generate,overlap} from '../src/world.ts';
import {initSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,resolve} from '../src/game.ts';
import {assign,appoint,candidates,councilMonth} from '../src/council.ts';
import {mapQuotes,surveyMonth,chartMarkets,sailorOffer} from '../src/charts.ts';
import {playerSight,recordKnowledge} from '../src/sight.ts';
import {encode,decode} from '../src/persistence.ts';
import {landOf} from '../src/sea.ts';
import {emptyDeal,judgeDeal} from '../src/dealscreen.ts';
const world=generate({seed:'expedition',count:100,pattern:'Mixed continents'});
const s={world,sim:initSim(world,15),view:{},camera:{},selected:'p0'};
const g=s.sim.game=initGame(world,s.sim);
startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
const rt=playerRoot(world,g),K=g.knowledge;
g.treasury.fill(10000);

test('initial identities stay in their origin region, including distributed residents',()=>{
 assert.ok(new Set(world.provinces.map(p=>p.origin)).size>1);
 for(const p of world.provinces)for(const q of world.provinces)if(p.origin!==q.origin)
 for(const d of [0,1,2])assert.equal(overlap(p.shares[d],q.populationShares[d]),0);
});
test('AI courts pay one another, preserving total coin',()=>{
 const total=()=>g.treasury.reduce((a,b)=>a+b,0),start=total();
 s.sim.day=360;chartMarkets(s);assert.ok(g.chartSales>0);assert.equal(total(),start);
});
test('an active ministry expedition saves progress and charts every coast unaided',()=>{
 appoint(s,'envoy',candidates(s,'envoy')[0].q.id);
 assign(s,'envoy','explore');
 for(let i=0;i<6;i++){s.sim.day+=30;councilMonth(s);}
 const t=decode(encode(s)),job=t.sim.game.officers.envoy.works.find(x=>x.job==='explore');
 assert.ok(job.spent>0);
 const first=Object.keys(t.sim.game.knowledge[rt]).length;
 let months=0;
 while(months++<4000&&surveyMonth(t,rt,job))t.sim.day+=30;
 console.log('solo survey',first,'initial places,',months,'months,',job.spent,'coin');
 assert.equal(playerSight(t).lv.filter(Boolean).length,world.provinces.length);
 assert.ok(months<4000);
});
test('sailor sells a dated landing only on an unknown landmass',()=>{
 const seen=new Set(Object.keys(K[rt]).map(i=>landOf(world)[i]));
 sailorOffer(s,rt);
 const d=g.decisions.find(x=>x.kind==='sailor');assert.ok(d);assert.ok(!seen.has(landOf(world)[d.target]));
 const before=g.treasury[0];resolve(s,d.id,'buy');assert.equal(g.treasury[0],before-d.coin);
 assert.ok(playerSight(s).stale[d.target]);assert.throws(()=>resolve(s,d.id,'buy'));
});
test('scarcity and survey cost increase a quote, duplicate knowledge pays nothing',()=>{
 const b=Object.keys(K).find(r=>r!==rt),q=()=>mapQuotes(s,rt,b).out.coin;
 const i=world.provinces.findIndex(p=>!K[b][p.index]&&!K[rt][p.index]);assert.ok(i>=0);
 const sample=Object.values(K).find(A=>A[i])[i];
 for(const A of Object.values(K))delete A[i];
 const base=q();K[rt][i]={...sample};const plain=q();assert.ok(plain>base);
 K[rt][i].cost=30;const rare=q();assert.ok(rare>plain);
 for(const [r,A] of Object.entries(K))if(r!==b)A[i]=K[rt][i];
 assert.ok(q()<rare);
 const d=emptyDeal();d.mine.maps=true;assert.equal(judgeDeal(s,b,d).get,q());
 K[b][i]=K[rt][i];assert.equal(q(),base);
 recordKnowledge(s,[rt]);
});
test('each mainland has a centre, and all 20 centres are distinct occupied settlements',()=>{
 const centres=world.originCentres.map(i=>world.provinces[i]);
 assert.equal(new Set(centres).size,20);
 assert.ok(centres.every(p=>p.population>0&&world.zones[p.cell]===p.index));
 for(const p of world.provinces)if(p.mainland)assert.ok(centres.some(q=>q.component===p.component));
 for(const pool of world.originPools)assert.deepEqual([...pool].sort(),centres.map(p=>p.origin).sort());
});
test('contact areas include near-even villages and alternating strong language majorities',()=>{
 const P=world.provinces,top=p=>p.shares[1].indexOf(Math.max(...p.shares[1]));
 const near=i=>world.edges.filter(e=>e.a===i||e.b===i).map(e=>P[e.a===i?e.b:e.a]);
 assert.ok(P.some(p=>p.valley&&Math.max(...p.populationShares[1])<.57));
 const strong=p=>p.valley&&Math.max(...p.shares[1])>.9;
 assert.ok(P.some(p=>strong(p)&&near(p.index).some(q=>strong(q)&&top(p)!==top(q)&&
  near(p.index).some(a=>a!==q&&top(a)===top(q))&&near(q.index).some(b=>b!==p&&top(b)===top(p)))));
 for(const p of P.filter(p=>p.valley))assert.ok(!world.originCentres.includes(p.index));
});
