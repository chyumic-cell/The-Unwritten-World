import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,sovereign} from '../src/game.ts';
import {pathTo,closedTo,mayPass} from '../src/war.ts';
import {seaLanes,seas,isSea} from '../src/sea.ts';
import {neighbors,gap,W,H,setWrap} from '../src/core.ts';
import {encode,decode} from '../src/persistence.ts';
import {validate} from '../src/politics.ts';

test('a world that joins east and west: neighbours, distance and sea lanes all go across the edge',()=>{
 const w=generate({seed:'wrap-Mixed continents',count:100,pattern:'Mixed continents',wrap:'ew'});
 assert.equal(w.settings.wrap,'ew');
 const i=5*W+W-1;assert.ok(neighbors(i).includes(5*W),'the east edge touches the west edge');assert.ok(!neighbors(5).includes(5+W*(H-1)),'north and south stay apart');
 assert.ok(Math.abs(gap(1,10,W-2,10)-3)<1e-9,'two places either side of the edge are three cells apart');
 assert.ok(seaLanes(w).some(l=>Math.abs(w.provinces[l.a].x-w.provinces[l.b].x)>W/2),'some sea lane crosses the joined edge');
 assert.equal(validate(w),true);
 for(let y=0;y<H;y++)assert.ok(w.height[y*W]<=0&&w.height[y*W+W-1]<=0,'open sea along the joined edge, never a cut through land');});

test('both edges joined; and a flat world keeps its edges; a saved world keeps its shape',()=>{
 const b=generate({seed:'wrap-b',count:100,wrap:'both'});assert.ok(neighbors(3).includes(3+W*(H-1)),'north touches south');assert.ok(neighbors(0).includes(W-1),'west touches east');
 const s={world:b,view:{},camera:{},selected:'p0'};s.sim=initSim(b,15);s.sim.game=initGame(b,s.sim);const text=encode(s);
 const f=generate({seed:'wrap-c',count:100});assert.equal(f.settings.wrap,'none');assert.ok(!neighbors(0).includes(W-1));assert.ok(Math.abs(gap(1,10,W-2,10)-(W-3))<1e-9);
 const back=decode(text);assert.equal(back.world.settings.wrap,'both');assert.ok(neighbors(0).includes(W-1),'loading a joined world joins the edges again');setWrap('none');});

test('closed borders never bar the sea: an army hemmed in by land takes ship from its own coast',()=>{
 const w=generate({seed:'sail',count:100}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);const g=s.sim.game,P=w.provinces,S=seas(w);
 // find a coastal province and a coastal target on the same sea, with every land route closed
 let found=null;
 for(let a=0;a<P.length&&!found;a++){if(!S.of[a].length)continue;const owner=sovereign(w,a);
  for(const b of new Set(S.of[a].flatMap(k=>S.on[k]))){if(sovereign(w,b)===owner)continue;
   // close everything foreign except the target itself
   const shut=i=>i!==b&&sovereign(w,i)!==owner;const land=pathTo(w,a,b,()=>false);if(!land||land.length<3)continue;
   if(land.slice(0,-1).some(shut)){found={a,b,owner,shut};break;}}}
 assert.ok(found,'the world has a coastal realm whose road to another coast runs through foreign land');
 const {a,b,shut}=found,path=pathTo(w,a,b,shut);
 assert.ok(path&&path[path.length-1]===b,'a route was found');
 assert.ok(path.slice(0,-1).every(i=>!shut(i)),'it never sets foot on closed land');
 let p=a;assert.ok(path.some(n=>{const sea=isSea(w,p,n);p=n;return sea;}),'it goes part of the way by sea');
 void closedTo;void g;});

import {startCampaign} from '../src/game.ts';import {appoint,candidates,councilMonth} from '../src/council.ts';import {addEvent} from '../src/sim.ts';
test('when a minister dies the player is told who, how, and what it means, and the clock stops',()=>{
 setWrap('none');const w=generate({seed:'minister',count:100}),s={world:w,view:{},camera:{},selected:'p0'};s.sim=initSim(w,15);const g=s.sim.game=initGame(w,s.sim);
 startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const q=candidates(s,'steward')[0].q;appoint(s,'steward',q.id);
 q.d=s.sim.day;addEvent(s.sim,s.sim.day,'death',q.p,[q.id],`${q.n} ${q.f} died in ${w.provinces[q.p].name} aged 61 of a fever.`);
 s.sim.day+=30;councilMonth(s);
 const n=g.notices.find(x=>x.kind==='council'&&x.text.includes('Minister of Coin and Works'));
 assert.ok(n,'there is a notice');assert.ok(n.urgent,'it stops the clock');assert.match(n.text,/has died aged 61 of a fever/);assert.match(n.text,/appoint a new Minister of Coin and Works/);
 assert.ok(!g.officers.steward,'the seat is empty');});

import {advanceGame,playerRoot,capitalOf} from '../src/game.ts';import {raiseArmy,declareWar,neighboursOfRealm,ensureWar,maxRaise} from '../src/war.ts';
test('a general given command moves within days, not at the end of the month',()=>{
 setWrap('none');const w=generate({seed:'general',count:100}),s={world:w,view:{},camera:{},selected:'p0'};s.sim=initSim(w,15);const g=s.sim.game=initGame(w,s.sim);
 startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});const pr=playerRoot(w,g),cap=capitalOf(w,g,pr);g.treasury[cap]+=50000;
 const A=raiseArmy(s,cap,Math.min(300,maxRaise(w,g,s.sim,cap)));declareWar(s,pr,neighboursOfRealm(w,pr)[0],'border');g.player.general=true;
 while(s.sim.day%30!==1)advanceGame(s,1);const month=Math.floor(s.sim.day/30);
 advanceGame(s,6);assert.equal(Math.floor(s.sim.day/30),month,'still the same month');
 const a=ensureWar(g).armies.find(x=>x.id===A.id);assert.ok(a&&(a.path.length>0||a.at!==cap||a.siege>0),'the general has already given the army orders');});

import {canFight} from '../src/war.ts';import {neighboursOfRealm as nor} from '../src/war.ts';
test('a realm across the water can be fought: colonies are taken by sea',()=>{
 setWrap('none');const w=generate({seed:'colony',count:100,pattern:'Mixed continents'}),S=seas(w),own=i=>sovereign(w,i);const roots=[...new Set(w.provinces.map((_,i)=>own(i)))];
 let pair=null;for(const a of roots){const near=new Set(nor(w,a));const b=roots.find(b=>b!==a&&!near.has(b)&&w.provinces.some((_,i)=>own(i)===a&&S.to[i].some(j=>own(j)===b)));if(b){pair=[a,b];break;}}
 assert.ok(pair,'some realm is reachable only by sea');assert.ok(canFight(w,pair[0],pair[1]),'reachable by ship means it can be fought');
 const inland=roots.find(a=>w.provinces.every((_,i)=>own(i)!==a||!S.of[i].length));if(inland){const far=roots.find(b=>b!==inland&&!nor(w,inland).includes(b));if(far)assert.ok(!canFight(w,inland,far),'a landlocked realm cannot reach a distant one');}});

import {declareWar as declare,canFight as reach} from '../src/war.ts';import {conquered} from '../src/offices.ts';
test('a war where neither side can reach the other goes quiet after six months: still declared, ignored, borders unchanged',()=>{
 setWrap('none');const w=generate({seed:'colony',count:100,pattern:'Mixed continents'}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);
 const own=i=>sovereign(w,i),roots=[...new Set(w.provinces.map((_,i)=>own(i)))];let pair=null;
 for(const a of roots){const b=roots.find(b=>b!==a&&!reach(w,a,b)&&!reach(w,b,a));if(b){pair=[a,b];break;}}
 if(!pair)return; // every realm can reach every other on this world
 const before=w.provinces.map((_,i)=>own(i)).join();const wr=declare(s,pair[0],pair[1],'border');assert.ok(wr);
 advanceGame(s,30*8);const W=s.sim.game.war,x=W.wars.find(v=>v.a===pair[0]&&v.b===pair[1]&&v.why==='border');
 assert.ok(x.open,'no peace is made');assert.ok(x.quiet,'the war is ignored');assert.equal(s.world.provinces.map((_,i)=>sovereign(s.world,i)).join(),before);});
test('conquered subjects drift to the capital and spill into the next districts, carrying their ways',()=>{
 setWrap('none');const w=generate({seed:'drift',count:100}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);const g=s.sim.game,rt=sovereign(w,0);
 const mine=w.provinces.map((_,i)=>i).filter(i=>sovereign(w,i)===rt),cap=capitalOf(w,g,rt),far=mine.find(i=>i!==cap&&w.provinces[i].population>=400);if(far===undefined)return;
 conquered(s,[far],rt);const d=w.provinces[far].shares.findIndex(Boolean),k=w.provinces[far].shares[d].indexOf(Math.max(...w.provinces[far].shares[d]));
 const was=w.provinces[cap].shares[d][k];advanceGame(s,30*24);const now=s.world.provinces[capitalOf(s.world,g,rt)]?.shares[d][k];
 if(sovereign(s.world,far)===rt&&now!==undefined)assert.ok(now>=was-1e-9,'the capital takes on a little of the conquered people');});

import {splitHost} from '../src/war.ts';
test('an army can be split, by a chosen number of soldiers, into two that stand in the same place',()=>{
 setWrap('none');const w=generate({seed:'split',count:100}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);
 const a=raiseArmy(s,0,200);const before=a.str;assert.throws(()=>splitHost(s,a.id,before),/between 1/);
 const b=splitHost(s,a.id,80);assert.equal(b.str,80);assert.equal(a.str,before-80);assert.equal(b.at,a.at);assert.notEqual(b.id,a.id);
 assert.equal(b.morale,a.morale);const c=splitHost(s,a.id,30);assert.notEqual(c.name,b.name);});

import {wishOf,wishText} from '../src/wishes.ts';
test('a held people weigh what is worth it: many and unwatched want independence, a small people beside a giant stays',()=>{
 setWrap('none');const w=generate({seed:'wish',count:100}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);const g=s.sim.game;
 const rt=sovereign(w,0),cap=capitalOf(w,g,rt),i=w.provinces.findIndex((_,k)=>k!==cap&&sovereign(w,k)===rt);if(i<0)return;
 g.subject={[i]:{of:rt,since:0}};const base=wishOf(s,rt,[i]);assert.ok(['citizens','free','stay'].includes(base.want));assert.match(wishText(base),/^They (want|are content)/);
 w.provinces[i].population=w.provinces.filter((_,k)=>sovereign(w,k)===rt).reduce((t,p)=>t+p.population,0)*20;
 assert.equal(wishOf(s,rt,[i]).want,'free','a people twenty times the rest of the realm want to stand alone');});

import {cheered} from '../src/war.ts';import {rallyWorth,rallyMonth} from '../src/deals.ts';import {opinion as op,addOpinion as addOp} from '../src/events.ts';
test('fighting a realm pleases its enemies, and courts at war talk others who hate the foe into joining',()=>{
 setWrap('none');const w=generate({seed:'rally',count:100}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);const g=s.sim.game,own=i=>sovereign(s.world,i);
 const roots=[...new Set(w.provinces.map((_,i)=>own(i)))];const a=roots[0],b=nor(w,a).find(x=>x!==a);const z=roots.find(x=>x!==a&&x!==b&&reach(w,x,b));assert.ok(b&&z);
 addOp(g,z,b,-80);const before=op(g,z,a);cheered(s,a,b,6,false);assert.ok(op(g,z,a)>before,'the enemy of my enemy is my friend');
 assert.ok(rallyWorth(s,z,a,b)>rallyWorth(s,roots.find(x=>x!==a&&x!==b&&x!==z&&reach(w,x,b)&&op(g,x,b)>=0)??z,a,b)-1e-9);
 declare(s,a,b,'border');addOp(g,z,a,60);const W=s.sim.game.war;const wr=W.wars.find(x=>x.open&&x.a===a&&x.b===b);
 for(let k=0;k<40&&!W.wars.some(x=>x.open&&x.a===z&&x.b===b);k++){s.sim.day+=30*4;rallyMonth(s);}
 assert.ok(W.wars.some(x=>x.open&&x.a===z&&x.b===b&&x.joint===a)||rallyWorth(s,z,a,b)<=0,'a court that hates the foe, likes the asker and can reach it joins');});

import {regard,regardSummary} from '../src/regions.ts';
test('what one region thinks of another: kin are warm, a realm at war is hated, and every view carries its reasons',()=>{
 setWrap('none');const w=generate({seed:'regard',count:100}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);const g=s.sim.game;
 const a=sovereign(w,0),b=nor(w,a)[0],i=w.provinces.findIndex((_,k)=>sovereign(w,k)===a),j=w.provinces.findIndex((_,k)=>sovereign(w,k)===b);
 const before=regard(s,i,j);assert.ok(before.v>=-100&&before.v<=100&&before.why.length>0);
 declare(s,a,b,'border');const after=regard(s,i,j);assert.ok(after.v<before.v-30,'war makes them hate each other');assert.ok(after.why.some(x=>/war/.test(x.t)));
 const sum=regardSummary(s,i);assert.ok(sum.best.every(x=>!sum.worst.some(y=>y.k===x.k)),'nobody is both liked and disliked');});

import {adjacency as adjOf} from '../src/sim.ts';
test('peoples live in clear homelands: most provinces are one people, mixing happens at the borders, very mixed places are rare',()=>{
 setWrap('none');const w=generate({seed:'mix-a',count:200}),adj=adjOf(w),d=2,P=w.provinces;
 const top=i=>P[i].shares[d].indexOf(Math.max(...P[i].shares[d])),groups=i=>P[i].shares[d].filter(v=>v>=.1).length,border=i=>adj[i].some(j=>top(j)!==top(i));
 const mixed=P.map((_,i)=>i).filter(i=>groups(i)>=2);
 assert.ok(P.filter((_,i)=>Math.max(...P[i].shares[d])>=.9).length>=P.length*.6,'most provinces are one people');
 assert.ok(mixed.filter(border).length>=mixed.length*.85,'mixing is at the borders');
 assert.ok(P.filter((_,i)=>groups(i)>=3).length<=P.length*.05,'highly diverse provinces are rare');});

import {credibility} from '../src/oaths.ts';import {makePeace as peace} from '../src/war.ts';
test('a truce can be broken, at the cost of your word and your neighbours\' regard',()=>{
 setWrap('none');const w=generate({seed:'truce',count:100}),s={world:w};s.sim=initSim(w,15);s.sim.game=initGame(w,s.sim);const g=s.sim.game;
 const a=sovereign(w,0),b=nor(w,a)[0];const wr=declare(s,a,b,'border');advanceGame(s,40);peace(s,wr.id);
 const cred=credibility(g,a);const again=declare(s,a,b,'border');assert.ok(again,'the war is allowed');assert.ok(credibility(g,a)<cred,'their word is worth less');});
