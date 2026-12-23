import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,realm,playerRoot,joinRealms} from '../src/game.ts';
import * as RS from '../src/resettle.ts';import {repairNumbers} from '../src/repair.ts';import {ensureRel} from '../src/faith.ts';
const clean=s=>[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];
// a campaign whose realm has several towns, whatever the seed
const camp=(seed)=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});ensureRel(s);
 const home=s.sim.game.player.prov;for(let j=1;j<s.world.provinces.length&&realm(s.world,playerRoot(s.world,s.sim.game)).length<3;j++){const P=s.world.provinces;if(P[j].population<300||P[j].component!==P[home].component)continue;try{joinRealms(s,j,home,'test');}catch{}}
 assert.ok(realm(s.world,playerRoot(s.world,s.sim.game)).length>=3);return s;};
test('encouraged settlers are a real number of people, and the towns keep proper counts',()=>{const s=camp('enc'),w=s.world,g=s.sim.game,R=realm(w,playerRoot(w,g));for(const k of R)g.treasury[k]=1e6;
 const [a,b]=R,pa=w.provinces[a].population,pb=w.provinces[b].population,pl=RS.resettlePlan(s,a,b,.25);
 assert.ok(Number.isFinite(pl.willing)&&pl.willing>0&&pl.willing<=pl.asked,'the plan names a real number of willing settlers');assert.ok(Number.isFinite(pl.encourageCost));
 RS.resettle(s,a,b,.25,'encouraged');assert.equal(w.provinces[a].population,pa-pl.willing);assert.equal(w.provinces[b].population,pb+pl.willing);
 RS.resettle(s,R[2],b,.1,'forced');advanceGame(s,60);assert.ok(w.provinces.every(p=>Number.isFinite(p.population)));assert.deepEqual(clean(s),[]);});
test('a save poisoned with numbers that are not numbers is mended on opening and plays on',()=>{const s=camp('nan'),w=s.world,g=s.sim.game,R=realm(w,playerRoot(w,g));const [a,b]=R;
 // what the fault did: NaN people moved, NaN coin spent, NaN mixed into the peoples and faiths of the town
 w.provinces[a].population=NaN;w.provinces[b].population=NaN;s.sim.ledger.moveOut[a]=NaN;s.sim.ledger.moveIn[b]=NaN;g.treasury[R[0]]=NaN;w.provinces[b].shares[0]=w.provinces[b].shares[0].map(()=>NaN);g.rel.f[b][0]=NaN;g.food[b]=NaN;g.stab[b]=NaN;
 const saved=JSON.parse(JSON.stringify({p:w.provinces[a].population,c:g.treasury[R[0]]}));assert.equal(saved.p,null,'a save stores NaN as an empty value');g.treasury[R[1]]=null;
 const n=repairNumbers(s);assert.ok(n>=6,'the broken numbers were found');
 assert.ok(Number.isFinite(w.provinces[a].population)&&w.provinces[a].population>0&&w.provinces[b].population>0,'lost towns get a fair estimate');assert.ok(Number.isFinite(g.treasury[R[0]])&&Number.isFinite(g.treasury[R[1]]),'coin saved as an empty value is mended too');assert.equal(g.stab[b],50);
 assert.ok(Math.abs(w.provinces[b].shares[0].reduce((x,y)=>x+y,0)-1)<1e-9,'the peoples add up again');assert.deepEqual(clean(s),[]);
 advanceGame(s,90);assert.ok(w.provinces.every(p=>Number.isFinite(p.population)));assert.ok(g.treasury.every(Number.isFinite));assert.deepEqual(clean(s),[]);
 assert.equal(repairNumbers(s),0,'nothing left to mend; healthy numbers are never touched');});
