import test from 'node:test';import assert from 'node:assert/strict';import {readFile} from 'node:fs/promises';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,startCampaign,playerRoot,realm,advanceGame} from '../src/game.ts';
import {targets,bestTarget,nearestTown,startAt,fillSeats,spendFor,restWhy} from '../src/coach.ts';import {officers,SEATS} from '../src/council.ts';import {SKEYS,ensureBudgets} from '../src/budgets.ts';
import {neighboursOfRealm,declareWar,raiseArmy,maxRaise,willingOf,ensureWar} from '../src/war.ts';import {nextSteps} from '../src/guide.ts';
const fresh=()=>{const s={world:generate({seed:'coach',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);return s;};
const easiest=s=>s.world.provinces.reduce((b,p)=>startAt(s,p.index).easy>startAt(s,b).easy?p.index:b,0);
const begin=()=>{const s=fresh(),i=easiest(s);startCampaign(s,i,{lead:'dynasty',succ:'eldest',defense:'militia'});officers(s.sim.game);return s;};

test('an easy start has weaker neighbours, and the guide names one of them',()=>{const s=begin(),T=targets(s),t=bestTarget(s);assert.ok(t);assert.equal(t.root,T[0].root);assert.ok(T.every((x,i)=>!i||T[i-1].ratio>=x.ratio||T[i-1].note===''&&x.note));
 assert.deepEqual(T.map(x=>x.root).sort(),neighboursOfRealm(s.world,playerRoot(s.world,s.sim.game)).sort());assert.ok(nextSteps(s,1).slice(0,2).some(x=>x.text.includes(t.name)),'within the two lines a phone shows');assert.equal(nextSteps(s,0)[0].go,'run','a paused game says so first');});

test('at war the guide says: call up soldiers, then where to send them, then to wait; never to start another war',()=>{const s=begin(),g=s.sim.game,me=playerRoot(s.world,g),t=bestTarget(s);declareWar(s,me,t.root,'border');
 const go=()=>nextSteps(s,1).map(x=>x.go);assert.equal(go()[0],'tab:war:Call up soldiers');const a=raiseArmy(s,g.player.prov,maxRaise(s.world,g,s.sim,g.player.prov)),i=nearestTown(s,a,t.root);assert.ok(realm(s.world,t.root).includes(i));
 for(const x of ensureWar(g).armies)if(x.owner===t.root)x.str=1;assert.equal(go()[0],`attack:${a.id}:${i}`);assert.ok(!nextSteps(s,1).some(x=>/Who should/.test(x.go)));a.at=i;assert.equal(nextSteps(s,1).find(x=>/besieging/.test(x.text))?.go,'army:'+a.id);});

test('the guide does not push a tired or feared realm into another war',()=>{const s=begin(),g=s.sim.game;assert.equal(restWhy(s),'');g.player.infamy=50;assert.match(restWhy(s),/afraid/);assert.ok(!nextSteps(s,1).some(x=>/weaker than you/.test(x.text)));});

test('one press fills every ministry, and the treasurer never spends more than taxes bring in',()=>{const s=begin(),g=s.sim.game;fillSeats(s);assert.equal(Object.values(officers(g)).filter(Boolean).length,Object.keys(SEATS).length);assert.equal(new Set(Object.values(officers(g)).map(x=>x.id)).size,Object.keys(SEATS).length);
 spendFor(s);const B=ensureBudgets(s).realm,p=s.world.provinces[g.player.prov],cost=SKEYS.reduce((t,k)=>t+B[k],0)*p.population/100;assert.ok(cost>0&&cost<=p.population*g.tax[p.index]*.2*.41,'cost '+cost);advanceGame(s,60);spendFor(s,true);assert.ok(SKEYS.every(k=>B[k]===0));});

test('nothing on the army page reads "undefined"',()=>{const s=fresh();for(let i=0;i<s.world.provinces.length;i++)assert.ok(!willingOf(s.world,s.sim.game,s.sim,i).why.some(([t])=>/undefined|NaN/.test(t)));});

test('every window has an X, and the words nobody understood are gone from the page',async()=>{const page=await readFile(new URL('../index.html',import.meta.url),'utf8'),ui=await readFile(new URL('../src/realmui.ts',import.meta.url),'utf8'),closer=await readFile(new URL('../src/closer.ts',import.meta.url),'utf8');
 for(const id of ['realmClose','chronicleClose','inspectorClose','optionsClose','howto'])assert.ok(page.includes(`id="${id}"`));assert.match(closer,/askveil/);assert.match(closer,/dialog/);assert.ok(!/Public works <b|Shares of receipts|Grain purchases <b/.test(ui));});
