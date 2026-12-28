import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,startCampaign,playerRoot,sovereign,realm,realmName,seatClaim,seatNews,nameRealms} from '../src/game.ts';
import {command} from '../src/politics.ts';import {declareWar,neighboursOfRealm,ensureWar} from '../src/war.ts';import {rekeyRealm} from '../src/ids.ts';
const make=seed=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});nameRealms(s);return s;};
const give=(s,i,to)=>{s.world=command(s.world,{tidy:true,type:'transfer',id:s.world.provinces[i].id,target:to});};
// a neighbour with two towns, whose name town then passes to you without any siege
const setup=seed=>{const s=make(seed),g=s.sim.game,me=playerRoot(s.world,g),[b,c]=neighboursOfRealm(s.world,me);give(s,realm(s.world,c)[0],b);const seat=g.realmSeats[b];assert.equal(seatClaim(s,me,b),false);give(s,seat,me);return {s,g,me:playerRoot(s.world,g),b,seat};};
test('holding the town a country is named after is a claim on all of it, however it was gained, for as long as it is held',()=>{const {s,g,me,b,seat}=setup('name1');
 assert.equal(seatClaim(s,me,b),true);nameRealms(s);nameRealms(s);assert.equal(g.notices.filter(x=>/is named after/.test(x.text)).length,1,'said once');
 s.sim.day+=365*60;assert.equal(seatClaim(s,me,b),true,'it does not run out');
 const other=realm(s.world,b)[0];give(s,seat,b);assert.equal(sovereign(s.world,other),b);assert.equal(seatClaim(s,me,b),false,'it ends with the town');});
test('the claim is a reason for war that costs less standing, and needs the town',()=>{const a=setup('name2');a.g.player.infamy=0;declareWar(a.s,a.me,a.b,'seat');assert.equal(ensureWar(a.g).wars.at(-1).why,'seat');const low=a.g.player.infamy;
 const z=setup('name2');z.g.player.infamy=0;declareWar(z.s,z.me,z.b,'ambition');assert.ok(low<z.g.player.infamy);
 const n=make('name2'),me=playerRoot(n.world,n.sim.game);assert.throws(()=>declareWar(n,me,neighboursOfRealm(n.world,me)[0],'seat'),/named after/);});
test('who holds a name town follows a country that changes its id',()=>{const g={seatHeld:{x:'a',a:'y'}};rekeyRealm(g,'a','n');assert.deepEqual(g.seatHeld,{x:'n',n:'y'});});
import {warDay} from '../src/war.ts';
test('a war for the whole country may take every town; other wars stop at five',()=>{for(const [why,taken] of [['seat',true],['ambition',false]]){const {s,g,me,b}=setup('name3');const wr=declareWar(s,me,b,why)||ensureWar(g).wars.at(-1);wr.annexed=5;const t=realm(s.world,b)[0];ensureWar(g).occ[t]=me;s.sim.day++;warDay(s);assert.equal(sovereign(s.world,t)===playerRoot(s.world,g),taken,why);}});
