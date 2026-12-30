import test from 'node:test';import assert from 'node:assert/strict';
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,sovereign,realm,capitalOf,playerRoot} from '../src/game.ts';
import * as F from '../src/faith.ts';
import {variety,childSigil,rootSigil} from '../src/sigil.ts';
const make=(seed='f1',count=100)=>{const s={world:generate({seed,count})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);return s;};
const clean=s=>[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];
const camp=(seed)=>{const s=make(seed);startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});F.ensureRel(s);return s;};
const followers=(s,i,d)=>(s.sim.game.rel.f[i][d]||0)*s.world.provinces[i].population;

test('splits make distinct denominations that keep their ancestry forever; names follow the rules; symbols inherit',()=>{const s=camp('tree1'),g=s.sim.game,w=s.world;
 const a=F.foundReligion(s,0,'a test prophet');const far=w.provinces.map((_,i)=>i).sort((x,y)=>Math.abs(w.provinces[y].x-w.provinces[0].x)-Math.abs(w.provinces[x].x-w.provinces[0].x))[0];
 const b=F.splitDenomination(s,a.id,far,'regional','a teacher');const c=F.splitDenomination(s,b.id,(far+1)%w.provinces.length,'reform','a reformer');const d=F.splitDenomination(s,c.id,(far+2)%w.provinces.length,'doctrine','a scholar');
 const e=F.splitDenomination(s,d.id,(far+3)%w.provinces.length,'succession','a rival');
 for(const f of [b,c,d,e]){assert.ok(f.name.endsWith(a.name),'every denomination keeps the original religion\'s name: '+f.name);assert.ok(f.desc.length<=2,'at most two words before it');assert.ok(f.name.split(' ').length<=a.name.split(' ').length+2);}
 assert.match(b.desc[0],/^(Eastern|Western)$/,'the first split is Eastern or Western');assert.ok(!/(Eastern|Western)/.test(c.name)||c.desc[0]!==b.desc[0],'a child does not just add its parent\'s words');
 assert.equal(new Set(g.faiths.map(f=>f.name)).size,g.faiths.length,'every name is distinct');
 assert.deepEqual(F.chain(g,e.id),[e.id,d.id,c.id,b.id,a.id],'the line back to the original religion is kept');assert.equal(e.root,a.id);assert.equal(e.gen,4);
 // a symbol keeps at least its first part from the original, and changes something
 for(const f of [b,c,d,e]){const par=g.faiths[f.parent];assert.deepEqual(f.sym.e[0],par.sym.e[0]);assert.notDeepEqual(JSON.stringify(f.sym),JSON.stringify(par.sym));assert.ok(f.sym.e.length<=6);}
 const v=variety(rootSigil('fam1'),800);assert.ok(v>=150,'one family has a few hundred possible symbols each generation, got '+v);
 // extinction keeps the record and the descendants go on
 for(let i=0;i<w.provinces.length;i++){delete g.rel.f[i][c.id];}F.convert(s,5,e.id,.2);advanceGame(s,31);
 assert.ok(g.faiths[c.id].extinct,'a denomination with no living followers is extinct');assert.ok(!g.faiths[e.id].extinct,'its descendant lives on');assert.deepEqual(F.chain(g,e.id).slice(0,3),[e.id,d.id,c.id]);
 const C=F.census(s);let fam=0;for(const f of g.faiths)if(f.root===a.id)fam+=C.tot[f.id]||0;assert.ok(Math.abs(fam-C.fam[a.id])<1e-6,'the family total is the sum of its branches, nothing counted twice');});

test('religious proximity: close kin see one faith, distant cousins another religion; views are one-sided; rivalry is separate',()=>{const s=camp('kin1'),g=s.sim.game;const a=F.foundReligion(s,0,'p');
 const b=F.splitDenomination(s,a.id,3,'regional','x'),c=F.splitDenomination(s,a.id,6,'regional','y');
 let L=b,R2=c;for(let k=0;k<6;k++){L=F.splitDenomination(s,L.id,(10+k)%100,'regional','l'+k);R2=F.splitDenomination(s,R2.id,(20+k)%100,'regional','r'+k);}
 // second cousins (common great-grandparent)
 const sc1=F.splitDenomination(s,F.splitDenomination(s,b.id,30,'regional','s1').id,31,'regional','s2'),sc2=F.splitDenomination(s,F.splitDenomination(s,c.id,32,'regional','s3').id,33,'regional','s4');
 assert.equal(F.kin(g,sc1.id,sc2.id).deg,2);assert.ok(F.perceive(g,sc1.id,sc2.id)>=.45&&F.perceive(g,sc2.id,sc1.id)>=.45,'second cousins still see a branch of the same religion');
 assert.ok(F.kin(g,L.id,R2.id).deg>=6);assert.equal(F.seenAs(F.perceive(g,L.id,R2.id),true),'another religion','sixth cousins have drifted into another religion');assert.equal(F.seenAs(F.perceive(g,R2.id,L.id),true),'another religion');
 const views=[];for(let k=0;k<12;k++){const x=F.splitDenomination(s,b.id,70+k,'regional','v'+k);views.push(F.perceive(g,x.id,L.id));}assert.ok(Math.max(...views)-Math.min(...views)>.05,'faiths at the same distance judge it differently');
 const far=[a];for(let k=0;k<6;k++)far.push(F.splitDenomination(s,far.at(-1).id,(80+k)%100,'regional','f'+k));assert.equal(F.kin(g,far[6].id,a.id).steps,6);assert.ok(F.perceive(g,far[1].id,a.id)>.75&&F.perceive(g,far[3].id,a.id)>=.45,'a few steps down the line is still the same religion');assert.ok(F.perceive(g,far[6].id,a.id)<.35,'six steps down the line it is at the edge of being another religion');
 const kid=F.splitDenomination(s,a.id,40,'doctrine','z');assert.ok(F.perceive(g,kid.id,a.id)>F.perceive(g,a.id,kid.id),'a fresh offshoot sees its parent more kindly than the parent sees it');
 assert.ok(F.hostility(g,a.id,kid.id)>.2,'parent and fresh offshoot compete for the same faithful');
 const other=F.foundReligion(s,50,'q');assert.equal(F.seenAs(F.perceive(g,a.id,other.id),false),'another religion');});

test('a branch that drifts far enough becomes a religion of its own; its ancestry is kept and its own branches follow it',()=>{const s=camp('apart1'),g=s.sim.game;const a=F.foundReligion(s,0,'p');
 let L=a;for(let k=0;k<4;k++)L=F.splitDenomination(s,L.id,(10+k)%100,'regional','l'+k);const mid=g.faiths[L.parent];
 F.separateYear(s,F.census(s));assert.ok(!g.faiths.some(f=>f.own),'close kin stay one religion');assert.equal(F.rootOf(g,L.id),a.id);
 L.doc=a.doc.map(v=>v>=0?-1:1);g.rel.ver++;const old=L.name;F.separateYear(s,F.census(s));
 assert.ok(L.own,'far enough apart in descent and doctrine, it is a religion of its own');assert.equal(F.rootOf(g,L.id),L.id);assert.notEqual(L.name,old);assert.ok(L.aka.includes(old),'the old name is remembered');
 assert.equal(F.originOf(g,L.id),a.id,'its original religion never changes');assert.equal(L.parent,mid.id);assert.ok(F.kin(g,L.id,a.id).common===a.id,'the common ancestor is still known');
 assert.equal(F.rootOf(g,mid.id),a.id,'its parent stays in the old religion');assert.equal(F.seenAs(F.perceive(g,L.id,a.id),F.rootOf(g,L.id)===F.rootOf(g,a.id)),'another religion');
 const kid=F.splitDenomination(s,L.id,60,'regional','k');assert.equal(F.rootOf(g,kid.id),L.id,'a branch of the new religion belongs to it');assert.ok(kid.name.endsWith(L.base),'and is named after it');
 g.rel.law[playerRoot(s.world,g)]=F.lawOf(g,playerRoot(s.world,g));const law=F.lawOf(g,playerRoot(s.world,g));law.mode='one';law.fam=true;law.off=a.id;assert.ok(!F.isOfficial(g,law,L.id)&&F.isOfficial(g,law,mid.id),'a state religion by family no longer covers it');
 assert.deepEqual(clean(s),[]);});

test('the custodian of a seat leans on its head: blessings, condemnations, offerings, a new head, endowments; holy places matter',()=>{const s=camp('cust1'),w=s.world,g=s.sim.game,me=playerRoot(w,g),cap=capitalOf(w,g,me);
 const f=F.foundReligion(s,cap,'p');f.struct='hierarchy';f.seat=cap;f.leader={n:'Old Head',corrupt:.2,born:s.sim.day-40*360};F.convert(s,cap,f.id,.6);for(const i of realm(w,me))g.treasury[i]=1e6;
 const kept=F.custodyOf(s,me);assert.equal(kept.length,1);assert.equal(kept[0].d,f.id);assert.ok(kept[0].acts.find(a=>a.k==='offerings').no,'no offerings to take before pilgrims come');
 const legit0=f.legit;F.custodyAct(s,me,f.id,'bless');assert.ok(F.faithMoodTerms(s,cap).some(([t,v])=>/blessed/.test(t)&&v>0),'the blessing gladdens the faithful');assert.ok(F.custodyRefusal(s,me,f.id,'bless'),'not again at once');
 const other=w.provinces.findIndex((p,i)=>sovereign(w,i)!==me&&p.population>500),them=sovereign(w,other);F.convert(s,other,f.id,.5);const op0=g.opinion?.[them]?.[me]??0;
 F.custodyAct(s,me,f.id,'condemn',them);assert.ok(F.faithMoodTerms(s,other).some(([t,v])=>/condemned/.test(t)&&v<0),'the condemned ruler\'s faithful grow restless');assert.ok(f.legit<legit0,'leaning on the faith costs it standing');
 g.rel.pilg[f.id]=10;const c0=g.treasury[cap];F.custodyAct(s,me,f.id,'offerings');assert.equal(g.treasury[cap]-c0,360,'three years of pilgrims\' coin');
 F.custodyAct(s,me,f.id,'depose');assert.notEqual(f.leader.n,'Old Head');const p0=f.prestige;F.custodyAct(s,me,f.id,'endow');assert.ok(f.prestige>p0);
 assert.ok(F.holySites(g,f.id).includes(cap));assert.ok(F.faithMoodTerms(s,cap).some(([t])=>/keeps their holy places/.test(t)),'keeping the holy places pleases the faithful');
 const stranger=F.foundReligion(s,other,'q');assert.throws(()=>F.custodyAct(s,them,f.id,'bless'),/not in your country/,'only the custodian can lean on the head');
 advanceGame(s,90);assert.deepEqual(clean(s),[]);});

test('missionaries sent to a foreign town of another religion slowly change who lives there, and cost coin',()=>{
 const setup=(withMission)=>{const s=camp('miss1'),w=s.world,g=s.sim.game,me=playerRoot(w,g);const mine=F.foundReligion(s,capitalOf(w,g,me),'my prophet');
  const town=w.provinces.findIndex((p,i)=>sovereign(w,i)!==me&&p.population>800);const theirs=F.foundReligion(s,town,'their prophet');F.convert(s,town,theirs.id,.6);
  for(const i of realm(w,me))g.treasury[i]=1e6;F.lawOf(g,sovereign(w,town)).per[me]='welcome';const m=withMission?F.startMission(s,me,mine.id,town,'missionaries',4,3):null;return {s,w,g,me,mine,theirs,town,m};};
 const A=setup(true),B=setup(false);const {s,w,g,me,mine,theirs,town,m}=A;assert.equal(followers(B.s,town,mine.id),0);
 const coin0=realm(w,me).reduce((t,i)=>t+g.treasury[i],0);const seen=[];for(let k=0;k<12;k++){advanceGame(s,30);advanceGame(B.s,30);seen.push(followers(s,town,mine.id));}
 assert.ok(seen[0]>0,'the first converts appear in the first month');assert.ok(seen[11]>seen[2],'the community keeps growing month by month');
 assert.ok(seen[11]<w.provinces[town].population*.6,'gradual: nowhere near the whole town in a year');
 assert.ok(followers(s,town,theirs.id)<followers(B.s,town,theirs.id),'followers of the established religion were converted (fewer than in the same world without the mission)');
 assert.ok(m.gain>0&&m.hist.length===12,'the mission keeps its record');assert.ok(realm(w,me).reduce((t,i)=>t+g.treasury[i],0)<coin0,'missions cost money');
 assert.deepEqual(clean(s),[]);});

test('a mission at home moves people between two denominations of the same religion',()=>{const s=camp('miss2'),w=s.world,g=s.sim.game,me=playerRoot(w,g),cap=capitalOf(w,g,me);const a=F.foundReligion(s,cap,'p');F.convert(s,cap,a.id,.8);
 const b=F.splitDenomination(s,a.id,(cap+7)%w.provinces.length,'reform','r');for(const i of realm(w,me))g.treasury[i]=1e6;const before=followers(s,cap,b.id);
 F.startMission(s,me,b.id,cap,'missionaries',3,2);advanceGame(s,180);assert.ok(followers(s,cap,b.id)>before+5,'the reformed branch gained in the capital');});

test('governments can welcome, restrict and expel missions; foreign missions in your towns are visible',()=>{const s=camp('pol1'),w=s.world,g=s.sim.game,me=playerRoot(w,g);const town=w.provinces.findIndex((p,i)=>sovereign(w,i)!==me);const owner=sovereign(w,town);
 const a=F.foundReligion(s,capitalOf(w,g,me),'p');for(const i of realm(w,me))g.treasury[i]=1e6;F.startMission(s,me,a.id,town,'missionaries',2,1);
 F.setPolicy(s,owner,me,'expel');assert.equal(g.rel.m[0].status,'expelled');assert.throws(()=>F.startMission(s,me,a.id,town,'missionaries',2,1),/does not let/);
 const b=F.foundReligion(s,capitalOf(w,g,owner),'q');for(const i of realm(w,owner))g.treasury[i]=1e6;const m=F.startMission(s,owner,b.id,capitalOf(w,g,me),'missionaries',2,1);
 assert.ok(g.rel.m.some(x=>x===m&&sovereign(w,x.at)===me),'a foreign mission working in your capital is on the record');
 F.setPolicy(s,me,null,'restrict');assert.ok(F.missionEffect(s,m).rate<F.missionEffect(s,{...m,by:me}).rate*0.8+1,'restriction weakens it');});

test('state religion, legal status and bans: followers decline gradually, not at once, and towns resent it',()=>{const s=camp('law1'),w=s.world,g=s.sim.game,me=playerRoot(w,g),cap=capitalOf(w,g,me);
 const a=F.foundReligion(s,cap,'p'),b=F.splitDenomination(s,a.id,(cap+5)%w.provinces.length,'reform','r');F.convert(s,cap,b.id,.4);
 F.setStateReligion(s,me,'exclusive',a.id);assert.equal(F.statusOf(g,me,a.id),'official');F.setStatus(s,me,b.id,'illegal');assert.equal(F.statusOf(g,me,b.id),'illegal');
 assert.throws(()=>F.setStatus(s,me,a.id,'illegal'),/state religion/);
 const n0=followers(s,cap,b.id);advanceGame(s,31);const n1=followers(s,cap,b.id);assert.ok(n1>0&&n1<n0,'a ban does not wipe out the faith in a month');
 assert.ok(F.faithMoodTerms(s,cap).some(x=>x[0]==='their faith forbidden'&&x[1]<0));
 F.setStatus(s,me,b.id,'tolerated');assert.equal(F.statusOf(g,me,b.id),'tolerated','bans can be reversed');
 F.setStateReligion(s,me,'none',-1);assert.equal(F.lawOf(g,me).off,-1);});

test('languages and cultures can be restricted or made illegal: they fade slowly and the law can be reversed',()=>{const s=camp('lang1'),w=s.world,g=s.sim.game,me=playerRoot(w,g);
 let best=-1,bi=-1,bv=0;for(const i of realm(w,me)){const arr=w.provinces[i].populationShares[1];arr.forEach((v,k)=>{if(v>.1&&v<.9&&v>bv){bv=v;bi=i;best=k;}});}
 if(best<0){const i=realm(w,me)[0],arr=w.provinces[i].populationShares[1],k0=arr.indexOf(Math.max(...arr)),k1=(k0+1)%20;arr[k0]-=.3;arr[k1]+=.3;bi=i;best=k1;bv=arr[k1];}
 F.setIdentityLaw(s,me,1,best,'illegal');advanceGame(s,61);const after=w.provinces[bi].populationShares[1][best];assert.ok(after<bv&&after>bv*.5,'it fades, it does not vanish');
 assert.ok(Math.abs(w.provinces[bi].populationShares[1].reduce((a,b)=>a+b,0)-1)<1e-9,'everyone still speaks something');
 F.setIdentityLaw(s,me,1,best,'permitted');assert.equal(F.lawOf(g,me).lang[best],undefined);});

test('a schism moves part of the faithful, town by town, never a whole country at once; courts choose sides',()=>{const s=make('sch1',200),w=s.world,g=s.sim.game;F.ensureRel(s);
 const a=F.foundReligion(s,0,'p');for(let i=0;i<w.provinces.length;i++)F.convert(s,i,a.id,.7);g.faiths[a.id].day=-3650;
 const rts=[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))];const home=capitalOf(w,g,rts[1]);
 const D=F.startDispute(s,a.id,'doctrine',{rt:rts[1],home,n:'a rival teacher'},'split');assert.ok(D,'a dispute begins');assert.ok(Object.keys(D.sides).length>=2,'several courts have a say');
 for(const rt of Object.keys(D.sides))D.sides[rt]=rt===rts[1]?'new':'old';D.ends=s.sim.day;advanceGame(s,31);
 assert.ok(D.status==='split'||D.status==='failed');if(D.status==='split'){const nf=D.result;const homeShare=g.rel.f[home][nf]||0;assert.ok(homeShare>0&&homeShare<.7,'not every believer at the new seat follows');
  const inBack=realm(w,rts[1]).filter(i=>(g.rel.f[i][a.id]||0)>0).length;assert.ok(inBack>0,'some in the backing realm stay loyal');}});

test('holy wars need the faith behind them; claims show supporters and opponents before you break away',()=>{const s=camp('holy1'),w=s.world,g=s.sim.game,me=playerRoot(w,g);const a=F.foundReligion(s,capitalOf(w,g,me),'p');F.setStateReligion(s,me,'official',a.id);
 const other=[...new Set(w.provinces.map((_,i)=>sovereign(w,i)))].find(r=>r!==me);const v=F.holyView(s,me,other);assert.equal(v.ok,false,'no holy war against a realm with no organised faith that harms nobody');assert.ok(v.why.length);
 const V=F.claimView(s,a.id,'split');for(const k of ['rows','share','need','followers','legit','recog','cond','cons'])assert.ok(k in V);
 const r=F.proceedClaim(s,a.id,'national');assert.match(r,/founded/);{const [on,stay]=r.match(/([\d,]+) people follow it now, and ([\d,]+) stay/).slice(1).map(x=>Number(x.replace(/,/g,''))),c=F.census(s).tot;assert(Math.abs(on-(c[g.faiths.at(-1).id]||0))<=Math.max(50,on*.02),'as many as it says');assert(Math.abs(stay-(c[a.id]||0))<=Math.max(50,stay*.02));}const nf=g.faiths.at(-1);assert.equal(nf.parent,a.id);assert.equal(F.lawOf(g,me).off,nf.id,'your realm follows its new church');});

test('religion survives saving and loading, and old saves without it still open',()=>{const s=camp('save1'),t=camp('save1');F.foundReligion(s,0,'p');F.foundReligion(t,0,'p');advanceGame(s,90);advanceGame(t,90);
 const copy={world:t.world,sim:JSON.parse(JSON.stringify(t.sim))};advanceGame(s,60);advanceGame(copy,60);assert.equal(JSON.stringify(copy.sim.game.rel),JSON.stringify(s.sim.game.rel));
 const old=camp('save2');const g=old.sim.game;delete g.rel;g.faiths=[{id:0,name:'Oldism',founder:'x',home:0,day:0,tenets:['Harvest','Trade'],color:0},{id:1,name:'Oldism · Place',founder:'y',home:3,day:10,tenets:['Harvest','Charity'],color:1}];g.faith.fill(-1);g.faith[0]=0;g.faith[3]=1;
 const R=F.ensureRel(old);assert.equal(g.faiths[1].parent,0,'an old breakaway finds its parent');assert.ok(g.faiths[1].name.endsWith('Oldism')&&!g.faiths[1].name.includes('·'));assert.ok(R.f[0][0]>0&&R.f[3][1]>0);advanceGame(old,60);assert.deepEqual(clean(old),[]);});

test('computer courts take part: state religions, missions, restrictions and disputes over decades; ledgers stay exact',()=>{const s=make('ai1',200);advanceGame(s,360*25);const g=s.sim.game,R=g.rel;
 assert.ok(Object.values(R.law).some(l=>l.off>=0),'courts proclaim state religions');assert.ok(R.m.length>0,'courts send missions');assert.ok(R.disp.length>0,'faiths quarrel');assert.ok(g.faiths.length>0);
 assert.deepEqual(clean(s),[]);for(let i=0;i<s.world.provinces.length;i++){const t=Object.values(R.f[i]).reduce((a,b)=>a+b,0);assert.ok(t<=1+1e-9&&Object.values(R.f[i]).every(v=>v>0));}});
