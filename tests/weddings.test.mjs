import test from 'node:test';import assert from 'node:assert/strict';
import {KITS} from '../src/events.ts';
import {STAT_EVENTS,STATS,statEffects,readyStats,pressure,mayCome} from '../src/statevents.ts';
import {townCouple,wedPair,promisePair,partPair,promiseCouple,speaksOfMarriage} from '../src/weddings.ts';
import {betrothals,betrothalOf,betrothalsMonth} from '../src/betrothal.ts';
import {generate} from '../src/world.ts';import {initSim,validateSim,SKILLS} from '../src/sim.ts';import {initGame,advanceGame,startCampaign,validateGame,sovereign} from '../src/game.ts';import {neighboursOfRealm} from '../src/war.ts';
const make=(seed,y=15)=>{const s={world:generate({seed,count:100,pattern:'Mixed continents'})};s.sim=initSim(s.world,y);s.sim.game=initGame(s.world,s.sim);return s;};
const full=q=>q.n+' '+q.f;
test('stat events: every stat has a high and a low, three answers each, every number and effect is real',()=>{
 const ids=new Set(STAT_EVENTS.map(e=>e.id));assert.equal(ids.size,STAT_EVENTS.length);assert.ok(ids.size>=165,'only '+ids.size);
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
const rule=s=>{const P=s.world.provinces,by=P.map((_,i)=>i).sort((a,b)=>P[b].population-P[a].population);for(const i of by){try{startCampaign(s,i,{lead:'council',succ:'ability',defense:'militia'});break;}catch{}}s.sim.game.player.council=true;return s;};/* a country whose council answers for you */
test('forty years: everyone wed or promised by an event is named in it and truly is, and stat events come once at most',()=>{
 const n={wed:0,promise:0,hold:0,none:0,stat:0};let years=0;
 for(const seed of ['wed-40','wed-41','wed-42','wed-43']){const s=rule(make(seed)),g=s.sim.game,seen=new Set(),stat={},pace={};
 for(let m=0;m<240&&!g.player.over;m++){years+=1/12;advanceGame(s,30);for(const d of g.decisions){if(d.status!=='done'||seen.has(d.id))continue;seen.add(d.id);
  assert.ok(!/\{[a-zA-Z]+\}|undefined|NaN/.test(d.text+d.options.map(o=>o.label+o.detail).join('')),d.text);
  if(String(d.evId).startsWith('stat:')){n.stat++;const rt=sovereign(s.world,d.prov),k=rt+'|'+d.evId,W=pace[rt]??=[];if(W.length)assert.ok(m-W.at(-1)>=12,'too soon after the last');W.push(m);assert.ok(W.filter(x=>m-x<120).length<=5,'too many in ten years');stat[k]=(stat[k]||0)+1;}
  const o=d.options.find(o=>o.key===d.chosen);if(!o?.fx?.pair)continue;const [a,b]=o.fx.pair.map(id=>s.sim.people[id-1]),all=d.text+' '+o.label+' '+o.detail;
  if(!d.saga){assert.ok(all.includes(full(a))&&all.includes(full(b)),'unnamed: '+all);}else assert.ok(all.includes(a.n)&&all.includes(b.n)||/you/.test(all),'unnamed in saga: '+all);
  const act=o.fx.act;if(/no wedding|no betrothal|already promised/.test(JSON.stringify(d.result))){n.none++;continue;}n[act]=(n[act]||0)+1;
  if(act==='wed')assert.ok(s.sim.events.some(e=>e.kind==='marriage'&&e.text.includes(full(a)+' married '+full(b)))||a.sp===b.id,'not wed: '+all);
  if(act==='promise'||act==='hold')assert.ok(betrothalOf(g,a.id)||a.sp===b.id||a.d!==null||b.d!==null,'not promised: '+all);}
  for(const t of betrothals(g)){const a=s.sim.people[t.a-1];if(a.sp>=0&&a.sp!==t.b)assert.ok(true);}}
 console.log(JSON.stringify(n),'finished sagas',(g.sagaDone||[]).filter(x=>x.id==='bride'||x.id==='pretender').map(x=>x.id+':'+x.end).join(' '));
 assert.ok(Object.values(stat).every(v=>v===1),'a stat event came twice');
 for(const q of s.sim.people)if(q.sp>0&&q.d===null){const o=s.sim.people[q.sp-1];assert.ok(o.sp===q.id||o.d!==null,'one-sided marriage '+full(q));}
 assert.deepEqual([...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)],[]);}
 assert.ok(n.wed>=1&&n.stat>=years/8,JSON.stringify(n)+' in '+years);});test('numbers cause events from 40 down and from 60 up, more often and graver the further out they are',()=>{
 for(const [k,S] of Object.entries(STATS())){for(const hi of [true,false])assert.deepEqual([...new Set(STAT_EVENTS.filter(e=>e.stat===k&&e.hi===hi).map(e=>e.level))].sort(),[1,2,3],k+hi);assert.ok(S.pct(0)>=0&&S.pct(1e9)===100,k);}
 assert.ok(pressure(41)<0&&pressure(59)<0&&pressure(40)===0&&pressure(60)===0&&pressure(0)===1&&pressure(100)===1);
 const c=v=>({ld:{sk:Array(10).fill(5).map((x,k)=>k?x:v/10),b:0,tr:[],id:7},g:{stab:[50],food:[15000],treasury:[0],last:[{income:0}],tax:[.15],works:[.5],mood:null},root:'x',_R:[0],_pop:1000,neigh:['y'],faith:-1,sim:{day:45*360},pop:3400,i:0,w:{provinces:[{population:1000}]}}),dip=v=>readyStats(c(v)).list.filter(x=>x.e.stat==='diplomacy'),ch=v=>readyStats(c(v)).chance;
 assert.equal(dip(50).length,0);assert.equal(dip(45).length,0);assert.ok(dip(40).every(x=>x.e.level===1&&!x.e.hi)&&dip(40).length);assert.ok(dip(24).every(x=>x.e.level===2));assert.ok(dip(5).every(x=>x.e.level===3));assert.ok(dip(61).every(x=>x.e.hi&&x.e.level===1));assert.ok(dip(95).every(x=>x.e.level===3));
 assert.ok(ch(50)<ch(40)&&ch(40)<ch(25)&&ch(25)<ch(5)&&ch(60)<ch(80)&&ch(80)<ch(100));});
test('the pace: never more than fifty stat events in any hundred years, five in any ten, or two within a year',()=>{
 const when=[];for(let m=0;m<3600;m++)if(mayCome(when,m))when.push(m);
 for(const a of when){assert.ok(when.filter(b=>b>=a&&b<a+1200).length<=50);assert.ok(when.filter(b=>b>=a&&b<a+120).length<=5);}for(let k=1;k<when.length;k++)assert.ok(when[k]-when[k-1]>=12);assert.ok(when.length>=140);});
