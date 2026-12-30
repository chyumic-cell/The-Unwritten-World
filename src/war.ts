import {shift} from './calm.ts';import {tally} from './books.ts';import {warWish,needed,comrades} from './agendas.ts';import {openOf,livingIn} from './desk.ts';
import {holyView,holyDeclared} from './faith.ts';import {wallsK} from './budgets.ts';import {learned,plot} from './learn.ts';import {bondOf} from './bonds.ts';
import {note} from './trace.ts';
import {citShare,draftKeen,draftCitizens} from './citizens.ts';import {armRecruits,aiMotor} from './goods.ts';
import {conquered,subjectOf,garrison,corruption} from './offices.ts';
// War: armies are real residents taken from a province's population, paid from its treasury, moved along the province
// graph, fought, besieged and demobilised. Wars are declared between neighbouring sovereign realms, scored by battles
// and occupation, and ended by peace terms that move provinces through the validated politics command. Headless and
// deterministic; the player and the AI use the same functions.
import {wear,vigour,wornOf,risen} from './worn.ts';
import {wayOf,fightK,paceK,armyWay,wayIndex,biomeAt} from './ways.ts';
import {roadPace,recordRoadPassage} from './roads.ts';
import {hasClaim,bloodClaim,claims} from './council.ts';
import {blur} from './sight.ts';
import {rng,clamp,gap} from './core.ts';
import {adjacency,addEvent,age,elect,MONTH,YEAR} from './sim.ts';
import {owners,root,command} from './politics.ts';
import {routes,isSea,landOf,seas,seaPath} from './sea.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,joinRealms,bigNotice,realmName,seatClaim,seatNews} from './game.ts';
const UPKEEP=.12,RAISE=.5,SPEED=3.2;       // coin per soldier per month; coin per soldier to raise; map cells per day
export type Army={ordered?:number;hand?:boolean;way?:number;arms?:number;motor?:boolean;dry?:boolean;training?:boolean;drill?:number;id:number;owner:string;home:number;at:number;str:number;morale:number;cmd:number;path:number[];left:number;siege:number;name:string;kind:string;fought:number};
export const ensureWar=(g:any)=>{if(!g.war)g.war={armies:[],wars:[],battles:[],occ:{},nextArmy:1,nextWar:1,raised:0,returned:0,fallen:0,sieges:{}};return g.war;};
const dist=(w:any,a:number,b:number)=>gap(w.provinces[a].x,w.provinces[a].y,w.provinces[b].x,w.provinces[b].y);
const cap=(w:any,p:number)=>Math.round(w.provinces[p].population*.2);
/* The draft. A district can field a share of its people (the charter's rule). Everyone it has drafted counts against that share until they come home alive: the dead stay counted, and their places free up only as young people come of age, about a twenty-seventh of the pool a year (the fighting years run roughly from 18 to 45). */
/* Who will carry a spear. Schooled people find other work, a rich trade town has better-paid work, a great city has a
   thousand trades before the army, and nobody fights for officials who steal: each takes a share of the young off the
   rolls. A packed, learned, wealthy capital can be hard to defend with its own sons. */
/* what the town office writes on the papers of the young men its officials have been paid to excuse: the player is meant to
   read a few and see what is going on */
export const ODD_EXEMPTIONS=['flat feet, both hands','allergic to the colour of the uniform','needed at home to count the geese','registered as a lighthouse keeper (inland)','too tall for the tents','sworn to a vow of sitting','the only one who can wind the town clock','left-handed in the mornings','grandmother’s last wish (third grandmother)','excused by reason of a strong singing voice','frightened of horizons','already served, in a dream, with distinction','fainting at the sight of drums','the mayor’s cousin’s neighbour','allergic to boots','needed to guard a well that is dry','short of breath on Thursdays','cannot tell left from right, and proved it'];
export function willingOf(w:any,g:any,sim:any,p:number){const P=w.provinces[p],why:[string,number][]=[],L=g.budgets?.learning?.[p]??10,k=g.sector?.[p]??0,pop=P.population,l=sim.leaders?.[P.id],q=l?sim.people[l.id-1]:null,c=q?corruption(q):0;
 const edu=1-.45*clamp((L-10)/90,0,1),rich=k>=5?.75:k>=1?.87:1,big=pop>20000?Math.pow(20000/pop,.25):1,crook=1-.04*c;
 const odd=ODD_EXEMPTIONS[(p*31+Math.floor(sim.day/360))%ODD_EXEMPTIONS.length];
 if(edu<.98)why.push(['deferred for their college studies',edu]);if(rich<1)why.push(['exempted as essential workers, to keep the economy running through the war',rich]);if(big<.98)why.push(['draft dodgers gone to ground in the crowds',big]);if(crook<.98)why.push([`exempted on papers stamped by the town office, the commonest reason given: “${odd}”`,crook]);
 return {k:clamp(edu*rich*big*crook,.25,1),why};}
export const raisePool=(w:any,g:any,sim:any,p:number)=>{const ch=sim.charters[w.provinces[p].id],k={militia:.1,levy:.15,guard:.2}[ch.defense as 'militia']||.1,own=sovereign(w,p);return w.provinces[p].population*k*(1-draftKeen(w,g,p)*(1-citShare(w,g,p)))*vigour(g,p)*wayOf(w,g,own).raise*willingOf(w,g,sim,p).k;};const livingFrom=(w:any,g:any,p:number)=>{const own=sovereign(w,p);return ensureWar(g).armies.filter((a:Army)=>a.home===p&&a.owner===own).reduce((t:number,a:Army)=>t+a.str,0);};export const draftedFrom=(w:any,g:any,p:number)=>Math.max(livingFrom(w,g,p),g.drafted?.[p]||0);export const fallenFrom=(w:any,g:any,p:number)=>Math.max(0,Math.floor((g.drafted?.[p]||0)-livingFrom(w,g,p)));export const maxRaise=(w:any,g:any,sim:any,p:number)=>Math.max(0,Math.floor(raisePool(w,g,sim,p)-draftedFrom(w,g,p)));export function cameHome(g:any,p:number,n:number){const D=g.drafted;if(!D||!D[p]||!(n>0))return;D[p]=Math.max(0,D[p]-n);if(D[p]<1)delete D[p];}export function draftMonth(s:any){const w=s.world,g=s.sim.game,D=g.drafted;if(!D)return;for(const k of Object.keys(D)){const p=Number(k);if(!w.provinces[p]){delete D[k];continue;}const living=livingFrom(w,g,p),fallen=D[p]-living;if(fallen<=0){D[p]=living;if(D[p]<1)delete D[p];continue;}D[p]-=Math.min(fallen,Math.max(.5,raisePool(w,g,s.sim,p)/324));if(D[p]<1)delete D[p];}}
export const atWar=(g:any,a:string,b:string)=>openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===a&&x.b===b||x.a===b&&x.b===a));
export const warOf=(g:any,a:string,b:string)=>openOf(ensureWar(g).wars).find((x:any)=>x.open&&(x.a===a&&x.b===b||x.a===b&&x.b===a));
const commanderFor=(sim:any,w:any,prov:number)=>{const id=w.provinces[prov].id,l=sim.leaders[id];const kin=livingIn(sim,prov).filter((q:any)=>q.d===null&&!q.x&&q.p===prov&&q.s===1&&age(sim,q)>=18&&age(sim,q)<=60).sort((a:any,b:any)=>b.sk[2]-a.sk[2]||a.id-b.id);return kin[0]?.id??l?.id??-1;};
// ---- raising, ordering, disbanding ---------------------------------------------------------------------------
/** `rising`: everybody joins of their own will, so neither the charter's share nor the price of recruiting holds them back. */
export function raiseArmy(s:any,prov:number,size:number,name?:string,rising=false){const w=s.world,sim=s.sim,g=sim.game,W=ensureWar(g);size=Math.floor(size);
 if(!(size>=20))throw Error('An army needs at least 20 soldiers');if(!rising&&size>maxRaise(w,g,sim,prov))throw Error(`${w.provinces[prov].name} can raise at most ${maxRaise(w,g,sim,prov)} more soldiers under its charter`);
 const cost=rising?0:Math.round(size*RAISE),rt0=sovereign(w,prov),payers=[prov,capitalOf(w,g,rt0),...realm(w,rt0)].filter((x:number,k:number,l:number[])=>l.indexOf(x)===k),have=payers.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);
 if(have<cost)throw Error(`Raising ${size} soldiers costs ${cost} coin; your country holds ${Math.floor(have)}`);
 {let due=cost;for(const i of payers){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}}draftCitizens(w,g,prov,size,w.provinces[prov].population);w.provinces[prov].population-=size;sim.ledger.moveOut[prov]+=size;W.raised+=size;{const D=(g.drafted??={});D[prov]=Math.max(D[prov]||0,livingFrom(w,g,prov))+size;}
 const a:Army={id:W.nextArmy++,owner:sovereign(w,prov),home:prov,at:prov,str:size,morale:Math.round(40+30*bondOf(w,g,prov,sim.day).bond)/* men from a town that does not feel part of the realm ask what they fight for */,cmd:commanderFor(sim,w,prov),path:[],left:0,siege:0,name:name||`${w.provinces[prov].name} Host`,kind:'army',fought:0,way:wayIndex(w,g,sovereign(w,prov))};W.armies.push(a);armRecruits(s,a);
 addEvent(sim,sim.day,'army',prov,a.cmd>0?[a.cmd]:[],`${w.provinces[prov].name} raised ${size} soldiers.`);return a;}
// Rally an army before a fight: a bonus in coin, speeches and drink. Morale jumps at once, but the lift is borrowed: when it
// fades a month later the army falls back below where it was. Once every two months.
export const rallyCost=(a:Army)=>Math.round(a.str*.4);
export function rallyArmy(s:any,id:number){const g=s.sim.game,W=ensureWar(g),a=W.armies.find((x:Army)=>x.id===id),day=s.sim.day;if(!a)throw Error('No such army');
 if((a as any).rallyAt!==undefined&&day-(a as any).rallyAt<MONTH*2)throw Error(`This army was rallied ${day-(a as any).rallyAt} days ago; the men will not believe it again so soon.`);
 const w=s.world,cost=rallyCost(a),payers=[a.home,capitalOf(w,g,a.owner),...realm(w,a.owner)].filter((x:number,k:number,l:number[])=>l.indexOf(x)===k),have=payers.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);
 if(have<cost)throw Error(`A rally costs ${cost} coin; your country holds ${Math.floor(have)}.`);
 {let due=cost;for(const i of payers){const x=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=x;due-=x;if(!due)break;}}
 const lift=Math.min(25,100-a.morale);a.morale+=lift;(a as any).rallyAt=day;(a as any).lift=lift;
 return `${a.name} is rallied: +${Math.round(lift)} morale for about a month (cost ${cost} coin). When it fades they fall ${Math.round(lift+8)} back.`;}
export function disband(s:any,id:number,quiet=false){const g=s.sim.game,W=ensureWar(g),i=W.armies.findIndex((a:Army)=>a.id===id);if(i<0)throw Error('No such army');const a=W.armies[i];
 /* volunteers lent to another court go home to the realm that sent them */const lent=(g.volunteers||[]).find((x:any)=>x.army===a.id),from=lent&&realm(s.world,lent.from).length?capitalOf(s.world,g,lent.from):-1;if(lent){g.volunteers=g.volunteers.filter((x:any)=>x!==lent);if(from>=0&&g.player&&!g.player.over&&lent.from===playerRoot(s.world,g))notify(g,s.sim,'war',from,`${Math.floor(a.str)} of the ${lent.size} volunteers you sent abroad came home.`);}
 const back=from>=0?from:a.home;s.world.provinces[back].population+=a.str;cameHome(g,lent?back:a.home,a.str);s.sim.ledger.moveIn[back]+=a.str;W.returned+=a.str;W.armies.splice(i,1);if(!quiet)addEvent(s.sim,s.sim.day,'army',back,[],`${a.name} was disbanded and ${a.str} soldiers went home to ${s.world.provinces[back].name}.`);}
// An army standing where it may no longer be (a peace, a lapsed passage, a friendship gone sour) leaves at once: home around
// closed land, or back across the land it stands in, never into a third realm. With no way at all, the soldiers go home on their own.
// Where an army goes home to: its own town while its realm still holds it, otherwise the realm's capital; -1 if the realm is gone.
function homeFor(s:any,a:Army){const w=s.world;if(sovereign(w,a.home)===a.owner)return a.home;return realm(w,a.owner).length?capitalOf(w,s.sim.game,a.owner):-1;}
function leaveClosed(s:any,a:Army){const w=s.world,host=sovereign(w,a.at),shut=closedTo(s,a.owner),to=homeFor(s,a);if(to<0){disband(s,a.id);return;}if(a.at===to)return;
 let p=pathTo(w,a.at,to,shut);if(!p){p=pathTo(w,a.at,to,(i:number)=>shut(i)&&sovereign(w,i)!==host);if(p)a.withdraw=host;}
 if(!p||!p.length||!mayPass(s,a.owner,p[0])&&!(a.withdraw&&sovereign(w,p[0])===a.withdraw)){disband(s,a.id);return;}a.path=p;a.left=legFor(w,a,p[0]);a.siege=0;}
// Men who leave an army alive, as deserters or wounded, are residents of their home district again.
function goHome(s:any,a:Army,n:number){if(n<=0)return;const W=s.sim.game.war;cameHome(s.sim.game,a.home,n);s.world.provinces[a.home].population+=n;s.sim.ledger.moveIn[a.home]+=n;W.returned+=n;a.str-=n;}
// Days for one step. A sea crossing takes twice as long, plus a fortnight to find ships and load them.
export const legDays=(w:any,a:number,b:number)=>{if(isSea(w,a,b))return Math.max(1,Math.ceil(dist(w,a,b)/SPEED))*2+15;return Math.max(1,Math.ceil(dist(w,a,b)/SPEED*roadPace(w,a,b)));}; // roads make a march by land quicker
// A route that respects closed borders. If land and the usual lanes cannot get there, the army takes ship: from any harbour
// it may use to any harbour on the same sea, so a realm that bars the road can never bar the sea.
// A realm can make war on its neighbours, and on anyone whose coast its ships can reach from a coast of its own: colonies are taken by sea.
export function canFight(w:any,a:string,b:string){if(neighboursOfRealm(w,a).includes(b))return true;const S=seas(w),theirs=new Set(realm(w,b));return realm(w,a).some((i:number)=>S.to[i].some((j:number)=>theirs.has(j)));}
// A war in which neither side can reach the other, by land or by ship, is not ended: it is simply ignored. After six months
// with no battle it goes quiet: no one is worn by it, no peace is signed, and it stays declared. If either side later finds a
// way to reach the other (a new coast, a conquest, a wrapped edge), the war wakes up again.
// The enemy of my enemy: when a realm goes to war with someone, every court at war with that same foe, or that loathes it,
// thinks better of the attacker, and a little more with every battle won against it. The player hears who approves.
export function cheered(s:any,doer:string,foe:string,amount:number,announce:boolean){const w=s.world,g=s.sim.game,sim=s.sim,glad:string[]=[];
 const roots=new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)));
 for(const z of roots){if(z===doer||z===foe)continue;const op=opinion(g,z,foe),war=atWar(g,z,foe);if(!war&&op>-40)continue;
  const d=Math.round(amount*(war?2:Math.min(2,-op/50)));if(d<1)continue;addOpinion(g,z,doer,d);glad.push(z);}
 const pr=g.player&&!g.player.over?playerRoot(w,g):null;
 if(announce&&pr===doer&&glad.length){const names=glad.slice(0,4).map(z=>realmName(w,g,z));notify(g,sim,'treaty',capitalOf(w,g,pr),`Your war on ${realmName(w,g,foe)} pleases its enemies: ${names.join(', ')}${glad.length>4?` and ${glad.length-4} more`:''} think better of you.`);}
 return glad;}
export function quietWars(s:any){const W=s.sim.game.war;if(!W)return;const w=s.world,sim=s.sim,g=sim.game,pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const wr of W.wars){if(!wr.open)continue;const reach=canFight(w,wr.a,wr.b)||canFight(w,wr.b,wr.a);
  const say=(text:string)=>{if(pr===wr.a||pr===wr.b){const o=pr===wr.a?wr.b:wr.a;notify(g,sim,'war',capitalOf(w,g,pr),text.replace('{o}',realmName(w,g,o)));}};
  if(wr.quiet){if(reach){wr.quiet=false;wr.start=sim.day;say('The quiet war with {o} has woken: there is now a way to reach each other, by land or sea.');}continue;}
  if(!reach&&sim.day-wr.start>=6*MONTH&&!(wr.battlesA||0)&&!(wr.battlesB||0)){wr.quiet=true;say('The war with {o} has gone quiet: neither side can reach the other by land or sea, so both countries simply ignore it. No peace is signed and the war still stands, but it costs nobody anything.');}}}
export function pathTo(w:any,from:number,to:number,avoid?:(i:number)=>boolean){return route(w,from,to,avoid||(()=>false),false)??(avoid?route(w,from,to,avoid,true):null);}
function route(w:any,from:number,to:number,avoid0:(i:number)=>boolean,sail:boolean){const memo=new Int8Array(w.provinces.length),avoid=(i:number)=>{if(!memo[i])memo[i]=avoid0(i)?2:1;return memo[i]===2;},adj=routes(w),S=sail?seas(w):null,n=adj.length,cost=new Array(n).fill(Infinity),prev=new Array(n).fill(-1),done=new Uint8Array(n);cost[from]=0;
 for(;;){let u=-1;for(let i=0;i<n;i++)if(!done[i]&&cost[i]<Infinity&&(u<0||cost[i]<cost[u]))u=i;if(u<0)return null;if(u===to)break;done[u]=1;const next=S?adj[u].concat(S.to[u]):adj[u];for(const v of next){if(v===u||done[v]||v!==to&&avoid(v))continue;const c=cost[u]+legDays(w,u,v);if(c<cost[v]){cost[v]=c;prev[v]=u;}}}
 const out:number[]=[];for(let u=to;u!==from;u=prev[u])out.push(u);return out.reverse();}
// a voyage takes as long as the real way through the water, which can be much longer than the line between the two ports
const voyage=(w:any,a:number,b:number)=>{const P=seaPath(w,a,b);if(!P||P.length<2)return legDays(w,a,b);let d=0;for(let k=1;k<P.length;k++)d+=gap(P[k-1][0],P[k-1][1],P[k][0],P[k][1]);return Math.ceil(d/(SPEED*1.6))+6;}; /* ships go faster than an army marches, but round the coast, not straight across land */
const legFor=(w:any,a:any,to:number,from=a.at)=>isSea(w,from,to)?Math.max(1,Math.round(voyage(w,from,to)*armyWay(a).sea)):Math.max(1,Math.round(legDays(w,from,to)*paceK(a)));
export const legOf=(w:any,a:any)=>a.path.length?legFor(w,a,a.path[0]):0;
export const etaDays=(w:any,from:number,path:number[],a:any={})=>{let d=0,p=from;for(const n of path){d+=legFor(w,a,n,p);p=n;}return d;};
// Armies may only cross land that is their own, that of an enemy they are at war with, or that of a realm that has opened its borders:
// a treaty of friendship, permission asked for, or (between two courts) real goodwill.
export function mayPass(s:any,owner:string,prov:number):boolean{const w=s.world,g=s.sim.game,rt=sovereign(w,prov),day=s.sim.day;if(rt===owner||atWar(g,owner,rt))return true;if((g.passage?.[rt]?.[owner]||0)>day)return true;/* a sworn defender may cross while both fight the same enemy, not in peace */if((g.guards||[]).some((x:any)=>x.until>day&&(x.a===rt&&x.b===owner||x.a===owner&&x.b===rt))&&openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt&&atWar(g,owner,x.b)||x.b===rt&&atWar(g,owner,x.a))))return true;
 if((g.treaties?.[rt]||0)>day&&owner===(g.player&&!g.player.over?playerRoot(w,g):null))return true;if((g.treaties?.[owner]||0)>day&&rt===(g.player&&!g.player.over?playerRoot(w,g):null))return true;
 const pr=g.player&&!g.player.over?playerRoot(w,g):null;return owner!==pr&&rt!==pr&&opinion(g,rt,owner)>=30;}
export const closedTo=(s:any,owner:string)=>(i:number)=>!mayPass(s,owner,i);
export function askPassage(s:any,rt:string){const g=s.sim.game,w=s.world,pr=playerRoot(w,g)!;if(atWar(g,pr,rt))throw Error('You are at war: no need to ask.');const op=opinion(g,rt,pr);
 if((g.passage?.[rt]?.[pr]||0)>s.sim.day)throw Error('They already let your armies cross.');if(op<5)throw Error(`They do not think well enough of you (${Math.round(op)}, needs 5) to let armies cross their land.`);
 ((g.passage??={})[rt]??={})[pr]=s.sim.day+YEAR*2;return `${realmName(w,g,rt)} lets your armies cross its land for two years.`;}
/** The player's own order. An army given one stays under the player's command until it is handed back to the general. */
export function takeCommand(s:any,a:Army){const g=s.sim.game;if(!g.player||a.owner!==playerRoot(s.world,g))return;a.ordered=s.sim.day;if(g.player.general)a.hand=true;}
export function toGeneral(s:any,id?:number){const g=s.sim.game,me=playerRoot(s.world,g);for(const a of ensureWar(g).armies)if(a.owner===me&&(id===undefined||a.id===id)){delete a.hand;delete a.ordered;}}
export function orderMove(s:any,id:number,to:number){const r=marchTo(s,id,to);takeCommand(s,ensureWar(s.sim.game).armies.find((x:Army)=>x.id===id)!);return r;}
function marchTo(s:any,id:number,to:number){const w=s.world,g=s.sim.game,a=ensureWar(g).armies.find((x:Army)=>x.id===id);if(!a)throw Error('No such army');
 if(g.player&&sovereign(w,a.at)!==undefined&&a.owner!==playerRoot(w,g)&&g.player)throw Error('That is not your army');
 const p=a.path.length?a.path[0]:a.at;void p;if(!mayPass(s,a.owner,to))throw Error(`Your army may not enter ${w.provinces[to].name}: it belongs to ${w.provinces[capitalOf(w,g,sovereign(w,to))].name}, you are not at war, and they have not opened their borders. Ask for passage in Diplomacy, or sign a treaty.`);/* an army already on its way finishes the step it is on (a ship does not turn back at sea): the new route starts from there */const under=a.path.length&&a.left<legFor(w,a,a.path[0])?a.path[0]:-1;if(under>=0){const tail=under===to?[]:pathTo(w,under,to,closedTo(s,a.owner));if(!tail)throw Error('No route by land or sea that does not cross closed borders. Ask a country in the way for passage in Diplomacy.');a.path=[under,...tail];a.siege=0;return {path:a.path,days:a.left+(tail.length?etaDays(w,under,tail,a):0)};}const path=pathTo(w,a.at,to,closedTo(s,a.owner));if(!path)throw Error('No route by land or sea that does not cross closed borders. Ask a country in the way for passage in Diplomacy.');a.path=path;a.left=path.length?legFor(w,a,path[0]):0;a.siege=0;if(path.length)a.training=false; // marching ends the drill
 return {path,days:etaDays(w,a.at,path,a)};}
// ---- declaring war, peace ---------------------------------------------------------------------------------------
export const CAUSES:Record<string,string>={border:'a border grievance',raid:'raids that were never answered',insult:'an insult to the ruling family',ambition:'plain ambition',defend:'the defence of an ally',weakened:'its weakness after long wars',revenge:'the land it signed away',fear:'fear of being attacked first',freedom:'the freedom of a colony',supremacy:'who will rule the world',agreed:'an agreed division of its lands',claim:'a claim to the land',throne:'who is the rightful ruler',blood:'a claim by blood to power there',outrage:'an outrage blamed on it',seat:'its claim to be the true heir of that country, since it holds the town the country is named after',holy:'a holy war, blessed by the faith',people:'its people who live there',faithful:'the faithful who live there'};
export function neighboursOfRealm(w:any,rootId:string){const near=owners(w).near,known=near.get(rootId);if(known)return known.slice();const adj=routes(w),out=new Set<string>();for(const i of realm(w,rootId))for(const j of adj[i]){const r=sovereign(w,j);if(r!==rootId)out.add(r);}const l=[...out];near.set(rootId,l);return l.slice();}
// A great war is one between two empires, each with a tenth of the world: it is fought to a decision, not for a border village.
export const isGreat=(w:any,rt:string)=>{const n=realm(w,rt).length;return n>=8&&n>=w.provinces.length*.1;};
export function declareWar(s:any,aRoot:string,bRoot:string,why:string,viaAlly=false){const w=s.world,sim=s.sim,g=sim.game,W=ensureWar(g);
 if(aRoot===bRoot)throw Error('A country cannot fight itself');if(atWar(g,aRoot,bRoot))throw Error('Already at war');if(why==='holy'&&!viaAlly){const hv=holyView(s,aRoot,bRoot);if(!hv.ok)throw Error('No holy war: '+hv.why.join(' '));holyDeclared(s,aRoot,bRoot);}note('war',{a:aRoot,b:bRoot,why,viaAlly});
 // A truce does not stop a war: it makes breaking it costly. The oath-breaker's word is worth less from then on (fewer
 // treaties and pacts), the victim and every court that watched think worse of it, and its own people dislike an unjust war.
 {const last=W.wars.filter((x:any)=>!x.open&&x.end!==undefined&&(x.a===aRoot&&x.b===bRoot||x.a===bRoot&&x.b===aRoot)).sort((x:any,y:any)=>y.end-x.end)[0];
  if(last&&sim.day-last.end<YEAR*5&&!viaAlly){breakOath(s,aRoot,bRoot,'broke a truce');for(const o of new Set([...neighboursOfRealm(w,aRoot),...neighboursOfRealm(w,bRoot)]))if(o!==aRoot&&o!==bRoot)addOpinion(g,o,aRoot,-12);
   for(const i of realm(w,aRoot))shift(g,i,-(4));if(g.player&&!g.player.over&&aRoot===playerRoot(w,g)){g.player.infamy=(g.player.infamy||0)+20;notify(g,sim,'treaty',capitalOf(w,g,aRoot),`You broke the truce with ${realmName(w,g,bRoot)} before it ended. Your word is worth less now: other countries are slower to sign treaties and pacts with you, and your own people call it an unjust war (-4 stability).`);}}}
 if(g.player&&!g.player.over&&aRoot===playerRoot(w,g)){g.treaties??={};if((g.treaties[bRoot]||0)>sim.day){delete g.treaties[bRoot];g.player.infamy=(g.player.infamy||0)+25;for(const o of neighboursOfRealm(w,aRoot))addOpinion(g,o,aRoot,-15);notify(g,sim,'treaty',capitalOf(w,g,aRoot),'You broke your treaty of friendship. Every neighbouring country thinks less of your word.');}}
 if(!viaAlly&&g.player&&!g.player.over&&aRoot===playerRoot(w,g)){if(why==='claim'&&!hasClaim(s,bRoot))throw Error('You have no claim to any of their land.');if(why==='seat'&&!seatClaim(s,aRoot,bRoot))throw Error('You do not hold the town they are named after.');outrage(s,bRoot,why==='agreed'||why==='claim'||why==='seat');}
 const wr={id:W.nextWar++,a:aRoot,b:bRoot,start:sim.day,why,score:0,open:true,warscore:0,battlesA:0,battlesB:0,great:isGreat(w,aRoot)&&isGreat(w,bRoot),held:realm(w,bRoot).length};W.wars.push(wr);cheered(s,aRoot,bRoot,6,true);
 const ca=capitalOf(w,g,aRoot),cb=capitalOf(w,g,bRoot);addEvent(sim,sim.day,'war',ca,[],`${w.provinces[ca].name} declared war on ${w.provinces[cb].name} over ${CAUSES[why]||why}.`);
 for(const r of [aRoot,bRoot]){const c=capitalOf(w,g,r);if(g.player&&!g.player.over&&r===playerRoot(w,g)){notify(g,sim,'war',c,`${w.provinces[ca].name} is at war with ${w.provinces[cb].name} over ${CAUSES[why]||why}.`);if(r===bRoot&&aRoot!==bRoot)g.notices[g.notices.length-1].urgent=true;}}
 if(g.player&&!g.player.over&&bRoot===playerRoot(w,g))warOnPlayerLater(s,aRoot,CAUSES[why]||why);
 const serial=W.wars.filter((x:any)=>x.a===aRoot&&x.id!==wr.id&&sim.day-x.start<YEAR*10).length;for(const r of [aRoot,bRoot])for(const i of realm(w,r))shift(g,i,((r===aRoot?-3-2*serial:2)));if(!viaAlly&&aRoot!==bRoot)honourOaths(s,aRoot,bRoot); // every defence pact answers, AI or player
 if(!viaAlly&&g.player&&!g.player.over&&aRoot===playerRoot(w,g)){if(why!=='agreed'&&!(g.falseFlags||[]).some((f:any)=>f.framed===bRoot&&f.until>sim.day))g.player.infamy=(g.player.infamy||0)+(why==='claim'||why==='seat'?1:4);}if(!viaAlly||lordOf(g,bRoot)===aRoot)callLord(s,aRoot,bRoot);if(!viaAlly)leagueWar(s,aRoot,bRoot);return wr;}
const peaceCost=(w:any,wr:any)=>0;void peaceCost;
import {warOnPlayer,addOpinion,opinion} from './events.ts';import {kneel} from './opening.ts';const g0=(s:any)=>s.sim.game.player&&!s.sim.game.player.over;
import {spoils} from './guardians.ts';import {honourOaths,breakOath} from './oaths.ts';import {leagueWar} from './leagues.ts';
import {callLord,lordOf} from './deals.ts';
import {outrage,defiance} from './factions.ts';
const warOnPlayerLater=(s:any,a:string,why:string)=>warOnPlayer(s,a,why);
// Old empires are brittle: how much of a giant must be held, with its capital, before the whole of it falls.
// `lateAge` runs from 0 in year 200 to 1 in year 400: the time of the last great contests.
export const lateAge=(day:number)=>clamp((day/YEAR-200)/200,0,1);
// `endAge` runs from 0 in year 400 to 1 in year 600: empires quarrel more readily and keep more of what their armies hold.
export const endAge=(day:number)=>clamp((day/YEAR-400)/200,0,1);
const fallShare=(day:number)=>.5-.22*lateAge(day);
// Peace: the winner takes the provinces it holds; provinces that cannot be moved lawfully are paid for in coin instead.
// Towns your armies took by siege in the last ten years that are not yours now (a peace deal once handed them back). Read from the record of events.
export function lostConquests(s:any){const g=s.sim.game,w=s.world,pr=g.player&&!g.player.over?playerRoot(w,g):null;if(!pr)return [] as number[];const mine=realmName(w,g,pr)+' ',out=new Set<number>();
 for(const e of s.sim.events)if(e.kind==='siege'&&s.sim.day-e.day<YEAR*10&&e.text.startsWith(mine)&&/ took .* after a siege\.$/.test(e.text)&&sovereign(w,e.province)!==pr)out.add(e.province);return [...out];}
export function reclaim(s:any,p:number){if(!lostConquests(s).includes(p))throw Error('You did not take that town by siege.');const g=s.sim.game,pr=playerRoot(s.world,g)!,w=s.world,own=sovereign(w,p),rest=realm(w,own).filter((i:number)=>i!==p);
 if(atWar(g,pr,own)){}if(rest.length===0)s.world=joinRealmsQuiet(s,capitalOf(w,g,pr),p);else s.world=command(w,{tidy:true,type:'transfer',id:w.provinces[p].id,target:pr});
 for(const i of rest){const r=sovereign(s.world,i);if(r!==pr&&sovereign(s.world,capitalOf(s.world,g,r))!==r)g.capital[r]=realm(s.world,r).sort((x:number,y:number)=>s.world.provinces[y].population-s.world.provinces[x].population)[0];}
 shift(g,p,-(20));delete ensureWar(g).occ[p];const t=`${s.world.provinces[p].name} is yours: you took it by siege.`;addEvent(s.sim,s.sim.day,'siege',p,[],t);return t;}
/* a siege is real only while the army stands in a town of a realm it is at war with: a counter left over from a war that has
   ended, or a town that has since become the army's own, besieges nothing */
/** Every town with an enemy army round it. */
export function besieged(s:any):Set<number>{const S=new Set<number>();for(const a of s.sim.game.war?.armies||[])if(besieging(s,a))S.add(a.at);return S;}
/** A town with less than a week of food left does not hold out for long. */
export const starvingK=(s:any,at:number)=>s.sim.game.food[at]<s.world.provinces[at].population*.25?1.5:1;
export function besieging(s:any,a:any){if(!(a.siege>0))return false;const o=sovereign(s.world,a.at);return o!==a.owner&&atWar(s.sim.game,a.owner,o);}
export function makePeace(s:any,warId:number,why='peace'){const W=ensureWar(s.sim.game),wr=W.wars.find((x:any)=>x.id===warId);if(!wr||!wr.open)throw Error('No such war');for(const x of W.armies)if((x.owner===wr.a||x.owner===wr.b)&&x.siege>0)x.siege=0;note('peace',{a:wr.a,b:wr.b,why,score:wr.score,months:Math.round((s.sim.day-wr.start)/30),great:!!wr.great});
 /* the war a campaign begins with cannot end it: whoever loses that one pays, and lives to try again */if(wr.first&&wr.score>0&&g0(s)&&wr.b===playerRoot(s.world,s.sim.game)&&realm(s.world,wr.b).length===1){const G=s.sim.game,home=G.player.prov;wr.open=false;wr.end=s.sim.day;for(const p of Object.keys(W.occ))if(Number(p)===home)delete W.occ[p];const due=Math.max(60,Math.round(s.world.provinces[home].population*.03/10)*10);kneel(s,wr.a,due);for(const a of [...W.armies])if(!atWarAny(G,a.owner)&&(a.owner===wr.a&&sovereign(s.world,a.at)!==wr.a||a.owner===wr.b&&a.at!==home))disband(s,a.id,true);const t=`You lost the war. ${realmName(s.world,G,wr.a)} lets you stay in charge, under them: ${due.toLocaleString('en-US')} coin a year for twenty years. Declare war on them when you are ready to be free.`;addEvent(s.sim,s.sim.day,'peace',home,[],t);notify(G,s.sim,'war',home,t);G.notices[G.notices.length-1].urgent=true;return t;}
 let w=s.world;const sim=s.sim,g=sim.game;wr.open=false;wr.end=sim.day;const lost=[...realm(w,wr.a),...realm(w,wr.b)].map((i:number)=>({i,was:sovereign(w,i)}));let winner=wr.score>0?wr.a:wr.score<0?wr.b:null;const loser=winner===wr.a?wr.b:wr.a;let text='';
 if(winner){const adjW=routes(w),mineW=new Set(realm(w,winner)),capL=capitalOf(w,g,loser);let held=Object.entries(W.occ).filter(([p,r])=>r===winner&&sovereign(w,Number(p))===loser).map(([p])=>Number(p));
  // one war wins at most two provinces; the rest are handed back. Whole realms are swallowed only when they are that small.
  held.sort((a,b)=>(adjW[b].some((j:number)=>mineW.has(j))?1:0)-(adjW[a].some((j:number)=>mineW.has(j))?1:0)||(a===capL?1:0)-(b===capL?1:0));// a province is annexed whole when its realm is small beside the winner
  const size=realm(w,loser).length,crush=why!=='ceded'&&Math.abs(wr.score)>=60&&(size<=Math.max(3,Math.floor(realm(w,winner).length/6))&&held.includes(capL)||!!wr.great&&held.includes(capL)&&held.length>=size*fallShare(sim.day));if(crush){const wc=capitalOf(w,g,winner),nl=realm(w,loser).length;const byPlayer=g.player&&!g.player.over&&winner===playerRoot(w,g);try{s.world=w=joinRealmsQuiet(s,wc,capL);winner=sovereign(w,wc);if(byPlayer)g.player.infamy=(g.player.infamy||0)+Math.round(6*nl*(wr.joint?.5:1));}catch{}text=`${w.provinces[wc].name} crushed its enemy and annexed the whole country (${nl} town${nl===1?'':'s'}).`;for(const o of neighboursOfRealm(w,winner))addOpinion(g,winner,o,-10*nl);held=[];}
  else if(realm(w,loser).length>2)held=held.filter(p=>p!==capL).slice(0,why==='ceded'?held.length:Math.max(2,Math.ceil(size*((wr.great?.5:.25)+.35*endAge(sim.day)))));let taken=0,paid=0;
  for(const p of held){const keep=realm(w,loser).length;
   if(keep<=1){try{const wc=capitalOf(w,g,winner);s.world=w=joinRealmsQuiet(s,wc,Number(p));winner=sovereign(w,wc);taken=held.length;}catch{}break;}
   try{const nw=command(w,{tidy:true,type:'transfer',id:w.provinces[p].id,target:winner});s.world=w=nw;taken++;shift(g,p,-(20));}catch{const c=Math.min(g.treasury[p],Math.round(w.provinces[p].population*.3));g.treasury[p]-=c;g.treasury[capitalOf(w,g,winner)]+=c;paid+=c;}}
  if(taken&&g.player&&!g.player.over&&winner===playerRoot(w,g))g.player.infamy=(g.player.infamy||0)+Math.round(6*taken*(wr.joint?.5:1));
  // losing a great war shakes the whole empire
  if(wr.great&&!crush&&Math.abs(wr.score)>=60)for(const i of realm(w,loser))shift(g,i,-(10));
  if(taken){for(const o of neighboursOfRealm(w,winner))if(o!==loser)addOpinion(g,winner,o,-10*taken);}
  if(!crush&&!taken&&!paid&&why!=='stuck'&&why!=='ceded'){const lp=realm(w,loser);let due=Math.round(lp.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0)*.2);const wc=capitalOf(w,g,winner);for(const i of lp){const t=Math.min(due,Math.max(0,Math.round(g.treasury[i]*.2)));g.treasury[i]-=t;g.treasury[wc]+=t;paid+=t;}}
  if(!crush)text=why==='ceded'&&!taken?`${realmName(w,g,wr.a)} and ${realmName(w,g,wr.b)} made peace on agreed terms.`:why==='ceded'?`${realmName(w,g,loser)} gave up ${taken} town${taken===1?'':'s'} to ${realmName(w,g,winner)} to end the war while it still had an army.`:why==='stuck'&&!taken?`${realmName(w,g,wr.a)} could not take ${realmName(w,g,wr.b)}'s land and pulled its armies back. Both are worn down by the war.`:`${realmName(w,g,winner)} won the war: ${taken?`${taken} town${taken===1?'':'s'} changed hands`:'no town changed hands'}${paid?`${taken?' and':', but'} ${paid} coin was paid in reparations`:''}.`;}
 else{text='The war ended in a stalemate and both sides went home.';if(sim.day-wr.start<90)for(const i of realm(w,wr.a))shift(g,i,-(5));}
 for(const [p,r] of Object.entries(W.occ))if(r===wr.a||r===wr.b)if(!openOf(W.wars).some((x:any)=>x.open&&(x.a===r||x.b===r)))delete W.occ[p];
 /* home by open land or by sea where it can; an army caught in the land it was fighting may withdraw across that land, never
    into a third realm that has not opened its borders. With no such way home, the soldiers are sent home on their own. */
 for(const a of [...W.armies])if(!atWarAny(g,a.owner)&&a.at!==a.home&&sovereign(w,a.at)!==a.owner){const host=sovereign(w,a.at),shut=closedTo(s,a.owner),to=homeFor(s,a);if(to<0){disband(s,a.id);continue;}
  let p=pathTo(w,a.at,to,shut);if(!p&&!mayPass(s,a.owner,a.at)){p=pathTo(w,a.at,to,(i:number)=>shut(i)&&sovereign(w,i)!==host);if(p)a.withdraw=host;}
  if(!p){disband(s,a.id);continue;}a.path=p;a.left=p.length?legFor(w,a,p[0]):0;}
 if(winner&&loser)conquered(s,lost.filter(x=>x.was===loser&&sovereign(w,x.i)===winner).map(x=>x.i),winner);
 addEvent(sim,sim.day,'peace',capitalOf(w,g,winner||wr.a),[],text);
 for(const r of [wr.a,wr.b])if(g.player&&!g.player.over&&r===playerRoot(w,g))notify(g,sim,'peace',capitalOf(w,g,r),text);return text;}
const recentWar=(g:any,a:string,b:string,day:number)=>ensureWar(g).wars.some((x:any)=>!x.open&&x.end!==undefined&&day-x.end<YEAR*4&&(x.a===a&&x.b===b||x.a===b&&x.b===a));
const atWarAny=(g:any,r:string)=>openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===r||x.b===r));
function joinRealmsQuiet(s:any,host:number,joiner:number){const before=s.world;joinRealms(s,joiner,host,'conquest');return s.world===before?before:s.world;}
// ---- the daily tick -----------------------------------------------------------------------------------------------
export function warDay(s:any){const W=s.sim.game.war;if(!W||(!W.armies.length&&!openOf(W.wars).some((x:any)=>x.open)))return;
 const w=s.world,sim=s.sim,g=sim.game,r=rng(w.settings.seed+'/war/'+sim.day);
 for(const a of W.armies)a.way??=wayIndex(w,g,a.owner);
 // movement
 for(const a of [...W.armies]){if(!a.path.length){a.left=0;if(!mayPass(s,a.owner,a.at)&&!(a.withdraw&&sovereign(w,a.at)===a.withdraw))leaveClosed(s,a);continue;}if(--a.left>0)continue;
  /* the border is checked again at every step: a war may have ended, a passage lapsed or a friendship soured since the march began */
  if(a.withdraw&&sovereign(w,a.at)!==a.withdraw)delete a.withdraw;
  if(!mayPass(s,a.owner,a.path[0])&&!(a.withdraw&&sovereign(w,a.path[0])===a.withdraw)){const goal=a.path[a.path.length-1],np=goal===a.path[0]?null:pathTo(w,a.at,goal,closedTo(s,a.owner));
   if(np&&np.length&&mayPass(s,a.owner,np[0])){a.path=np;a.left=legFor(w,a,np[0]);}else{a.path=[];a.left=0;}continue;}
  const next=a.path.shift()!;recordRoadPassage(s,a.at,next,a.str);const hostileHere=W.armies.some((b:Army)=>b.at===next&&atWar(g,a.owner,b.owner));if(isSea(w,a.at,next))a.morale=Math.max(20,a.morale-15*armyWay(a).sea);a.at=next;a.siege=0; // soldiers land seasick and scattered
  if(a.path.length)a.left=legFor(w,a,a.path[0]);else a.left=0;void hostileHere;}
 // battles: hostile armies sharing a province fight until one yields
 const byProv=new Map<number,Army[]>();for(const a of W.armies){if(!byProv.has(a.at))byProv.set(a.at,[]);byProv.get(a.at)!.push(a);}
 for(const [prov,list] of byProv){if(list.length<2)continue;const owners=[...new Set(list.map(a=>a.owner))];let fought=false;
  for(let x=0;x<owners.length&&!fought;x++)for(let y=x+1;y<owners.length&&!fought;y++){if(!atWar(g,owners[x],owners[y]))continue;
   const A=list.filter(a=>a.owner===owners[x]),B=list.filter(a=>a.owner===owners[y]);if(!A.length||!B.length)continue;fought=true;battle(s,prov,A,B,r);}}
 // sieges and occupation
 for(const a of W.armies){const own=sovereign(w,a.at);if(own===a.owner||!atWar(g,a.owner,own)||a.path.length)continue;if(W.armies.some((b:Army)=>b.at===a.at&&atWar(g,b.owner,a.owner)))continue;
  const pr=w.provinces[a.at];if(W.occ[a.at]===a.owner)continue;if(!a.siege&&g.player&&!g.player.over&&own===playerRoot(w,g)){notify(g,sim,'siege',a.at,`${a.name}, about ${(Math.round(a.str/50)*50).toLocaleString('en-US')} soldiers, has laid siege to your town of ${pr.name}.`);bigNotice(g);}a.siege+=siegePace(s,a,a.at);
  if(a.siege>=8){W.occ[a.at]=a.owner;(W.annex??=[]).push({p:a.at,o:a.owner});a.siege=0;wear(g,a.at,10);const wr=warOf(g,a.owner,own);if(wr){wr.gain=sim.day;wr.score+=(wr.a===a.owner?1:-1)*(capitalOf(w,g,own)===a.at?40:18);}
   shift(g,a.at,-(15));addEvent(sim,sim.day,'siege',a.at,a.cmd>0?[a.cmd]:[],`${a.name} took ${pr.name} after a siege.`);
   for(const rr of [a.owner,own])if(g.player&&!g.player.over&&rr===playerRoot(w,g)){notify(g,sim,'siege',a.at,rr===own?`${a.name} took your town of ${pr.name} after a siege.`:`${a.name} took ${pr.name} after a siege.`);if(rr===own)bigNotice(g);}}}
 // an occupied province whose occupier has left and lost the war is freed
 for(const [p,o] of Object.entries(W.occ)){const here=W.armies.some((b:Army)=>b.at===Number(p)&&b.owner===o);if(!here&&!atWar(g,o as string,sovereign(w,Number(p))))delete W.occ[p];}
 W.battles=W.battles.filter((b:any)=>sim.day-b.day<MONTH);
 // A town that has fallen after a siege passes to the besieger at once, capital or not. If it was the last town of its realm, the whole realm is absorbed.
 for(const q of [...(W.annex??[]),...Object.entries(W.occ).map(([p,o])=>({p:Number(p),o:o as string}))]){const w2=s.world,own=sovereign(w2,q.p);if(W.occ[q.p]!==q.o||own===q.o||!atWar(g,q.o,own))continue;const wr=warOf(g,q.o,own);if(!wr||(wr.annexed||0)>=5&&!(wr.why==='seat'&&q.o===wr.a))continue;const rest=realm(w2,own).filter((i:number)=>i!==q.p),last=rest.length===0;if(last&&wr.first&&q.o===wr.a&&g0(s)&&own===playerRoot(w2,g)){wr.score=Math.max(1,wr.score);makePeace(s,wr.id);continue;}
  const you=g.player&&!g.player.over?playerRoot(w2,g):null,won=!!you&&q.o===you; /* asked now: a country that takes the last town of another gets a new id */
  try{if(last)s.world=joinRealmsQuiet(s,capitalOf(w2,g,q.o),q.p);else s.world=command(w2,{tidy:true,type:'transfer',id:w2.provinces[q.p].id,target:q.o});}catch{continue;}
  // what is left of their realm needs a capital of its own again
  for(const i of rest){const r=sovereign(s.world,i);if(r!==q.o&&sovereign(s.world,capitalOf(s.world,g,r))!==r){const pool=realm(s.world,r);g.capital[r]=pool.sort((x:number,y:number)=>s.world.provinces[y].population-s.world.provinces[x].population)[0];}}
  wr.annexed=(wr.annexed||0)+1;delete W.occ[q.p];shift(g,q.p,-(20));conquered(s,[q.p],sovereign(s.world,q.p));
  seatNews(s); // whoever holds the town a country is named after has a claim on all of it
  if(won)g.player.infamy=(g.player.infamy||0)+Math.round(6*(wr.joint?.5:1));
  const t=`${s.world.provinces[q.p].name} now belongs to ${realmName(s.world,g,sovereign(s.world,q.p))}: the siege is won and the town is held.`;addEvent(sim,sim.day,'siege',q.p,[],t);
  for(const rr of [q.o,own])if(rr===you&&!g.player.over){notify(g,sim,'siege',q.p,rr===own?`You have lost ${s.world.provinces[q.p].name}. It now belongs to ${realmName(s.world,g,sovereign(s.world,q.p))}.`:spoils(s,q.p));if(rr===own)bigNotice(g);}}
 W.annex=[];
 if(sim.day%MONTH===0){tally(s,'other');upkeep(s);tally(s,'army');}}
const menIn=(L:Army[])=>L.reduce((t,a)=>t+a.str,0);
const headOf=(s:any,L:Army[])=>L.reduce((t,a)=>{const c=a.cmd>0?s.sim.people[a.cmd-1]:null;return t+a.str*(c?c.sk[2]:4);},0)/Math.max(1,menIn(L));
/** What an army is worth on a field, before luck. */
function fieldPower(s:any,prov:number,L:Army[],foe:number,defending:boolean){const w=s.world,mine=menIn(L);return L.reduce((t,a)=>{const c=a.cmd>0?s.sim.people[a.cmd-1]:null,skill=c?c.sk[2]:4;return t+a.str*(.3+.7*a.morale/100)*/* spirit counts: a host at 0 fights at less than a third of its strength */(1+(skill-5)*.04)*fightK(w,a,prov,defending,mine,foe);},0)*/* several separate hosts on one field fight worse than one: each answers to its own commander */Math.max(.75,1-.05*(L.length-1))*(risen(s,L[0].owner)?1.2:1)*(defending?1.18:1);}
/** What sets two sides apart, greatest first, seen from the first of them: above 1 helps it. */
function edges(s:any,prov:number,A:Army[],B:Army[]):[string,string,number][]{const own=sovereign(s.world,prov),m=(L:Army[])=>L.reduce((t,a)=>t+a.morale*a.str,0)/Math.max(1,menIn(L)),nA=menIn(A),nB=menIn(B),dA=own===A[0].owner,dB=own===B[0].owner,k=(L:Army[],d:boolean,n:number,f:number)=>L.reduce((t,a)=>t+a.str*fightK(s.world,a,prov,d,n,f),0)/Math.max(1,n);
 return ([['more soldiers','fewer soldiers',nA/Math.max(1,nB)],['better spirit','lower spirit',(.3+.7*m(A)/100)/(.3+.7*m(B)/100)],['a better commander','a weaker commander',(1+(headOf(s,A)-5)*.04)/(1+(headOf(s,B)-5)*.04)],['its own ground','the enemy’s own ground',(dA?1.18:1)/(dB?1.18:1)],['better arms and land that suits it','worse arms or land that suits the enemy',k(A,dA,nA,nB)/Math.max(.01,k(B,dB,nB,nA))]] as [string,string,number][]).sort((x,y)=>Math.abs(Math.log(y[2]))-Math.abs(Math.log(x[2])));}
const whyWon=(s:any,prov:number,A:Army[],B:Army[])=>{const E=edges(s,prov,A,B);return (aWins:boolean)=>{const L=E.filter(x=>aWins?x[2]>1.06:x[2]<.94).slice(0,2).map(x=>x[0]);return L.length?`The winner had ${L.join(' and ')}.`:'It could have gone either way.';};};
/** Before you march: what stands there now, and who would likely win. */
export function battleForecast(s:any,id:number,prov:number):{foes:number;ratio:number;word:string;tone:'good'|'even'|'bad';why:string[]}|null{const g=s.sim.game,W=ensureWar(g),a=W.armies.find((x:Army)=>x.id===id);if(!a)return null;const B=W.armies.filter((x:Army)=>x.at===prov&&!x.path.length&&x.str>0&&atWar(g,x.owner,a.owner));if(!B.length)return null;const A=[a,...W.armies.filter((x:Army)=>x.id!==id&&x.at===prov&&x.owner===a.owner&&!x.path.length)],own=sovereign(s.world,prov),you=g.player&&!g.player.over?playerRoot(s.world,g):null,hard=you===a.owner?defiance(s).all:1,ratio=fieldPower(s,prov,A,menIn(B),own===a.owner)/Math.max(1,fieldPower(s,prov,B,menIn(A),B.some((x:Army)=>x.owner===own))*hard);
 const E=edges(s,prov,A,B).filter(x=>Math.abs(Math.log(x[2]))>.06).slice(0,3).map(x=>x[2]>1?`you have ${x[0]}`:`you face ${x[1]==='fewer soldiers'?'more soldiers':x[1]==='lower spirit'?'better spirit':x[1]==='a weaker commander'?'a better commander':x[1]==='the enemy’s own ground'?'them on their own ground':'better arms or land that suits them'}`);if(hard>1.05)E.push('everyone fights harder against you');
 return {foes:menIn(B),ratio,word:ratio>=1.5?'You should win.':ratio>=1.12?'You will probably win.':ratio>.89?'It could go either way.':ratio>.67?'You will probably lose.':'You would lose.',tone:ratio>=1.12?'good':ratio>.89?'even':'bad',why:E};}
function battle(s:any,prov:number,A:Army[],B:Army[],r:()=>number){const w=s.world,sim=s.sim,g=sim.game,W=g.war,pr=w.provinces[prov],ownerSide=sovereign(w,prov);
 const nA=menIn(A),nB=menIn(B),men=menIn,power=(L:Army[],defending:boolean)=>fieldPower(s,prov,L,L===A?nB:nA,defending)*(.85+.3*r()),reason=whyWon(s,prov,A,B);
 const you=g.player&&!g.player.over?playerRoot(w,g):null,grit=(L:Army[],foe:Army[])=>you&&L[0].owner!==you&&foe.some(a=>a.owner===you)?defiance(s).all:1;const defA=ownerSide===A[0].owner,pa=power(A,defA)*grit(A,B),pb=power(B,!defA&&ownerSide===B[0].owner)*grit(B,A),aWins0=pa>=pb,W20=aWins0?A:B,L20=aWins0?B:A,ratio=Math.min(pa,pb)/Math.max(pa,pb,1);
 // A battle lasts days: each day both sides bleed a little and the beaten side's nerve drops, until one side breaks.
 const F=(W.fights??={});let ft=F[prov];if(!ft||ft.over||sim.day-ft.last>3){ft=F[prov]={day:sim.day,sa:nA,sb:nB,dead:0,da:0,db:0,last:sim.day};const txt=`${A[0].name} and ${B[0].name} met in battle at ${pr.name}.`;addEvent(sim,sim.day,'battle',prov,[],txt);for(const rr of new Set([A[0].owner,B[0].owner]))if(g.player&&!g.player.over&&rr===playerRoot(w,g))notify(g,sim,'battle',prov,txt+' The fighting will go on for days.');}
 ft.last=sim.day;const loseFrac=clamp(.2+.25*ratio,.15,.5)*.2,winFrac=clamp(.05+.14*ratio,.04,.2)*.2;
 const wa=armyWay(A[0]),wb=armyWay(B[0]),dW=aWins0?wa:wb,dL=aWins0?wb:wa;
 const hit=(L:Army[],f:number)=>{for(const a of L){const d=Math.min(a.str,Math.max(1,Math.round(a.str*f*(.8+.4*r()))))/* never more than are left */,hurt=Math.floor(d*.4);a.str-=d-hurt;wear(g,a.home,Math.min(12,(d-hurt)/Math.max(50,w.provinces[a.home].population)*220));ft.dead+=d-hurt;if(L===A)ft.da=(ft.da||0)+d-hurt;else ft.db=(ft.db||0)+d-hurt;W.fallen+=d-hurt;goHome(s,a,hurt);a.fought++;}};
 hit(L20,loseFrac*dL.hurt*dW.bite*dW.bleed*(dL.rout==='melt'?.7:1));hit(W20,winFrac*dW.hurt*dL.bleed);
 for(const a of L20)a.morale=clamp(a.morale-(dL.rout?5:8),0,100);for(const a of W20)a.morale=clamp(a.morale-1.5,0,100);
 const nerve=(L:Army[])=>L.reduce((t,a)=>t+a.morale*a.str,0)/Math.max(1,men(L)),brokeA=nerve(A)<=0||men(A)<ft.sa*.4||men(A)<=0,brokeB=nerve(B)<=0||men(B)<ft.sb*.4||men(B)<=0; /* a side breaks when its spirit is gone, or it has lost six men in ten */
 if(!brokeA&&!brokeB){W.armies=W.armies.filter((a:Army)=>a.str>0);return;} // still fighting tomorrow, without the bands that were wiped out today
 ft.over=true;delete F[prov];const aWins=brokeA===brokeB?nerve(A)>=nerve(B):brokeB,W2=aWins?A:B,L2=aWins?B:A,dead=ft.dead,vW=aWins?wa:wb,vL=aWins?wb:wa;
 // A beaten army is finished: whoever is left goes home to their province's people. Only that province can raise another, and not at once.
 const broken:Army[]=[];for(const a of L2){broken.push(a);(W.beaten??={})[a.home]=sim.day+MONTH*3;}
 for(const a of W2){a.morale=clamp(a.morale+6,0,100);a.drill=Math.min(100,(a.drill??10)+4*vW.drill);}
 for(const a of [...A,...B])if(a.cmd>0&&r()<(L2.includes(a)?.1:.03)){const c=sim.people[a.cmd-1];if(c&&c.d===null){c.d=sim.day;addEvent(sim,sim.day,'death',prov,[c.id],`${c.n} ${c.f}, commanding ${a.name}, fell in battle at ${pr.name}.`);for(let k=0;k<w.provinces.length;k++)if(sim.leaders[w.provinces[k].id]?.id===c.id)elect(w,sim,k,false,'succession on death');if(c.sp>=0){const sp=sim.people[c.sp-1];if(sp&&sp.sp===c.id)sp.sp=-1;}a.cmd=-1;}}
 for(const a of [...A,...B])if(a.str<10){W.fallen+=a.str;a.str=0;}
 for(const a of broken)if(a.str>0){addEvent(sim,sim.day,'army',a.at,[],`${a.name} was beaten and broke. The survivors went home.`);if(g.player&&!g.player.over&&a.owner===playerRoot(w,g))notify(g,sim,'battle',a.at,`${a.name} was beaten. The survivors went home and that army is gone. ${w.provinces[a.home].name} must raise a new one.`);disband(s,a.id,true);}
 W.armies=W.armies.filter((a:Army)=>a.str>0);
 const wr=warOf(g,A[0].owner,B[0].owner);if(wr){if(wr.a===A[0].owner)wr.battlesA=(wr.battlesA||0)+1;else wr.battlesB=(wr.battlesB||0)+1;wr.score+=(aWins===(wr.a===A[0].owner)?1:-1)*(8+Math.round(10*ratio));}
 const WN=W2[0].name,LN=L2[0].name;W.battles.push({day:sim.day,prov,winner:W2[0].owner,loser:L2[0].owner,dead});cheered(s,W2[0].owner,L2[0].owner,2,false);
 const text=`${WN} defeated ${LN} at ${pr.name}; ${dead} soldiers fell. ${vW.win} ${vL.lose}`;addEvent(sim,sim.day,'battle',prov,[],text);
 for(const rr of new Set([A[0].owner,B[0].owner]))if(g.player&&!g.player.over&&rr===playerRoot(w,g)){const mineA=rr===A[0].owner,lost=(mineA?ft.da:ft.db)||0,won=aWins===mineA,E=reason(aWins);notify(g,sim,'battle',prov,`${won?'You won':'You lost'} at ${pr.name}. ${lost} of your soldiers fell, and ${(mineA?ft.db:ft.da)||0} of theirs. ${E.replace('The winner had',won?'You had':'They had').replace('its own ground',won?'your own ground':'their own ground').replace('suits it',won?'suits you':'suits them')}`);if(broken.some(a=>a.owner===rr))bigNotice(g);/* losing a whole army is not a line in the corner */}}
function upkeep(s:any){for(const a of ensureWar(s.sim.game).armies as any[])if(a.lift&&s.sim.day-a.rallyAt>=MONTH){a.morale=clamp(a.morale-a.lift-8,0,100);delete a.lift;}
 /* Desertion. Below 65 morale soldiers start slipping away, a few at first and more as spirit sinks: about 1 in 100 a month
    at 50, 8 at 30, 30 at 10, half at 0. An army that has stood at 0 for two months is gone: the last of them walk home. */
 {const W0=ensureWar(s.sim.game),g0=s.sim.game,w0=s.world;for(const a of [...W0.armies] as any[]){if(a.kind&&a.kind!=='army')continue;
  if(a.morale<=0){a.zeroSince??=s.sim.day;}else delete a.zeroSince;
  const last=a.zeroSince!==undefined&&s.sim.day-a.zeroSince>=MONTH*2,f=a.morale>=65?0:.5*Math.pow((65-a.morale)/65,3),d=last?a.str:Math.floor(a.str*f);if(d<1)continue;
  a.str-=d;cameHome(g0,a.home,d);w0.provinces[a.home].population+=d;s.sim.ledger.moveIn[a.home]+=d;W0.returned+=d;
  const pl=g0.player&&!g0.player.over&&a.owner===playerRoot(w0,g0);
  if(a.str<20){const r=a.str;a.str=0;if(r>0){cameHome(g0,a.home,r);w0.provinces[a.home].population+=r;s.sim.ledger.moveIn[a.home]+=r;W0.returned+=r;}W0.armies.splice(W0.armies.indexOf(a),1);if(pl)notify(g0,s.sim,'army',a.at,`${a.name} has melted away: its last soldiers deserted and went home.`);}
  else if(pl&&d>=Math.max(30,a.str*.05))notify(g0,s.sim,'army',a.at,`${d} soldiers deserted ${a.name} (morale ${Math.round(a.morale)}). Rest it in your own land, pay it, or rally it.`);}}const w=s.world,sim=s.sim,g=sim.game,W=g.war;
 for(const a of [...W.armies]){const v=armyWay(a);if(a.training){a.drill=Math.min(100,(a.drill??10)+8*v.drill);}else if((a.drill??10)>10)a.drill=Math.max(10,(a.drill??10)-1);const land=landOf(w),afar=land[a.at]!==land[a.home],foothold=afar&&realm(w,a.owner).some((i:number)=>land[i]===land[a.at]&&W.occ[i]===undefined);
  if(afar){const ill=Math.floor(a.str*(foothold?.012:.03)*v.far);if(ill>0){a.str-=ill;W.fallen+=ill;}}
  /* rest restores spirit: an army standing still on its own side's land, not fighting or besieging, gets its nerve back,
     fastest at home and slowly on a far shore. Without this, morale only ever fell, and worn hosts broke before any fight. */
  if(!a.path.length&&!(a.siege>0)&&!(W.fights?.[a.at]&&!W.fights[a.at].over&&sim.day-W.fights[a.at].last<=3)&&sovereign(w,a.at)===a.owner)a.morale=clamp(a.morale+(afar?3:a.at===a.home?8:5),0,a.unpaid?40:80);
  {const own=sovereign(w,a.at),sc=own!==a.owner&&atWar(g,a.owner,own)?wayOf(w,g,own).scorch:0;if(sc){const ill=Math.floor(a.str*sc);if(ill>0){a.str-=ill;W.fallen+=ill;}}}
  const cost=Math.round(a.str*UPKEEP*v.upkeep*(a.training?1.5:1)*(afar?foothold?1.3:1.8:1)),h=sovereign(w,a.home)===a.owner?a.home:capitalOf(w,g,a.owner);
  /* paid from the army's home first, then the capital, then the realm's other districts, richest first: a rich realm never lets an army starve because its home town is poor */const purse=[h,capitalOf(w,g,a.owner),...realm(w,a.owner).slice().sort((x:number,y:number)=>(g.treasury[y]||0)-(g.treasury[x]||0))],have=[...new Set(purse)].reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]||0),0),mine=g.player&&!g.player.over&&a.owner===playerRoot(w,g);if(have>=cost){let due=cost;for(const i of new Set(purse)){const take=Math.min(due,Math.max(0,g.treasury[i]||0));g.treasury[i]-=take;due-=take;if(due<=0)break;}a.unpaid=0;}else{a.unpaid=(a.unpaid||0)+1;a.morale=clamp(a.morale-12,0,100);goHome(s,a,Math.round(a.str*.06));if(a.morale<=0||a.str<10){addEvent(sim,sim.day,'army',a.home,[],`${a.name} dissolved, unpaid. The men went home.`);if(mine)notify(g,sim,'war',a.at,`${a.name} dissolved: the country could not pay it (${cost.toLocaleString()} coin a month). The soldiers went home.`);{const x=g.notices.at(-1);if(x)x.urgent=true;}goHome(s,a,a.str);}else if(mine)notify(g,sim,'war',a.at,`${a.name} went unpaid this month (it costs ${cost.toLocaleString()} coin; your whole country holds ${Math.round(have).toLocaleString()}). Morale fell to ${Math.round(a.morale)} and some men left. At 0 the army dissolves, in about ${Math.max(1,Math.ceil(a.morale/12))} month${Math.ceil(a.morale/12)===1?'':'s'}.`);{const x=g.notices.at(-1);if(x)x.urgent=true;}}}
 W.armies=W.armies.filter((a:Army)=>a.str>0);
 // war weariness and the end of wars
 for(const wr of W.wars){if(!wr.open||wr.quiet)continue;const months=(sim.day-wr.start)/MONTH; // a quiet war is ignored by both sides
  for(const r of [wr.a,wr.b])for(const i of realm(w,r)){shift(g,i,-(.4));wear(g,i,W.occ[i]!==undefined?1.6:.55);}
  const playerIn=g.player&&!g.player.over&&[wr.a,wr.b].includes(playerRoot(w,g));
  const loserNow=wr.score>=0?wr.b:wr.a,winNow=wr.score>=0?wr.a:wr.b,ls=realm(w,loserNow),fallen=wr.great&&Math.abs(wr.score)>=60&&W.occ[capitalOf(w,g,loserNow)]===winNow&&ls.filter((i:number)=>W.occ[i]===winNow).length>=ls.length*fallShare(sim.day),span=wr.great?clamp(ls.length/20,1,3)*(1-.5*endAge(sim.day)):1; // it takes longer to march through a larger empire
  const force=wr.great?fallen||months>=60*span:Math.abs(wr.score)>=70||months>=30;if(playerIn)continue; // a war you are in ends only when you end it: no score or length forces peace on you
  // a war in which nobody has taken anything for years is given up: the armies pull back, and only the cost remains
  const stuck=!playerIn&&(sim.day-(wr.gain??wr.start))/MONTH>=(wr.great?36:18);if(stuck&&!force){makePeace(s,wr.id,'stuck: no gains for '+(wr.great?36:18)+' months');continue;}
  const tired=wr.great?months>=42*span:Math.abs(wr.score)>=40||months>=14;if(tired||force)makePeace(s,wr.id);}}
// ---- AI ---------------------------------------------------------------------------------------------------------------
// `only`: run the commanders of one realm alone, between the monthly turns (the player's general, who looks again every few days).
// Theatres for the player's general, worked like an ambulance service. Each landmass with enemy hosts in or beside the
// realm is its own theatre, and armies stay in their own theatre. Inside it, the closest army answers each enemy host:
// army–enemy pairs are taken nearest first, and an army joins a host's answer until about twice its numbers are on the
// way (numbers are not everything: ways of war, drill and walls count too). A host no one can beat is left until enough
// are free; if nothing here can be beaten, the theatre's armies gather and wait. Marching armies are planned like the rest,
// so a closer army takes over and the farther one turns back. Only a theatre with no army at all draws help from a quiet
// shore. Worn-out hosts (morale under 45) are left out: they rest.
// Returns, for each army given a task, the enemy's province, its numbers, the force sent, and where to gather.
export function frontPlan(w:any,g:any,W:any,rt:string,mine:Army[],foes:string[]){void g;const land=new Set(realm(w,rt)),R=routes(w),L=landOf(w),hosts=new Map<number,number>();
 for(const b of W.armies)if(foes.includes(b.owner)&&(land.has(b.at)||R[b.at].some((j:number)=>land.has(j))))hosts.set(b.at,(hosts.get(b.at)||0)+b.str);
 const ready=mine.filter(a=>a.morale>=30),out=new Map<number,{to:number;need:number;have:number;rally:number}>(),theatres=new Map<number,number[]>();
 for(const [p] of hosts){const k=L[p];if(!theatres.has(k))theatres.set(k,[]);theatres.get(k)!.push(p);}
 const spare=ready.filter(a=>!theatres.has(L[a.at])&&sovereign(w,a.at)===rt&&!(a.siege>0));
 for(const [k,ps] of theatres){let force=ready.filter(a=>L[a.at]===k);
  if(!force.length)force=spare.filter(a=>!out.has(a.id)).sort((x,y)=>dist(w,x.at,ps[0])-dist(w,y.at,ps[0])).slice(0,4);
  if(!force.length)continue;
  const sent=new Map<number,Army[]>(),got=(p:number)=>(sent.get(p)||[]).reduce((t,a)=>t+a.str,0),taken=new Set<number>();
  const pairs:[Army,number,number][]=[];for(const a of force)for(const p of ps)pairs.push([a,p,dist(w,a.at,p)*(a.siege>0?1.6:1)]);pairs.sort((x,y)=>x[2]-y[2]);
  for(const [a,p] of pairs){if(taken.has(a.id)||got(p)>=hosts.get(p)!*2)continue;if(!sent.has(p))sent.set(p,[]);sent.get(p)!.push(a);taken.add(a.id);}
  /* a host that cannot be beaten by those sent gives its armies back to the hosts that can be */
  for(const p of ps.slice().sort((x,y)=>hosts.get(y)!-hosts.get(x)!)){if(got(p)>=hosts.get(p)!*1.3)continue;const back=sent.get(p)||[];sent.delete(p);
   const ok=ps.filter(q=>sent.has(q)).sort((x,y)=>dist(w,back[0]?.at??x,x)-dist(w,back[0]?.at??y,y))[0];if(ok!==undefined)sent.get(ok)!.push(...back);else for(const a of back)taken.delete(a.id);}
  for(const [p,team] of sent){const rally=team.slice().sort((x,y)=>y.str-x.str)[0].at;for(const a of team)out.set(a.id,{to:p,need:hosts.get(p)!,have:got(p),rally});}
  /* nothing here can be beaten yet: the theatre's armies gather on the biggest of them and wait */
  if(!sent.size){const rally=force.slice().sort((x,y)=>y.str-x.str)[0].at,have=force.reduce((t,a)=>t+a.str,0);for(const a of force)out.set(a.id,{to:rally,need:Infinity,have,rally});}}
 return out;}
// A country at war calls up soldiers from its biggest towns, as far as its people and its purse allow.
export function muster(s:any,rt:string){const w=s.world,sim=s.sim,g=sim.game,W=ensureWar(g),mine=W.armies.filter((a:Army)=>a.owner===rt);const rp=realm(w,rt),purse=()=>rp.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);for(const prov of rp.filter((i:number)=>maxRaise(w,g,sim,i)>=40&&(W.beaten?.[i]??-1e9)<=sim.day&&!mine.some((a:Army)=>a.home===i)).sort((a:number,b:number)=>w.provinces[b].population-w.provinces[a].population).slice(0,openOf(W.wars).some((x:any)=>x.open&&x.great&&(x.a===rt||x.b===rt))?Math.max(14,Math.ceil(rp.length/3)):4)){const n=Math.min(maxRaise(w,g,sim,prov),Math.floor(purse()*.35/RAISE));if(n>=40)try{raiseArmy(s,prov,n);}catch{}}}
export function aiWar(s:any,month:number,only?:string){const closed=(()=>{const g0=s.sim.game,p0=g0.player&&!g0.player.over?playerRoot(s.world,g0):null;return !!p0&&realm(s.world,p0).length>=s.world.provinces.length*.3;})();const w=s.world,sim=s.sim,g=sim.game,W=ensureWar(g),r=rng(w.settings.seed+'/war/ai/'+month),adj=adjacency(w);void adj;
 const roots=[...new Set(w.provinces.map((_:any,i:number)=>sovereign(w,i)))] as string[];
 const strength=(rt:string)=>realm(w,rt).reduce((t:number,i:number)=>t+w.provinces[i].population*(g.stab[i]/100+.3)*vigour(g,i),0)*(risen(s,rt)?1.3:1);
 const tiredness=new Map<string,number>(),worn=(rt:string)=>{let v=tiredness.get(rt);if(v===undefined)tiredness.set(rt,v=wornOf(s,rt));return v;};
 // spent by war, and next to someone who is not: the moment every conqueror waits for
 const prey=(a:string,b:string)=>worn(b)>=30&&worn(b)>worn(a)+12;
 // land signed away is not forgotten: a court that has recovered comes back for it
 const wants=(a:string,b:string)=>{const v=g.revenge?.[capitalOf(w,g,a)];return !!v&&v.until>sim.day&&sovereign(w,v.to)===b&&worn(a)<20;};
 const guess=(a:string,b:string)=>strength(b)*blur(s,a,b); // what a believes about b
 // who has won a war in the last fifteen years, found once for everyone
 const winners=new Set<string>();for(const x of W.wars as any[])if(!x.open&&x.end!==undefined&&sim.day-x.end<YEAR*15){if(x.score>0)winners.add(x.a);else if(x.score<0)winners.add(x.b);}
 for(const rt of only?[only]:roots){const isPlayer=g.player&&!g.player.over&&rt===playerRoot(w,g),capP=capitalOf(w,g,rt),ld=sim.people[(sim.leaders[w.provinces[capP].id]?.id??0)-1];
  // defend: raise a host when an enemy army is next door or the realm is at war
  const led=()=>W.armies.filter((a:Army)=>a.owner===rt&&!(isPlayer&&a.hand)/* the general leaves alone what the player leads */);let mine=led();const war=atWarAny(g,rt);
  /* Commanders join hosts that stand idle in the same place into one (a split host fights worse, see battle). A small tired
     host poured into a big fresh one is a drop in the ocean and is welcome; what is not done is to let tired men drag a
     fresh host down: a host joins only while the whole stays fresh (morale 45 or more, and no more than 5 below the fresh
     ones), and the tired that are left join each other to rest together. The player's armies only under the general. */
  if(war&&(!isPlayer||g.player.general)){const at=new Map<number,Army[]>();for(const a of mine)if(!a.path.length&&(!a.kind||a.kind==='army')&&!(isPlayer&&a.ordered!==undefined&&sim.day-a.ordered<45)){if(!at.has(a.at))at.set(a.at,[]);at.get(a.at)!.push(a);}
   for(const [,L] of at){if(L.length<2)continue;const fresh=L.filter(a=>a.morale>=30),tired=L.filter(a=>a.morale<30).sort((x,y)=>x.str-y.str),join:Army[]=[...fresh];
    const mean=(X:Army[])=>X.reduce((t2,a)=>t2+a.morale*a.str,0)/Math.max(1,X.reduce((t2,a)=>t2+a.str,0)),floor=fresh.length?Math.max(45,mean(fresh)-5):0;
    if(fresh.length)for(const a of tired)if(mean([...join,a])>=floor)join.push(a);
    const left=tired.filter(a=>!join.includes(a));
    for(const grp of [join,left].flatMap(x=>[x.filter(a=>a.motor),x.filter(a=>!a.motor)]))if(grp.length>1){/* columns on wheels and on foot stay apart: joining would take the vehicles away */const big=grp.reduce((x,y)=>y.str>x.str?y:x);try{mergeHost(s,big.id,grp.map(a=>a.id));}catch{}}}
   mine=led();}
  // a realm at war raises from every province it holds, paid from the whole realm's treasury: big realms field big hosts
  if(!isPlayer&&war&&month%2===0)muster(s,rt);
  if(!isPlayer&&war)aiMotor(s,rt,W.armies.filter((a:Army)=>a.owner===rt));
  // the player may hand a war to a general, who marches by the same rules as every other realm's commanders
  // The player's general fights on every front at once: each enemy host in or beside the realm gets the nearest armies,
  // enough to beat it, and they gather near that front rather than at the capital. What is left over goes on the attack.
  let fronts=isPlayer&&g.player.general&&war?frontPlan(w,g,W,rt,mine,roots.filter(o=>atWar(g,rt,o))):null;
  /* a host far bigger than its task leaves the surplus behind as a detachment, free for the next call */
  if(fronts){let split=false;for(const a of mine){const f=fronts.get(a.id);if(!f||!isFinite(f.need)||a.path.length||a.siege>0)continue;const team=mine.filter(b=>fronts!.get(b.id)?.to===f.to);if(team.length!==1)continue;const extra=Math.floor(a.str-f.need*2);if(extra>=100&&extra<=a.str-60){try{splitHost(s,a.id,extra);split=true;}catch{}}}
   if(split){mine=led();fronts=frontPlan(w,g,W,rt,mine,roots.filter(o=>atWar(g,rt,o)));}}
  let enemies:string[]|null=null;if(!isPlayer||g.player.general&&war)for(const a of mine){if(a.path.length&&!fronts?.has(a.id)||a.siege>0&&!fronts?.has(a.id)&&!(fronts&&a.morale<30))continue;
   /* under the general a worn-out host does not attack: it falls back to the nearest town of its own on the same shore and rests */
   if(fronts&&!fronts.has(a.id)&&a.morale<30){if(sovereign(w,a.at)!==rt){const L2=landOf(w),home=realm(w,rt).filter((i:number)=>L2[i]===L2[a.at]&&W.occ[i]===undefined).sort((x:number,y:number)=>dist(w,a.at,x)-dist(w,a.at,y))[0];if(home!==undefined){const p=pathTo(w,a.at,home,closedTo(s,a.owner));if(p&&p.length){a.path=p;a.left=legFor(w,a,p[0]);a.siege=0;}}}continue;}/* an army the player moved themself keeps its orders for a while (a year for other realms' rules, 45 days under the general), unless enemies stand in its district */if(isPlayer&&a.ordered!==undefined&&sim.day-a.ordered<(fronts?45:360)&&!W.armies.some((b:Army)=>b.at===a.at&&atWar(g,b.owner,rt)))continue;const foes=enemies??=war?roots.filter(o=>atWar(g,rt,o)):[];if(isPlayer&&!foes.length)continue;if(!foes.length){if(subjectOf(w,g,a.at)&&sovereign(w,a.at)===rt&&g.stab[a.at]<60)continue;const post=realm(w,rt).find((i:number)=>subjectOf(w,g,i)&&g.stab[i]<45&&garrison(w,g,i)<.5&&!mine.some((b:Army)=>b!==a&&(b.at===i||b.path.at(-1)===i)));if(post!==undefined){const p=pathTo(w,a.at,post);if(p?.length){a.path=p;a.left=legFor(w,a,p[0]);continue;}}if(a.at!==a.home&&sovereign(w,a.home)===rt){const p=pathTo(w,a.at,a.home);if(p?.length)a.path=p,a.left=legFor(w,a,p[0]);}else if(!g.rivals?.[rt]?.arming&&r()<.3)disband(s,a.id,true);continue;}
   /* a front's armies gather where its biggest army stands and go in together once enough of them are there: no arriving one at a time */
   if(fronts){const f=fronts.get(a.id);if(f){const gathered=mine.filter((b:Army)=>fronts.get(b.id)?.to===f.to&&b.at===f.rally&&!b.path.length).reduce((t2:number,b:Army)=>t2+b.str,0),go=gathered>=Math.min(f.need*1.5,f.have*.7)?f.to:f.rally;if(a.path.length&&a.path[a.path.length-1]===go)continue;/* already on its way there */
    if(go!==a.at||a.path.length){const walked=a.path.length?Math.max(0,legOf(w,a)-a.left):0,next=a.path[0],p=go===a.at?[]:pathTo(w,a.at,go,(i:number)=>(go!==f.to&&i===f.to)||closedTo(s,a.owner)(i));
     /* turning round on the road costs the days already walked; going on the same way keeps them */
     if(p&&p.length){const left=p[0]===next?a.left:legFor(w,a,p[0])+walked;a.path=p;a.left=left;a.siege=0;}else if(p&&!p.length&&a.path.length){a.path=[];a.left=0;} /* called back to where it set out from: it stops and turns home */}continue;}}
   // march on the nearest enemy province, preferring one that is weakly held
   // generalship: go in strength or not at all. If a bigger enemy host stands in the way, fall back and gather first.
   if(!fronts){const here=mine.filter((b:Army)=>b.at===a.at&&!b.path.length).reduce((t:number,b:Army)=>t+b.str,0),all=mine.reduce((t:number,b:Army)=>t+b.str,0),land=new Set(realm(w,rt)),hosts=new Map<number,number>();for(const b of W.armies)if(foes.includes(b.owner))hosts.set(b.at,(hosts.get(b.at)||0)+b.str);
    const [at,big]=[...hosts].filter(([p])=>land.has(p)||land.has(a.at)&&routes(w)[a.at].includes(p)).sort((x,y)=>y[1]-x[1])[0]||[-1,0];
    if(at>=0){if(here>=big*.95){const p=pathTo(w,a.at,at,closedTo(s,a.owner));if(p&&p.length){a.path=p;a.left=legFor(w,a,p[0]);}continue;}
     const camp=W.occ[capP]===undefined&&at!==capP?capP:mine.slice().sort((x:Army,y:Army)=>y.str-x.str||x.id-y.id)[0].at;if(a.at!==camp){const p=pathTo(w,a.at,camp,(i:number)=>i===at||closedTo(s,a.owner)(i));if(p&&p.length){a.path=p;a.left=legFor(w,a,p[0]);}continue;}
     /* sworn to defend a country this enemy is attacking: go to its side when the two are enough together, or else strike a town of the enemy's that its army has left empty */
     if(!land.has(at)){const host=W.armies.filter((b:Army)=>b.at===at&&foes.includes(b.owner)).map((b:Army)=>b.owner),friends=(g.guards||[]).filter((x:any)=>x.until>sim.day&&(x.a===rt||x.b===rt&&!x.cover)).map((x:any)=>x.a===rt?x.b:x.a).filter((o:string)=>host.some((h:string)=>atWar(g,o,h)));
      if(friends.length&&here>=all*.8){const beside=W.armies.filter((b:Army)=>b.at===at&&!b.path.length&&friends.includes(b.owner)).reduce((t:number,b:Army)=>t+b.str,0);
       const to=beside>0&&here+beside>=big*.95?at:here>=80?foes.flatMap((o:string)=>realm(w,o)).filter((i:number)=>!hosts.has(i)&&W.occ[i]!==rt).sort((x:number,y:number)=>dist(w,a.at,x)-dist(w,a.at,y))[0]:undefined;
       if(to!==undefined&&to!==a.at){const p=pathTo(w,a.at,to,(i:number)=>i!==to&&i===at||closedTo(s,a.owner)(i));if(p&&p.length&&!(to!==at&&p.includes(at))){a.path=p;a.left=legFor(w,a,p[0]);continue;}}}}
     if(all<big*.95||here<all*.8)continue;}}
   // spread out: a town that already has enough besiegers does not need another army
   const bound=new Map<number,number>(),stands=new Set<number>();for(const b of mine)if(b.id!==a.id){const t=b.path.length?b.path[b.path.length-1]:b.at;bound.set(t,(bound.get(t)||0)+b.str);}for(const b of W.armies)stands.add(b.at);
   let best=-1,bd=1e9;const v=armyWay(a);for(const o of foes)for(const i of realm(w,o)){if(W.occ[i]===rt||(bound.get(i)||0)>=w.provinces[i].population*.2+250)continue;const bi=biomeAt(w,i),d=(dist(w,a.at,i)-(stands.has(i)?20:0))*(v.open.includes(bi)?.75:v.rough.includes(bi)?1.4:1);if(d<bd){bd=d;best=i;}}
   if(best>=0){let p=pathTo(w,a.at,best,closedTo(s,a.owner));
    // an invasion over water gathers at the port and sails together; one ship at a time is one defeat at a time
    if(p&&p.length){let port=a.at,sails=false;for(const q of p){if(isSea(w,port,q)){sails=true;break;}port=q;}
     if(sails&&sovereign(w,port)===rt){const home=mine.filter((b:Army)=>landOf(w)[b.at]===landOf(w)[port]),ready=home.filter((b:Army)=>b.at===port&&!b.path.length).reduce((t:number,b:Army)=>t+b.str,0);if(port!==a.at)p=pathTo(w,a.at,port);else if(ready<home.reduce((t:number,b:Army)=>t+b.str,0)*.7)continue;}}
    if(p&&p.length){a.path=p;a.left=legFor(w,a,p[0]);}}}
  // declare: ambitious, stronger rulers pick on weaker neighbours; rarely, and never while already at war
  const pr=g.player&&!g.player.over?playerRoot(w,g):null;
  // a conqueror's neighbours who have come to hate it join in against it, even while it is busy elsewhere
  if(!isPlayer&&pr&&sim.day>=YEAR*8&&neighboursOfRealm(w,rt).includes(pr)&&opinion(g,rt,pr)<=-40&&!atWar(g,rt,pr)&&!recentWar(g,rt,pr,sim.day)&&strength(rt)>guess(rt,pr)*.25&&r()<.06){note('warWhy',{a:rt,b:pr,mine:Math.round(strength(rt)),theirsAsSeen:Math.round(guess(rt,pr)),opinion:opinion(g,rt,pr),reason:'hates the player'});try{declareWar(s,rt,pr,'ambition');addOpinion(g,rt,pr,10);}catch{}continue;}
  // conquerors snowball: ambitious, bold and ruthless rulers fight often, and a realm that won lately keeps going; cautious realms rarely start wars
  if(isPlayer||war)continue;
  // a ruler who has learned from the player prepares one war at a time (learn.ts)
  if(!only&&learned(s,rt)){const near=neighboursOfRealm(w,rt),mine0=strength(rt),r2=rng(w.settings.seed+'/plot/'+month+'/'+rt),L=landOf(w),home=new Set(realm(w,rt).map((i:number)=>L[i]));
   const act=plot(s,rt,near,o=>closed&&!!g.coalition?.members.includes(o)&&g.coalition.members.includes(rt)||lordOf(g,o)===rt||lordOf(g,rt)===o||o===pr&&sim.day<YEAR*8||recentWar(g,rt,o,sim.day)||(g.guards||[]).some((x:any)=>x.until>sim.day&&(x.a===rt&&x.b===o||x.b===rt&&x.a===o))?0:mine0/Math.max(1,guess(rt,o))/(realm(w,o).some((i:number)=>home.has(L[i]))?1:1.4)/(o===pr?1.25:1),worn(rt),r2);
   if(act){note('warWhy',{a:rt,b:act.strike,why:'claim',mine:Math.round(mine0),theirsAsSeen:Math.round(guess(rt,act.strike)),reason:'learned from the player'});try{declareWar(s,rt,act.strike,'claim');muster(s,rt);}catch{}continue;}if(act===null)continue;}
  const dice=r();/* most courts have no war in mind this month: the dice are thrown first, and only a court that might march looks around */
  const won=winners.has(rt),zeal=(ld?(ld.tr.includes(0)?.006:0)+(ld.tr.includes(7)?.004:0)+(ld.tr.includes(3)?.004:0)-(ld.tr.includes(8)?.003:0)-(ld.tr.includes(1)?.002:0):0);
  if(dice>.003+Math.max(0,zeal)*2.5+.25/* the most all the reasons below could add up to */)continue;
  const overseas=(a:string,b:string)=>{const L=landOf(w),there=new Set(realm(w,b).map((i:number)=>L[i]));return !realm(w,a).some((i:number)=>there.has(L[i]));};
  const alone=realm(w,rt).length>=10&&(()=>{const L=landOf(w),h=L[capP];return !neighboursOfRealm(w,rt).some(o=>realm(w,o).some((i:number)=>L[i]===h));})();
  const contender=realm(w,rt).length>=w.provinces.length*(.25-.15*endAge(sim.day));const expansionist=(won||alone||contender)&&realm(w,rt).length>=4,great=realm(w,rt).length>=10,hunt=worn(rt)<30&&neighboursOfRealm(w,rt).some(o=>prey(rt,o)),back=!!g.revenge?.[capP]&&neighboursOfRealm(w,rt).some(o=>wants(rt,o))||neighboursOfRealm(w,rt).some(o=>seatClaim(s,rt,o));
  if(dice>Math.max(.0004,(.001+zeal)*(won?2.5:1)+(expansionist?.035:0)+(great&&won?.015:0)+(contender?.05+.08*lateAge(sim.day):0)+(hunt?.04:0)+(back?.025:0)))continue;const foes=neighboursOfRealm(w,rt).filter(o=>!needed(s,rt,o)&&!(closed&&(g.coalition.members.includes(o)&&g.coalition.members.includes(rt)))&&lordOf(g,o)!==rt&&lordOf(g,rt)!==o&&!(lordOf(g,o)&&strength(lordOf(g,o)!)>strength(rt)*.8)&&!(o===pr&&(sim.day<YEAR*8||strength(rt)<guess(rt,o)*(prey(rt,o)?1.25:1.6)))&&(expansionist||prey(rt,o)||!atWarAny(g,o))&&!recentWar(g,rt,o,sim.day)&&strength(rt)>guess(rt,o)*(great&&realm(w,o).length>=8?1.02:prey(rt,o)||wants(rt,o)?1.05:zeal>=.006||expansionist?1.15:1.5)*(overseas(rt,o)?(alone?1.05:1.45-.4*lateAge(sim.day)-.05*endAge(sim.day)):1)*(contender?1-.2*lateAge(sim.day):1)).sort((a,b)=>(prey(rt,b)?1:0)-(prey(rt,a)?1:0)||(seatClaim(s,rt,b)?1:0)-(seatClaim(s,rt,a)?1:0)||(bloodClaim(s,b,rt)?.proven?1:0)-(bloodClaim(s,a,rt)?.proven?1:0)||(warWish(s,rt,b)?.pull||0)-(warWish(s,rt,a)?.pull||0)||guess(rt,a)-guess(rt,b));if(!foes.length)continue;
  const why=seatClaim(s,rt,foes[0])?'seat':holyView(s,rt,foes[0]).ok&&r()<.6?'holy':wants(rt,foes[0])?'revenge':prey(rt,foes[0])?'weakened':contender&&realm(w,foes[0]).length>=w.provinces.length*(.15-.07*endAge(sim.day))?'supremacy':bloodClaim(s,foes[0],rt)?.proven?'blood':warWish(s,rt,foes[0])?.why??['border','raid','insult','ambition'][Math.floor(r()*4)];note('warWhy',{a:rt,b:foes[0],why,mine:Math.round(strength(rt)),theirsAsSeen:Math.round(guess(rt,foes[0])),worn:Math.round(worn(rt)),theirWorn:Math.round(worn(foes[0])),opinion:opinion(g,rt,foes[0])});try{declareWar(s,rt,foes[0],why);if(why==='people'||why==='faithful'||why==='supremacy')comrades(s,rt,foes[0]);}catch{}}}
// A realm that is attacked can ask the player's realm for nothing; wars involving the player surface as notices and decisions elsewhere.
export const armyView=(s:any,a:Army)=>{const w=s.world,sim=s.sim,c=a.cmd>0?sim.people[a.cmd-1]:null;return {...a,ownerName:realmName(w,sim.game,a.owner),where:a.path.length&&isSea(w,a.at,a.path[0])&&a.left<legFor(w,a,a.path[0])?'At sea':w.provinces[a.at].name,cmdName:c?`${c.n} ${c.f}`:'no commander',cmdSkill:c?c.sk[2]:null,eta:a.path.length?a.left+etaDays(w,a.path[0],a.path.slice(1),a):0,dest:a.path.length?w.provinces[a.path[a.path.length-1]].name:null};};
export function validateWar(w:any,sim:any){const W=sim.game.war,e:string[]=[];if(!W)return e;let sum=0;for(const a of W.armies){if(!(a.str>0))e.push('empty army '+a.id);sum+=a.str;if(!w.provinces[a.home]||!w.provinces[a.at])e.push('army place '+a.id);}
 if(W.raised!==W.returned+W.fallen+sum)e.push(`army conservation: raised ${W.raised} != returned ${W.returned} + fallen ${W.fallen} + serving ${sum}`);return e;}
void [root,YEAR,peaceCost];
// ---- whole-realm orders for the player: one decision, not one per province ------------------------------------------
// Several armies standing in one place become one: the men, their morale and drill averaged by numbers; vehicles only if every column has them.
export function mergeHost(s:any,id:number,only?:number[]){const g=s.sim.game,W=ensureWar(g),a=W.armies.find((x:Army)=>x.id===id);if(!a)throw Error('No such army');
 const rest=W.armies.filter((b:Army)=>b.owner===a.owner&&b.at===a.at&&b!==a&&!b.path.length&&(!only||only.includes(b.id)));if(a.path.length)throw Error('Halt the army first; only armies standing in one place can join.');if(!rest.length)throw Error('There is no other army here to join.');
 const all=[a,...rest],n=all.reduce((t:number,b:Army)=>t+b.str,0),mean=(f:(b:Army)=>number)=>all.reduce((t:number,b:Army)=>t+f(b)*b.str,0)/n;
 const biggest=all.reduce((x:Army,y:Army)=>y.str>x.str?y:x);a.morale=mean(b=>b.morale);a.drill=mean(b=>b.drill??10);a.arms=mean(b=>b.arms??1);a.motor=all.every(b=>b.motor);a.dry=all.some(b=>b.dry);a.siege=Math.max(...all.map(b=>b.siege));a.training=all.every(b=>b.training);a.cmd=biggest.cmd;if(all.some(b=>b.hand))a.hand=true;a.fought=Math.max(...all.map(b=>b.fought||0));
 {const D=(g.drafted??={});for(const b of rest)if(b.home!==a.home){const here=Math.max(D[a.home]||0,livingFrom(s.world,g,a.home));D[a.home]=here+b.str;const there=Math.max(D[b.home]||0,livingFrom(s.world,g,b.home));D[b.home]=Math.max(0,there-b.str);if(D[b.home]<1)delete D[b.home];}}a.str=n;a.name=biggest.name;for(const b of rest)W.armies.splice(W.armies.indexOf(b),1);return {merged:all.length,str:n};}
// Split off `n` soldiers as a new army standing in the same place, with the same training, arms and spirit, to send to another
// front. The new army needs a commander: the realm's next officer if there is one, otherwise it is led by its captains (weaker).
export function splitHost(s:any,id:number,n:number){const g=s.sim.game,W=ensureWar(g),a=W.armies.find((x:Army)=>x.id===id);if(!a)throw Error('No such army');
 if(a.path.length)throw Error('Halt the army first; only an army standing still can divide.');if(a.kind&&a.kind!=='army')throw Error('Only a land army can be divided.');
 n=Math.floor(n);if(!(n>=1)||n>a.str-1)throw Error(`Choose between 1 and ${Math.max(1,a.str-1)} soldiers to split off.`);
 const used=new Set(W.armies.map((x:Army)=>x.cmd)),cmd=commanderFor(s.sim,s.world,a.at);
 const b:Army={...a,id:W.nextArmy++,str:n,path:[],left:0,cmd:cmd>0&&!used.has(cmd)?cmd:0,name:`${a.name.replace(/ \(detachment( \d+)?\)$/,'')} (detachment${W.armies.filter((x:Army)=>x.owner===a.owner&&x.name.startsWith(a.name.replace(/ \(detachment( \d+)?\)$/,'')+' (detachment')).length?' '+(W.armies.filter((x:Army)=>x.owner===a.owner&&x.name.startsWith(a.name.replace(/ \(detachment( \d+)?\)$/,'')+' (detachment')).length+1):''})`};
 delete (b as any).siegeOf;a.str-=n;W.armies.push(b);return b;}
export function hostAt(g:any,a:Army){return ensureWar(g).armies.filter((b:Army)=>b.owner===a.owner&&b.at===a.at);}
/** What calling up this share would bring and cost: the same sums as the call itself. */
export function musterView(s:any,share:number){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!;const R=realm(w,rt);let n=0,k=0,cost=0,short=0,purse=R.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);for(const p of R){const size=Math.floor(maxRaise(w,g,s.sim,p)*share),due=Math.round(size*RAISE);if(size<20)continue;if(purse<due){short+=size;continue;}purse-=due;cost+=due;n+=size;k++;}return {n,towns:k,cost,short,month:Math.round(n*UPKEEP*wayOf(w,g,rt).upkeep)};}
export function musterHost(s:any,to:number,share:number){const w=s.world,g=s.sim.game,rt=playerRoot(w,g)!;if(!(share>0&&share<=1))throw Error('Choose a share between 1% and 100%');if(sovereign(w,to)!==rt)throw Error('Muster in one of your own towns');let n=0,k=0,why='';
 for(const p of realm(w,rt)){const size=Math.floor(maxRaise(w,g,s.sim,p)*share);if(size<20)continue;try{const a=raiseArmy(s,p,size);n+=size;k++;if(p!==to)marchTo(s,a.id,to);/* gathering is not yet an order of the player's own: the general may still use them */}catch(e:any){why=e.message;}}
 if(!k)throw Error(why||'No town can raise 20 more soldiers right now.');return {soldiers:n,armies:k,short:why};}
export function sendHome(s:any){const g=s.sim.game,w=s.world,rt=playerRoot(w,g)!;if(atWarAny(g,rt))throw Error('You are still at war.');let n=0;for(const a of [...ensureWar(g).armies])if(a.owner===rt){n+=a.str;disband(s,a.id,true);}if(!n)throw Error('You have no armies.');return n;}
// Where an army stands in taking the town it is in: how far on (0 to 1), how many days are left, or why nothing is happening.
/** How much of a siege (it takes 8) this army gets done in a day at a town: numbers, skill, the town's defences. */
export function siegePace(s:any,a:Army,at:number):number{const w=s.world,g=s.sim.game;return Math.min(.12,a.str/Math.max(1,w.provinces[at].population*2+2500))*armyWay(a).siege*wallsK(s,at)*starvingK(s,at)/(g.player&&!g.player.over&&a.owner===playerRoot(w,g)?defiance(s).all:1);}
/** Days a fresh siege of this town would take the army, or null where there is nothing to besiege. */
export function siegeDays(s:any,id:number,at:number):number|null{const g=s.sim.game,W=ensureWar(g),a=W.armies.find((x:Army)=>x.id===id);if(!a||W.occ[at]===a.owner||!atWar(g,a.owner,sovereign(s.world,at)))return null;return Math.max(1,Math.ceil(8/Math.max(siegePace(s,a,at),1e-6)));}
export function siegeView(s:any,a:Army):{state:'none'|'blocked'|'running';why:string;pct:number;days:number;perDay:number}{const w=s.world,g=s.sim.game,W=ensureWar(g),own=sovereign(w,a.at),none=(why:string,state:'none'|'blocked'='none')=>({state,why,pct:0,days:0,perDay:0});
 if(a.path.length)return none('It is marching. A siege starts when it stops in an enemy town.');
 if(own===a.owner)return none('It stands in your own land.');
 if(!atWar(g,a.owner,own))return none(`You are not at war with ${realmName(w,g,own)}'s country, so there is nothing to besiege.`);
 if(W.occ[a.at]===a.owner)return none('You already hold this town.');
 if(W.armies.some((b:Army)=>b.at===a.at&&atWar(g,b.owner,a.owner)))return none('An enemy army is here. The siege waits until one side wins the battle.','blocked');
 const perDay=siegePace(s,a,a.at);
 return {state:'running',why:'',pct:Math.min(1,a.siege/8),days:Math.max(1,Math.ceil((8-a.siege)/Math.max(perDay,1e-6))),perDay};}
