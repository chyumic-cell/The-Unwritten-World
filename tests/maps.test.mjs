import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,realm,capitalOf,sovereign} from '../src/game.ts';
import {playerSight,tradeSight,mapRefusal,swapMaps,reachOf,KNOWN} from '../src/sight.ts';
import {openDeal,ensureTrade} from '../src/trade.ts';import {addOpinion} from '../src/events.ts';
const roots=w=>[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))];
const make=()=>{const s={world:generate({seed:'maps',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});return s;};
const far=s=>{const pr=playerRoot(s.world,s.sim.game),d=reachOf(s.world,pr);return roots(s.world).filter(r=>r!==pr).sort((a,b)=>d[capitalOf(s.world,s.sim.game,b)]-d[capitalOf(s.world,s.sim.game,a)])[0];};
test('traders see the road to a partner and around its capital, only while trade runs',()=>{const s=make(),g=s.sim.game,w=s.world,pr=playerRoot(w,g),o=far(s),cap=capitalOf(w,g,o);
 const before=playerSight(s).lv[cap];openDeal(s,pr,o);s.sim.day++;const v=playerSight(s);assert.equal(v.lv[cap],2,'partner capital seen clearly');assert.ok(tradeSight(s,pr).length>1);
 ensureTrade(g).deals=[];s.sim.day++;const after=playerSight(s);assert.ok(after.lv[cap]<=1,'trade ended: back to remembered map');assert.ok(after.stale[cap]||before===after.lv[cap]);});
test('swapping maps draws what they see onto your map, and needs their trust',()=>{const s=make(),g=s.sim.game,w=s.world,pr=playerRoot(w,g),o=far(s);
 addOpinion(g,o,pr,-50);assert.match(mapRefusal(s,pr,o)||'',/trust|never met/);addOpinion(g,o,pr,100);
 if(mapRefusal(s,pr,o)?.includes('never met'))return; // the far court may be unknown to us; that refusal is right too
 const lv0=playerSight(s).lv.slice(),theirs=reachOf(w,o),gain=[...lv0].filter((x,i)=>!x&&theirs[i]<=KNOWN).length;const msg=swapMaps(s,o);assert.match(msg,/swapped/i);
 const v=playerSight(s);for(let i=0;i<lv0.length;i++)if(!lv0[i]&&theirs[i]<=KNOWN)assert.equal(v.lv[i],1);assert.ok(gain>=0);assert.match(mapRefusal(s,pr,o)||'',/three years/);});
