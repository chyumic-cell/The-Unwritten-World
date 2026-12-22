import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,advanceGame,sovereign,realm,startCampaign,playerRoot} from '../src/game.ts';
import {raiseArmy,ensureWar,maxRaise,etaDays,pathTo,validateWar} from '../src/war.ts';
import {WAYS,wayIndex,armyWay,fightK,paceK,biomeAt} from '../src/ways.ts';
import {figuresFor} from '../src/troops.ts';
const make=(seed='ways-t',count=100)=>{const s={world:generate({seed,count})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);return s;};
test('twenty peoples, twenty different ways of war, each with a strength and a weakness',()=>{
 assert.equal(WAYS.length,20);assert.equal(new Set(WAYS.map(v=>v.name)).size,20);
 assert.equal(new Set(WAYS.map(v=>JSON.stringify(v.look))).size,20,'every way looks different');
 for(const v of WAYS){assert(v.how&&v.good&&v.bad&&v.win&&v.lose,v.name+' has words');
  for(const k of ['pace','atk','def','openK','roughK','bite','hurt','bleed','siege','far','raise','upkeep','motor','iron','drill','sea'])assert(v[k]>=.3&&v[k]<=2.6,`${v.name} ${k}=${v[k]}`);
  // nothing is better at everything: every way gives something up
  const better=['atk','def'].filter(k=>v[k]>1).length+(v.pace<1?1:0)+(v.siege>1?1:0)+(v.hurt<1?1:0)+(v.raise>1?1:0)+(v.bite>1||v.bleed>1||v.openK>1||v.mass>0||v.scorch>0||v.sea<1||v.motor>1?1:0),worse=['atk','def'].filter(k=>v[k]<1).length+(v.pace>1?1:0)+(v.siege<1?1:0)+(v.hurt>1?1:0)+(v.raise<1?1:0)+(v.upkeep>1?1:0)+(v.roughK<1?1:0)+(v.iron>1?1:0)+(v.far>1?1:0)+(v.mass>0?1:0)+(v.motor>1.5&&v.atk<1?1:0)+(v.drill>1?1:0);
  assert(better+worse>=2&&worse>=1,v.name+' has a weakness');}});
test('a realm fights in the way of its capital\'s people; its armies keep that way and it changes how they march and fight',()=>{const s=make(),w=s.world,g=s.sim.game;
 const rt=sovereign(w,0),k=wayIndex(w,g,rt);assert(k>=0&&k<20);w.provinces[0].population+=5000;for(const i of realm(w,rt))g.treasury[i]+=5000;
 const a=raiseArmy(s,0,200);assert.equal(a.way,k);assert.equal(armyWay(a).name,WAYS[k].name);
 const fast={...a,way:0},slow={...a,way:1};assert(paceK(fast)<paceK(slow),'riders outpace a shield wall');
 const j=w.provinces.findIndex((_,i)=>i>0&&pathTo(w,0,i)?.length>=3);const p=pathTo(w,0,j);assert(etaDays(w,0,p,fast)<etaDays(w,0,p,slow));
 // ground counts: snow walkers on ice beat snow walkers in jungle
 const ice=w.provinces.findIndex((_,i)=>[4,5,6].includes(biomeAt(w,i))),hot=w.provinces.findIndex((_,i)=>[2,9,10].includes(biomeAt(w,i)));
 if(ice>=0&&hot>=0){const sw={...a,way:16};assert(fightK(w,sw,ice,false,1,1)>fightK(w,sw,hot,false,1,1));}
 // a trench line is stronger holding than attacking; drill matters twice as much to a volley line
 const tr={...a,way:3};assert(fightK(w,tr,0,true,1,1)>fightK(w,tr,0,false,1,1)*1.5);
 const raw={...a,way:5,drill:10},drilled={...a,way:5,drill:90},plainRaw={...a,way:3,drill:10},plainDrilled={...a,way:3,drill:90};
 assert(fightK(w,drilled,0,false,1,1)/fightK(w,raw,0,false,1,1)>fightK(w,plainDrilled,0,false,1,1)/fightK(w,plainRaw,0,false,1,1));
 // the horns of the bull need more soldiers than the enemy
 const hb={...a,way:18};assert(fightK(w,hb,0,false,2,1)>fightK(w,hb,0,false,1,2)*1.4);});
test('a great levy raises more soldiers than free companies from the same province',()=>{const s=make(),w=s.world,g=s.sim.game,rt=sovereign(w,0);
 g.ways={[rt]:6};const many=maxRaise(w,g,s.sim,0);g.ways={[rt]:12};const few=maxRaise(w,g,s.sim,0);delete g.ways;assert(many>few*1.8,`${many} vs ${few}`);});
test('AI worlds with every way of war keep exact soldier counts, and old armies without a way get one',()=>{const s=make('ways-ai');advanceGame(s,360*30);const W=ensureWar(s.sim.game);
 for(const a of W.armies)assert(a.way>=0&&a.way<20);assert.deepEqual(validateWar(s.world,s.sim),[]);
 if(W.armies[0]){delete W.armies[0].way;advanceGame(s,1);assert(W.armies.length===0||W.armies.every(a=>a.way>=0));}});
test('a few soldiers stand for any army, never more than nine',()=>{assert.equal(figuresFor(20),3);assert(figuresFor(100000)<=9);for(let n=20;n<2e5;n*=1.7)assert(figuresFor(n)<=figuresFor(n*1.7));});
