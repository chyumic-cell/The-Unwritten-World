import {namingBank} from './naming.js';
// Phase 2 living world: deterministic, headless (no DOM). See SIMULATION_RULES.md.
// Calendar: 12 months of 30 days, 360-day years. Each monthly step draws from its own seeded stream,
// so a saved game resumes exactly as an uninterrupted run would.
import {addAncestry,relatives,blood,claimWorth,closeKin} from './kin.js';
import {rng,hash,W,clamp,rollSkill} from './core.js';
export const MONTH=30,YEAR=360;
export const SKILLS=['Diplomacy','Administration','Military','Intelligence','Economics','Scholarship','Charisma','Courage','Organization','Judgment'];
export const TRAITS=['Ambitious','Compassionate','Loyal','Ruthless','Reformist','Devout','Pragmatic','Bold','Cautious','Generous'];
const banks=new Map                                         ();
export function nameBank(seed       ,culture       ){const key=seed+'/'+culture;let bank=banks.get(key);if(!bank){bank=namingBank(seed,culture);banks.set(key,bank);}return bank;}
const adjMemo=new WeakMap                ();
export function adjacency(w    )           {const cached=adjMemo.get(w.edges);if(cached)return cached;const adj           =w.provinces.map(()=>[]);for(const e of w.edges){adj[e.a].push(e.b);adj[e.b].push(e.a);}adjMemo.set(w.edges,adj);return adj;}
export const age=(sim    ,p    )=>((p.d??sim.day)-p.b)/YEAR;
const dominantCulture=(p    )=>{const s=p.shares[0]||[];let k=0;for(let i=1;i<s.length;i++)if(s[i]>s[k])k=i;return k;};
/* the homes a district has: what its land first held, how much its place draws, and every home built since (p.homes,
   1 at the start, no upper limit: crowded, prosperous towns keep building, out and then up; war tears homes down, towns.ts) */
/** Births and deaths a year in one town, at its size, its room, and with its homes and healers. */
export function vitalsOf(p    )                         {const x=p.population/capacity(p);return {born:p.population*(.038+.016*clamp((.7-x)/.7,0,1))*(p.birthK??1),die:p.population*(.024+.02*Math.max(0,x-.7))*(p.mortK??1)};}
export function capacity(p    ){return Math.round(p.initialPopulation*1.8*(p.pull??1)*(p.homes??1));}
export function initSim(w    ,notables=15){
 const seed=w.settings.seed,r=rng(seed+'/sim/init'),sim    ={version:1,day:0,nextId:1,people:[],events:[],leaders:{},notables,
  ledger:{births:w.provinces.map(()=>0),deaths:w.provinces.map(()=>0),moveIn:w.provinces.map(()=>0),moveOut:w.provinces.map(()=>0)},stats:{},initial:w.provinces.map((p    )=>p.population)};
 for(const p of w.provinces)p.initialPopulation=p.population;
 sim.charters={};for(const p of w.provinces){const q=rng(seed+'/charter/'+p.id),b=(q(),q());sim.charters[p.id]={lead:'dynasty',succ:b<.45?'eldest':b<.8?'ability':'election',defense:q()<.5?'militia':q()<.7?'levy':'guard'};}
 const make=(prov       ,sex       ,born       ,fa=-1,mo=-1,fam        ,her          )=>{const p=w.provinces[prov],cult=dominantCulture(p),bank=nameBank(seed,her?her[sex?0:1]:cult);
  const person    ={id:sim.nextId++,n:bank.given[Math.floor(r()*200)],f:fam??nameBank(seed,cult).family[Math.floor(r()*200)],s:sex,b:born,d:null,p:prov,c:her??[cult,cult],fa,mo,sp:-1,ch:[],sk:SKILLS.map(()=>rollSkill(r)),tr:[Math.floor(r()*10),Math.floor(r()*10)],lb:born};sim.people.push(person);return person;};
 for(let prov=0;prov<w.provinces.length;prov++){let count=0;
  while(count<notables){const fa=make(prov,1,-Math.floor((24+r()*34)*YEAR)),mo=make(prov,0,fa.b+Math.floor((r()*10-6)*YEAR),-1,-1,undefined,[fa.c[0],dominantCulture(w.provinces[prov])]);
   mo.f=fa.f;fa.sp=mo.id;mo.sp=fa.id;count+=2;const kids=Math.floor(r()*4);for(let k=0;k<kids&&count<notables;k++){const born=mo.b+Math.floor((19+r()*(Math.min(40,-mo.b/YEAR-1)-19+.1))*YEAR);if(born>=-YEAR*.5||born<Math.max(mo.b,fa.b)+18*YEAR)break;const c=make(prov,r()<.5?1:0,born,fa.id,mo.id,fa.f,[fa.c[0],mo.c[1]]);fa.ch.push(c.id);mo.ch.push(c.id);mo.lb=Math.max(mo.lb,born);count++;}}}
 for(let i=0;i<w.provinces.length;i++)elect(w,sim,i,true,'founding');
 addAncestry(w,sim,k=>nameBank(seed,k),adjacency(w));
 return sim;
}
export const score=(p    )=>p.sk[1]*2+p.sk[6]+p.sk[9]+p.sk[8]*.5;
export function addEvent(sim    ,day       ,kind       ,province       ,people         ,text       ){sim.events.push({day,kind,province,people,text});sim.stats[kind]=(sim.stats[kind]||0)+1;if(sim.events.length>3000)sim.events.splice(0,sim.events.length-3000);}
export const LEADERSHIP                      ={dynasty:'Hereditary line',council:'Elected council',chief:'Chief elected for life'};
export const SUCCESSION                      ={eldest:'Eldest kin first',ability:'Ablest kinsperson',election:'Chosen by the notables'};
export const DEFENSE                      ={militia:'Citizen militia',levy:'Seasonal levy',guard:'Paid guard'};
// Kin of a dead ruler, in the order the charter allows. Nobody is ever invented: no kin means an empty seat.
// Kin anywhere may inherit, unless they already rule somewhere else; an heir who lives away comes home to rule.
export const rulesElsewhere=(sim    ,q    )=>Object.values     (sim.leaders).some(l=>l?.id===q.id);
export function heirs(sim    ,old    ,rule       ,prov       ){const seated=new Set((Object.values(sim.leaders)         ).map(l=>l?.id)),adult=(q    )=>q&&q.d===null&&!q.x&&age(sim,q)>=16&&(q.p===prov||!seated.has(q.id)),byId=(id       )=>sim.people[id-1],kids=old.ch.map(byId).filter(adult),sibs=old.fa>=0?byId(old.fa).ch.map(byId).filter((q    )=>adult(q)&&q.id!==old.id):[],spouse=old.sp>=0?[byId(old.sp)].filter(adult):[],have=new Set([old.id,...kids,...sibs,...spouse].map((q    )=>q.id??q)),wider=relatives(sim,old).filter(x=>adult(x.q)&&!have.has(x.q.id)&&blood(sim,old,x.q)).map(x=>x.q).sort((a    ,b    )=>claimWorth(sim,b,old)-claimWorth(sim,a,old)||a.b-b.b||a.id-b.id);
 if(rule==='ability'){const near=[...kids,...sibs,...spouse].sort((a    ,b    )=>score(b)-score(a)||a.id-b.id),named=near.find((q    )=>q.id===old.named);/* a ruler under this rule may name which of their close kin inherits */return [...(named?[named]:[]),...near.filter((q    )=>q!==named),...wider];}
 const eldest=(l      )=>l.sort((a    ,b    )=>a.b-b.b||a.id-b.id);return [...eldest(kids),...eldest(sibs),...spouse,...wider];}
// A town whose named families have all died or left still has its residents: they raise one of their own, of the local people.
function raiseLocal(w    ,sim    ,prov       ){const p=w.provinces[prov];if(!(p.population>50))return null;const r=rng(w.settings.seed+':chief:'+prov+':'+sim.day),cult=dominantCulture(p),bank=nameBank(w.settings.seed,cult),s=r()<.5?1:0;
 const q    ={id:sim.nextId++,n:bank.given[Math.floor(r()*200)],f:bank.family[Math.floor(r()*200)],s,b:sim.day-Math.floor((30+r()*18)*YEAR),d:null,p:prov,c:[cult,cult],fa:-1,mo:-1,sp:-1,ch:[],sk:SKILLS.map(()=>rollSkill(r)),tr:[Math.floor(r()*10),Math.floor(r()*10)],lb:sim.day};sim.people.push(q);return q;}
// Only notable folk are tracked by name. When a match is sought, a district's ordinary people step forward: up to one unmarried adult of
// each sex per 200 residents (at most 8), counting those already known. They are commoners (cm) of the district's main culture, aged 18 to 32.
export function commoners(w    ,sim    ,prov       ,sex       ){const p=w.provinces[prov];if(!(p?.population>120))return 0;const want=Math.min(8,Math.floor(p.population/200)),have=sim.people.filter((q    )=>q.p===prov&&q.d===null&&q.s===sex&&q.sp<0&&(sim.day-q.b)>=18*YEAR&&(sim.day-q.b)<=45*YEAR).length;let made=0;for(let k=have;k<want;k++){const r=rng(w.settings.seed+':folk:'+prov+':'+sex+':'+sim.day+':'+k),cult=dominantCulture(p),bank=nameBank(w.settings.seed,cult);sim.people.push({id:sim.nextId++,n:bank.given[Math.floor(r()*200)],f:bank.family[Math.floor(r()*200)],s:sex,b:sim.day-Math.floor((18+r()*14)*YEAR),d:null,p:prov,c:[cult,cult],fa:-1,mo:-1,sp:-1,ch:[],sk:SKILLS.map(()=>rollSkill(r)),tr:[Math.floor(r()*10),Math.floor(r()*10)],lb:sim.day-2*YEAR,cm:1});made++;}return made;}
export function elect(w    ,sim    ,prov       ,silent=false,reason='election'){
 const id=w.provinces[prov].id,ch=sim.charters?.[id],cur=sim.leaders[id]?.id??null,old=cur!==null?sim.people[cur-1]:null;let winner    =null,how=reason;
 const pool=sim.people.filter((p    )=>p.d===null&&!p.x&&!(p.cm&&p.sp<0)&&p.p===prov&&age(sim,p)>=25&&age(sim,p)<=75).sort((a    ,b    )=>score(b)-score(a)||a.id-b.id);
 if(ch?.lead==='dynasty'&&reason!=='founding'){if(old&&(old.d!==null||old.x||old.p!==prov)){winner=heirs(sim,old,ch.succ,prov)[0]??null;how=`${SUCCESSION[ch.succ].toLowerCase()}, as the charter requires`;}else if(old)winner=old;}
 else winner=pool[0]??(reason!=='founding'?raiseLocal(w,sim,prov):null);
 if(winner&&winner.p!==prov){winner.p=prov;}
 sim.leaders[id]=winner?{id:winner.id,since:sim.day}:null;
 if(!silent&&(winner||cur!==null))addEvent(sim,sim.day,winner?'election':'leaderless',prov,winner?[winner.id]:[],winner?`${winner.n} ${winner.f} now leads ${w.provinces[prov].name} (${how}).`:`${w.provinces[prov].name} has no lawful successor; the seat stays empty.`);
 return cur!==(winner?.id??null);
}
export function foundCharter(w    ,sim    ,prov       ,charter    ){sim.charters[w.provinces[prov].id]={...charter};elect(w,sim,prov,true,'founding');const l=sim.people[sim.leaders[w.provinces[prov].id]?.id-1];if(l)addEvent(sim,sim.day,'charter',prov,[l.id],`${w.provinces[prov].name} wrote its founding charter: ${LEADERSHIP[charter.lead]}${charter.lead==='council'?'':' ('+SUCCESSION[charter.succ].toLowerCase()+')'}, defended by ${DEFENSE[charter.defense].toLowerCase()}. ${l.n} ${l.f} leads.`);}
const gauss=(r           )=>(r()+r()+r()-1.5)*2;
// Rulers, their children and their brothers and sisters: their children are always born as named people, however crowded the town.
// About one person in sixteen, man or woman, can never have children; it is decided once, by who they are. Fathers have no age limit.
export const barren=(seed       ,q    )=>hash(seed+'/barren/'+q.id)%16===0;
const ROYAL=new WeakMap                                  ();function royalKin(sim    ){const c=ROYAL.get(sim);if(c&&c.day===sim.day)return c.set;const set=new Set        ();for(const l of Object.values     (sim.leaders)){const q=l?sim.people[l.id-1]:null;if(!q)continue;set.add(q.id);for(const k of q.ch)set.add(k);if(q.sp>=0)set.add(q.sp);if(q.fa>=0)for(const k of sim.people[q.fa-1]?.ch||[])set.add(k);}for(const id of [...set]){const q=sim.people[id-1];if(q?.sp>=0)set.add(q.sp);}ROYAL.set(sim,{day:sim.day,set});return set;}
export function stepMonth(w    ,sim    ){
 const seed=w.settings.seed,month=Math.floor(sim.day/MONTH),r=rng(seed+'/sim/month/'+month),day=sim.day,adj=adjacency(w),L=sim.ledger;
 const named=w.provinces.map(()=>({births:0,deaths:0}));const shock=w.provinces.map(()=>0);
 // 1. Shocks arise from conditions (crowding) plus a small independent chance.
 for(let i=0;i<w.provinces.length;i++){const p=w.provinces[i],x=p.population/capacity(p),roll=r();if(roll<.0012){shock[i]=.04+r()*.04;addEvent(sim,day,'epidemic',i,[],`Fever spread through ${p.name}; about ${Math.round(shock[i]*100)}% of residents died.`);}else if(x>1.3&&roll<.0012+.004){shock[i]=.03;addEvent(sim,day,'famine',i,[],`The harvest failed in crowded ${p.name}; the hungry months took residents.`);}}
 for(let i=0;i<w.provinces.length;i++)if(sim.hunger?.[i])shock[i]+=sim.hunger[i];
 // 2. Named people: death, birth, marriage.
 const alive=sim.people.filter((p    )=>p.d===null),pools=new Map              (),living=w.provinces.map(()=>0);for(const p of alive)living[p.p]++;
 /* the first ruler is not carried off by a chance fever before the campaign has properly begun */const G=sim.game,spared=G?.player&&!G.player.over&&day-(G.player.since??day)<360*3?sim.leaders[w.provinces[G.player.prov].id]?.id:-1;
 for(const p of alive){const a=age(sim,p),q=a<1?.12:a<5?.02:a<15?.004:.005+.00004*Math.exp(.1*a),extra=shock[p.p]?.04:0,m=1-Math.pow(1-q,1/12)+extra;
  if(r()<m&&!(p.id===spared&&a<60)){p.d=day;named[p.p].deaths++;living[p.p]--;const cause=a>65?'old age':shock[p.p]?'the sickness':r()<.5?'fever':r()<.5?'an accident':'a wasting illness';
   addEvent(sim,day,'death',p.p,[p.id],`${p.n} ${p.f} died in ${w.provinces[p.p].name} aged ${Math.floor(a)} of ${cause}.`);if(p.sp>=0){const s=sim.people[p.sp-1];if(s&&s.d===null)s.sp=-1;}
   for(let k=0;k<w.provinces.length;k++)if(sim.leaders[w.provinces[k].id]?.id===p.id)elect(w,sim,k,false,'succession on death');}}
 // Children, grandchildren, brothers and sisters of sitting rulers are kept for political matches: they are not married off
 // by chance before thirty, so every court has someone to offer and to ask for.
 const royal=new Set        ();for(const l of Object.values(sim.leaders)         ){const q=l?sim.people[l.id-1]:null;if(!q)continue;for(const c of q.ch){royal.add(c);const k=sim.people[c-1];if(k)for(const gc of k.ch)royal.add(gc);}if(q.fa>=0){const f=sim.people[q.fa-1];if(f)for(const c of f.ch)if(c!==q.id)royal.add(c);}}
 for(const p of alive){if(p.d!==null)continue;const a=age(sim,p);
  if(p.s===0&&p.sp>=0&&a>=18&&a<=41&&day-p.lb>540&&p.ch.length<9&&!barren(seed,p)&&r()<(royalKin(sim).has(p.id)?.09:.06)){const father=sim.people[p.sp-1];if(father&&father.d===null&&!barren(seed,father)){p.lb=day;named[p.p].births++;
   // Every birth is part of the general population; only some children are promoted to named people.
   if(living[p.p]<sim.notables*2.6||royalKin(sim).has(p.id)||royalKin(sim).has(father.id)){const bank=nameBank(seed,father.c[0]),pr=w.provinces[p.p],child    ={id:sim.nextId++,n:bank.given[Math.floor(r()*200)],f:father.f,s:r()<.5?1:0,b:day,d:null,p:p.p,bp:p.p,c:[father.c[r()<.5?0:1],p.c[r()<.5?0:1]],fa:father.id,mo:p.id,sp:-1,ch:[],sk:SKILLS.map(()=>rollSkill(r)),tr:[Math.floor(r()*10),Math.floor(r()*10)],lb:day};
    sim.people.push(child);living[p.p]++;father.ch.push(child.id);p.ch.push(child.id);addEvent(sim,day,'birth',p.p,[child.id,father.id,p.id],`${p.n} ${p.f} bore ${child.n} ${child.f} in ${pr.name}.`);}}}
  if(p.sp<0&&a>=18&&a<=55&&!(a<30&&royal.has(p.id))&&!(sim.game?.betrothals??[]).some((t    )=>t.a===p.id||t.b===p.id))(pools.get(p.p)??pools.set(p.p,[]).get(p.p) ).push(p);}
 for(const [prov,list] of pools){for(const p of list){if(p.sp>=0||p.d!==null||r()>.04)continue;
  const near=[prov,...adj[prov]],cands=near.flatMap(k=>pools.get(k)??[]).filter((q    )=>q.sp<0&&q.d===null&&q.s!==p.s&&Math.abs(q.b-p.b)<=12*YEAR&&q.id!==p.id&&!closeKin(sim,p,q)&&q.id!==p.fa&&q.id!==p.mo&&p.id!==q.fa&&p.id!==q.mo);
  if(!cands.length)continue;const q=cands[Math.floor(r()*cands.length)];p.sp=q.id;q.sp=p.id;const rules=(x    )=>rulesElsewhere(sim,x),wife0=p.s===0?p:q,husband0=p.s===0?q:p,swap=rules(wife0)&&!rules(husband0),wife=swap?husband0:wife0,husband=swap?wife0:husband0;const from=wife.p;wife.p=husband.p;if(from!==husband.p&&sim.leaders[w.provinces[from].id]?.id===wife.id)elect(w,sim,from,false,'leader moved away');
  addEvent(sim,day,'marriage',husband.p,[husband.id,wife.id],`${husband.n} ${husband.f} married ${wife.n} ${wife.f}${husband.c[0]!==wife.c[0]?', joining two traditions':''} in ${w.provinces[husband.p].name}.`);}}
 // 3. General population: births and deaths from rates, with larger families where there is land to spare; named events are counted inside these totals, never added on top.
 for(let i=0;i<w.provinces.length;i++){const p=w.provinces[i],x=p.population/capacity(p),V=vitalsOf(p),be=V.born/12,de=V.die/12;/* healers and clean water (budgets.ts) */
  let B=Math.max(named[i].births,Math.round(be+gauss(r)*Math.sqrt(be))),D=Math.max(named[i].deaths,Math.round(de+gauss(r)*Math.sqrt(de))+Math.round(p.population*shock[i]));
  D=Math.max(0,Math.min(D,p.population+B-living[i]));
  p.population+=B-D;L.births[i]+=B;L.deaths[i]+=D;}
}
// Quarterly: crowded provinces send residents to the least crowded neighbour. Counts move; no one is created or lost.
// People who move take their culture, language and ethnicity with them: the place they settle shifts toward theirs by their share of it.
/* filled in by citizens.ts, so this module needs nothing from the game layer */export const moveHooks                                                                                                                 ={};
export function carryWays(w    ,i       ,j       ,n       ,g     ){const P=w.provinces;if(!(n>0)||i===j)return;if(g){moveHooks.standing?.(w,g,i,j,n);moveHooks.faith?.(w,g,i,j,n);}const f=n/(P[j].population+n);for(const key of ['shares','populationShares']){const A=P[i][key],B=P[j][key];if(!A||!B)continue;P[j][key]=B.map((m    ,d       )=>m&&A[d]?m.map((v       ,k       )=>v+(A[d][k]-v)*f):m);}}
// The first maps spread every language thinly over every town (about 3% each, everywhere). Strip that even background once: what is left
// are the languages really spoken there, and those that people carry from place to place.
export function clearFloor(w    ){if(w.floorCleared)return;w.floorCleared=true;for(const p of w.provinces)for(const key of ['shares','populationShares']){const S=p[key];if(!S)continue;p[key]=S.map((v    )=>{if(!v||v.filter((x       )=>x>0).length<16)return v;const m=Math.min(...v),o=v.map((x       )=>Math.max(0,x-m)),t=o.reduce((a       ,b       )=>a+b,0);return t>0?o.map((x       )=>x/t):v;});}}
// Newcomers blend in. Where one people is the majority, the others slowly take up its tongue, then its customs, and
// last, through marriage over generations, its blood. A quarter at a time: a town that is seven tenths one people loses
// about half its minority tongue in fifteen years, its minority customs in twenty, its minority descent in sixty.
const BLEND=[.008,.012,.003];
export function blendIn(w    ){for(const p of w.provinces)for(const key of ['populationShares','shares'])for(let d=0;d<3;d++){const v=p[key]?.[d];if(!v)continue;let k=0;for(let x=1;x<v.length;x++)if(v[x]>v[k])k=x;if(v[k]<.5||v[k]>=.999)continue;const r=BLEND[d]*(.5+v[k]);let moved=0;for(let x=0;x<v.length;x++)if(x!==k&&v[x]>0){const m=v[x]*r;v[x]-=m;moved+=m;}v[k]+=moved;}}
export function stepQuarter(w    ,sim    ){blendIn(w);const adj=adjacency(w),r=rng(w.settings.seed+'/sim/quarter/'+Math.floor(sim.day/90)),L=sim.ledger;
 // the living of each district, in the order of the register, read once
 let homes                       =null;const at=(i       )=>{if(!homes){homes=new Map();for(const q of sim.people)if(q.d===null){const l=homes.get(q.p);if(l)l.push(q);else homes.set(q.p,[q]);}}return homes.get(i)||[];};
 for(let i=0;i<w.provinces.length;i++){const p=w.provinces[i],x=p.population/capacity(p);if(x<=1.0)continue;
  const dest=adj[i].map(j=>({j,x:w.provinces[j].population/capacity(w.provinces[j])})).filter(d=>d.x<.9).sort((a,b)=>a.x-b.x)[0];if(!dest)continue;
  const n=Math.min(Math.floor((p.population-capacity(p))*.06)+(r()<.5?1:0),Math.floor(p.population*.03));if(n<=0)continue;
  carryWays(w,i,dest.j,n,sim.game);p.population-=n;w.provinces[dest.j].population+=n;L.moveOut[i]+=n;L.moveIn[dest.j]+=n;
  const movers=at(i).filter((q    )=>q.d===null&&q.p===i&&q.sp<0&&q.fa>=0&&sim.leaders[p.id]?.id!==q.id&&r()<n/p.population*8);for(const m of movers.slice(0,2)){m.p=dest.j;const l=homes .get(dest.j);if(l){l.push(m);l.sort((a    ,b    )=>a.id-b.id);}else homes .set(dest.j,[m]);}
  addEvent(sim,sim.day,'migration',i,[],`${n} residents left crowded ${p.name} for ${w.provinces[dest.j].name}.`);}}
// Every 8 years each assembly reviews its leader.
export function stepYear(w    ,sim    ){for(let i=0;i<w.provinces.length;i++){const id=w.provinces[i].id,ch=sim.charters?.[id],cur=sim.leaders[id];if(cur?.placed)continue;if(!cur){if(ch?.lead!=='dynasty')elect(w,sim,i,false,'vacancy');else if(sim.game?.player?.prov!==i){ch.lead='chief';ch.succ='election';elect(w,sim,i,false,'the ruling family died out, so the people chose a chief');}continue;}if(ch?.lead==='council'&&sim.day-cur.since>=8*YEAR)elect(w,sim,i,false,'term review');}}
export function advance(w    ,sim    ,days       ){for(let d=0;d<days;d++){sim.day++;if(sim.day%MONTH===0){stepMonth(w,sim);if(sim.day%(MONTH*3)===0)stepQuarter(w,sim);if(sim.day%YEAR===0)stepYear(w,sim);}}}
export function dateParts(day       ){return {year:1+Math.floor(day/YEAR),month:1+Math.floor(day%YEAR/MONTH),day:1+day%MONTH};}
export const dateText=(day       )=>{if(day<0){const y=Math.max(1,Math.round(-day/YEAR));return `${y} year${y===1?'':'s'} before Year 1`;}const d=dateParts(day);return `Year ${d.year} · Month ${d.month} · Day ${d.day}`;};
export function simSummary(w    ,sim    ){const alive=sim.people.filter((p    )=>p.d===null).length,pop=w.provinces.reduce((s       ,p    )=>s+p.population,0),L=sim.ledger,sum=(a         )=>a.reduce((s,n)=>s+n,0);return {day:sim.day,population:pop,namedLiving:alive,namedDead:sim.people.length-alive,births:sum(L.births),deaths:sum(L.deaths),migrations:sum(L.moveIn),events:sim.stats};}
export function simHash(w    ,sim    ){return hash(JSON.stringify([sim.day,sim.nextId,w.provinces.map((p    )=>p.population),sim.people.length,sim.people.slice(-60),sim.events.slice(-60),sim.leaders]));}
export function validateSim(w    ,sim    ){const errors         =[],byId=(id       )=>sim.people[id-1];
 sim.people.forEach((p    ,i       )=>{if(p.id!==i+1)errors.push('id order '+p.id);if(p.sp>=0){const s=byId(p.sp);if(p.d===null&&(!s||s.sp!==p.id||s.d!==null))errors.push('spouse link '+p.id);}for(const c of p.ch){const k=byId(c);if(!k||(k.fa!==p.id&&k.mo!==p.id))errors.push('child link '+p.id);}if(p.d!==null&&p.d<p.b)errors.push('died before birth '+p.id);});
 for(const [id,l] of Object.entries     (sim.leaders))if(l&&(byId(l.id)?.d!==null))errors.push('dead leader '+id);
 const named=w.provinces.map(()=>0);for(const p of sim.people)if(p.d===null)named[p.p]++;w.provinces.forEach((p    ,i       )=>{if(named[i]>p.population)errors.push('more named residents than people in '+p.id);});
 const L=sim.ledger;w.provinces.forEach((p    ,i       )=>{if(sim.initial[i]+L.births[i]-L.deaths[i]+L.moveIn[i]-L.moveOut[i]!==p.population)errors.push('ledger mismatch '+p.id);});
 return errors;}
void W;
