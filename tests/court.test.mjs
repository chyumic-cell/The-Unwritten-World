import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim,age} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,realm,capitalOf,playerRoot,joinRealms,calmWhy} from '../src/game.ts';
import {neighboursOfRealm} from '../src/war.ts';
import {SEATS,appoint,dismiss,candidates,officers,loyalty,matches} from '../src/council.ts';
import {KITS} from '../src/events.ts';import {moodView,shiftMood,toneMood,ensureMood,MOODS,moodBase} from '../src/mood.ts';
const make=(seed)=>{const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});return s;};
const clean=s=>assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);

test('what sets stability: the parts add up to the level each province drifts toward',()=>{const s=make('calm1'),g=s.sim.game;advanceGame(s,31);
 for(const i of realm(s.world,playerRoot(s.world,g))){const c=calmWhy(g,i);assert.ok(c,'every province has its reasons');const sum=62+c.parts.reduce((t,x)=>t+x[1],0);assert.ok(Math.abs(sum-c.target)<=c.parts.length*.5+1,`parts ${sum} vs target ${c.target}`);}
 g.tax[g.player.prov]=.4;advanceGame(s,30);const c=calmWhy(g,g.player.prov);assert.equal(c.parts[0][0],'Economy');assert.ok(c.parts[0][1]<-25);clean(s);});

test('dismissing a minister makes the others warier, and a loyal able one leaves wronged',()=>{const s=make('purge1'),g=s.sim.game,pr=()=>playerRoot(s.world,g);g.treasury[g.player.prov]+=1e5;
 while(realm(s.world,pr()).length<6)joinRealms(s,capitalOf(s.world,g,neighboursOfRealm(s.world,pr())[0]),g.player.prov,'test');
 const keys=Object.keys(SEATS).slice(0,2);for(const k of keys)appoint(s,k,candidates(s,k)[0].q.id);
 const other=keys[1],q=s.sim.people[officers(g)[other].id-1],before=loyalty(s,q,officers(g)[other]);
 assert.match(dismiss(s,keys[0]),/wonder who is next/);assert.equal(loyalty(s,q,officers(g)[other]),Math.max(0,before-5));clean(s);});

test('political matches: no upper age and no limit on the gap',()=>{let old=0,gap=0,seen=0;for(const seed of ['wed1','wed2','wed3','wed4','wed5']){const s=make(seed);advanceGame(s,360*4);if(s.sim.game.player.over)continue;
 for(const n of neighboursOfRealm(s.world,playerRoot(s.world,s.sim.game)))for(const m of matches(s,n)){seen++;const a=age(s.sim,m.a),b=age(s.sim,m.b);assert.ok(a>=16&&b>=16);if(Math.max(a,b)>50)old++;if(Math.abs(a-b)>14)gap++;}}
 assert.ok(seen>0,'some matches are offered');assert.ok(old+gap>0,'older people and wide age gaps are offered too');});

test('the event deck: every story kit has three choices, each with a cost somewhere',()=>{assert.ok(KITS.length>=69);
 for(const k of KITS.slice(-119)){assert.equal(k.o.length,3);for(const o of k.o)assert.match(o[2],/-/,`${k.id}: "${o[0]}" costs nothing`);}});

test('public opinion of the ruler: six measures with reasons, moved by events, pulled back by the facts, and part of stability',()=>{const s=make('mood1'),g=s.sim.game,i=g.player.prov;advanceGame(s,31);
 const v=moodView(s,i);assert.equal(v.length,6);for(const m of v){assert.ok(m.v>=0&&m.v<=100);assert.ok(m.base>=0&&m.base<=100);}
 const parts=()=>Object.fromEntries(calmWhy(g,i).parts);
 assert.ok(toneMood('harsh','People').just<0&&toneMood('harsh','People').strong>0,'a hard hand looks strong and cruel');assert.ok(toneMood('neutral','Land').able<0,'doing nothing looks incompetent');
 shiftMood(g,s.world.provinces.length,i,{honest:-40,liked:-40});const low=g.mood.honest[i];advanceGame(s,30);
 assert.ok(g.mood.honest[i]>low,'the facts pull it back');assert.ok((parts()['Seen as honest or corrupt']??0)<0,'a corrupt-looking ruler costs stability');
 for(const k of MOODS)assert.equal(ensureMood(g,s.world.provinces.length)[k].length,s.world.provinces.length);
 const q=calmWhy(g,i).qol;assert.ok(Array.isArray(q));clean(s);});

test('a people ruled by strangers of another descent, tongue or ways like the ruler less',()=>{let found=0;for(const seed of ['for1','for2','for3']){const s=make(seed),g=s.sim.game,pr=()=>playerRoot(s.world,g);
 for(let k=0;k<6;k++){const n=neighboursOfRealm(s.world,pr());if(!n.length)break;joinRealms(s,capitalOf(s.world,g,n[0]),g.player.prov,'test');}
 for(const i of realm(s.world,pr())){if(i===g.player.prov)continue;const b=moodBase(s,i).liked;const why=Object.fromEntries(b.why);const pen=(why['rulers of another descent']||0)+(why['rulers who speak another tongue']||0)+(why['rulers with other ways and customs']||0);if(pen<0)found++;}
 assert.ok(moodBase(s,g.player.prov).liked.why.every(x=>!/another|other ways/.test(x[0])),'the capital is never foreign to its own rulers');}
 assert.ok(found>0,'held places of another people count it against the ruler');});
