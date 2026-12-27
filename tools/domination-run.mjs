// Can the world be conquered, and does statecraft matter? Two players with the same generalship: "brute" only fights;
// "schemer" also trades, sends gifts, signs treaties, and works on the coalition before each war.
// node tools/domination-run.mjs [seed] [years] [brute|schemer]
import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,resolve,openDecisions,sovereign,realm,playerRoot,capitalOf,sendGift,giftOffer,setRealmTax,campaignCommandCheck,successionOutlook,arrangeMarriage} from '../src/game.ts';
import {raiseArmy,disband,orderMove,pathTo,declareWar,makePeace,neighboursOfRealm,maxRaise,ensureWar} from '../src/war.ts';
import {opinion} from '../src/events.ts';import {command,children} from '../src/politics.ts';import {adjacency} from '../src/sim.ts';
import {coalitionView,signTreaty,bribeOut,sowDiscord,demandSubmission,fearOf,statecraftCost,willingness} from '../src/factions.ts';
import {proposeDeal,dealRefusal,forecast,playerSanction,sanctionRefusal,sanctionOn,ensureTrade,lift} from '../src/trade.ts';
const [,,seed='dom1',Y='250',mode='schemer']=process.argv,years=Number(Y),smart=mode==='schemer';
const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);const adj=adjacency(s.world);
const start=s.world.provinces.map((_,i)=>i).filter(i=>adj[i].length>=3).sort((a,b)=>s.world.provinces[b].population-s.world.provinces[a].population)[0];startCampaign(s,start,process.env.DYN?{lead:'dynasty',succ:'ability',defense:'levy'}:{lead:'council',succ:'election',defense:'levy'});setRealmTax(s,.17);
const pr=()=>playerRoot(s.world,g),mine=()=>realm(s.world,pr()),W=()=>ensureWar(g),coin=()=>mine().reduce((t,i)=>t+Math.max(0,g.treasury[i]),0);
const used={},did=(k,f)=>{try{const r=f();used[k]=(used[k]||0)+1;return r||true;}catch{return null;}};
const armies=()=>W().armies.filter(a=>a.owner===pr()),wars=()=>W().wars.filter(x=>x.open&&(x.a===pr()||x.b===pr()));
const power=r=>realm(s.world,r).reduce((t,i)=>t+s.world.provinces[i].population*(g.stab[i]/100+.3),0)+W().armies.filter(a=>a.owner===r).reduce((t,a)=>t+a.str*3,0);
function decide(){for(const d of openDecisions(g)){if(!mine().includes(d.prov))continue;const sc=o=>{const f=o.fx||{};return (f.coin||0)/60+(f.stab||0)/2+(f.pop||0)/20+(f.op||0)/8+(f.act==='war'?-5:0)+(f.act==='rulerdies'?-50:0)-(f.risk?.fx?.act==='rulerdies'?f.risk.p*60:0);};
 let k;if(d.kind==='famine')k='buy';else if(d.kind==='raid')k='fight';else if(d.kind==='union')k='decline';else if(d.kind==='trade')k='accept';else if(d.kind==='terms')k='accept';else if(d.kind==='sanction')k='refuse';else if(d.kind==='ultimatum')k=mine().length>2&&d.cede===undefined?'yield':'refuse';
 else if(d.kind==='faction')k=d.options.some(o=>o.key==='bribe')&&coin()>600?'bribe':'grant';else k=[...d.options].sort((a,b)=>sc(b)-sc(a))[0].key;try{resolve(s,d.id,d.options.some(o=>o.key===k)?k:d.options[0].key);}catch{}}}
function organise(){const rt=pr(),P=s.world.provinces;if(children(s.world,rt).length<=6)return;const top=id=>{let n=s.world.nodes[id];while(n?.parent)n=s.world.nodes[n.parent];return n?.id;};
 for(let q=0;q<90;q++){const m=Object.values(s.world.nodes).find(n=>!n.archived&&n.kind!=='province'&&n.parent&&top(n.id)===rt);if(!m)break;s.world=command(s.world,{type:'dissolve',id:m.id});}
 let layer=mine().sort((a,b)=>Math.atan2(P[a].y-P[start].y,P[a].x-P[start].x)-Math.atan2(P[b].y-P[start].y,P[b].x-P[start].x)).map(i=>P[i].id);
 while(layer.length>6){const k=Math.ceil(layer.length/6),out=[];for(let q=0;q<k;q++){const ids=layer.slice(Math.round(q*layer.length/k),Math.round((q+1)*layer.length/k));if(ids.length<2){out.push(...ids);continue;}s.world=command(s.world,{type:'group',ids,name:'Region'});out.push('u'+s.world.revision);}layer=out;}}
const truce=o=>W().wars.some(x=>!x.open&&x.end!==undefined&&s.sim.day-x.end<1800&&[x.a,x.b].includes(o)&&[x.a,x.b].includes(pr()));
// the next victim: the weakest court that is free to be attacked
const prey=()=>neighboursOfRealm(s.world,pr()).filter(o=>!truce(o)&&!((g.treaties?.[o]||0)>s.sim.day)).sort((a,b)=>power(a)-power(b))[0];
function scheme(){const target=prey(),nb=neighboursOfRealm(s.world,pr()),co=coalitionView(s)?.members||[],mem=co.map(m=>m.root);
 for(const o of nb)if(coin()>300&&!dealRefusal(s,pr(),o))did('trade',()=>proposeDeal(s,o));
 // gather the courts that matter: coalition members first, then strong neighbours
 const fear=fearOf(s);for(const o of [...mem,...nb.sort((a,b)=>power(b)-power(a))]){if(coin()<1500)break;if(o===target)continue;const op=opinion(g,pr(),o);if(op>fear+12)continue;const z=['lavish','generous','token'].find(z=>giftOffer(s,o,z).cost<coin()*.12);if(z)did('gift',()=>sendGift(s,o,z));if((mem.includes(o)||power(o)>power(pr())*.6)&&statecraftCost.treaty(s,o)<coin()*.1)did('treaty',()=>signTreaty(s,o));}
 const march=co.filter(m=>m.march);
 if(mem.length>=2&&coin()>500){const [a,b]=[...co].sort((x,y)=>power(y.root)-power(x.root));did('discord',()=>sowDiscord(s,a.root,b.root));}
 for(const m of march.sort((a,b)=>power(a.root)-power(b.root)))if(statecraftCost.bribe(s,m.root)<coin()*.2)did('bribe',()=>bribeOut(s,m.root));
 for(const m of march){if(!willingness(s,m.root).march||sanctionOn(g,pr(),m.root)||sanctionRefusal(s,pr(),m.root,true))continue;const f=forecast(s,pr(),m.root,true);if(f.targetShare>=.08&&f.byShare<.05)did('sanctions',()=>playerSanction(s,m.root,true));}
 for(const x of ensureTrade(g).sanctions.filter(x=>x.by===pr()&&!mem.includes(x.target)&&s.sim.day-x.since>720))did('lift',()=>lift(s,x.id));
 if(mem.length<3)for(const o of nb)if(realm(s.world,o).length<=3&&power(pr())>power(o)*7)did('submission',()=>demandSubmission(s,o));}
function military(){const rt=pr(),ws=wars();const myPow=power(rt),stab=mine().reduce((t,i)=>t+g.stab[i],0)/mine().length;
 if(!ws.length){const nb=neighboursOfRealm(s.world,rt).filter(o=>!(smart&&(g.treaties?.[o]||0)>s.sim.day)&&!W().wars.some(x=>!x.open&&x.end!==undefined&&s.sim.day-x.end<1800&&[x.a,x.b].includes(o)&&[x.a,x.b].includes(rt)));
  const co=coalitionView(s)?.members||[],ready=co.filter(m=>m.march);const cost=o=>power(o)+(co.some(m=>m.root===o)?ready.filter(m=>m.root!==o).reduce((t,m)=>t+power(m.root)*.6,0):0);
  const foe=nb.sort((a,b)=>(smart?cost(a)-cost(b):power(a)-power(b)))[0];if(foe&&stab>42&&coin()>mine().length*60&&(smart?cost(foe):power(foe))*1.15<myPow)did('war',()=>{declareWar(s,rt,foe,'border');});}
 if(wars().length)for(const p of mine()){if(armies().some(a=>a.home===p))continue;const n=Math.min(maxRaise(s.world,g,s.sim,p),Math.floor(coin()*.3/.5));if(n>=50)try{raiseArmy(s,p,n);}catch{}}
 else for(const a of armies())if(a.at===a.home&&sovereign(s.world,a.home)===rt)try{disband(s,a.id,true);}catch{}else if(!a.path.length)try{orderMove(s,a.id,a.home);}catch{try{disband(s,a.id,true);}catch{}}
 for(const wr of wars()){const foe=wr.a===rt?wr.b:wr.a,sc=wr.a===rt?wr.score:-wr.score,held=Object.entries(W().occ).filter(([p,o])=>o===pr()&&sovereign(s.world,+p)===foe).length;
  if(sc>=60||sc>=40&&held>=2||sc<=-35||s.sim.day-wr.start>360*2.5){try{makePeace(s,wr.id);}catch{}continue;}
  for(const a of armies()){if(a.path.length||a.siege>0)continue;let b=-1,bd=1e9;for(const i of realm(s.world,foe)){if(W().occ[i]===pr())continue;const p=pathTo(s.world,a.at,i);if(p&&p.length<bd){bd=p.length;b=i;}}if(b>=0&&b!==a.at)try{orderMove(s,a.id,b);}catch{}}}}
let strikes=0;const why={},seenEv=new WeakSet();const tally=()=>{for(const e of s.sim.events.slice(-250)){if(seenEv.has(e))continue;seenEv.add(e);if(/The coalition marched/.test(e.text))strikes++;const me=s.world.provinces[start].name;if(e.kind==='secession'&&(e.text.includes(' from '+me)||e.text.includes('against '+me)))why.unrest=(why.unrest||0)+1;}};const cause={};let peak=1,peakY=0,seen=0,lost=0,prev=1;const at={},curve=[];
for(let m=0;m<years*12&&!g.player.over;m++){const own0=mine(),openW=wars().map(x=>[x.a===pr()?'mywar':'theirwar',x.a===pr()?x.b:x.a]),atk=Object.fromEntries(openW.map(([k,o])=>[o,k]));const f0=(g.factions||[]).length;advanceGame(s,30);tally();{const now=new Set(mine());for(const i of own0)if(!now.has(i)){const o=sovereign(s.world,i);const cap=capitalOf(s.world,g,o);const k=cap===i||own0.includes(cap)?'rebelled':atk[o]||'other';cause[k]=(cause[k]||0)+1;}}void f0;if(g.player.over)break;decide();military();if(smart&&m%3===0)scheme();if(m%3===0)try{const o=successionOutlook(s);if(o?.ruler&&o.ruler.sp<0)arrangeMarriage(s);}catch{}if(m%6===0)try{organise();}catch{}
 const n=mine().length;if(n<prev)lost+=prev-n;prev=n;if(n>peak){peak=n;peakY=m/12|0;}for(const t of [10,20,30,50,75,100])if(n>=t&&!at[t])at[t]=m/12|0;if(m%300===299)curve.push(n);if(process.env.DBG&&m%120===0){const rt=pr(),nb=neighboursOfRealm(s.world,rt);console.log('y'+(m/12),'n',n,'stab',Math.round(mine().reduce((t,i)=>t+g.stab[i],0)/n),'coin',Math.round(coin()),'pow',Math.round(power(rt)),'wars',wars().length,wars().map(x=>Math.round((s.sim.day-x.start)/360)+'y s'+Math.round(x.score)).join(),'nb',nb.map(o=>Math.round(power(o))+((g.treaties?.[o]||0)>s.sim.day?'T':'')).join(),'inf',Math.round(g.player.infamy||0),'fear',fearOf(s),'co',(coalitionView(s)?.members||[]).length,'soldiers',armies().reduce((t,a)=>t+a.str,0));}}
const err=[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];
const marched=s.sim.events.filter(e=>/The coalition marched/.test(e.text)).length;void campaignCommandCheck;void strikes;void seen;
console.log(`${seed} ${mode}: peak ${peak} (y${peakY}) reached ${JSON.stringify(at)} every25y ${curve.join('/')} lost ${lost} ${JSON.stringify(cause)} fighters/wars seen ${W().wars.filter(x=>x.b===pr()).length}def/${W().wars.filter(x=>x.a===pr()).length}atk coalitionStrikes ${strikes} end y${s.sim.day/360|0} ${g.player.won?'WON':g.player.over?'LOST: '+g.player.reason.slice(0,70):'alive '+prev} used ${JSON.stringify(used)}${err.length?' ERR '+err.slice(0,2):''}`);
