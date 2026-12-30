import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,capitalOf,realm,joinRealms,advanceGame,validateGame,sovereign} from '../src/game.ts';
import {neighboursOfRealm} from '../src/war.ts';import {divide} from '../src/offices.ts';
import {controlPreview,officeEffects} from '../src/offices.ts';import {controlOf,setControl,reachOf,bossesOf,aiControl} from '../src/control.ts';
import {ensureBudgets,setBudget,clearPlace,flowOf,placesFor,aiBudget,leanOf,budgetsMonth,SKEYS} from '../src/budgets.ts';
function big(seed='ctl'){const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const rt=()=>playerRoot(s.world,g);let k=0;while(realm(s.world,rt()).length<16&&k++<60)joinRealms(s,capitalOf(s.world,g,neighboursOfRealm(s.world,rt())[0]),g.player.prov,'t');for(let i=0;i<100;i++)g.treasury[i]=50000;divide(s,rt(),1);ensureBudgets(s);return {s,g,rt};}
const clean=s=>assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);
const sum=b=>SKEYS.reduce((t,k)=>t+(b[k]||0),0);

test('the control scale decides how far down the ruler sets spending',()=>{const {s,g,rt}=big();const me=rt(),town=realm(s.world,me).find(i=>bossesOf(s.world,i).length>0);
 assert.equal(controlOf(g,me),5);setControl(s,me,0,true);assert.equal(placesFor(s).nodes.length,0);assert.equal(placesFor(s).towns,true,'any town can be given its own');
 setBudget(s,town,'police',1);assert.ok(flowOf(s,town).got.police>.2,'the order arrives, a little changed by the governor');clearPlace(s,town);assert.throws(()=>setBudget(s,bossesOf(s.world,town)[0],'police',1),/does not reach/);
 setControl(s,me,6,true);assert.ok(placesFor(s).nodes.length>0,'a province can be set');setBudget(s,bossesOf(s.world,town)[0],'police',1.2);
 setControl(s,me,10,true);assert.ok(g.decree[me],'ten is dictatorship');assert.equal(placesFor(s).towns,true);setBudget(s,town,'schools',1.5);assert.equal(flowOf(s,town).got.schools,1.5,'a dictator\'s word reaches the town untouched');
 setControl(s,me,4,true);assert.ok(!g.decree?.[me],'below ten the dictatorship ends');assert.equal(reachOf(10,2),3);assert.equal(reachOf(0,2),0);clean(s);});

test('tightening angers people, loosening calms them',()=>{const {s,g,rt}=big('ctl2');const me=rt(),R=realm(s.world,me),avg=()=>R.reduce((t,i)=>t+g.stab[i],0)/R.length;
 for(const i of R)g.stab[i]=60;setControl(s,me,9,true);assert.ok(avg()<60);const a=avg();setControl(s,me,2,true);assert.ok(avg()>a);});

test('governors below the crown\'s reach divide the money their own way, and a corrupt one keeps some',()=>{const {s,g,rt}=big('ctl3');const me=rt();setControl(s,me,0,true);
 const town=realm(s.world,me).find(i=>bossesOf(s.world,i).length>0);const B=ensureBudgets(s);for(const k of SKEYS)B.realm[k]=.5;
 const f=flowOf(s,town);assert.ok(f.by.length>0,'a governor stands between');const node=bossesOf(s.world,town)[0];
 // make the governor of that division corrupt, then honest
 const seat=(()=>{let b=-1;for(const i of realm(s.world,me))if(bossesOf(s.world,i).includes(node)&&(b<0||s.world.provinces[i].population>s.world.provinces[b].population))b=i;return b;})();
 const l=s.sim.leaders[s.world.provinces[seat].id];assert.ok(l,'the division has a governor');const q=s.sim.people[l.id-1];const old=q.cx;
 q.cx=10;const crooked=flowOf(s,town===seat?realm(s.world,me).find(i=>i!==seat&&bossesOf(s.world,i).includes(node))??town:town);
 q.cx=-10;const honest=flowOf(s,town===seat?realm(s.world,me).find(i=>i!==seat&&bossesOf(s.world,i).includes(node))??town:town);q.cx=old;
 assert.ok(crooked.kept>honest.kept,'the corrupt governor keeps more');assert.ok(sum(crooked.got)<sum(crooked.set));});

test('what a person leans toward follows skills and nature',()=>{const soldier={sk:[5,5,9,5,5,5,5,5,5,5],tr:[]},priest={sk:[5,5,5,5,5,5,5,5,5,5],tr:[5]};
 assert.ok(leanOf(soldier).walls>leanOf(soldier).schools);assert.ok(leanOf(priest).temples>1.5);});

test('other courts set their own spending and their own grip, and nothing breaks',()=>{const {s,g}=big('ctl4');const me=playerRoot(s.world,g);
 const roots=[...new Set(s.world.provinces.map((_,i)=>sovereign(s.world,i)))].filter(r=>r!==me);const rt=roots.sort((a,b)=>realm(s.world,b).length-realm(s.world,a).length)[0];
 const b=aiBudget(s,rt);assert.ok(sum(b)>0,'a court with coin spends');for(const r of roots)aiControl(s,r);
 advanceGame(s,360);assert.ok(Object.keys(g.budgets.ai).length>0);for(const r of Object.keys(g.budgets.ai))assert.ok(sum(g.budgets.ai[r])>=0);clean(s);});
test('before a change of control the ruler is told what it will do, and it does that',()=>{const {s,g,rt}=big('ctl9');const me=rt(),cap=g.player.prov,town=realm(s.world,me).find(i=>i!==cap),pct=t=>Number(t.replace('−','-').match(/^[+-][\d.]+/)[0]);
 assert.deepEqual(controlPreview(s,me,controlOf(g,me)),[]);
 for(const n of [7,10,9,4,2,5]){const was=controlOf(g,me),L=controlPreview(s,me,n),find=r=>L.find(x=>r.test(x.t)),b=officeEffects(s.world,g,s.sim)[town];
  const l=s.sim.leaders[s.world.provinces[town].id],o=g.officials?.[l?.id],loyal=o?.loyal;setControl(s,me,n,true);const a=officeEffects(s.world,g,s.sim)[town];
  assert.ok(Math.abs((a.coin/b.coin-1)*100-(find(/coin from/)?pct(find(/coin from/).t):0))<=.6,was+'>'+n+' coin');assert.ok(Math.abs(a.calm-b.calm-(find(/as long as/)?pct(find(/as long as/).t):0))<.06,was+'>'+n+' calm');
  if(o&&loyal>50&&n>was)assert.ok(Math.abs(loyal-o.loyal-(n-was)*2)<.01,'loyalty');assert.equal(!!find(/^You name every/),n===10);assert.equal(!!find(/no longer name/),was===10);}});
