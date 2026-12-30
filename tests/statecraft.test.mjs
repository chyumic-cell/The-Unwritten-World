import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,sovereign,realm,capitalOf,playerRoot,joinRealms} from '../src/game.ts';
import {neighboursOfRealm} from '../src/war.ts';
import {met} from '../src/sight.ts';
import {addOpinion,opinion} from '../src/events.ts';
import {coalitionMonth,coalitionView,fearOf,signTreaty,bribeOut,sowDiscord,demandSubmission,submitOdds,dominion} from '../src/factions.ts';
const make=(seed='sc1',count=100)=>{const s={world:generate({seed,count})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);return s;};
const clean=s=>[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];
const roots=s=>[...new Set(s.world.provinces.map((_,i)=>sovereign(s.world,i)))];
// grow the player's realm by absorbing neighbouring realms until it holds n provinces
const grow=(s,n)=>{const g=s.sim.game;while(realm(s.world,playerRoot(s.world,g)).length<n){const nb=neighboursOfRealm(s.world,playerRoot(s.world,g))[0];joinRealms(s,capitalOf(s.world,g,nb),g.player.prov,'test');}};
const rich=s=>{const g=s.sim.game;g.treasury[g.player.prov]+=1e6;};

test('the player wins by ruling every province in the world',()=>{const s=make('win',100);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const g=s.sim.game;
 for(const r of roots(s))if(r!==playerRoot(s.world,g))joinRealms(s,capitalOf(s.world,g,r),g.player.prov,'test');
 assert.equal(dominion(s).held,100);advanceGame(s,31);assert.equal(g.player.won,true);assert.equal(g.player.over,true);assert.match(g.player.reason,/whole world/);});

test('a coalition forms from distrust, is bounded, and statecraft breaks it apart',()=>{const s=make();startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const g=s.sim.game,sim=s.sim;
 grow(s,30);rich(s);const pr=playerRoot(s.world,g);const fear=fearOf(s);assert(fear>15&&fear<=15+45*.8+1,'fear is bounded by the world share');
 for(const o of neighboursOfRealm(s.world,pr))addOpinion(g,o,pr,-60);
 sim.day=Math.ceil((sim.day+1)/360)*360;coalitionMonth(s);const co=coalitionView(s);assert(co.members.length>0,'distrustful neighbours join');
 // a treaty takes a court out, but only if it trusts you
 const m=co.members[0].root;assert.throws(()=>signTreaty(s,m),/does not trust you/);addOpinion(g,m,pr,200);signTreaty(s,m);assert(!coalitionView(s).members.some(x=>x.root===m));
 // a bribe either removes the member or keeps the coin; both are explained
 const b=coalitionView(s).members[0]?.root;if(b){const txt=bribeOut(s,b);assert.match(txt,/left the coalition|stayed in the coalition/);}
 // fear fades: infamy falls by a sixth a year
 g.player.infamy=60;sim.day+=360;coalitionMonth(s);assert.equal(g.player.infamy,50);
 assert.deepEqual(clean(s),[]);});

test('sowing discord turns two neighbours against each other; once a year',()=>{const s=make('sc2');startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const g=s.sim.game;rich(s);const pr=playerRoot(s.world,g);
 const a=roots(s).find(r=>r!==pr&&met(s,r)&&neighboursOfRealm(s.world,r).some(o=>o!==pr&&met(s,o))),b=neighboursOfRealm(s.world,a).find(o=>o!==pr&&met(s,o));const before=opinion(g,a,b);
 sowDiscord(s,a,b);assert(opinion(g,a,b)<=before-35+1);assert.throws(()=>sowDiscord(s,a,b),/once a year/);});

test('demanding submission needs overwhelming strength; a yes joins the realm, a no angers its neighbours',()=>{const s=make('sc3');startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const g=s.sim.game;
 const pr=()=>playerRoot(s.world,g);const t0=neighboursOfRealm(s.world,pr())[0];assert.throws(()=>demandSubmission(s,t0),/six times/);assert.throws(()=>submitOdds(s,t0),/six times/);
 grow(s,20);let outcomes=new Set();for(let k=0;k<12;k++){const t=neighboursOfRealm(s.world,pr()).find(o=>realm(s.world,o).length<=3&&!(g.submitAsk?.[o]!==undefined));if(!t)break;
  const n0=realm(s.world,pr()).length;try{const p=submitOdds(s,t);assert(p>=0&&p<=.6);assert.equal(submitOdds(s,t),p,'asking for the odds changes nothing');const r=demandSubmission(s,t);outcomes.add(/submitted/.test(r)?'yes':'no');if(/submitted/.test(r))assert(realm(s.world,pr()).length>n0);}catch(e){assert.match(e.message,/six times|at war|last three years/);}}
 assert(outcomes.size>0,'at least one demand was answered');assert((g.player.infamy||0)>0,'demands raise infamy');assert.deepEqual(clean(s),[]);});
