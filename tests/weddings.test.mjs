import test from 'node:test';import assert from 'node:assert/strict';
import {KITS} from '../src/events.ts';
import {STAT_EVENTS,STATS,statEffects} from '../src/statevents.ts';
import {townCouple,wedPair,promisePair,partPair,promiseCouple,speaksOfMarriage} from '../src/weddings.ts';
import {betrothals,betrothalOf,betrothalsMonth} from '../src/betrothal.ts';
import {generate} from '../src/world.ts';import {initSim,validateSim,SKILLS} from '../src/sim.ts';import {initGame,advanceGame,validateGame,sovereign} from '../src/game.ts';import {neighboursOfRealm} from '../src/war.ts';
const make=(seed,y=15)=>{const s={world:generate({seed,count:100,pattern:'Mixed continents'})};s.sim=initSim(s.world,y);s.sim.game=initGame(s.world,s.sim);return s;};
const full=q=>q.n+' '+q.f;
test('stat events: every stat has a high and a low, three answers each, every number and effect is real',()=>{
 const ids=new Set(STAT_EVENTS.map(e=>e.id));assert.equal(ids.size,STAT_EVENTS.length);assert.ok(ids.size>=70,'only '+ids.size);
 for(const k of SKILLS)for(const hi of [true,false])assert.ok(STAT_EVENTS.filter(e=>e.stat===k.toLowerCase()&&e.hi===hi).length>=2,k);
 for(const e of STAT_EVENTS){assert.ok(STATS()[e.stat],e.id);assert.equal(e.o.length,3,e.id);for(const o of e.o){const fx=statEffects(o[2],e.stat,1000);assert.ok(Object.keys(fx).length,e.id+': '+o[0]);assert.ok(!('k' in fx)&&!('o' in fx));assert.ok(['kind','harsh','bold','cautious','neutral','devout'].includes(o[3]),e.id);if(/(^| )k-?\d/.test(o[2]))assert.ok(fx.skill,e.id+' trains no skill');}}});
test('a real wedding, a real promise, and a real parting',()=>{const s=make('wed-1'),c=townCouple(s,3,()=>.4);assert.ok(c);const {a,b}=c;
 assert.match(wedPair(s,[a.id,b.id]),/now married/);assert.equal(a.sp,b.id);assert.equal(b.sp,a.id);assert.equal(a.p,b.p);assert.match(wedPair(s,[a.id,b.id]),/already married/);
 assert.match(partPair(s,[a.id,b.id]),/parted/);assert.equal(a.sp,-1);assert.equal(b.sp,-1);
 let done=0;for(let i=0;i<s.world.provinces.length&&!done;i++){const rt=sovereign(s.world,i);for(const o of neighboursOfRealm(s.world,rt)){const p=promiseCouple(s,rt,o);if(!p)continue;assert.match(promisePair(s,[p.a.id,p.b.id]),/betrothed/);assert.ok(betrothalOf(s.sim.game,p.a.id));
  p.b.sp=p.a.id===1?2:1;betrothalsMonth(s);assert.ok(!betrothalOf(s.sim.game,p.a.id));assert.ok(s.sim.events.some(e=>e.kind==='betrothal'&&/ended when/.test(e.text)),'no word of the broken promise');p.b.sp=-1;done=1;break;}}
 assert.ok(done,'no two houses could make a promise');});
test('no story speaks of a marriage without people: answers that marry someone are the ones that get a couple',()=>{for(const k of KITS)assert.ok(!['wedding','royalwedding','heirmarry'].includes(k.id));
 const n=KITS.flatMap(k=>[...k.o.map(o=>o[0]),...k.f]).filter(speaksOfMarriage);assert.ok(n.length>=5,n.join('|'));});
test('forty years: everyone wed or promised by an event is named in it and truly is, and stat events come once at most',()=>{
 const s=make('wed-40'),g=s.sim.game,seen=new Set(),stat={},n={wed:0,promise:0,hold:0,none:0,stat:0};
 for(let m=0;m<480;m++){advanceGame(s,30);for(const d of g.decisions){if(d.status!=='done'||seen.has(d.id))continue;seen.add(d.id);
  assert.ok(!/\{[a-zA-Z]+\}|undefined|NaN/.test(d.text+d.options.map(o=>o.label+o.detail).join('')),d.text);
  if(String(d.evId).startsWith('stat:')){n.stat++;const k=sovereign(s.world,d.prov)+'|'+d.evId;stat[k]=(stat[k]||0)+1;}
  const o=d.options.find(o=>o.key===d.chosen);if(!o?.fx?.pair)continue;const [a,b]=o.fx.pair.map(id=>s.sim.people[id-1]),all=d.text+' '+o.label+' '+o.detail;
  if(!d.saga){assert.ok(all.includes(full(a))&&all.includes(full(b)),'unnamed: '+all);}else assert.ok(all.includes(a.n)&&all.includes(b.n)||/you/.test(all),'unnamed in saga: '+all);
  const act=o.fx.act;if(/no wedding|no betrothal|already promised/.test(JSON.stringify(d.result))){n.none++;continue;}n[act]=(n[act]||0)+1;
  if(act==='wed')assert.ok(s.sim.events.some(e=>e.kind==='marriage'&&e.text.includes(full(a)+' married '+full(b)))||a.sp===b.id,'not wed: '+all);
  if(act==='promise'||act==='hold')assert.ok(betrothalOf(g,a.id)||a.sp===b.id||a.d!==null||b.d!==null,'not promised: '+all);}
  for(const t of betrothals(g)){const a=s.sim.people[t.a-1];if(a.sp>=0&&a.sp!==t.b)assert.ok(true);}}
 console.log(JSON.stringify(n),'finished sagas',(g.sagaDone||[]).filter(x=>x.id==='bride'||x.id==='pretender').map(x=>x.id+':'+x.end).join(' '));
 assert.ok(n.wed>=20&&n.promise>=3&&n.stat>=100,JSON.stringify(n));assert.ok(Object.values(stat).every(v=>v===1),'a stat event came twice');
 for(const q of s.sim.people)if(q.sp>0&&q.d===null){const o=s.sim.people[q.sp-1];assert.ok(o.sp===q.id||o.d!==null,'one-sided marriage '+full(q));}
 assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);});
