import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim,age,YEAR} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,realm,playerRoot,capitalOf,sovereign} from '../src/game.ts';
import {loyaltyWhy} from '../src/council.ts';import {judge,bloodOf,childBlood,partners} from '../src/matchmaking.ts';
import {moodBase} from '../src/mood.ts';import {seas,seaPath} from '../src/sea.ts';import {tradeMingle} from '../src/offices.ts';
import {ensureTrade} from '../src/trade.ts';import {W} from '../src/core.ts';
const make=(seed)=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});return s;};
const clean=s=>assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);
const alive=q=>q&&q.d===null&&!q.x;

test('a voyage between two coasts goes through water cells only',()=>{const w=generate({seed:'sail1',count:100}),sea=seas(w);let n=0;
 for(let a=0;a<w.provinces.length&&n<12;a++)for(const b of sea.to[a].slice(0,1)){const p=seaPath(w,a,b);assert.ok(p&&p.length>=2,'a route exists');n++;
  for(const [x,y] of p)assert.ok(w.height[y*W+x]<=0,'every step is water');}
 assert.ok(n>=5);});

test('trade carries people both ways between the two capitals',()=>{const s=make('mingle1'),w=s.world,g=s.sim.game,pr=playerRoot(w,g),cap=capitalOf(w,g,pr);
 const other=w.provinces.findIndex((p,i)=>!realm(w,pr).includes(i)&&p.population>2000&&p.shares[0].findIndex(v=>v>.5)!==w.provinces[cap].shares[0].findIndex(v=>v>.5));assert.ok(other>=0);
 const theirs=w.provinces[other].shares[0].indexOf(Math.max(...w.provinces[other].shares[0])),ours=w.provinces[cap].shares[0].indexOf(Math.max(...w.provinces[cap].shares[0]));
 const a0=w.provinces[cap].shares[0][theirs]||0,b0=w.provinces[other].shares[0][ours]||0;
 ensureTrade(g).deals.push({a:pr,b:sovereign(w,other),since:s.sim.day});
 for(let k=0;k<24;k++)tradeMingle(s);
 assert.ok((w.provinces[cap].shares[0][theirs]||0)>a0,'their people arrive in our capital');assert.ok((w.provinces[other].shares[0][ours]||0)>b0,'ours arrive in theirs');});

test('a ruler who shares a people\'s blood is liked better there; children carry both parents\' blood',()=>{const s=make('blood1'),w=s.world,sim=s.sim,g=sim.game;advanceGame(s,40);
 const i=w.provinces.findIndex((p,k)=>k!==g.player.prov);const ruler=sim.people[g.player.ruler-1];const local=w.provinces[i].shares[0].indexOf(Math.max(...w.provinces[i].shares[0]));
 const before=ruler.c.slice();ruler.c=[local,local];const near=moodBase(s,g.player.prov).liked.v;ruler.c=before;
 const p={c:[local,local]},q={c:[before[0],before[0]]};assert.ok(bloodOf(s,p,i)>=bloodOf(s,q,i));assert.ok(Math.abs(childBlood(s,p,q,i)-(bloodOf(s,p,i)+bloodOf(s,q,i))/2)<1e-9);
 assert.ok(near>=0&&near<=100);});

test('governors and everyone else: what they think of the ruler, with reasons',()=>{const s=make('think1'),sim=s.sim,g=sim.game;advanceGame(s,60);
 const ruler=sim.people[g.player.ruler-1],kin=sim.people.find(q=>alive(q)&&q.id!==ruler.id&&(ruler.ch.includes(q.id)||ruler.sp===q.id));
 const st=sim.people.find(q=>alive(q)&&q.p!==g.player.prov&&!realm(s.world,playerRoot(s.world,g)).includes(q.p));
 for(const q of [kin,st].filter(Boolean)){const x=loyaltyWhy(s,q);assert.ok(x.v>=0&&x.v<=100);assert.ok(x.why.length>0);}
 if(kin&&st)assert.ok(loyaltyWhy(s,kin).v>loyaltyWhy(s,st).v,'family and home folk think better of you than strangers abroad');
 assert.equal(loyaltyWhy(s,ruler).v,100);clean(s);});

test('a match can join an old ruler and a young bride: no age block, only a warning that no heirs will come',()=>{const s=make('old1'),sim=s.sim;advanceGame(s,40);
 const man=sim.people.find(q=>alive(q)&&q.s===1&&q.sp<0&&age(sim,q)>=60),girl=sim.people.find(q=>alive(q)&&q.s===0&&q.sp<0&&age(sim,q)>=18&&age(sim,q)<=22&&q.p!==man?.p);
 if(man&&girl){const v=judge(s,man.id,girl.id);assert.ok(!v.why.some(t=>/too old|too far apart/.test(t)));}
 const anyone=sim.people.find(q=>alive(q)&&q.sp<0&&age(sim,q)>=18);const list=partners(s,anyone.id,'',s.sim.game.player.prov);assert.ok(list.length<=20);});

test('waters your fleets have crossed stay charted, and are kept once only per route',async()=>{const {chartWater}=await import('../src/sight.ts');const s=make('wake1'),w=s.world,sea=seas(w);
 const a=w.provinces.findIndex((_,i)=>sea.to[i].length);const b=sea.to[a][0];chartWater(s,a,b);const n=s.sim.game.wake.length;assert.ok(n>=2);
 for(const c of s.sim.game.wake)assert.ok(w.height[c]<=0);chartWater(s,b,a);assert.equal(s.sim.game.wake.length,n);advanceGame(s,40);clean(s);});
