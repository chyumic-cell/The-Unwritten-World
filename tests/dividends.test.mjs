import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,startCampaign,playerRoot,realm} from '../src/game.ts';
import {SEATS,appoint,assign,candidates,officers,councilMonth} from '../src/council.ts';
const make=seed=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});return s;};
// For each ministry job that works on your own land, the number it is meant to change must move, and the log must say so.
test('ministry jobs change the realm and report what they achieved',()=>{const s=make('div1'),g=s.sim.game,w=s.world,pr=playerRoot(w,g);for(const i of realm(w,pr))g.treasury[i]+=5000;
 const land=realm(w,pr),own=g.player.prov,seen={};
 const run=(seat,job,at,read)=>{const c=candidates(s,seat)[0];if(!c)return;if(!officers(g)[seat])appoint(s,seat,c.q.id);const before=read();assign(s,seat,job,at);for(let m=0;m<6;m++){s.sim.day+=30;councilMonth(s);}const after=read();seen[job]=[before,after];};
 const lowStab=land[land.length-1];g.stab[lowStab]=40;g.tax[own]=g.tax[own]||.12;
 run('marshal','order',lowStab,()=>g.stab[lowStab]);
 run('steward','works',own,()=>g.works[own]);
 run('steward','taxes',own,()=>g.treasury[own]);
 assert.ok(seen.order[1]>seen.order[0],'order raised stability '+seen.order);
 assert.ok(seen.works[1]>seen.works[0],'works raised works '+seen.works);
 const notes=g.notes?.length?g.notes:g.log||[];const said=JSON.stringify(g).includes('calmer by')||JSON.stringify(g).includes('works +');assert.ok(said,'the ministry reports its results');});
import {stageFlag,flagView} from '../src/falseflag.ts';import {neighboursOfRealm,declareWar} from '../src/war.ts';import {opinion} from '../src/events.ts';import {sovereign} from '../src/game.ts';
test('a false flag either sours the victim on the patsy, or backfires on you',()=>{const s=make('flag1'),g=s.sim.game,w=s.world,pr=playerRoot(w,g);for(const i of realm(w,pr))g.treasury[i]+=9000;
 const c=candidates(s,'spymaster')[0];appoint(s,'spymaster',c.q.id);
 let pair=null;for(const v of neighboursOfRealm(w,pr))for(const f of neighboursOfRealm(w,v))if(f!==pr&&flagView(s,v,f).ok){pair=[v,f];break;}
 if(!pair)return;const [v,f]=pair,o0=opinion(g,v,f),i0=g.player.infamy||0,p0=opinion(g,v,pr);stageFlag(s,v,f);
 const worked=opinion(g,v,f)<o0,caught=opinion(g,v,pr)<p0;assert.ok(worked!==caught,'exactly one outcome');if(caught)assert.ok((g.player.infamy||0)>i0);else assert.ok(g.falseFlags.length===1);});
