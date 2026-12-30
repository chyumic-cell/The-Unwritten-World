import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,startCampaign,advanceGame,openDecisions,resolve} from '../src/game.ts';
import {eventRate,hush,tickPlay,mayNew,mayGoOn,eventCame,RANDOM_GAP,STORY_GAP,START_GAP} from '../src/pace.ts';import {encode,decode} from '../src/persistence.ts';

// Plays at so many days a second and notes, in seconds of play, when each random event came.
function play(seed,perSecond,minutes,young=true){const w=generate({seed,count:100}),s={world:w};s.sim=initSim(w,15);const g=s.sim.game=initGame(w,s.sim);startCampaign(s,5,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const at=[],seen=new Set(),random=d=>d.kind==='event'&&!['warOnYou','pactCall','newSubjects','coupleHome'].includes(d.evId);
 for(let t=0;t<minutes*60&&!g.player.over;t+=5){g.stab[g.player.prov]=Math.max(40,g.stab[g.player.prov]);/* and so would a revolt */g.thrones=[];/* this measures pace: a claimant nobody answers would end the campaign first */tickPlay(g,5,young);const due=(g.chains||[]).map(q=>q.id);advanceGame(s,perSecond*5);
  for(const d of g.decisions.filter(d=>random(d)&&!seen.has(d.id))){seen.add(d.id);at.push({t:t+5,saga:!!d.saga||due.includes(d.evId)/* what an earlier answer set in motion goes on sooner */});}
  for(const d of openDecisions(g))try{resolve(s,d.id,d.options.at(-1).key);}catch{}}
 return {s,at};}

test('random events follow the time played, not the calendar: three openers, then a new one only every ten minutes',()=>{
 for(const seed of ['pace-f','pace-g']){const {s,at}=play(seed,1.5,26);assert.ok(!s.sim.game.player.over);assert.ok(at.length>=4&&at.length<=8,'events come, and not many: '+at.length);
  at.forEach((x,i)=>{if(i)assert.ok(x.t-at[i-1].t>=(i<3?START_GAP:STORY_GAP)-5,`${x.t} came too soon after ${at[i-1].t}`);if(i>=3&&!x.saga&&!at[i-1].saga)assert.ok(x.t-at[i-1].t>=RANDOM_GAP-5);});}});

test('a campaign already under way waits the full time, and the wait is kept in the save',()=>{
 const {s,at}=play('pace-f',1.5,9,false);assert.equal(at.length,0,'nothing in the first nine minutes');
 const full={...s,camera:{},view:{},selected:'p0'},back=decode(encode(full));assert.ok(Math.abs(back.sim.game.evPace.wait-(RANDOM_GAP-540))<1e-6);});

test('a story under way goes on after its shorter wait, and a new event does not push in before it',()=>{
 const g={};tickPlay(g,0,false);assert.ok(!mayNew(g)&&!mayGoOn(g));tickPlay(g,STORY_GAP,false);assert.ok(mayGoOn(g)&&!mayNew(g));eventCame(g);assert.ok(!mayGoOn(g));tickPlay(g,RANDOM_GAP,false);assert.ok(mayNew(g));
 assert.ok(mayNew({})&&mayGoOn({}),'without a screen nothing waits');});

test('faster speeds bring events sooner, a pause brings none and stops the wait',()=>{
 assert.deepEqual([1,2,3,4].map(k=>Math.round(RANDOM_GAP/eventRate(k))),[600,450,300,210]);assert.equal(eventRate(0),0);
 const g={};tickPlay(g,RANDOM_GAP,false);assert.ok(mayNew(g)&&mayGoOn(g));hush(g);assert.ok(!mayNew(g)&&!mayGoOn(g));tickPlay(g,.02,false);assert.ok(mayNew(g)&&mayGoOn(g));});
