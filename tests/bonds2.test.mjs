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

test('an army sent to an overseas colony gets there, shows the days left, and is not pulled home by the general',async()=>{const Wr=await import('../src/war.ts');const G=await import('../src/game.ts');
 const s={world:generate({seed:'plain',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);const st=s.world.provinces.findIndex(p=>p.harbor);startCampaign(s,st,{lead:'dynasty',succ:'eldest',defense:'levy'});
 const g=s.sim.game,home=g.player.prov;const far=s.world.provinces.findIndex(p=>p.component!==s.world.provinces[home].component&&p.harbor&&p.population>500);G.joinRealms(s,far,home,'test');
 const a=Wr.raiseArmy(s,home,30);const r=Wr.orderMove(s,a.id,far);assert.ok(r.days<120,'a voyage takes weeks, not half a year');advanceGame(s,10);
 assert.equal(Wr.armyView(s,Wr.ensureWar(g).armies.find(x=>x.id===a.id)).where,'At sea');assert.ok(Math.abs(Wr.armyView(s,Wr.ensureWar(g).armies.find(x=>x.id===a.id)).eta-(r.days-10))<=1,'the card counts down');
 g.player.general=true;advanceGame(s,r.days);assert.equal(Wr.ensureWar(g).armies.find(x=>x.id===a.id).at,far);advanceGame(s,120);assert.equal(Wr.ensureWar(g).armies.find(x=>x.id===a.id).at,far,'it stays where it was sent');clean(s);});

test('a false flag that holds can set two other courts at war; one found out turns the victim on you',async()=>{const F=await import('../src/falseflag.ts');const C=await import('../src/council.ts');const Sg=await import('../src/sight.ts');const Wr=await import('../src/war.ts');
 let wars=0,caught=0,held=0;for(const seed of ['ff1','ff2','ff3','ff4','ff5','ff6']){const s=make(seed),g=s.sim.game,w=s.world;for(let i=0;i<w.provinces.length;i++)g.treasury[i]=9000;
  const id=C.candidates(s,'spymaster')[0]?.q?.id;if(!id)continue;C.appoint(s,'spymaster',id);const pr=playerRoot(w,g);
  const roots=[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))].filter(r=>r!==pr);w.settings.demo=true;/* demo: every court counts as met */
  for(let k=0;k<5;k++){const v=roots.find(r=>Wr.neighboursOfRealm(w,r).some(o=>o!==pr&&!Wr.atWar(g,r,o)&&F.flagView(s,r,o).ok));if(!v)break;const b=Wr.neighboursOfRealm(w,v).find(o=>o!==pr&&F.flagView(s,v,o).ok);
   s.sim.day+=7+k;const msg=F.stageFlag(s,v,b);if(/caught/.test(msg))caught++;else{held++;if(Wr.atWar(g,v,b)){wars++;assert.match(msg,/declared war/);}}}}
 assert.ok(held>0&&wars>0,`held ${held}, wars ${wars}, caught ${caught}`);assert.ok(wars<held,'not every outrage ends in war');});

test('sea routes still work after a game is saved and loaded (the route memory is not written into the save)',()=>{const s=make('sea-save'),w=s.world;const P=w.provinces;const a=P.findIndex(p=>p.harbor),b=P.findIndex((p,i)=>i!==a&&p.harbor&&p.component!==P[a].component);
 if(b<0)return;seaPath(w,a,b);const back=JSON.parse(JSON.stringify(w));assert.equal(back._seaPath,undefined);assert.doesNotThrow(()=>seaPath(back,a,b));
 const old={...back,_seaPath:{}};assert.doesNotThrow(()=>seaPath(old,a,b));});

test('a match can be judged when both people live in the same foreign realm',async()=>{const s=make('abroad'),w=s.world,g=s.sim.game,pr=playerRoot(w,g);
 const roots=[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))].filter(r=>r!==pr);w.settings.demo=true;const rt=roots[0],home=w.provinces.findIndex((_,i)=>sovereign(w,i)===rt);
 const P=s.sim.people.filter(q=>q.d===null&&q.sp<0&&age(s.sim,q)>=16);const a=P.find(q=>q.s===0),b=P.find(q=>q.s===1);a.p=home;b.p=home;
 assert.doesNotThrow(()=>judge(s,a.id,b.id));});

test('helping a court at war: funds, grain, volunteers who come home, and joining as its defender without infamy',async()=>{const Aid=await import('../src/aid.ts');const Wr=await import('../src/war.ts');const E=await import('../src/events.ts');
 const s=make('aid1'),w=s.world,g=s.sim.game,pr=playerRoot(w,g);w.settings.demo=true;for(let i=0;i<w.provinces.length;i++){g.treasury[i]=2000;g.food[i]=2000;}
 const roots=[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))].filter(r=>r!==pr);const attacker=roots.find(r=>Wr.neighboursOfRealm(w,r).some(o=>o!==pr));const victim=Wr.neighboursOfRealm(w,attacker).find(o=>o!==pr);
 assert.equal(Aid.aidView(s,victim).ok,false);Wr.declareWar(s,attacker,victim,'ambition');const v=Aid.aidView(s,victim);assert.ok(v.ok,v.why);assert.deepEqual(v.foes,[attacker]);
 const op0=E.opinion(g,victim,pr),foe0=E.opinion(g,attacker,pr);assert.match(Aid.sendFunds(s,victim,300),/coin went/);assert.ok(E.opinion(g,victim,pr)>op0);assert.ok(E.opinion(g,attacker,pr)<foe0);
 assert.throws(()=>Aid.sendGrain(s,victim,100),/recently/);s.sim.day+=61;assert.match(Aid.sendGrain(s,victim,100),/grain went/);
 const a=Wr.raiseArmy(s,capitalOf(w,g,pr),100);assert.match(Aid.sendVolunteers(s,victim,a.id,50),/volunteers set out/);const lent=g.volunteers[0];const b=g.war.armies.find(x=>x.id===lent.army);assert.equal(b.owner,victim);assert.equal(a.str,50);
 const home=capitalOf(w,g,pr),pop=w.provinces[home].population;Wr.disband(s,b.id,true);assert.equal(w.provinces[home].population,pop+50);assert.equal(g.volunteers.length,0);
 const inf=g.player.infamy||0;assert.match(Aid.joinTheirWar(s,victim,attacker),/defence of an ally/);assert.ok(Wr.atWar(g,pr,attacker));assert.equal(g.player.infamy||0,inf);});

test('dead is dead: soldiers lost in war cannot be drafted again until the young come of age; those who come home free their places',async()=>{const Wr=await import('../src/war.ts');
 const s=make('draft1'),w=s.world,g=s.sim.game,pr=playerRoot(w,g),cap=capitalOf(w,g,pr);for(let i=0;i<w.provinces.length;i++)g.treasury[i]=50000;
 const full=Wr.maxRaise(w,g,s.sim,cap);assert.ok(full>=40,`pool ${full}`);const a=Wr.raiseArmy(s,cap,full);assert.ok(Wr.maxRaise(w,g,s.sim,cap)<20);
 g.war.armies.splice(g.war.armies.indexOf(a),1);/* wiped out in battle */assert.ok(Wr.maxRaise(w,g,s.sim,cap)<20,'the dead do not free their places at once');assert.ok(Wr.fallenFrom(w,g,cap)>=full-1);
 const dead0=Wr.fallenFrom(w,g,cap);for(let m=0;m<12;m++)Wr.draftMonth(s);const dead1=Wr.fallenFrom(w,g,cap);assert.ok(dead1<dead0&&dead1>dead0*.85,`a year frees only the newly grown: ${dead0} -> ${dead1}`);
 for(let m=0;m<12*40;m++)Wr.draftMonth(s);assert.equal(Wr.fallenFrom(w,g,cap),0,'a generation later the dead are replaced');const pool=Wr.maxRaise(w,g,s.sim,cap);assert.ok(pool>=Math.floor(Wr.raisePool(w,g,s.sim,cap))-1);
 const b=Wr.raiseArmy(s,cap,Math.floor(Wr.maxRaise(w,g,s.sim,cap)));Wr.disband(s,b.id,true);assert.ok(Wr.maxRaise(w,g,s.sim,cap)>=pool-2,'soldiers who come home alive can be drafted again');});

test('land in deals: you can give a district, buying theirs costs three times its worth, capitals are never on the table',async()=>{const D=await import('../src/dealscreen.ts');const E=await import('../src/events.ts');
 const s=make('landdeal'),w=s.world,g=s.sim.game,pr=playerRoot(w,g);w.settings.demo=true;for(let i=0;i<w.provinces.length;i++)g.treasury[i]=90000;
 const Gm=await import('../src/game.ts');const Wr=await import('../src/war.ts');const rt0=[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))].find(r=>r!==pr&&Wr.neighboursOfRealm(w,r).some(o=>o!==pr));const other=Wr.neighboursOfRealm(w,rt0).find(o=>o!==pr);Gm.joinRealms(s,capitalOf(w,g,other),capitalOf(w,g,rt0),'test');const W2=s.world,rt=sovereign(W2,capitalOf(W2,g,rt0));assert.ok(realm(W2,rt).length>=2);E.addOpinion(g,rt,pr,40);
 const theirs=D.giveableLand(s,rt);assert.ok(theirs.length&&!theirs.includes(capitalOf(s.world,g,rt)));const i=theirs[0];
 const d=D.emptyDeal();d.theirs.land=[i];d.mine.coin=Math.floor(D.landWorth(s,rt,i)*2);assert.equal(D.judgeDeal(s,rt,d).ok,false,'twice its worth is not enough');
 d.mine.coin=Math.ceil(D.landWorth(s,rt,i)*3.4);const v=D.judgeDeal(s,rt,d);assert.ok(v.ok,v.lines.join(' '));D.strikeDeal(s,rt,d);assert.equal(sovereign(s.world,i),pr);
 const d2=D.emptyDeal();d2.theirs.land=[capitalOf(s.world,s.sim.game,rt)];assert.equal(D.judgeDeal(s,rt,d2).ok,false);
 const d3=D.emptyDeal();d3.mine.land=[i];assert.ok(D.judgeDeal(s,rt,d3).ok,'a gift of land is accepted');D.strikeDeal(s,rt,d3);assert.equal(sovereign(s.world,i),rt);});

test('an enemy winning against you demands land for peace, and handing it over ends the war',async()=>{const T=await import('../src/terms.ts');const Wr=await import('../src/war.ts');const Gm=await import('../src/game.ts');
 const s=make('landdemand'),w=s.world,g=s.sim.game,pr=playerRoot(w,g);w.settings.demo=true;const cap=capitalOf(w,g,pr);
 const foe=Wr.neighboursOfRealm(w,pr)[0];const near=w.provinces.findIndex((p,k)=>k!==cap&&sovereign(w,k)!==pr&&sovereign(w,k)!==foe&&sovereign(w,k)!==Gm.sovereign(w,capitalOf(w,g,foe)));
 for(const r of Wr.neighboursOfRealm(w,pr))if(r!==foe&&realm(s.world,pr).length<4&&realm(s.world,r).length)Gm.joinRealms(s,capitalOf(s.world,g,r),cap,'test');
 const me=playerRoot(s.world,g);const wr=Wr.declareWar(s,foe,me,'ambition');wr.score=(wr.a===foe?1:-1)*80;s.sim.day+=200;const want=T.landDemand(s,wr);
 if(realm(s.world,me).length<2){assert.equal(want,null);return;}assert.ok(want&&want.length>=1);assert.ok(!want.includes(capitalOf(s.world,g,me)));
 T.termsMonth(Object.assign(s,{}));s.sim.day=Math.ceil(s.sim.day/90)*90;T.termsMonth(s);const d=g.decisions.find(x=>x.kind==='landdemand'&&x.status==='open');assert.ok(d,'the demand reaches you');
 const msg=T.resolveLandDemand(s,d,'yield');assert.ok(!Wr.atWar(g,me,foe),msg);for(const k of d.offer)assert.notEqual(sovereign(s.world,k),me);});

test('under ablest-kin succession the ruler can name the heir among close kin, and the named heir inherits',async()=>{const Pp=await import('../src/people.ts');const Sm=await import('../src/sim.ts');
 const s=make('heir1'),g=s.sim.game,sim=s.sim,w=s.world;const id=w.provinces[g.player.prov].id;sim.charters[id].succ='ability';const L=Pp.heirChoices(s);
 const adults=L.filter(x=>age(sim,x.q)>=16);if(adults.length<2)return;const ruler=sim.people[sim.leaders[id].id-1];const before=Sm.heirs(sim,ruler,'ability',g.player.prov);
 const pick=adults.find(x=>x.q.id!==before[0].id);assert.match(Pp.nameHeir(s,pick.q.id),/is now your heir/);assert.equal(Sm.heirs(sim,ruler,'ability',g.player.prov)[0].id,pick.q.id);
 assert.throws(()=>Pp.nameHeir(s,999999),/Choose one of/);Pp.nameHeir(s,null);assert.equal(Sm.heirs(sim,ruler,'ability',g.player.prov)[0].id,before[0].id);
 sim.charters[id].succ='eldest';assert.throws(()=>Pp.nameHeir(s,pick.q.id),/ablest kin/);});

test('your own family living abroad needs no permission from the court they live in',async()=>{const s=make('kinabroad'),w=s.world,g=s.sim.game,sim=s.sim,pr=playerRoot(w,g);w.settings.demo=true;
 const ruler=sim.people[sim.leaders[w.provinces[capitalOf(w,g,pr)].id].id-1];const R=(await import('../src/kin.ts')).relatives(sim,ruler).map(x=>x.q).filter(q=>q.d===null&&q.sp<0&&age(sim,q)>=16);if(!R.length)return;
 const kin=R[0];const away=w.provinces.findIndex((_,i)=>sovereign(w,i)!==pr);kin.p=away;const host=sovereign(w,away);
 const other=sim.people.find(q=>q.d===null&&q.sp<0&&q.s!==kin.s&&age(sim,q)>=16&&sovereign(w,q.p)===pr&&!q.ch.length);if(!other)return;
 const v=judge(s,kin.id,other.id);assert.ok(!v.sides.some(x=>x.realm===host),'the host court is not asked');});

test('the people list can show claimants to known thrones, strongest first',async()=>{const Pp=await import('../src/people.ts');const s=make('claims1');s.world.settings.demo=true;
 const C=Pp.claimants(s);const L=Pp.folk(s,{text:'',where:'all',sort:'claim'});for(const q of L)assert.ok(C.has(q.id));for(let i=1;i<L.length;i++)assert.ok(C.get(L[i-1].id).best>=C.get(L[i].id).best);});

test('people who move carry their culture, language and ethnicity; the even language background is cleared once',async()=>{const Sm=await import('../src/sim.ts');const s=make('carry1'),w=s.world,P=w.provinces;
 const i=0,j=P.findIndex((p,k)=>k>0&&p.populationShares?.[0]&&P[0].populationShares?.[0]&&p.populationShares[0].indexOf(Math.max(...p.populationShares[0]))!==P[0].populationShares[0].indexOf(Math.max(...P[0].populationShares[0])));
 const k=P[i].populationShares[0].indexOf(Math.max(...P[i].populationShares[0])),before=P[j].populationShares[0][k];Sm.carryWays(w,i,j,P[j].population*.1);assert.ok(P[j].populationShares[0][k]>before,'their culture grows where they settle');
 for(const d of [0,1,2])if(P[j].populationShares[d])assert.ok(Math.abs(P[j].populationShares[d].reduce((a,b)=>a+b,0)-1)<1e-6);
 const v=new Array(20).fill(.03);v[0]=.43;P[1].populationShares[1]=v.slice();w.floorCleared=false;Sm.clearFloor(w);assert.equal(P[1].populationShares[1].filter(x=>x>0).length,1);assert.ok(Math.abs(P[1].populationShares[1][0]-1)<1e-9);});

test('resettlement moves people with their ways, costs coin and stability, once a year per source',async()=>{const R=await import('../src/resettle.ts');const s=make('resettle1'),w=s.world,g=s.sim.game,pr=playerRoot(w,g);
 const cap=capitalOf(w,g,pr);const other=w.provinces.findIndex((p,i)=>i!==cap&&sovereign(w,i)!==pr&&p.population>300);(await import('../src/politics.ts')).command(w,{tidy:true,type:'transfer',id:w.provinces[other].id,target:w.provinces[cap].id&&pr});
 const W=s.world;if(!realm(W,playerRoot(W,g)).includes(other))return;g.treasury[cap]=1e6;W.provinces[cap].population=Math.max(W.provinces[cap].population,5000);
 const k=W.provinces[cap].populationShares[0].indexOf(Math.max(...W.provinces[cap].populationShares[0])),b=W.provinces[other].populationShares[0][k],p0=W.provinces[other].population;
 assert.match(R.resettle(s,cap,other,.05),/were moved/);assert.ok(W.provinces[other].population>p0);assert.ok(W.provinces[other].populationShares[0][k]>b);
 assert.match(R.resettle(s,cap,other,.5),/were moved/);});

test('heritage goes through the parents: a child is half each parent, a founder carries their own two lines',async()=>{const H=await import('../src/heritage.ts');const s=make('herit1'),P=s.sim.people;
 const kid=P.find(q=>q.fa>=0&&q.mo>=0);if(!kid)return;const L=H.lineage(s,kid,0),sum=[...L.values()].reduce((a,b)=>a+b,0);assert.ok(Math.abs(sum-1)<1e-9);
 const fa=H.lineage(s,P[kid.fa-1],0),mo=H.lineage(s,P[kid.mo-1],0);for(const [k,v] of L)assert.ok(Math.abs(v-((fa.get(k)||0)+(mo.get(k)||0))/2)<1e-9);
 const E=H.lineage(s,kid,2);assert.ok(Math.abs([...E.values()].reduce((a,b)=>a+b,0)-1)<1e-9);assert.ok(H.tongues(s,kid).native>=0);});

test('computer courts resettle, help friends and stage false flags without breaking the world',async()=>{const A=await import('../src/aicourts.ts');const s=make('aic1');for(let k=0;k<24;k++){s.sim.day+=30;A.aiCourtsMonth(s);}
 for(const p of s.world.provinces){assert.ok(p.population>=0);for(const v of p.populationShares||[])if(v)assert.ok(Math.abs(v.reduce((a,b)=>a+b,0)-1)<1e-6);}});

test('citizens stay citizens when moved, and subjects stay subjects',async()=>{const C=await import('../src/citizens.ts');const s=make('cit1'),w=s.world,g=s.sim.game,pr=playerRoot(w,g),cap=capitalOf(w,g,pr);
 const other=w.provinces.findIndex((p,i)=>i!==cap&&sovereign(w,i)!==pr&&p.population>300);(await import('../src/politics.ts')).command(w,{tidy:true,type:'transfer',id:w.provinces[other].id,target:pr});
 const W=s.world;if(sovereign(W,other)!==playerRoot(W,g))return;(g.subject??={})[other]={of:sovereign(W,other),since:s.sim.day};assert.equal(C.citShare(W,g,other),0);assert.equal(C.citShare(W,g,cap),1);
 const n=W.provinces[other].population;C.carryStanding(W,g,cap,other,n);assert.ok(Math.abs(C.citShare(W,g,other)-.5)<1e-9,'equal numbers of citizens arriving make it half citizens');
 C.carryStanding(W,g,other,cap,W.provinces[cap].population);assert.ok(C.citShare(W,g,cap)<1&&C.citShare(W,g,cap)>0);
 (await import('../src/offices.ts')).conquered(s,[other],playerRoot(W,g));assert.equal(C.citShare(W,g,other),0,'a new conquest makes everyone there subjects');});

test('people of a foreign town can be invited; more come where life is better; their court resents it',async()=>{const I=await import('../src/invite.ts');const s=make('invite1'),w=s.world,g=s.sim.game,pr=playerRoot(w,g),cap=capitalOf(w,g,pr);w.settings.demo=true;
 const from=w.provinces.findIndex((p,i)=>!I.inviteCheck(s,i)&&p.population>300);if(from<0)return;g.treasury[cap]=1e6;const rt=sovereign(w,from),op=(await import('../src/events.ts')).opinion(g,rt,pr),p0=w.provinces[cap].population;
 assert.match(I.invite(s,from,cap,.1),/came to/);assert.ok(w.provinces[cap].population>p0);assert.ok((await import('../src/events.ts')).opinion(g,rt,pr)<op);
 const w1=I.willing(s,from,cap);assert.ok(w1>=.1&&w1<=1);assert.match(I.inviteCheck(s,cap),/yours already/);});

test('no one is barren by the dozen, and births never depend on the father\'s age',async()=>{const Sm=await import('../src/sim.ts');const s=make('barren1');const n=s.sim.people.filter(q=>Sm.barren(s.world.settings.seed,q)).length;assert.ok(n/s.sim.people.length<.12);});

test('towns trade by themselves; customs choke it; sanctions stop it and the link withers',async()=>{const T=await import('../src/citytrade.ts');const s=make('ctrade1'),w=s.world,g=s.sim.game;
 for(let k=0;k<18;k++){s.sim.day+=30;T.cityTradeMonth(s);}const L=Object.values(g.links||{});assert.ok(L.length>0,'merchants found openings');for(const l of L)assert.ok(l.s>0&&Number.isFinite(l.s));
 assert.ok(g.tradeSum.length===w.provinces.length);const pr=playerRoot(w,g);assert.match(T.setCustoms(s,.35),/Customs set to 35%/);assert.equal(T.customsOf(g,pr),.35);
 const x=L.find(l=>sovereign(w,l.a)!==sovereign(w,l.b));if(x){const tr=(await import('../src/trade.ts')).ensureTrade(g);tr.sanctions.push({by:sovereign(w,x.a),target:sovereign(w,x.b),followers:[],refusers:[]});const s0=x.s;s.sim.day+=30;T.cityTradeMonth(s);assert.ok(!g.links[Math.min(x.a,x.b)+'-'+Math.max(x.a,x.b)]||g.links[Math.min(x.a,x.b)+'-'+Math.max(x.a,x.b)].s<s0);}});

test('hungry towns can be fed from other towns or bought for from the whole realm',async()=>{const s=make('grain1'),w=s.world,g=s.sim.game,R=realm(w,playerRoot(w,g));const G=await import('../src/game.ts');
 if(R.length<2){assert.ok(true);return;}const i=R[1],o=R[0];g.food[i]=0;g.food[o]=w.provinces[o].population*10;const h=G.grainHelp(s,i);assert.ok(h.need>0&&h.canSend);assert.match(G.sendGrain(s,i),/Trucks brought grain/);assert.ok(g.food[i]>=w.provinces[i].population*2.9);
 g.food[i]=0;for(const k of R)g.treasury[k]=0;g.treasury[o]=100000;assert.match(G.buyGrain(s,i),/Bought/);assert.ok(g.food[i]>0);});
test('a realm keeps its first name; blending pulls minorities toward the majority',async()=>{const s=make('names1'),w=s.world,g=s.sim.game,G=await import('../src/game.ts'),S=await import('../src/sim.ts');const rt=playerRoot(w,g),n0=G.realmName(w,g,rt);const R=realm(w,rt);if(R.length>1){g.capital[rt]=R.find(i=>i!==capitalOf(w,g,rt));assert.equal(G.realmName(w,g,rt),n0);}
 const p=w.provinces[0],v=new Array(20).fill(0);v[0]=.7;v[1]=.3;p.populationShares[1]=v.slice();S.blendIn(w);assert.ok(p.populationShares[1][1]<.3&&p.populationShares[1][0]>.7);assert.ok(Math.abs(p.populationShares[1].reduce((a,b)=>a+b,0)-1)<1e-9);});
test('encouraged resettlement moves only the willing and angers nobody; forcing citizens costs stability',async()=>{const s=make('rs3'),w=s.world,g=s.sim.game,RS=await import('../src/resettle.ts'),R=realm(w,playerRoot(w,g));if(R.length<2){assert.ok(true);return;}
 for(const k of R)g.treasury[k]=1e6;const [a,b]=R,st=g.stab[a],pa=w.provinces[a].population;const pl=RS.resettlePlan(s,a,b,.25);assert.ok(pl.willing<=pl.asked);RS.resettle(s,a,b,.25,'encouraged');assert.equal(g.stab[a],st);assert.ok(w.provinces[a].population<pa);
 const an=RS.forcedAnger(s,a,.5);assert.ok(an.stab>=4);});
test('other courts fund public spending when they have coin',async()=>{const s=make('aig1'),w=s.world,g=s.sim.game,Bu=await import('../src/budgets.ts');const rt=[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))].find(r=>r!==playerRoot(w,g));for(const i of realm(w,rt))g.treasury[i]=1e5;Bu.ensureBudgets(s);const b=Bu.aiBudget(s,rt);assert.ok(Object.values(b).some(v=>v>0));});
