// Factions inside the player's realm. Real groups of people with leaders who want things, and who want opposite
// things from each other: the war party wants a war, the peace party wants it ended; the commons want lower taxes,
// the old families want paying. Satisfying one faction angers its rival. Ignored for long, a faction rises in arms:
// provinces break away and fight you, using the same war rules as every other realm.
import {taxCoin} from './budgets.ts';import {setCalm,shift} from './calm.ts';import {openOf} from './desk.ts';
import {blur,knows,judged,mustKnow,met} from './sight.ts';
import {rng,clamp} from './core.ts';
import {addEvent,elect} from './sim.ts';
import {command} from './politics.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,joinRealms,realmName} from './game.ts';
import {vigour,wornOf} from './worn.ts';
import {lateAge,endAge,declareWar,raiseArmy,makePeace,maxRaise,neighboursOfRealm,ensureWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {bondOf,kinship} from './bonds.ts';
import {warPower} from './rivals.ts';
import {lordOf,isAside} from './deals.ts';
import {pain,yearlyIncome,dealsOf,dealValue,blocked,hasDeal} from './trade.ts';

export type Faction={id:number;kind:string;name:string;members:number[];leader:number;power:number;discontent:number;since:number;target?:string;asked?:number;warned?:boolean};
const MONTH=30,YEAR=360;
export const RIVAL:Record<string,string>={war:'peace',peace:'war',commons:'nobles',nobles:'commons'};
const fmt=(n:number)=>Math.round(n).toLocaleString('en-US');

function people(s:any,provs:number[]){const sim=s.sim;return sim.people.filter((p:any)=>p.d===null&&provs.includes(p.p)&&sim.day-p.b>=YEAR*22);}
function pickLeader(s:any,provs:number[],trait:number[],r:()=>number){const sim=s.sim,ruler=new Set(Object.values(sim.leaders).filter(Boolean).map((l:any)=>l.id));
 const pool=people(s,provs).filter((p:any)=>!ruler.has(p.id));if(!pool.length)return -1;const fit=pool.filter((p:any)=>trait.some(t=>p.tr?.includes(t)));const l=(fit.length?fit:pool);return l[Math.floor(r()*l.length)].id;}
// Those who want to leave gather behind someone already in office there: a mayor or a governor, never one sent from outside.
function localHead(s:any,provs:number[],r:()=>number){const g=s.sim.game;for(const i of provs){const l=s.sim.leaders[s.world.provinces[i].id];if(l&&!l.placed&&i!==g.player?.prov&&s.sim.people[l.id-1]?.d===null)return l.id;}return pickLeader(s,provs,[0,3],r);}
const pname=(s:any,id:number)=>{const p=s.sim.people[id-1];return p?p.n+' '+p.f:'unknown';};
const bondAt=(s:any,i:number)=>bondOf(s.world,s.sim.game,i,s.sim.day).bond;
function fightable(s:any,rt:string){const w=s.world,g=s.sim.game,W=g.war;return neighboursOfRealm(w,rt).filter((b:string)=>!(W?.wars||[]).some((x:any)=>(x.a===rt&&x.b===b||x.a===b&&x.b===rt)&&(x.open||x.end!==undefined&&s.sim.day-x.end<YEAR*5)));}
function playerWars(g:any,rt:string){return openOf(g.war?.wars).filter((x:any)=>x.open&&(x.a===rt||x.b===rt));}

export function ensureFactions(g:any){g.factions??=[];g.nextFaction??=1;return g.factions as Faction[];}
export function factionView(s:any){const g=s.sim.game;if(!g.player||g.player.over)return [];return ensureFactions(g).map(f=>({...f,leaderName:pname(s,f.leader),places:f.members.map(i=>s.world.provinces[i].name),demand:demandText(s,f),targetName:f.target?s.world.provinces[capitalOf(s.world,g,f.target)]?.name:undefined}));}
export function demandText(s:any,f:Faction){const w=s.world,g=s.sim.game;switch(f.kind){
 case 'autonomy':return `Self-rule for ${f.members.map(i=>w.provinces[i].name).join(', ')}: taxes of 6% at most and their own law.`;
 case 'war':return `War against ${f.target?w.provinces[capitalOf(w,g,f.target)]?.name:'a neighbour'}, for land and glory.`;
 case 'peace':return 'An end to the war, on whatever terms can be had.';
 case 'commons':return 'Taxes lowered to 10% across the country.';
 case 'nobles':return `Coin for the old families (${fmt(stipend(s))} coin).`;}return '';}
function stipend(s:any){const w=s.world,g=s.sim.game,rt=playerRoot(w,g);return Math.round(realm(w,rt).reduce((t:number,i:number)=>t+w.provinces[i].population,0)*.08);}

// Formation, growth and revolt, once a month.
export function factionsMonth(s:any){const g=s.sim.game,sim=s.sim;if(!g.player||g.player.over)return;const F=ensureFactions(g);let w=s.world;const rt=playerRoot(w,g)!;if(!rt)return;
 const mine=realm(w,rt),cap=capitalOf(w,g,rt),r=rng(w.settings.seed+'/factions/'+sim.day),tax=mine.reduce((t:number,i:number)=>t+g.tax[i],0)/mine.length,wars=playerWars(g,rt);
 // members of a faction must still be in the realm
 for(const f of F)f.members=f.members.filter(i=>mine.includes(i)&&i!==cap&&!(f.kind==='autonomy'&&bondAt(s,i)>=.55&&g.stab[i]>=45)); // provinces that have settled in leave the separatists
 for(let k=F.length-1;k>=0;k--){const f=F[k];if(f.kind==='autonomy'&&!f.members.length||f.kind==='peace'&&!wars.length&&sim.day-f.since>YEAR*2&&f.discontent<10||!s.sim.people[f.leader-1]||s.sim.people[f.leader-1].d!==null&&f.power<30){F.splice(k,1);continue;}
  if(s.sim.people[f.leader-1]?.d!==null){const nl=f.kind==='autonomy'?localHead(s,f.members,r):pickLeader(s,f.members.length?f.members:mine,[7,3],r);if(nl<0){F.splice(k,1);continue;}f.leader=nl;}}
 const has=(k:string)=>F.some(f=>f.kind===k);
 const add=(kind:string,name:string,members:number[],leader:number,extra:any={})=>{if(leader<0)return;const f:Faction={id:g.nextFaction++,kind,name,members,leader,power:20+members.length*6,discontent:10,since:sim.day,...extra};F.push(f);
  const text=`A faction has formed in your country: ${name}, led by ${pname(s,leader)}. They want: ${demandText(s,f)}`;addEvent(sim,sim.day,'faction',cap,[leader],text);notify(g,sim,'faction',cap,text);};
 // the outer provinces, unlike the capital in custom, or recently taken, want to run their own affairs
 const restless=mine.filter(i=>i!==cap&&(bondAt(s,i)<.4||g.stab[i]<38&&bondAt(s,i)<.65));
 if(restless.length&&mine.length>=3){const fa=F.find(f=>f.kind==='autonomy');if(fa){for(const i of restless)if(!fa.members.includes(i))fa.members.push(i);}else if(r()<.35)add('autonomy',`the ${w.provinces[restless[0]].name} Separatists`,restless.slice(),localHead(s,restless,r));}
 // the war party: bold and ruthless notables who want a neighbour's land
 if(!has('war')&&!wars.length&&sim.day>YEAR*2&&r()<.08){const nb=fightable(s,rt);if(nb.length){const tgt=nb.map(b=>({b,op:opinion(g,rt,b),sz:realm(w,b).length})).sort((x,y)=>x.op-y.op||x.sz-y.sz)[0].b;add('war','the War Party',[],pickLeader(s,mine,[7,3],r),{target:tgt});}}
 // the peace party: grows with every month of war
 if(!has('peace')&&wars.some((x:any)=>sim.day-x.start>YEAR*.75)&&r()<.25)add('peace','the Peace Party',[],pickLeader(s,mine,[8,1,9],r));
 if(!has('commons')&&tax>.17&&r()<.2)add('commons','the Commons',[],pickLeader(s,mine,[1,9],r));
 if(!has('nobles')&&mine.length>=4&&r()<.05)add('nobles','the Old Families',[],pickLeader(s,mine,[0,6],r));
 // pressure: what each faction suffers this month
 for(const f of F){let d=0;
  if(f.kind==='autonomy'){// how badly the average member wants out: weak bonds, low stability and high taxes; numbers alone do not make people rebel
   d+=f.members.reduce((x,i)=>x+(.55-bondAt(s,i))*6+(50-g.stab[i])/12+(g.tax[i]-.12)*20,0)/Math.max(1,f.members.length);}
  else if(f.kind==='war'){const atT=wars.some((x:any)=>x.a===f.target||x.b===f.target),can=fightable(s,rt);if(!atT&&f.target&&!can.includes(f.target))f.target=can.sort((a:string,b:string)=>opinion(g,rt,a)-opinion(g,rt,b))[0];d+=atT?-8:wars.length?0:f.target?2.5:-2;}
  else if(f.kind==='peace')d+=wars.length?3+wars.length*1.5:-6;
  else if(f.kind==='commons')d+=(tax-.12)*40;
  else if(f.kind==='nobles')d+=1.6+mine.length*.08;
  f.discontent=clamp(f.discontent+d,0,100);f.power=clamp(f.power+(f.discontent>50?1:-.3)+(f.kind==='autonomy'?f.members.length*.2:0),5,100);
  // discontent costs the realm stability in the places the faction is strong
  if(f.discontent>60)for(const i of (f.members.length?f.members:[cap]))shift(g,i,-(.8*(f.discontent-60)/40));
  // the faction comes to court with its demand
  const openD=g.decisions.some((x:any)=>x.status==='open'&&x.kind==='faction'&&x.fid===f.id);
  if(!openD&&f.discontent>=45&&(f.asked===undefined||sim.day-f.asked>=MONTH*5)&&!(f.kind==='war'&&!f.target)&&!(f.kind==='peace'&&!wars.length))askCourt(s,f);
  if(f.discontent>=85&&!f.warned){f.warned=true;notify(g,sim,'faction',cap,`${cap1(f.name)} are arming. Unless something is done they will rise against you.`);}
  if(f.discontent>=100){if(sim.day-((g.crackAt??={})[rt]??-1e9)<YEAR*8){f.discontent=75;for(const i of (f.members.length?f.members:[cap]))shift(g,i,-(6));notify(g,sim,'faction',cap,`${cap1(f.name)} rioted, but the country still remembers the last rising and few would follow them into another.`);continue;}revolt(s,f);return;}}}
const cap1=(x:string)=>x[0].toUpperCase()+x.slice(1);

/* leaders of a rich country's great families are not bought for pocket money */
function bribeCost(s:any,f:Faction){const w=s.world,g=s.sim.game,pop=realm(w,playerRoot(w,g)).reduce((t:number,i:number)=>t+w.provinces[i].population,0);return Math.round(40+f.power*6+f.members.length*30+pop*(.006+f.power*.0002));}
/** What giving in on taxes takes from you each month, in towns that now pay more than the new rate. */
export function taxLoss(s:any,towns:number[],to:number){const g=s.sim.game,T=towns.filter(i=>g.tax[i]>to+1e-9);return {towns:T.length,coin:Math.round(T.reduce((t,i)=>t+taxCoin(s,i,g.tax[i])-taxCoin(s,i,to),0))};}
export const arrestOdds=(s:any)=>{const g=s.sim.game,q=s.sim.leaders[s.world.provinces[capitalOf(s.world,g,playerRoot(s.world,g)!)].id];return clamp(.3+((q?s.sim.people[q.id-1]:null)?.sk?.[3]??5)*.05,0,1);};
function askCourt(s:any,f:Faction){const w=s.world,sim=s.sim,g=sim.game,rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt);f.asked=sim.day;const rival=RIVAL[f.kind],rv=ensureFactions(g).find(x=>x.kind===rival);
 const grant=f.kind==='autonomy'?'Grant them self-rule (taxes of 6% at most, +10 stability there)':f.kind==='war'?'Declare the war they want':f.kind==='peace'?'Sue for peace now':f.kind==='commons'?'Lower taxes to 10%':'Pay them';
 const options=[{key:'grant',label:grant,detail:`${f.kind==='war'?(()=>{const n=Math.round((g.war?.armies||[]).filter((a:any)=>a.owner===rt).reduce((t:number,a:any)=>t+a.str,0));return n?`You have ${fmt(n)} soldiers. `:'You have no soldiers under arms: you would have to raise them at once. ';})():''}${f.kind==='commons'||f.kind==='autonomy'?(()=>{const x=taxLoss(s,f.kind==='commons'?realm(w,rt):f.members,f.kind==='commons'?.1:.06);return x.coin>0?`You lose about ${fmt(x.coin)} coin a month from ${x.towns} town${x.towns===1?'':'s'}. `:'It costs you no taxes. ';})():''}Their discontent ends.${rv?` ${cap1(rv.name)} will be angered (+30 discontent).`:''}`},
  {key:'bribe',label:`Buy off the leaders (${fmt(bribeCost(s,f))} coin)`,detail:'Discontent falls by 35 for now; the cause remains.'},
  {key:'arrest',label:`Arrest ${pname(s,f.leader)}`,detail:`${Math.round(arrestOdds(s)*100)}% chance, from your ruler's cunning. If it works the faction is badly weakened; if it fails they are enraged.`},
  {key:'ignore',label:'Ignore them',detail:'Discontent keeps rising. At 100 they rise in arms.'}];
 const text=`${cap1(f.name)}, led by ${pname(s,f.leader)}, come to the capital (power ${Math.round(f.power)}, discontent ${Math.round(f.discontent)}). They demand: ${demandText(s,f)}`;
 g.decisions.push({id:g.nextDecision++,kind:'faction',fid:f.id,prov:cap,day:sim.day,deadline:sim.day+MONTH*2,text,options,status:'open'});}

export function resolveFaction(s:any,d:any,key:string){const w=s.world,sim=s.sim,g=sim.game,F=ensureFactions(g),f=F.find(x=>x.id===d.fid);if(!f)return 'The faction has dissolved.';
 const rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt),mine=realm(w,rt),rv=F.find(x=>x.kind===RIVAL[f.kind]),r=rng(w.settings.seed+'/faction/'+d.id);
 if(key==='grant'){let out='';
  if(f.kind==='autonomy'){for(const i of f.members){g.tax[i]=Math.min(g.tax[i],.06);shift(g,i,(10));}out=`Self-rule granted to ${f.members.map(i=>w.provinces[i].name).join(', ')}.`;F.splice(F.indexOf(f),1);}
  else if(f.kind==='war'){if(!f.target)return 'They have no enemy left to fight.';try{declareWar(s,rt,f.target,'the demands of the War Party');out=`War declared on ${realmName(w,g,f.target)}, as the War Party demanded.`;f.discontent=0;}catch(e:any){f.discontent=clamp(f.discontent-10,0,100);return `War could not be declared: ${e.message} The War Party grumbles.`;}}
  else if(f.kind==='peace'){const wr=playerWars(g,rt).sort((a:any,b:any)=>a.start-b.start)[0];if(!wr)return 'There is no war to end.';out=makePeace(s,wr.id,'the Peace Party')||'Peace was made.';f.discontent=0;}
  else if(f.kind==='commons'){for(const i of mine)g.tax[i]=Math.min(g.tax[i],.1);out='Taxes lowered to 10% across the country.';f.discontent=0;}
  else {const c=stipend(s),have=mine.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);if(have<c)return `The treasury cannot pay the ${fmt(c)} coin. The old families are insulted.`;let due=c;for(const i of [cap,...mine]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}out=`The old families were paid ${fmt(c)} coin.`;f.discontent=0;}
  if(rv){rv.discontent=clamp(rv.discontent+30,0,100);out+=` ${cap1(rv.name)} are angered.`;}
  return out;}
 if(key==='bribe'){const c=bribeCost(s,f),have=mine.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);if(have<c)return `The treasury could not pay the ${fmt(c)} coin; ${f.name} were not bought.`;let due=c;for(const i of [cap,...mine]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}f.discontent=clamp(f.discontent-35,0,100);return `The leaders of ${f.name} took ${fmt(c)} coin and went quiet, for now.`;}
 if(key==='arrest'){const ok=r()<arrestOdds(s),who=pname(s,f.leader);
  if(ok){const p=sim.people[f.leader-1];if(p){p.x=sim.day;addEvent(sim,sim.day,'arrest',cap,[p.id],`${who} was arrested and the ${f.name} broken.`);const seat=w.provinces.findIndex((z:any)=>sim.leaders[z.id]?.id===p.id);if(seat>=0)elect(w,sim,seat,false,'after the arrest');}f.power=clamp(f.power-45,5,100);f.discontent=clamp(f.discontent-25,0,100);const nl=pickLeader(s,f.members.length?f.members:mine,[7,3],r);if(nl<0||f.power<=10){F.splice(F.indexOf(f),1);return `${who} was seized at night; ${f.name} have scattered.`;}f.leader=nl;return `${who} was seized at night. ${cap1(f.name)} are weakened, and ${pname(s,nl)} now leads them.`;}
  f.discontent=clamp(f.discontent+25,0,100);shift(g,cap,-(4));return `${who} was warned and escaped. ${cap1(f.name)} are enraged.`;}
 f.discontent=clamp(f.discontent+8,0,100);return `${cap1(f.name)} were turned away from the capital.`;}

// The faction rises: provinces break away as a rebel realm and go to war with you under the ordinary war rules.
/** Towns leave as one country under their leader, raise what they can and go to war with the country they left. */
export function breakAway(s:any,seats:number[],leader:number,power:number,name:string,rt:string,why:string){let w=s.world;const sim=s.sim,g=sim.game;
 s.world=command(w,{type:'split',id:w.provinces[seats[0]].id,name});w=s.world;let nr=sovereign(w,seats[0]);g.capital[nr]=seats[0];
  for(const i of seats.slice(1)){try{const sp=command(w,{type:'split',id:w.provinces[i].id,name:w.provinces[i].name});const r2=sovereign(sp,i);s.world=command(sp,{type:'unite',ids:[nr,r2],name});w=s.world;nr=sovereign(w,seats[0]);g.capital[nr]=seats[0];}catch{}}
  for(const i of seats){setCalm(g,i,55);g.low[i]=0;}
  // the rebels start with a war chest and raise what they can
  g.treasury[seats[0]]+=Math.round(power*15);let raised=0;for(const i of seats){const m=maxRaise(w,g,sim,i);const n=Math.floor(Math.min(m,Math.max(0,g.treasury[i]+g.treasury[seats[0]])/2.5));if(n>=20){try{raiseArmy(s,i,n,`${name} host`);raised+=n;}catch{}}}
  const lp=sim.leaders[w.provinces[seats[0]].id];if(!lp||lp.id!==leader){const p=sim.people[leader-1];if(p&&p.d===null){p.p=seats[0];}elect(w,sim,seats[0],false,'the rebels choose their leader');}
  ensureWar(g);try{declareWar(s,nr,rt,why);}catch{}
 return {nr,raised};}
export function revolt(s:any,f:Faction){let w=s.world;const sim=s.sim,g=sim.game,F=ensureFactions(g),rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt),mine=realm(w,rt);if(F.includes(f))F.splice(F.indexOf(f),1);
 // rebels hold the faction's provinces, or for a court faction, the leader's home province and its unhappiest neighbour
 const home=s.sim.people[f.leader-1]?.p;(g.crackAt??={})[rt]=sim.day;
 // only the least attached provinces rise, and never more than about a seventh of the realm; the rest wait and see
 const loose=f.members.slice().sort((a,b)=>bondAt(s,a)+g.stab[a]/200-bondAt(s,b)-g.stab[b]/200),most=Math.max(1,Math.min(4,Math.ceil(mine.length*.15))),led=f.members.find(i=>sim.leaders[w.provinces[i].id]?.id===f.leader),block=led===undefined?loose.slice(0,1):[led];
 while(block.length&&block.length<most){const next=loose.find(i=>!block.includes(i)&&block.some(j=>w.edges.some((e:any)=>e.a===i&&e.b===j||e.a===j&&e.b===i)));if(next===undefined)break;block.push(next);}
 let seats=block.length?block:[home].filter((i:any)=>i!==undefined&&i!==cap&&mine.includes(i));
 if(!seats.length){const pick=mine.filter((i:number)=>i!==cap).sort((a:number,b:number)=>g.stab[a]-g.stab[b])[0];if(pick===undefined){shift(g,cap,-(25));g.treasury[cap]=Math.round(g.treasury[cap]*.5);const t=`${cap1(f.name)} stormed the palace and looted the treasury before they were driven off.`;addEvent(sim,sim.day,'revolt',cap,[f.leader],t);notify(g,sim,'revolt',cap,t);return;}seats=[pick];}
 const name=w.provinces[seats[0]].name+(f.kind==='autonomy'?' Free League':' Rebels');
 try{const {nr,raised}=breakAway(s,seats,f.leader,f.power,name,rt,`the rising of ${f.name}`);w=s.world;
  addOpinion(g,nr,rt,-60);
  const text=`${cap1(f.name)} have risen in arms! ${seats.map(i=>w.provinces[i].name).join(', ')} broke away as ${name}${raised?` with ${fmt(raised)} soldiers`:''} and are at war with you.`;addEvent(sim,sim.day,'revolt',seats[0],[f.leader],text);notify(g,sim,'revolt',cap,text);}catch(e:any){shift(g,cap,-(15));notify(g,sim,'revolt',cap,`${cap1(f.name)} rose but were scattered (${e.message}).`);}}

export function validateFactions(w:any,sim:any){const g=sim.game,e:string[]=[];for(const f of g.factions||[]){if(!(f.discontent>=0&&f.discontent<=100))e.push('faction discontent out of range');if(!sim.people[f.leader-1])e.push('faction leader missing');}return e;}

// ---- Ultimatums: a far stronger neighbour forces terms on you. You choose, but refusing means war. --------------
function realmPower(s:any,rt:string){const w=s.world,g=s.sim.game;return realm(w,rt).reduce((t:number,i:number)=>t+w.provinces[i].population*(g.stab[i]/100+.3)*vigour(g,i),0)+(g.war?.armies||[]).filter((a:any)=>a.owner===rt).reduce((t:number,a:any)=>t+a.str*3,0);}
export function ultimatumMonth(s:any){const g=s.sim.game,sim=s.sim;if(!g.player||g.player.over||sim.day<YEAR*8)return;const w=s.world,rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt),mine=realm(w,rt),r=rng(w.settings.seed+'/ultimatum/'+sim.day);
 g.tribute??=[];
 // tribute falls due each year; failing to pay is war
 for(const t of g.tribute.slice()){const alive=w.provinces.some((_:any,i:number)=>sovereign(w,i)===t.to);if(!alive||sim.day>=t.until){g.tribute.splice(g.tribute.indexOf(t),1);continue;}
  if((sim.day-t.since)%YEAR!==0)continue;const have=mine.reduce((x:number,i:number)=>x+Math.max(0,g.treasury[i]),0),tn=realmName(w,g,t.to);
  if(have>=t.amount){let due=t.amount;for(const i of [cap,...mine]){const p=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=p;due-=p;if(!due)break;}g.treasury[capitalOf(w,g,t.to)]+=t.amount;notify(g,sim,'tribute',cap,`Tribute of ${fmt(t.amount)} coin paid to ${tn}.`);}
  else{g.tribute.splice(g.tribute.indexOf(t),1);try{declareWar(s,t.to,rt,'unpaid tribute');}catch{}notify(g,sim,'tribute',cap,`You could not pay the ${fmt(t.amount)} coin owed to ${tn}. They have declared war.`);}}
 if(g.decisions.some((x:any)=>x.status==='open'&&x.kind==='ultimatum'))return;
 g.ultAt??={};
 for(const b of neighboursOfRealm(w,rt)){if(g.tribute.some((t:any)=>t.to===b)||(g.ultAt[b]??-1e9)>sim.day-YEAR*4)continue;const atW=openOf(g.war?.wars).some((x:any)=>x.open&&(x.a===b||x.b===b));if(atW)continue;
  const them=realmPower(s,b),me=realmPower(s,rt)*blur(s,b,rt),op=opinion(g,b,rt);if(them<me*2.5||op>30||r()>.025)continue;
  const bn=realmName(w,g,b),border=mine.filter((i:number)=>i!==cap&&w.edges.some((e:any)=>(e.a===i||e.b===i)&&sovereign(w,e.a===i?e.b:e.a)===b))[0];
  const income=mine.reduce((x:number,i:number)=>x+(g.last?.[i]?.income||0),0)*12,amount=Math.max(50,Math.round(income*.2));
  const cede=border!==undefined&&r()<.45;g.ultAt[b]=sim.day;
  const text=cede?`${bn}, ${Math.round(them/Math.max(1,me))} times your strength, demands that you hand over ${w.provinces[border].name}. You have seven days. Refuse, or say nothing, and it is war.`:`${bn}, ${Math.round(them/Math.max(1,me))} times your strength, demands tribute: ${fmt(amount)} coin a year for ten years. You have seven days. Refuse, or say nothing, and it is war.`;
  g.decisions.push({id:g.nextDecision++,kind:'ultimatum',prov:cap,day:sim.day,deadline:sim.day+7,text,from:b,cede:cede?border:undefined,amount,status:'open',
   options:[{key:'yield',label:cede?`Hand over ${w.provinces[border].name}`:`Pay ${fmt(amount)} coin a year`,detail:cede?'You lose the town but keep the peace. Your people think less of you (−8 stability in the capital).':'Paid each year from the country treasury. Miss a payment and it is war.'},
    {key:'refuse',label:'Refuse',detail:`${bn} declares war on you.`}]});
  notify(g,sim,'ultimatum',cap,text);g.notices[g.notices.length-1].urgent=true;return;}}
export function resolveUltimatum(s:any,d:any,key:string){const w=s.world,sim=s.sim,g=sim.game,rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt),bn=w.provinces[capitalOf(w,g,d.from)]?.name||'They';
 const alive=w.provinces.some((_:any,i:number)=>sovereign(w,i)===d.from);if(!alive)return 'The power that made the demand is gone.';
 if(key==='yield'){if(d.cede!==undefined){if(sovereign(w,d.cede)!==rt)return 'The town is no longer yours to give.';try{s.world=command(w,{tidy:true,type:'transfer',id:w.provinces[d.cede].id,target:d.from});shift(g,cap,-(8));addOpinion(g,d.from,rt,10);return `${w.provinces[d.cede].name} was handed over to ${bn}.`;}catch(e:any){return `The handover failed: ${e.message}`;}}
  g.tribute??=[];g.tribute.push({to:d.from,amount:d.amount,since:sim.day,until:sim.day+YEAR*10});addOpinion(g,d.from,rt,10);shift(g,cap,-(4));return `You agreed to pay ${bn} ${fmt(d.amount)} coin a year for ten years.`;}
 try{declareWar(s,d.from,rt,'a refused ultimatum');}catch(e:any){return `You refused; ${bn} could not march (${e.message}).`;}shift(g,cap,(3));return `You refused the demands of ${bn}. They have declared war.`;}

// ---- Great realms crack, but only for a reason. A large AI realm may lose a block of provinces when one of three things
// happens: its ruler has just died and the heir is weak (a succession crisis), the realm is in deep unrest, or it has
// just lost a war. A stable realm under a capable ruler holds together however big it is. The provinces that leave are
// the unhappy ones whose bond with the realm (kinship plus shared history, see bonds.ts) is weak. After a break the rest
// close ranks: the same realm cannot crack again for twenty years.
export function aiFracture(s:any){const sim=s.sim,g=sim.game;if(sim.day%YEAR!==0)return;let w=s.world;const r=rng(w.settings.seed+'/fracture/'+sim.day),pr=g.player&&!g.player.over?playerRoot(w,g):null;
 g.aiRuler??={};const roots=[...new Set(w.provinces.map((_:any,i:number)=>sovereign(w,i)))] as string[];
 for(const rt of roots){w=s.world;if(rt===pr)continue;const mine=realm(w,rt),n=mine.length;const cap=capitalOf(w,g,rt);if(!mine.includes(cap))continue;
  const ld=sim.people[(sim.leaders[w.provinces[cap].id]?.id??0)-1],prevRuler=g.aiRuler[rt];g.aiRuler[rt]=ld?.id;if(n<7)continue;
  const stab=mine.reduce((t:number,i:number)=>t+g.stab[i],0)/n,loose=1-mine.reduce((t:number,i:number)=>t+bondAt(s,i),0)/n;if(sim.day-((g.crackAt??={})[rt]??-1e9)<YEAR*20)continue; // a realm that has just lost provinces closes ranks
  const able=ld?((ld.sk?.[0]??5)+(ld.sk?.[6]??5)+(ld.sk?.[1]??5))/3:5;
  const crisis=prevRuler!==undefined&&ld&&prevRuler!==ld.id&&able<5.5,unrest=stab<45,lost=ensureWar(g).wars.some((x:any)=>!x.open&&x.end!==undefined&&sim.day-x.end<YEAR*2&&(x.a===rt&&x.score<-20||x.b===rt&&x.score>20));
  const spent=wornOf(s,rt)>=60; // both sides bled white: the frontier sees its chance
  if(!crisis&&!unrest&&!lost&&!spent)continue;
  const p=Math.min(.6,(crisis?.3:0)+(unrest?.2*(1+(45-stab)/45):0)+(lost?.12:0)+(spent?.15:0))*(.25+loose*1.5)*Math.min(1.5,(n-5)/8)*(1-.75*lateAge(sim.day))*(1-.6*endAge(sim.day));if(r()>p)continue;
  const unhappy=(i:number)=>{const b=bondAt(s,i);return b<.5&&g.stab[i]<65||b<.7&&g.stab[i]<45;},cands=mine.filter((i:number)=>i!==cap&&unhappy(i));if(!cands.length)continue;
  const start=cands.sort((a:number,b:number)=>g.stab[a]-g.stab[b])[0],adjL=(i:number)=>w.edges.filter((e:any)=>e.a===i||e.b===i).map((e:any)=>e.a===i?e.b:e.a);
  const want=Math.max(2,Math.floor(n*(.15+.15*r()))),block=[start];
  while(block.length<want){const next=block.flatMap(adjL).filter((j:number)=>mine.includes(j)&&j!==cap&&!block.includes(j)&&unhappy(j)).sort((a:number,b:number)=>g.stab[a]-g.stab[b])[0];if(next===undefined)break;block.push(next);}
  const why=crisis?'when '+(ld?ld.n+' '+ld.f:'the new ruler')+' took power and could not hold the old loyalties':unrest?'after years of unrest':spent&&!lost?'when long wars had left it exhausted':'after the country lost its war';
  const oldName=w.provinces[cap].name,name=w.provinces[start].name+(bondAt(s,start)<.45?' Free League':' Rebel Warlords');
  try{let nw=command(w,{type:'split',id:w.provinces[start].id,name});let nr=sovereign(nw,start);
   for(const i of block.slice(1)){try{const sp=command(nw,{type:'split',id:nw.provinces[i].id,name:nw.provinces[i].name});const r2=sovereign(sp,i);nw=command(sp,{type:'unite',ids:[nr,r2],name});nr=sovereign(nw,start);}catch{}}
   s.world=nw;w=nw;(g.crackAt??={})[rt]=sim.day;g.capital[nr]=start;for(const i of block){setCalm(g,i,50);g.low[i]=0;}if(spent){for(const i of block){setCalm(g,i,70);if(g.worn)g.worn[i]*=.3;}(g.risen??={})[start]=sim.day+YEAR*40;}
   g.treasury[start]+=Math.round(block.reduce((t:number,i:number)=>t+w.provinces[i].population,0)*.15);
   for(const i of block){const m=maxRaise(w,g,sim,i),k=Math.floor(Math.min(m,g.treasury[start]/3));if(k>=30)try{raiseArmy(s,i,k);}catch{}}
   ensureWar(g);try{declareWar(s,rt,nr,'the rebellion of '+name);}catch{}addOpinion(g,nr,rt,-60);
   if(sim.leaders[w.provinces[start].id]?.placed)elect(w,sim,start,false,'the rebels choose their leader');const head=sim.people[(sim.leaders[w.provinces[start].id]?.id??0)-1];
   addEvent(sim,sim.day,'secession',start,head?[head.id]:[],`${block.map(i=>w.provinces[i].name).join(', ')} rose against ${oldName} ${why}${head?`, led by ${head.n} ${head.f}`:''}, and broke away as ${name}.`);}catch{}}}

// ---- The world fights back. The more of the world the player rules, the more realms fear them. Every realm near the
// player's lands that does not trust them joins a coalition; when the coalition feels strong enough it strikes together,
// each member declaring its own war. Fear grows with the player's share of the world, so the last provinces are the
// hardest to take.
export function dominion(s:any){const w=s.world,g=s.sim.game;if(!g.player)return null;const rt=playerRoot(w,g);const n=rt?realm(w,rt).length:0;return {held:n,total:w.provinces.length,share:n/w.provinces.length};}
export function coalitionView(s:any){const g=s.sim.game,w=s.world;const c=g.coalition;if(!c||!g.player||g.player.over)return null;return {members:c.members.filter((m:string)=>w.provinces.some((_:any,i:number)=>sovereign(w,i)===m)).map((m:string)=>({root:m,name:realmName(w,g,m),size:realm(w,m).length,...willingness(s,m)})),nextStrike:c.next};}
// Fear is bounded: a modest part comes from how much of the world you hold, the rest from your recent aggression
// (infamy), which fades by a sixth each year. Realms leave the coalition when they come to trust you again.
export function fearOf(s:any){const d=dominion(s);const g=s.sim.game;return d?Math.round(15+Math.min(d.share,.8)*45+(g.player?.infamy||0)):0;}
// People fight harder against a ruler with a bad name, and against one who means to own the world: up to twice as hard.
// It counts in every battle and siege against the player, and conquered people under such a ruler are slower to forgive.
export function defiance(s:any){const g=s.sim.game;if(!g.player||g.player.over)return {name:0,size:0,all:1};const name=clamp(((g.player.infamy||0)-12)/55,0,.75),size=clamp(((dominion(s)?.share||0)-.12)*.7,0,.4);return {name,size,all:1+name+size};}
// Would this member really march against you? Fear and dislike push it; losing trade with you, sanctions biting at home
// and wars of its own hold it back. This is what your statecraft works on, one court at a time.
export function willingness(s:any,m:string){const g=s.sim.game,pr=playerRoot(s.world,g)!,W=ensureWar(g),gap=clamp((fearOf(s)-opinion(g,m,pr))/60,-.5,1.2),hurt=pain(s,m),dep=hasDeal(g,m,pr)&&!blocked(g,m,pr)?12*dealValue(s,m,pr)/yearlyIncome(s,m):0,busy=openOf(W.wars).some((x:any)=>x.open&&(x.a===m||x.b===m)&&x.a!==pr&&x.b!==pr);
 const all=[...new Set([...(g.coalition?.members||[]),m])] as string[],joint=all.filter(o=>!openOf(W.wars).some((x:any)=>x.open&&(x.a===o||x.b===o)&&x.a!==pr&&x.b!==pr)).reduce((t,o)=>t+warPower(s,o),0)/Math.max(1,judged(s,m,pr)),doomed=joint<.55;
 const will=clamp(.3+gap*.6-hurt*1.6-dep*1.2-(busy?.4:0)-(doomed?.35:0),0,1),march=will>=.5;
 const why=busy?'busy with a war of its own':doomed?'the coalition is too weak to survive a war with you, so it waits and arms':hurt>=.08?'sanctions are hurting it':dep>=.15?'it lives on your trade':gap<.35?'it hardly fears you':'';return {will,march,why:march?'afraid and ready':why||'not convinced'};}
// ---- The neutral's argument ----------------------------------------------------------------------------------------
// Attack a court that has done you no harm and every other neutral must ask whether it is next. Each weighs it alone:
// kinship with the victim, what it thinks of you, and how many neutrals you have already attacked. Those who are
// persuaded swear to stand together for six years. That is a league, not a war: it does not march at once. It makes
// your next attack on any of them an attack on all.
export const neutralsAttacked=(s:any)=>((s.sim.game.player?.neutrals||[]) as number[]).filter(d=>s.sim.day-d<YEAR*10).length;
export function isNeutral(s:any,m:string){const g=s.sim.game,pr=playerRoot(s.world,g)!;return m!==pr&&opinion(g,m,pr)>-30&&!(g.coalition?.members||[]).includes(m)&&g.rivals?.[m]?.mood!=='ready to strike'&&!ensureWar(g).wars.some((x:any)=>x.a===m&&x.b===pr&&(x.open||s.sim.day-(x.end??x.start)<YEAR*10));}
export function outrageView(s:any,victim:string,agreed=false){const g=s.sim.game,w=s.world,pr=playerRoot(w,g)!;if(!isNeutral(s,victim))return {neutral:false,courts:[] as {root:string,p:number}[]};
 const c=g.coalition,past=neutralsAttacked(s),near=[...new Set([...neighboursOfRealm(w,pr),...neighboursOfRealm(w,victim)])],W=ensureWar(g);
 const courts=near.filter(o=>o!==pr&&o!==victim&&knows(s,o,pr)&&knows(s,o,victim)&&lordOf(g,o)!==pr&&!((g.treaties?.[o]||0)>s.sim.day)&&!((c?.out?.[o]||0)>s.sim.day)&&!c?.members.includes(o)&&!isAside(g,o,victim,s.sim.day)&&!openOf(W.wars).some((x:any)=>x.open&&(x.a===o&&x.b===victim||x.a===victim&&x.b===o)))
  .map(o=>({root:o,p:clamp((.2+kinship(w,g,capitalOf(w,g,o),capitalOf(w,g,victim))*.3+(20-opinion(g,o,pr))/150+opinion(g,o,victim)/250+past*.14-(hasDeal(g,o,pr)?.12:0))*(agreed?.5:1),.02,.92)})).sort((a,b)=>b.p-a.p);return {neutral:true,courts};}
export function outrage(s:any,victim:string,agreed=false){const g=s.sim.game,sim=s.sim,w=s.world,v=outrageView(s,victim,agreed);if(!v.neutral)return;const c=(g.coalition??={members:[],next:0,warned:0,out:{}}),R=rng(w.settings.seed+'/neutral/'+sim.day+victim),pr=playerRoot(w,g)!;
 (g.player.neutrals=(g.player.neutrals||[]).filter((d:number)=>sim.day-d<YEAR*10)).push(sim.day);const joined=v.courts.filter(x=>R()<x.p).map(x=>x.root);c.sworn??={};for(const o of joined){c.members.push(o);c.sworn[o]=sim.day+YEAR*6;}
 if(joined.length){c.next=Math.max(c.next,sim.day+YEAR*3);const n=(o:string)=>met(s,o)?realmName(w,g,o):'a country you have never met';notify(g,sim,'coalition',capitalOf(w,g,pr),`${n(victim)} had done you no harm. ${joined.map(n).join(', ')} ${joined.length===1?'asks if it is':'ask if they are'} next, and swore to stand together against you. They will not march yet, but attack one and the others may come.`);}}
export function coalitionMonth(s:any){const g=s.sim.game,sim=s.sim;if(!g.player||g.player.over)return;const w=s.world,pr=playerRoot(w,g);if(!pr)return;const pl=g.player;
 const d=dominion(s)!,c=(g.coalition??={members:[],next:0,warned:0,out:{}});c.out??={};g.treaties??={};
 if(sim.day%YEAR===0)pl.infamy=Math.round((pl.infamy||0)*5/6);
 const alive=(m:string)=>w.provinces.some((_:any,i:number)=>sovereign(w,i)===m);
 const near=new Set<string>(neighboursOfRealm(w,pr));for(const o of [...near])for(const o2 of neighboursOfRealm(w,o))if(o2!==pr&&(near.has(o2)||knows(s,o2,pr)))near.add(o2);
 // a conqueror is watched from across the water too: past a tenth of the world by those who dislike the player, past a quarter by all who have heard of them
 if(d.share>=.1)for(const o of new Set(w.provinces.map((_:any,i:number)=>sovereign(w,i))) as Set<string>)if(o!==pr&&(d.share>=.25||opinion(g,o,pr)<-5)&&knows(s,o,pr))near.add(o);
 const fear=fearOf(s),W=ensureWar(g),fighting=(a:string,b:string)=>openOf(W.wars).some((x:any)=>x.open&&(x.a===a&&x.b===b||x.a===b&&x.b===a));
 const left:string[]=[];c.members=c.members.filter((m:string)=>{const keep=alive(m)&&m!==pr&&near.has(m)&&!((g.treaties[m]||0)>sim.day)&&(opinion(g,m,pr)<fear+10||(c.sworn?.[m]||0)>sim.day)&&!c.members.some((o:string)=>o!==m&&fighting(o,m));if(!keep&&alive(m))left.push(m);return keep;});
 if(left.length)notify(g,sim,'coalition',capitalOf(w,g,pr),`${left.map(o=>realmName(w,g,o)).join(', ')} left the coalition against you.`);
 // milestones
 for(const [k,t] of [[.25,'a quarter'],[.5,'half'],[.75,'three quarters']] as [number,string][])if(d.share>=k&&c.warned<k){c.warned=k;notify(g,sim,'dominion',capitalOf(w,g,pr),`You now rule ${t} of the world (${d.held} of ${d.total} towns). Every country that has heard of you is watching.`);}
 const past=neutralsAttacked(s);if(d.share<.1&&!c.members.length||sim.day%MONTH!==0)return;
 // fear: realms within two borders of the player that trust them less than the fear threshold join
 const joined:string[]=[];
 if(sim.day%YEAR===0&&(d.share>=.1||past>=2))for(const o of near){if(c.members.includes(o)||lordOf(g,o)===pr||(g.treaties[o]||0)>sim.day||(c.out[o]||0)>sim.day)continue;if(opinion(g,o,pr)<fear){c.members.push(o);joined.push(o);}}
 if(joined.length)notify(g,sim,'coalition',capitalOf(w,g,pr),`${joined.map(o=>realmName(w,g,o)).join(', ')} ${joined.length===1?'has':'have'} joined the coalition against you. It now counts ${c.members.length} country${c.members.length===1?'':'s'}.`);
 // Attack one member and the others must decide, each for itself, whether to come to its aid.
 for(const wr of openOf(W.wars).filter((x:any)=>x.open&&x.a===pr&&c.members.includes(x.b)&&!x.rallied)){wr.rallied=true;const R=rng(w.settings.seed+'/rally/'+wr.id),came:string[]=[],stayed:string[]=[];
  for(const m of c.members){if(m===wr.b||fighting(m,pr))continue;const v=willingness(s,m),cap=d.share<.1?Math.min(2,past):99;if(came.length<cap&&v.march&&!isAside(g,m,wr.b,sim.day)&&R()<(d.share<.1?.2+v.will*.3:.35+v.will*.5)){try{declareWar(s,m,pr,'defend',true);came.push(m);continue;}catch{}}stayed.push(m);}
  const list=(l:string[])=>l.map(o=>realmName(w,g,o)).join(', ');if(came.length||stayed.length)notify(g,sim,'coalition',capitalOf(w,g,pr),(came.length?`${list(came)} marched to defend ${realmName(w,g,wr.b)}.`:'')+(stayed.length?` ${list(stayed)} stood aside.`:''));if(came.length)c.next=Math.max(c.next,sim.day+YEAR*3);}
 // strike when together they are strong enough, or when the player is already busy in another war
 if(!c.members.length||sim.day<c.next||d.share<.1&&past<3)return;const busy=openOf(W.wars).some((x:any)=>x.open&&(x.a===pr||x.b===pr));
 const ready=c.members.filter((m:string)=>willingness(s,m).march),theirs=defiance(s).all*ready.reduce((t:number,m:string)=>t+realmPower(s,m),0),mine=realmPower(s,pr),r=rng(w.settings.seed+'/coalition/'+sim.day);
 const big=d.share>=.12;if(theirs<mine*(busy?.35:big?.5:.7)||r()>(busy?.2:big?.14:.08))return;
 const struck:string[]=[];for(const m of ready){if(openOf(W.wars).some((x:any)=>x.open&&(x.a===m&&x.b===pr||x.a===pr&&x.b===m)))continue;try{declareWar(s,m,pr,'the coalition against '+realmName(w,g,pr),true);struck.push(m);}catch{}}
 if(struck.length){c.next=sim.day+YEAR*(d.share>=.4?2:big?4:6);addEvent(sim,sim.day,'war',capitalOf(w,g,pr),[],`The coalition marched: ${struck.map(o=>realmName(w,g,o)).join(', ')} declared war on ${realmName(w,g,pr)} together.`);}}

// ---- Statecraft: the player's tools against the coalition. All cost coin; some can be discovered.
function purse(s:any){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!;return realm(w,rt).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);}
function spend(s:any,amount:number){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!,cap=capitalOf(w,g,rt);if(purse(s)<amount)throw Error(`Your country needs ${amount} coin.`);let due=amount;for(const i of [cap,...realm(w,rt).filter((i:number)=>i!==cap)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}}
function ruler(s:any){const w=s.world,sim=s.sim,g=sim.game;return sim.people[(sim.leaders[w.provinces[g.player.prov].id]?.id??0)-1];}
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
export const statecraftCost={treaty:(s:any,rt:string)=>Math.round(40+yearlyIncome(s,rt)*.1),bribe:(s:any,rt:string)=>Math.round(60+yearlyIncome(s,rt)*.35*(1+(dominion(s)?.share||0)*2)),discord:()=>90};
function live(s:any){const g=s.sim.game;if(!g.player||g.player.over)throw Error('No campaign');return playerRoot(s.world,g)!;}
// A treaty of friendship: ten years in which they will not join a coalition against you. Breaking it by war costs dearly.
export function signTreaty(s:any,rt:string){const pr=live(s),g=s.sim.game,sim=s.sim;mustKnow(s,rt);g.treaties??={};if((g.treaties[rt]||0)>sim.day)throw Error('You already have a treaty with '+nm(s,rt)+'.');
 if(openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt&&x.b===pr||x.a===pr&&x.b===rt)))throw Error('You are at war with them.');
 const op=opinion(g,rt,pr),need=25+Math.round((g.player.infamy||0)/2);if(op<need)throw Error(`${nm(s,rt)} does not trust you enough for a treaty (opinion ${op}, needs ${need}). Gifts and time help.`);
 const cost=statecraftCost.treaty(s,rt);spend(s,cost);g.treaties[rt]=sim.day+YEAR*10;addOpinion(g,rt,pr,5);if(g.coalition)g.coalition.members=g.coalition.members.filter((m:string)=>m!==rt);
 notify(g,sim,'treaty',g.player.prov,`Treaty of friendship signed with ${nm(s,rt)} for ten years (${cost} coin). They will not join a coalition against you.`);return `Treaty signed with ${nm(s,rt)}.`;}
// Pay a coalition member to walk away. It may refuse and keep your coin's memory.
export function bribeOut(s:any,rt:string){const pr=live(s),g=s.sim.game,sim=s.sim,c=g.coalition;if(!c||!c.members.includes(rt))throw Error(nm(s,rt)+' is not in the coalition.');c.asked??={};if(sim.day-(c.asked[rt]??-1e9)<YEAR)throw Error(nm(s,rt)+' has already heard your offer this year.');
 const cost=statecraftCost.bribe(s,rt);spend(s,cost);c.asked[rt]=sim.day;const l=ruler(s),dip=l?.sk?.[0]??5,r=rng(s.world.settings.seed+'/bribe/'+sim.day+rt)();
 const p=clamp(.35+dip*.04+(opinion(g,rt,pr)+50)/250-(g.player.infamy||0)/150-Math.max(0,dominion(s)!.share-.3)*.9-Math.min(.4,((c.bought??={})[rt]||0)*.1),.05,.85);c.bought[rt]=(c.bought[rt]||0)+1;
 if(r<p){c.members=c.members.filter((m:string)=>m!==rt);c.out[rt]=sim.day+YEAR*5;addOpinion(g,rt,pr,10);notify(g,sim,'coalition',g.player.prov,`${nm(s,rt)} took ${cost} coin and left the coalition. It will stay out for five years.`);return `${nm(s,rt)} left the coalition.`;}
 addOpinion(g,rt,pr,-5);notify(g,sim,'coalition',g.player.prov,`${nm(s,rt)} took the ${cost} coin and stayed in the coalition anyway.`);return `${nm(s,rt)} kept the coin and stayed in the coalition.`;}
// Set two other realms against each other with forged letters and paid insults. If they fight, neither can march on you.
export function sowDiscord(s:any,a:string,b:string){const pr=live(s),g=s.sim.game,sim=s.sim,w=s.world;if(a===b||a===pr||b===pr)throw Error('Choose two other countries.');mustKnow(s,a,b);
 g.discordAt??=-1e9;if(sim.day-g.discordAt<YEAR)throw Error('Your agents are still lying low after the last plot (once a year).');
 const cm=g.coalition?.members||[],allies=cm.includes(a)&&cm.includes(b),border=neighboursOfRealm(w,a).includes(b);
 if(!border&&!allies)throw Error(nm(s,a)+' and '+nm(s,b)+' neither share a border nor stand together in the coalition.');
 const cost=statecraftCost.discord();spend(s,cost);g.discordAt=sim.day;const l=ruler(s),intel=l?.sk?.[3]??5,R=rng(w.settings.seed+'/discord/'+sim.day+a+b);
 const out:string[]=[];addOpinion(g,a,b,-35);out.push(`${nm(s,a)} and ${nm(s,b)} now distrust each other.`);
 if(allies&&opinion(g,a,b)<=-15&&R()<.35+intel*.05){const out1=willingness(s,a).will<=willingness(s,b).will?a:b;g.coalition.members=g.coalition.members.filter((m:string)=>m!==out1);(g.coalition.out??={})[out1]=sim.day+YEAR*5;out.push(`${nm(s,out1)} will no longer stand beside the other and left the coalition.`);}
 if(border&&R()<.3+intel*.05){try{declareWar(s,a,b,'insult');out.push(`${nm(s,a)} declared war on ${nm(s,b)}.`);}catch(e:any){out.push('They did not go to war: '+e.message);}}
 if(R()<.3-intel*.025){addOpinion(g,a,pr,-30);addOpinion(g,b,pr,-30);g.player.infamy=(g.player.infamy||0)+10;out.push('Your agents were caught: both countries know you were behind it.');}
 notify(g,sim,'discord',g.player.prov,out.join(' '));return out.join(' ');}
// Demand that a small, much weaker neighbour submit and join your realm without a war.
/** The chance they bow, or an error that says why you cannot ask now. */
export function submitOdds(s:any,rt:string):number{const pr=live(s),g=s.sim.game,sim=s.sim,w=s.world;if(!neighboursOfRealm(w,pr).includes(rt))throw Error('Only a neighbour can be made to submit.');
 const n=realm(w,rt).length;if(n>3)throw Error(nm(s,rt)+' is too large to submit without a war (more than three towns).');
 if(sim.day-(g.submitLast??-1e9)<YEAR*3)throw Error('You have made such a demand in the last three years. Pressing another country so soon would unite everyone against you.');if(sim.day-(g.submitAsk?.[rt]??-1e9)<YEAR*3)throw Error(nm(s,rt)+' refused you less than three years ago.');
 if(openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt)))throw Error(nm(s,rt)+' is at war; it will not answer now.');
 const ratio=realmPower(s,pr)/Math.max(1,realmPower(s,rt));if(ratio<6)throw Error(`You are only ${ratio.toFixed(1)} times as strong as ${nm(s,rt)}; it takes at least six times to frighten a country into submission.`);
 const kin=kinship(w,g,capitalOf(w,g,rt),g.player.prov);const l=ruler(s),dip=l?.sk?.[0]??5,coal=g.coalition?.members?.length||0;
 return clamp((ratio-6)/30+opinion(g,rt,pr)/200+dip*.02+(kin-.5)*.6-coal*.06,0,.6);}
export function demandSubmission(s:any,rt:string){const p=submitOdds(s,rt),pr=live(s),g=s.sim.game,sim=s.sim,w=s.world,n=realm(w,rt).length,r=rng(w.settings.seed+'/submit/'+sim.day+rt)();(g.submitAsk??={})[rt]=sim.day;g.submitLast=sim.day;
 g.player.infamy=(g.player.infamy||0)+5*n;
 if(r<p){const name=nm(s,rt);joinRealms(s,capitalOf(w,g,rt),g.player.prov,name+' submitted to '+w.provinces[g.player.prov].name+' without a war');notify(g,sim,'union',g.player.prov,`${name} bowed to your demand and joined your country.`);return `${name} submitted and joined your country.`;}
 for(const o of neighboursOfRealm(w,rt))if(o!==pr)addOpinion(g,o,pr,-5);addOpinion(g,rt,pr,-20);notify(g,sim,'union',g.player.prov,`${nm(s,rt)} refused to submit. Its neighbours took note.`);return `${nm(s,rt)} refused to submit.`;}
