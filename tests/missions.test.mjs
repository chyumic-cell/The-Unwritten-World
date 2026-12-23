import test from 'node:test';
import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';
import {initSim} from '../src/sim.ts';
import {startCampaign,initGame,playerRoot,sovereign} from '../src/game.ts';
import {assign,appoint,candidates,recall} from '../src/council.ts';
import {addOpinion,opinion} from '../src/events.ts';
import {embassies,missionMonth,fragmentOnly} from '../src/missions.ts';
import {recordKnowledge,playerSight,met,insight} from '../src/sight.ts';
import {emptyDeal,judgeDeal} from '../src/dealscreen.ts';
import {openDealScreen,reviewDeal} from '../src/dealui.ts';
const world=generate({seed:'expedition'}),s={world,sim:initSim(world,15)};
const g=s.sim.game=initGame(world,s.sim);
startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});
const me=playerRoot(world,g);
g.treasury.fill(5000);
appoint(s,'envoy',candidates(s,'envoy')[0].q.id);
const far=playerSight(s).lv.findIndex(x=>!x),host=sovereign(world,far);
const month=(x,cb=()=>{})=>{s.sim.day+=30;missionMonth(s,me,x,6,cb)};
test('a fragment is not contact, cannot be sold and needs a diplomatic mission',()=>{
 g.fragments={[far]:{o:'',c:0,n:'Unknown court',d:s.sim.day}};
 assert.equal(fragmentOnly(s,far),true);assert.equal(met(s,host),false);assert.ok(!g.knowledge[me][far]);
 assert.throws(()=>assign(s,'envoy','embassy',far));
 assign(s,'envoy','introduce',far);
 const x=g.officers.envoy.works[0];
 month(x);month(x);assert.ok(!met(s,host));
 month(x,()=>g.officers.envoy.works=[]);assert.ok(met(s,host));assert.ok(!insight(s,me,host));
});
test('consent, upkeep, recall and expulsion control embassy reports',()=>{
 assert.throws(()=>assign(s,'envoy','embassy',far),/25/);
 addOpinion(g,host,me,50);
 assign(s,'envoy','embassy',far);
 const x=g.officers.envoy.works[0],start=g.treasury[0];
 month(x);month(x);assert.equal(embassies(s,me).length,0);
 month(x);assert.equal(playerSight(s).lv[far],2);assert.ok(insight(s,me,host));
 month(x);assert.equal(start-g.treasury[0],63);
 addOpinion(g,host,me,-100);assert.equal(embassies(s,me).length,0);assert.equal(playerSight(s).stale[far],1);
 addOpinion(g,host,me,100);recall(s,'envoy',x.n);assert.equal(playerSight(s).stale[far],1);
});
test('theft can fail, be discovered, or yield one fragment without contact',()=>{
 const results=new Set();
 for(let i=0;i<90&&results.size<3;i++){
  const before=opinion(g,host,me);addOpinion(g,host,me,-before);
  const work={host,job:'stealchart',at:far,done:5,n:i};
  month(work,msg=>{
   if(msg.includes('caught')){results.add('caught');assert.equal(opinion(g,host,me),-30);}
   else if(msg.includes('incomplete'))results.add('failed');
   else{results.add('fragment');const keys=Object.keys(g.fragments);assert.equal(keys.length,1);assert.ok(fragmentOnly(s,+keys[0]));g.fragments={};}
  });
 }
 assert.equal(results.size,3);
});
test('trade form uses typed amounts, preserves scroll and cancels before payment',()=>{
 const d=emptyDeal();d.mine.coin=100000;d.theirs.tribute=12;
 assert.match(reviewDeal('host',d),/100,000 coin now[\s\S]*12 coin each year/);
 d.mine.coin=-1;assert.equal(judgeDeal(s,host,d).ok,false);
 const go={},sug={dataset:{sug:'mine'}},body={scrollTop:480},field={dataset:{side:'mine',k:'coin'},value:'120',setCustomValidity(){}};
 const veil={querySelector:k=>k==='input:invalid'?null:k==='.askbody'?body:k==='[data-go]'?go:{},querySelectorAll:k=>k==='input[data-k]'?[field]:k==='[data-sug]'?[sug]:[],set innerHTML(t){this.html=t;body.scrollTop=0;}};
 globalThis.document={createElement:()=>veil,body:{appendChild:()=>{}}};
 const start=g.treasury[0];let question='';
 globalThis.confirm=m=>{question=m;return false;};
 try{
  openDealScreen({state:()=>s,esc:String,status:m=>assert.fail(m)},host);
  assert.ok(!veil.html.includes('type="range"'));assert.match(veil.html,/inputmode="numeric"/);
  field.oninput();go.onclick();assert.match(question,/120 coin now/);assert.equal(g.treasury[0],start);
  sug.onclick();assert.equal(body.scrollTop,480);
 }finally{delete globalThis.document;delete globalThis.confirm;}
});
import {initWarUi} from '../src/warui.ts';
test('diplomacy exposes exploration and embassy requests',()=>{
 const ui=initWarUi({state:()=>s,esc:String,$:()=>({})});
 const html=ui.diploHtml();
 assert.match(html,/data-dip="explore"/);
 assert.match(html,/data-dip="embassy"/);
});
