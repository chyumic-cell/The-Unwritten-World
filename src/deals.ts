// Deals: ways to grow and to win that are politics first. Every court answers by a rule the player can read before
// asking, and the player is always asked, never signed up.
//  protection   a small court accepts you as its protector: it pays a tenth of its income, stays out of every alliance
//               against you, and you must defend it. After years of keeping your word it may ask to join you for good.
//  purchase     buy a border province a realm does not hold dear.
//  joint war    two realms agree on a common enemy and attack on the same day. Each keeps what it takes.
//  stand aside  pay a court to stay out of your next war with a named enemy.
import {openOf} from './desk.ts';
import {judged} from './sight.ts';
import {rng,clamp} from './core.ts';
import {addEvent} from './sim.ts';
import {command} from './politics.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,joinRealms,realmName} from './game.ts';
import {yearlyIncome} from './trade.ts';
import {declareWar,neighboursOfRealm,ensureWar,atWar,canFight} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {kinship,bondOf} from './bonds.ts';
import {warPower,guardsOf} from './rivals.ts';
import {routes} from './sea.ts';
const MONTH=30,YEAR=360,fmt=(n:number)=>Math.round(n).toLocaleString('en-US');
export type Ward={lord:string;ward:string;since:number;asked?:number};
export const ensureWards=(g:any)=>(g.wards??=[]) as Ward[];
export const lordOf=(g:any,rt:string)=>ensureWards(g).find(x=>x.ward===rt)?.lord??null;
export const wardsOf=(g:any,rt:string)=>ensureWards(g).filter(x=>x.lord===rt).map(x=>x.ward);
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
const busy=(g:any,rt:string)=>openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt));
const purse=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
function pay(s:any,from:string,to:string,sum:number){const w=s.world,g=s.sim.game;if(purse(s,from)<sum)throw Error(`That takes ${fmt(sum)} coin.`);let due=sum;for(const i of [capitalOf(w,g,from),...realm(w,from)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}g.treasury[capitalOf(w,g,to)]+=sum;}
const me=(s:any)=>{const g=s.sim.game;if(!g.player||g.player.over)throw Error('No campaign');return playerRoot(s.world,g)!;};
const infamyOf=(g:any,w:any,rt:string)=>g.player&&!g.player.over&&playerRoot(w,g)===rt?(g.player.infamy||0):0;
export const wardLimit=(s:any,rt:string)=>{const w=s.world,ld=s.sim.people[(s.sim.leaders[w.provinces[capitalOf(w,s.sim.game,rt)].id]?.id??0)-1];return 2+Math.floor((ld?.sk?.[0]??4)/2);};
// ---- protection ---------------------------------------------------------------------------------------------------
export function protectView(s:any,lord:string,rt:string){const w=s.world,g=s.sim.game,no=(why:string)=>({ok:false,why,will:0});
 if(lordOf(g,rt))return no(lordOf(g,rt)===lord?'They are already under your protection.':`They are protected by ${nm(s,lordOf(g,rt)!)}.`);if(lordOf(g,lord))return no('A country under protection cannot protect others.');if(wardsOf(g,rt).length)return no('They protect others themselves.');
 if(!neighboursOfRealm(w,lord).includes(rt))return no('They are out of reach.');if(atWar(g,lord,rt))return no('You are at war.');if(wardsOf(g,lord).length>=wardLimit(s,lord))return no(`Your ruler's diplomacy allows ${wardLimit(s,lord)} protected countries.`);
 const size=realm(w,rt).length,ratio=judged(s,rt,lord)/Math.max(1,warPower(s,rt));if(size>4||ratio<2.5)return no('They are too strong to need a protector.');
 const scared=openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt))?.35:neighboursOfRealm(w,rt).some(o=>o!==lord&&warPower(s,o)>warPower(s,rt)*2&&opinion(g,o,rt)<15)?.2:0,kin=kinship(w,g,capitalOf(w,g,rt),capitalOf(w,g,lord));
 const will=opinion(g,rt,lord)/100+scared+kin*.3+Math.min(.2,ratio/50)-infamyOf(g,w,lord)/70;return {ok:will>=.5,will,why:will>=.5?'They would accept.':opinion(g,rt,lord)<20?'They do not trust you enough yet.':infamyOf(g,w,lord)>20?'Your reputation frightens them.':'They see no need of a protector yet.'};}
export function protect(s:any,lord:string,rt:string){const v=protectView(s,lord,rt);if(!v.ok)throw Error(v.why);const g=s.sim.game;ensureWards(g).push({lord,ward:rt,since:s.sim.day});addOpinion(g,rt,lord,10);if(g.coalition)g.coalition.members=g.coalition.members.filter((x:string)=>x!==rt);
 addEvent(s.sim,s.sim.day,'treaty',capitalOf(s.world,g,rt),[],`${nm(s,rt)} accepted the protection of ${nm(s,lord)}.`);
 for(const x of openOf(ensureWar(g).wars).filter((x:any)=>x.open&&x.b===rt&&x.a!==lord))if(!atWar(g,lord,x.a)&&!(lord===(g.player&&!g.player.over?playerRoot(s.world,g):null)))try{declareWar(s,lord,x.a,'defend',true);}catch{}
 return `${nm(s,rt)} is under your protection.`;}
// Called when a protected court is attacked: its protector must march or lose its name.
export function callLord(s:any,attacker:string,ward:string){const g=s.sim.game,lord=lordOf(g,ward);if(!lord)return;const W=ensureWards(g),pr=g.player&&!g.player.over?playerRoot(s.world,g):null;
 if(lord===attacker){W.splice(W.findIndex(x=>x.ward===ward),1);if(lord===pr){g.player.infamy=(g.player.infamy||0)+30;for(const o of neighboursOfRealm(s.world,lord))addOpinion(g,o,lord,-20);notify(g,s.sim,'treaty',capitalOf(s.world,g,ward),`You attacked a country you had sworn to protect. No one will forget it.`);}return;}
 if(atWar(g,lord,attacker))return;if(lord===pr){g.decisions.push({id:g.nextDecision++,kind:'honour',prov:g.player.prov,day:s.sim.day,deadline:s.sim.day+MONTH,status:'open',from:ward,enemy:attacker,text:`${nm(s,attacker)} has attacked ${nm(s,ward)}, which lives under your protection.`,options:[{key:'march',label:'Keep your word',detail:`You go to war with ${nm(s,attacker)}. Every country that trusts you takes note (+8 opinion).`},{key:'abandon',label:'Leave them to it',detail:'They leave your protection. Your other protected countries lose 25 opinion of you, and every neighbour 8.'}]});return;}
 try{declareWar(s,lord,attacker,'defend',true);}catch{}}
export function resolveHonour(s:any,d:any,key:string){const g=s.sim.game,pr=me(s),W=ensureWards(g),near=neighboursOfRealm(s.world,pr),alive=(r:string)=>realm(s.world,r).length>0;if(!alive(d.from)||!alive(d.enemy))return 'It is already over.';
 if(key==='march'){try{declareWar(s,pr,d.enemy,'defend',true);}catch(e:any){return e.message;}for(const o of [...new Set([...near,d.from])])if(o!==d.enemy)addOpinion(g,o,pr,8);return `You marched to defend ${nm(s,d.from)}.`;}
 const k=W.findIndex(x=>x.ward===d.from);if(k>=0)W.splice(k,1);for(const o of wardsOf(g,pr))addOpinion(g,o,pr,-25);for(const o of near)addOpinion(g,o,pr,-8);addOpinion(g,d.from,pr,-40);return `You left ${nm(s,d.from)} to its fate.`;}
// ---- purchase -----------------------------------------------------------------------------------------------------
export function sellable(s:any,buyer:string,rt:string){const w=s.world,g=s.sim.game,adj=routes(w),mine=new Set(realm(w,buyer)),cap=capitalOf(w,g,rt),op=opinion(g,rt,buyer);if(atWar(g,buyer,rt)||realm(w,rt).length<2||s.sim.day-(g.soldAt?.[rt]??-1e9)<YEAR*10)return [];
 return realm(w,rt).filter((i:number)=>i!==cap&&adj[i].some((j:number)=>mine.has(j))).map((i:number)=>{const b=bondOf(w,g,i,s.sim.day).bond,why=op<0?'They will not sell to a country they dislike.':b>.8?'They would never part with their own people.':'';return {prov:i,name:w.provinces[i].name,price:Math.round(w.provinces[i].population*3.6*(.6+b)*(1+realm(w,buyer).length/w.provinces.length*3)*(1.3-op/200)),bond:b,ok:!why,why};}).sort((a:any,b:any)=>a.price-b.price);}
export function buyProvince(s:any,rt:string,prov:number){const pr=me(s),g=s.sim.game,o=sellable(s,pr,rt).find((x:any)=>x.prov===prov);if(!o)throw Error('That province is not on your border.');if(!o.ok)throw Error(o.why);const nw=command(s.world,{tidy:true,type:'transfer',id:s.world.provinces[prov].id,target:pr});pay(s,pr,rt,o.price);s.world=nw;(g.soldAt??={})[rt]=s.sim.day;g.player.infamy=(g.player.infamy||0)+1;addEvent(s.sim,s.sim.day,'treaty',prov,[],`${nm(s,pr)} bought ${o.name} from ${nm(s,rt)} for ${fmt(o.price)} coin.`);return `${o.name} is yours for ${fmt(o.price)} coin.`;}
// ---- joint war ----------------------------------------------------------------------------------------------------
export function jointView(s:any,a:string,ally:string,foe:string){const w=s.world,g=s.sim.game,no=(why:string)=>({ok:false,why,will:0});if(ally===foe||a===foe)return no('Choose a third country.');if(!neighboursOfRealm(w,ally).includes(foe)||!neighboursOfRealm(w,a).includes(foe))return no('You must both border the enemy.');
 if(busy(g,ally))return no('They are already at war.');if(atWar(g,a,foe))return no('You are already fighting that country.');if(lordOf(g,foe)===a||lordOf(g,foe)===ally||lordOf(g,ally))return no('A vow of protection stands in the way.');if(guardsOf(g,ally,s.sim.day).includes(foe))return no('They have sworn to defend that country.');
 const odds=(warPower(s,a)+warPower(s,ally))/Math.max(1,judged(s,ally,foe)),will=opinion(g,ally,a)/100-opinion(g,ally,foe)/80+clamp((odds-1)*.25,-.4,.45)-(g.rivals?.[ally]?.sus||0)*.5;return {ok:will>=.45,will,why:will>=.45?'They would march with you.':odds<1.3?'They doubt you would win even together.':opinion(g,ally,a)<20?'They do not trust you enough.':'They have no quarrel with that country.'};}
export function jointWar(s:any,a:string,ally:string,foe:string){const v=jointView(s,a,ally,foe);if(!v.ok)throw Error(v.why);const g=s.sim.game,wr:any=declareWar(s,a,foe,'agreed');wr.joint=ally;try{const w2:any=declareWar(s,ally,foe,'agreed',true);w2.joint=a;}catch{}addOpinion(g,a,ally,10);return `You and ${nm(s,ally)} declared war on ${nm(s,foe)} together. Each keeps what it takes.`;}
// ---- standing aside -------------------------------------------------------------------------------------------------
export const asideCost=(s:any,rt:string)=>Math.round(80+yearlyIncome(s,rt)*.25);
export const isAside=(g:any,rt:string,foe:string,day:number)=>!!(g.aside||[]).some((x:any)=>x.rt===rt&&x.foe===foe&&x.until>day);
export function standAside(s:any,rt:string,foe:string){const g=s.sim.game,pr=me(s),op=opinion(g,rt,pr);if(rt===foe)throw Error('Choose a third country.');if(isAside(g,rt,foe,s.sim.day))throw Error('They have already agreed.');if(op<-30)throw Error('They dislike you too much to take your coin.');if(kinship(s.world,g,capitalOf(s.world,g,rt),capitalOf(s.world,g,foe))>.65&&op<30)throw Error('Those are their own kin. They would need to like you far better.');
 const c=asideCost(s,rt);pay(s,pr,rt,c);(g.aside??=[]).push({rt,foe,until:s.sim.day+YEAR*4});return `${nm(s,rt)} took ${fmt(c)} coin and will stay out of any war between you and ${nm(s,foe)} for four years.`;}
// ---- monthly ------------------------------------------------------------------------------------------------------------
export function dealsMonth(s:any){const g=s.sim.game,sim=s.sim,W=ensureWards(g),pr=g.player&&!g.player.over?playerRoot(s.world,g):null,r=rng(s.world.settings.seed+'/deals/'+sim.day),alive=(x:string)=>realm(s.world,x).length>0;
 if(g.aside)g.aside=g.aside.filter((x:any)=>x.until>sim.day&&alive(x.rt)&&alive(x.foe));
 for(const x of W.slice()){const drop=()=>{const k=W.indexOf(x);if(k>=0)W.splice(k,1);};if(!alive(x.lord)||!alive(x.ward)||x.lord===x.ward){drop();continue;}
  const w=s.world,due=Math.round(yearlyIncome(s,x.ward)/12*.1);let left=due;for(const i of realm(w,x.ward)){const t=Math.min(left,Math.max(0,g.treasury[i]));g.treasury[i]-=t;left-=t;}g.treasury[capitalOf(w,g,x.lord)]+=due-left;
  if(sim.day%YEAR!==0)continue;addOpinion(g,x.ward,x.lord,5);const op=opinion(g,x.ward,x.lord),years=(sim.day-x.since)/YEAR;
  if(op<-15||infamyOf(g,w,x.lord)>60||warPower(s,x.ward)>warPower(s,x.lord)*.7){drop();if(x.lord===pr||x.ward===pr)notify(g,sim,'treaty',capitalOf(w,g,x.ward),`${nm(s,x.ward)} no longer accepts the protection of ${nm(s,x.lord)}.`);continue;}
  // years of kept promises: the court asks to belong. A player is never folded into someone else's realm this way.
  const kin=kinship(w,g,capitalOf(w,g,x.ward),capitalOf(w,g,x.lord));if(x.ward===pr||years<12||busy(g,x.ward)||op/100+kin*.5+years/40<.95||sim.day-(x.asked??-1e9)<YEAR*5||r()>.35)continue;x.asked=sim.day;
  if(x.lord===pr){const k=realm(w,x.ward).length;g.decisions.push({id:g.nextDecision++,kind:'join',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',from:x.ward,text:`After ${Math.floor(years)} years under your protection, ${nm(s,x.ward)} asks to join your country for good.`,options:[{key:'accept',label:'Welcome them',detail:`${k} province${k===1?'':'s'} join you freely: no war, no infamy, and they already trust you.`},{key:'decline',label:'Leave things as they are',detail:'They stay a protected country.'}]});}
  else try{const n=nm(s,x.ward),cap=capitalOf(w,g,x.lord);drop();joinRealms(s,capitalOf(w,g,x.ward),cap,`After ${Math.floor(years)} years of protection, ${n} joined ${w.provinces[cap].name}`);}catch{}}
 if(sim.day%YEAR!==0)return;const roots=[...new Set(s.world.provinces.map((_:any,i:number)=>sovereign(s.world,i)))] as string[];
 if(pr&&realm(s.world,pr).length>=s.world.provinces.length*.3){const M=((g.coalition?.members||[]) as string[]).filter(alive).sort((a,b)=>realm(s.world,b).length-realm(s.world,a).length);for(const m of M.slice().reverse()){if(!alive(m)||r()>.2)continue;const w=s.world,big=M.find(o=>o!==m&&alive(o)&&realm(w,o).length>=realm(w,m).length*2&&neighboursOfRealm(w,m).includes(o)&&opinion(g,m,o)>-25&&!atWar(g,m,o)&&kinship(w,g,capitalOf(w,g,m),capitalOf(w,g,o))>.35);if(!big||busy(g,m))continue;try{const a=nm(s,m),b=nm(s,big);joinRealms(s,capitalOf(w,g,m),capitalOf(w,g,big),`Fearing ${nm(s,pr)}, ${a} joined ${b}`);notify(g,sim,'coalition',capitalOf(s.world,g,pr),`Fearing you, ${a} gave itself to ${b}. Your rivals are closing ranks.`);break;}catch{}}}
 // other courts cut deals too
 for(const a of roots){const w=s.world;if(a===pr||!alive(a)||realm(w,a).length<3)continue;const near=neighboursOfRealm(w,a);
  if(r()<.25){const o=near.filter(x=>x!==pr&&realm(w,x).length<=4&&protectView(s,a,x).ok)[0];if(o)try{protect(s,a,o);}catch{}}
  if(!pr||!near.includes(pr)||g.decisions.some((d:any)=>d.status==='open'&&['protection','jointwar'].includes(d.kind))||sim.day-(g.dealAskAt?.[a]??-1e9)<YEAR*5)continue;
  if(protectView(s,a,pr).ok&&r()<.5){(g.dealAskAt??={})[a]=sim.day;g.decisions.push({id:g.nextDecision++,kind:'protection',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',from:a,text:`${nm(s,a)} offers to protect you. You would pay it a tenth of your income, and it would answer for any attack on you.`,options:[{key:'accept',label:'Accept protection',detail:'You stay free and keep your own country. You can outgrow it and walk away.'},{key:'decline',label:'Stand alone',detail:'Nothing changes.'}]});continue;}
  const foe=near.filter(f=>f!==pr&&neighboursOfRealm(w,pr).includes(f)&&opinion(g,a,f)<=-15&&!((g.treaties?.[f]||0)>sim.day)&&jointView(s,pr,a,f).ok).sort((x,y)=>opinion(g,a,x)-opinion(g,a,y))[0];
  if(foe&&r()<.35){(g.dealAskAt??={})[a]=sim.day;g.decisions.push({id:g.nextDecision++,kind:'jointwar',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',from:a,enemy:foe,text:`${nm(s,a)} has a quarrel with ${nm(s,foe)} and proposes that you attack it together. Each of you keeps what it takes.`,options:[{key:'accept',label:'March together',detail:`War with ${nm(s,foe)} begins at once, with an ally at your side. Conquests in an agreed war cost half the infamy.`},{key:'decline',label:'Stay out of it',detail:`${nm(s,a)} thinks a little less of you (−5).`}]});}}}
export function resolveDeal(s:any,d:any,key:string){const g=s.sim.game,pr=me(s);if(realm(s.world,d.from).length===0)return 'That country no longer exists.';
 if(d.kind==='honour')return resolveHonour(s,d,key);
 if(d.kind==='join'){if(key!=='accept')return 'They remain under your protection.';const W=ensureWards(g),k=W.findIndex(x=>x.ward===d.from);if(k<0)return 'They are no longer under your protection.';W.splice(k,1);return joinRealms(s,capitalOf(s.world,g,d.from),g.player.prov,`${nm(s,d.from)} joined ${nm(s,pr)} of its own will`);}
 if(d.kind==='protection'){if(key!=='accept')return 'You stand alone.';try{protect(s,d.from,pr);}catch(e:any){return e.message;}return `${nm(s,d.from)} now protects you.`;}
 if(d.kind==='jointwar'){if(key!=='accept'){addOpinion(g,d.from,pr,-5);return 'You stayed out of it.';}try{return jointWar(s,pr,d.from,d.enemy);}catch(e:any){return e.message;}}return '';}
export function leaveProtection(s:any){const g=s.sim.game,pr=me(s),W=ensureWards(g),k=W.findIndex(x=>x.ward===pr);if(k<0)throw Error('No one protects you.');const l=W[k].lord;W.splice(k,1);addOpinion(g,l,pr,-15);return `You no longer answer to ${nm(s,l)}.`;}
// ---- Rallying: a court at war tries to talk others into joining it. Whoever is asked weighs it for themselves: how much
// they hate the enemy, how much they like the one asking, whether the two of them together would be stronger, whether they
// can reach the enemy at all, and whether they are already fighting elsewhere. Nobody is obliged (defence pacts are oaths,
// handled apart); a refusal costs the asker's goodwill a little.
export function rallyWorth(s:any,z:string,asker:string,foe:string){const g=s.sim.game,w=s.world;if(z===asker||z===foe||atWar(g,z,asker)||atWar(g,z,foe))return -9;
 if(!canFight(w,z,foe))return -9;const hate=-opinion(g,z,foe)/100,like=opinion(g,z,asker)/100,side=warPower(s,asker)+warPower(s,z),them=Math.max(1,warPower(s,foe));
 return hate*1.2+like*.6+Math.min(1,side/them-1)*.5-(busy(g,z)?.6:0)-.35;}
const rallyCandidates=(s:any,asker:string,foe:string)=>{const w=s.world,g=s.sim.game;const roots=[...new Set(w.provinces.map((_:any,i:number)=>sovereign(w,i)))] as string[];
 return roots.filter(z=>z!==asker&&z!==foe&&opinion(g,z,foe)<=-20&&rallyWorth(s,z,asker,foe)>-9).sort((a,b)=>rallyWorth(s,b,asker,foe)-rallyWorth(s,a,asker,foe));};
function joinIn(s:any,z:string,asker:string,foe:string){const wr:any=declareWar(s,z,foe,'agreed',true);wr.joint=asker;addOpinion(s.sim.game,z,asker,12);return wr;}
export function rallyMonth(s:any){const sim=s.sim,g=sim.game,W=ensureWar(g),w=s.world,r=rng(w.settings.seed+'/rally/'+sim.day),pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const wr of openOf(W.wars).filter((x:any)=>x.open&&!x.quiet)){for(const [asker,foe] of [[wr.a,wr.b],[wr.b,wr.a]] as [string,string][]){
  if(asker===pr||sim.day-((wr.rally??={})[asker]??wr.start)<MONTH*4||r()>.3)continue;wr.rally[asker]=sim.day;
  const z=rallyCandidates(s,asker,foe)[0];if(!z)continue;
  if(z===pr){if(g.decisions.some((d:any)=>d.status==='open'&&d.kind==='rally'))continue;
   g.decisions.push({id:g.nextDecision++,kind:'rally',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',from:asker,enemy:foe,text:`${nm(s,asker)} is at war with ${nm(s,foe)} and asks you to join it. You think of ${nm(s,foe)} at ${Math.round(opinion(g,pr,foe))} and of ${nm(s,asker)} at ${Math.round(opinion(g,pr,asker))}.`,options:[
    {key:'accept',label:'Join the war',detail:`War with ${nm(s,foe)} begins at once, with ${nm(s,asker)} at your side. They think much better of you (+12), and so does everyone else who hates ${nm(s,foe)}.`},
    {key:'decline',label:'Stay out of it',detail:`${nm(s,asker)} thinks a little less of you (-5).`}]});continue;}
  const v=rallyWorth(s,z,asker,foe);
  if(v>0){try{joinIn(s,z,asker,foe);const t=`${nm(s,asker)} persuaded ${nm(s,z)} to join its war on ${nm(s,foe)}.`;addEvent(sim,sim.day,'war',capitalOf(w,g,z),[],t);if(pr===foe||pr===asker)notify(g,sim,'war',capitalOf(w,g,pr),t);}catch{}}
  else addOpinion(g,z,asker,-3);}}}
export function resolveRally(s:any,d:any,key:string){const g=s.sim.game,pr=me(s);if(!realm(s.world,d.from).length||!realm(s.world,d.enemy).length)return 'That war is over.';
 if(!openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===d.from&&x.b===d.enemy||x.b===d.from&&x.a===d.enemy)))return 'That war is over.';
 if(key!=='accept'){addOpinion(g,d.from,pr,-5);return 'You stayed out of it.';}try{joinIn(s,pr,d.from,d.enemy);return `You joined ${nm(s,d.from)} in its war on ${nm(s,d.enemy)}.`;}catch(e:any){return e.message;}}
// The player asks others to join a war: each candidate weighs it the same way the AI does. Once every four months per war.
export function askAllies(s:any,warId:number){const g=s.sim.game,pr=me(s),wr=ensureWar(g).wars.find((x:any)=>x.id===warId&&x.open);if(!wr)throw Error('No such war');
 if(wr.a!==pr&&wr.b!==pr)throw Error('Not your war');const foe=wr.a===pr?wr.b:wr.a;if(s.sim.day-((wr.rally??={})[pr]??-1e9)<MONTH*4)throw Error('You asked recently; wait a few months before asking again.');wr.rally[pr]=s.sim.day;
 const C=rallyCandidates(s,pr,foe).slice(0,4);if(!C.length)return `No country that dislikes ${nm(s,foe)} can reach it, or all are already in the war.`;
 const yes:string[]=[],no:string[]=[];for(const z of C){if(rallyWorth(s,z,pr,foe)>0){try{joinIn(s,z,pr,foe);yes.push(nm(s,z));}catch{no.push(nm(s,z));}}else{addOpinion(g,z,pr,-2);no.push(nm(s,z));}}
 return (yes.length?`${yes.join(', ')} joined your war on ${nm(s,foe)}.`:'Nobody joined.')+(no.length?` ${no.join(', ')} declined.`:'');}
export function validateDeals(g:any){return ensureWards(g).filter(x=>x.lord===x.ward).map(()=>'country protects itself');}
