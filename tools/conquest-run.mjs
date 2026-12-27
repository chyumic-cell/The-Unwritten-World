// An aggressive, impatient player who wants an empire of 30 provinces in 5 regions of 2 districts each.
// Plays the real game functions, probes for exploits, and records everything to reports/playthrough/.
// node tools/conquest-run.mjs [seed] [maxYears]
import fs from 'node:fs';
import {generate} from '../src/world.ts';import {initSim,validateSim,age,TRAITS,SKILLS,dateText} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,resolve,openDecisions,sovereign,realm,playerRoot,capitalOf,sendGift,proposeUnion,unionAppraisal,setRealmTax,campaignCommandCheck,successionOutlook,arrangeMarriage} from '../src/game.ts';
import {raiseArmy,disband,orderMove,pathTo,declareWar,makePeace,neighboursOfRealm,warOf,maxRaise,ensureWar,validateWar} from '../src/war.ts';
import {opinion} from '../src/events.ts';import {goalView} from '../src/goals.ts';
import {command,children,validate} from '../src/politics.ts';
import {adjacency} from '../src/sim.ts';

const seed=process.argv[2]||'empire',maxYears=Number(process.argv[3]||60),TARGET=30;
const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);
const g=()=>s.sim.game,W=()=>s.world;
// start in the most populous province that has at least three neighbours
const adj=adjacency(s.world);const start=s.world.provinces.map((p,i)=>i).filter(i=>adj[i].length>=3).sort((a,b)=>s.world.provinces[b].population-s.world.provinces[a].population)[0];
startCampaign(s,start,{lead:'dynasty',succ:'ability',defense:'levy'});

const log=[];const day=()=>s.sim.day;const when=()=>dateText(day()).replace(/ · Day \d+/,'');
const L=(cat,text,extra)=>log.push({day:day(),when:when(),cat,text,...(extra||{})});
const pname=i=>W().provinces[i].name,rname=rt=>pname(capitalOf(W(),g(),rt));
const mine=()=>playerRoot(W(),g()),myProvs=()=>realm(W(),mine());
const met=new Map();const meet=(id,how)=>{if(!id||id<1)return;const p=s.sim.people[id-1];if(!p)return;if(!met.has(id))met.set(id,{first:when(),how:new Set()});met.get(id).how.add(how);};
const leaderOf=prov=>s.sim.leaders[W().provinces[prov].id]?.id;
const issues=[];const issue=(sev,text)=>{if(!issues.some(x=>x.text===text)){issues.push({sev,text,when:when()});L('ISSUE',`[${sev}] ${text}`);}};
const probe=(name,fn)=>{try{const r=fn();L('probe',`${name}: ALLOWED${r?` (${typeof r==='string'?r:JSON.stringify(r).slice(0,120)})`:''}`);return true;}catch(e){L('probe',`${name}: refused: ${e.message}`);return false;}};

L('start',`Campaign begins in ${pname(start)} (population ${W().provinces[start].population}). Charter: hereditary line, ablest heir, seasonal levy.`);
meet(leaderOf(start),'you');

// ---- exploit probes at the start ----
probe('Declare war during the first weeks',()=>declareWar(s,mine(),neighboursOfRealm(W(),mine())[0],'ambition').id);
const w0=ensureWar(g()).wars.find(x=>x.open);if(w0)probe('Make peace immediately after declaring',()=>makePeace(s,w0.id));
probe('Declare war on a realm that does not border you',()=>{const far=[...new Set(W().provinces.map((_,i)=>sovereign(W(),i)))].find(r=>r!==mine()&&!neighboursOfRealm(W(),mine()).includes(r));return declareWar(s,mine(),far,'ambition').id;});
probe('Raise an army of 1,000,000',()=>raiseArmy(s,start,1e6).str);
probe('Raise an army of -50',()=>raiseArmy(s,start,-50).str);
probe('Raise an army in a province that is not yours',()=>raiseArmy(s,adj[start].find(i=>sovereign(W(),i)!==mine()),100).str);
probe('Gift a realm with an empty treasury',()=>{const c=capitalOf(W(),g(),mine()),keep=g().treasury[c];g().treasury[c]=0;try{return sendGift(s,neighboursOfRealm(W(),mine())[0]);}finally{g().treasury[c]=keep;}});
probe('Gift yourself',()=>sendGift(s,mine()));
probe('Union offer to a province across the sea',()=>{const far=W().provinces.map((_,i)=>i).find(i=>sovereign(W(),i)!==mine()&&!adj[i].some(j=>myProvs().includes(j)));return proposeUnion(s,start,far).text;});
probe('Administrative tool: move a neighbour\'s province into your realm (politics transfer)',()=>{const n=adj[start].find(i=>sovereign(W(),i)!==mine());const cmd={type:'transfer',id:W().provinces[n].id,target:mine()};campaignCommandCheck(s,cmd);const nw=command(W(),{type:'transfer',id:W().provinces[n].id,target:mine()});return sovereign(nw,n)===mine()?'the province would become yours with no war':'no change';});
probe('Administrative tool: unite your realm with a neighbour (politics unite)',()=>{const nb=neighboursOfRealm(W(),mine())[0];campaignCommandCheck(s,{type:'unite',ids:[mine(),nb]});const nw=command(W(),{type:'unite',ids:[mine(),nb],name:'Stolen'});return 'two realms would merge with no consent';});

setRealmTax(s,.2);L('you','Set the realm tax to 20%.');

// ---- monthly play ----
let seenEv=s.sim.events.length,seenNotice=g().notices.length,lastDecision=0,organised=false,maxSize=1,maxSizeAt='';
const aiSeen=new Set();
function scoreOption(o){const fx=o.fx||{};return (fx.coin||0)/50+(fx.stab||0)/3+(fx.food||0)/400+(fx.pop||0)/20+(fx.op||0)/8+(fx.works||0)*2+(fx.act==='war'?-5:0);}
function decide(){for(const d of openDecisions(g())){if(!myProvs().includes(d.prov))continue;let key;
  if(d.kind==='famine')key='buy';else if(d.kind==='raid')key=d.options.some(o=>o.key==='fight')?'fight':d.options[0].key;else if(d.kind==='union')key='accept';
  else{const best=[...d.options].sort((a,b)=>scoreOption(b)-scoreOption(a));key=best[0].key;}
  try{const r=resolve(s,d.id,key);L('decision',`${d.title||d.kind} in ${pname(d.prov)}: chose "${d.options.find(o=>o.key===key).label}". ${r}`,{options:d.options.map(o=>o.label)});}catch(e){L('ERROR',`resolve ${d.kind}: ${e.message}`);issue('bug',`Resolving a ${d.kind} decision threw: ${e.message}`);}
  if(d.ctx?.ld)meet(d.ctx.ld.id,'decision');}}
function aiDecisions(){for(const d of g().decisions){if(d.status!=='done'||aiSeen.has(d.id))continue;aiSeen.add(d.id);if(myProvs().includes(d.prov))continue;
  const nb=neighboursOfRealm(W(),mine()).includes(sovereign(W(),d.prov));if(nb)L('ai-decision',`${pname(d.prov)} (${rname(sovereign(W(),d.prov))}): ${d.result||d.chosen}`);}}
function harvest(){const ev=s.sim.events;const from=Math.max(0,ev.length-(s.sim.events.length-seenEv>0?s.sim.events.length-seenEv:0));
  for(const e of ev.slice(seenEv)){const near=myProvs().includes(e.province)||adj[e.province].some(j=>myProvs().includes(j));
   if(['battle','siege','war','peace'].includes(e.kind))L(e.kind,e.text);else if(near&&!['decision','birth'].includes(e.kind))L('world',`${e.kind}: ${e.text}`);
   for(const id of e.people||[])if(near)meet(id,e.kind);}
  seenEv=ev.length;void from;
  for(const n of g().notices.slice(seenNotice))L('notice',`${n.kind}: ${n.text}`);seenNotice=g().notices.length;}

function armies(){return ensureWar(g()).armies.filter(a=>a.owner===mine());}
function strengthOf(rt){return realm(W(),rt).reduce((t,i)=>t+W().provinces[i].population,0);}
function military(){const rt=mine(),wars=ensureWar(g()).wars.filter(x=>x.open&&(x.a===rt||x.b===rt));
 // keep raising soldiers from every province that can afford them
 for(const p of myProvs()){const purse=myProvs().reduce((t,i)=>t+Math.max(0,g().treasury[i]),0),n=Math.min(maxRaise(W(),g(),s.sim,p),Math.floor(purse/.5*.3));for(const a of armies().filter(a=>a.home===p&&a.str<60&&!a.target))try{disband(s,a.id,true);}catch{}if(n>=60&&armies().filter(a=>a.home===p).length<1){try{const a=raiseArmy(s,p,n);L('you',`Raised ${a.name}: ${a.str} soldiers in ${pname(p)}.`);if(a.cmd>0)meet(a.cmd,'commander');}catch(e){}}}
 if(!wars.length){const total=armies().reduce((t,a)=>t+a.str,0);const foes=neighboursOfRealm(W(),rt).filter(o=>!ensureWar(g()).wars.some(x=>!x.open&&x.end!==undefined&&day()-x.end<360*5&&(x.a===o||x.b===o)&&(x.a===rt||x.b===rt))).sort((a,b)=>strengthOf(a)-strengthOf(b));
  if(foes.length&&total>=300){try{declareWar(s,rt,foes[0],'ambition');L('you',`Declared war on ${rname(foes[0])} (${realm(W(),foes[0]).length} provinces, ${strengthOf(foes[0])} people) with ${total} soldiers.`);meet(leaderOf(capitalOf(W(),g(),foes[0])),'enemy ruler');}catch(e){L('you',`Could not declare war on ${rname(foes[0])}: ${e.message}`);}}}
 for(const wr of ensureWar(g()).wars.filter(x=>x.open&&(x.a===rt||x.b===rt))){const foe=wr.a===rt?wr.b:wr.a,sc=wr.a===rt?wr.score:-wr.score;
  const held=Object.entries(ensureWar(g()).occ).filter(([p,o])=>o===rt&&sovereign(W(),Number(p))===foe).length,left=realm(W(),foe).filter(i=>ensureWar(g()).occ[i]!==rt).length;
  if((sc>=40&&held>0)||left===0||(sc<=-40)){L('you',`Sued for peace with ${rname(foe)} at score ${sc}, holding ${held} of their provinces.`);try{L('peace',makePeace(s,wr.id));}catch(e){L('ERROR',e.message);}continue;}
  for(const a of armies()){if(a.path.length||a.siege>0)continue;let best=-1,bd=1e9;for(const i of realm(W(),foe)){if(ensureWar(g()).occ[i]===rt)continue;const p=pathTo(W(),a.at,i);if(p&&p.length<bd){bd=p.length;best=i;}}
   if(best>=0&&best!==a.at){try{orderMove(s,a.id,best);}catch(e){}}}}}
function marry(){try{const o=successionOutlook(s);if(o&&o.ruler&&!o.heirs.length&&o.ruler.sp<0){const q=arrangeMarriage(s);L('you',`The ruler married ${q.n} ${q.f} to secure an heir.`);meet(q.id,'spouse');}}catch(e){}}
function diplomacy(){const rt=mine();
 for(const nb of neighboursOfRealm(W(),rt)){if(ensureWar(g()).wars.some(x=>x.open&&(x.a===nb||x.b===nb)&&(x.a===rt||x.b===rt)))continue;
  if(myProvs().reduce((t,i)=>t+g().treasury[i],0)>400&&opinion(g(),rt,nb)<40){try{L('you',sendGift(s,nb));}catch(e){}}
  if(realm(W(),nb).length<=3){const cap=capitalOf(W(),g(),nb),ap=unionAppraisal(s,cap,capitalOf(W(),g(),rt));if(ap.ok){const r=proposeUnion(s,capitalOf(W(),g(),rt),cap);L('you',`Proposed union to ${pname(cap)}: ${r.text}`);meet(leaderOf(cap),'diplomacy');}}}}
// ---- organise the empire into 5 regions x 2 districts ----
function organise(final){const rt=mine();
 let guard=0;for(;guard<80;guard++){const mid=Object.values(W().nodes).find(n=>!n.archived&&n.kind!=='province'&&n.parent&&sovereignOfNode(n.id)===rt);if(!mid)break;s.world=command(W(),{type:'dissolve',id:mid.id});}
 const provs=myProvs(),n=provs.length;if(n<=6)return;
 const cap=capitalOf(W(),g(),rt),P=W().provinces;const ang=i=>Math.atan2(P[i].y-P[cap].y,P[i].x-P[cap].x);const sorted=[...provs].sort((a,b)=>ang(a)-ang(b));
 const d=Math.min(10,Math.max(2,Math.floor(n/3)));const per=n/d;const districts=[];for(let k=0;k<d;k++)districts.push(sorted.slice(Math.round(k*per),Math.round((k+1)*per)));
 const dIds=districts.map(part=>{const ids=part.map(i=>P[i].id);campaignCommandCheck(s,{type:'group',ids});s.world=command(W(),{type:'group',ids,name:pname(part[0])+' District'});return 'u'+W().revision;});
 const names=['Northern','Eastern','Southern','Western','Middle'];
 if(d>6){const nr=Math.floor(d/2);for(let r=0;r<nr;r++){const ids=r===nr-1?dIds.slice(2*r):dIds.slice(2*r,2*r+2);campaignCommandCheck(s,{type:'group',ids});s.world=command(W(),{type:'group',ids,name:names[r%5]+' Region'});}}
 const top=children(W(),rt);const desc=x=>children(W(),x.id).length&&children(W(),x.id)[0].kind!=='province'?`${x.name} [${children(W(),x.id).map(c=>c.name+': '+children(W(),c.id).length).join(', ')}]`:`${x.name}: ${children(W(),x.id).length}`;
 L('you',`Reorganised ${n} provinces: ${top.length} units under the crown: ${top.map(desc).join('; ')}.`);
 const v=validate(W());if(v&&v.length)issue('bug','Validation after organising: '+v.join('; '));}
function sovereignOfNode(id){let n=W().nodes[id];while(n&&n.parent)n=W().nodes[n.parent];return n?.id;}

const startDay=day();let reached=null;
for(let m=0;m<maxYears*12&&!g().player.over;m++){
 for(let k=0;k<3;k++){advanceGame(s,10);harvest();if(process.env.VCHK){const e=validateSim(W(),s.sim);if(e.length){console.error('FIRST',s.sim.day,e[0]);console.error(JSON.stringify(s.sim.events.slice(-12).map(x=>x.day+' '+x.kind+' '+x.text)));process.exit(1);}}if(g().player.over)break;}
 if(g().player.over)break;
 decide();aiDecisions();military();if(m%3===0)diplomacy();marry();
 const n=myProvs().length;if(n>maxSize){maxSize=n;maxSizeAt=when();if(n%5===0||n>=TARGET)L('milestone',`The realm reaches ${n} provinces.`);}
 if(children(W(),mine()).length>6||(n>=TARGET&&!organised)){try{organise();}catch(e){issue('bug','Organising failed: '+e.message);}if(n>=TARGET&&!organised){reached=when();organised=true;}}
 if(m%12===11){const gv=goalView(s);const tre=myProvs().reduce((t,i)=>t+g().treasury[i],0),stab=Math.round(myProvs().reduce((t,i)=>t+g().stab[i],0)/myProvs().length);
  L('year',`End of year: ${n} provinces, ${myProvs().reduce((t,i)=>t+W().provinces[i].population,0)} people, ${Math.round(tre)} coin, stability ${stab}%, ${armies().reduce((t,a)=>t+a.str,0)} soldiers (could still raise ${myProvs().reduce((t,i)=>t+maxRaise(W(),g(),s.sim,i),0)}; grain ${Math.round(myProvs().reduce((t,i)=>t+g().food[i],0))}). Ambitions: ${gv?gv.active.map(a=>`${a.title} ${a.cur}/${a.target}`).join('; '):'-'}`);
  const errs=[...validateSim(W(),s.sim),...validateGame(W(),s.sim),...validateWar(W(),s.sim)];if(errs.length)issue('bug','Validator: '+errs.slice(0,3).join(' | '));
  meet(leaderOf(capitalOf(W(),g(),mine())),'your ruler');}
 if(organised&&reached&&day()-startDay>0&&log.filter(x=>x.cat==='year').length>=1&&m>0&&(day()-log.find(x=>x.cat==='milestone'&&/reaches 3\d/.test(x.text))?.day||0)>360*5)break;}

harvest();
const over=g().player.over;L('end',over?`Campaign over: ${g().player.reason}`:`Stopped after ${when()}: ${myProvs().length} provinces.`);
// people
const people=[...met.entries()].map(([id,m])=>{const p=s.sim.people[id-1];return {id,name:`${p.n} ${p.f}`,sex:p.s?'man':'woman',born:p.b,age:Math.floor(age(s.sim,p)),alive:p.d===null,home:pname(p.p),traits:p.tr.map(t=>TRAITS[t]),best:SKILLS[p.sk.indexOf(Math.max(...p.sk))],first:m.first,how:[...m.how]};});
fs.mkdirSync('reports/playthrough',{recursive:true});
const counts={};for(const e of log)counts[e.cat]=(counts[e.cat]||0)+1;
const md=[`# Playthrough: seed "${seed}"`,'',`Goal: 30 provinces in 5 regions of 2 districts. Reached ${maxSize} provinces (peak ${maxSizeAt}). ${reached?`Hit 30 in ${reached}.`:'Never hit 30.'} ${over?'Campaign ended: '+g().player.reason:''}`,'',
 `Entries: ${Object.entries(counts).map(([k,v])=>`${k} ${v}`).join(', ')}`,'','## Issues found',...issues.map(x=>`- **${x.sev}** (${x.when}): ${x.text}`),'',
 `## People encountered (${people.length})`,'| Name | Age | Alive | Home | Traits | Best skill | Met | How |','|---|---|---|---|---|---|---|---|',...people.map(p=>`| ${p.name} | ${p.age} | ${p.alive?'yes':'no'} | ${p.home} | ${p.traits.join(', ')} | ${p.best} | ${p.first} | ${p.how.join(', ')} |`),'',
 '## Full log','',...log.map(e=>`- ${e.when} · **${e.cat}** · ${e.text}`)].join('\n');
fs.writeFileSync(`reports/playthrough/${seed}.md`,md);fs.writeFileSync(`reports/playthrough/${seed}.json`,JSON.stringify({log,people,issues},null,1));
console.log(JSON.stringify({maxSize,maxSizeAt,reached,over,reason:g().player.reason,counts,issues:issues.length,people:people.length,final:myProvs().length},null,1));
