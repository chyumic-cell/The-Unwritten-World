import {shift} from './calm.ts';import {betrothalOf} from './betrothal.ts';
import {stirUp} from './trouble.ts';
import {preachBoost} from './faith.ts';
import {fragmentOnly,missionMonth,missionRefusal} from './missions.ts';
import {surveyMonth} from './charts.ts';
// The ruler's ministries, and what can be done with other courts' people.
// Five ministries, each led by a real, named minister. A ministry has a few teams, and each team does one thing in one
// place, so the ruler must choose where they are worth most:
//  - teams: one, more under an able minister, more in a larger realm, and up to three extra ones for monthly coin;
//  - every kind of work can only go on in so many places at once, and no place holds more than two ministries;
//  - the more teams are out, the less of the minister's attention each gets (four teams do twice the work of one).
// Clever people are not always loyal, and the great provinces of the realm expect one of their own at the head of one.
import {claimWorth,kinWord} from './kin.ts';
import {rng,clamp} from './core.ts';
import {age,YEAR,MONTH,addEvent,SKILLS,rulesElsewhere,heirs,barren} from './sim.ts';import {crossBorder} from './citizens.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,bigNotice,realmName} from './game.ts';
import {ensureWar,neighboursOfRealm,atWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';import {selfRun,giveWay} from './selfrun.ts';
import {bondOf,kinship} from './bonds.ts';
import {insight,met,mustKnow,knows,ensureSpies,spyOffer,levelOf} from './sight.ts';
import {desk,addGrip,setupDays,packDays,skilled,gripMonth,act,reckon,gripOf,validateDeep} from './deepstate.ts';
export type Job={rogue?:boolean;label:string;sign:string;text:string;target:'none'|'own'|'court'|'land';max:number};
export const SEATS:Record<string,{ministry:string;title:string;color:string;skill:number;jobs:Record<string,Job>}>={
 envoy:{ministry:'Foreign Ministry',title:'Foreign Minister',color:'#74b9ee',skill:0,jobs:{embassy:{label:'Send diplomats to open an embassy',btn:'Embassy',sign:'Diplomatic mission',text:'Requires host approval at +25 opinion and peace. Three working months, 60 coin to open, 3 per month.',target:'court',max:3},introduce:{label:'Make first contact',btn:'Contact',sign:'Seeking contact',text:'Send diplomats to an unverified landing for three working months.',target:'land',max:1},explore:{label:'Explore the world',btn:'Explore',sign:'Exploring',text:'Your people talk to sailors and travellers in the ports and buy what they know of unknown shores, seas and inland places. Nothing to steer. Costs 1 coin per working month for land, 2 for sea charts.',target:'none',max:1},befriend:{label:'Win a country over',btn:'Win over',sign:'Winning them over',text:'Their opinion of you rises every month.',target:'court',max:3},claim:{label:'Prepare a claim',btn:'Claim',sign:'Preparing a claim',text:'Gathers, or invents, the papers that make a foreign town yours by right. A war over a claim frightens other countries far less.',target:'land',max:1},calm:{label:'Speak well of you abroad',btn:'Reputation',sign:'Mending your name',text:'Your bad name fades faster.',target:'none',max:1}}},
 marshal:{ministry:'War Ministry',title:'War Minister',color:'#ec7a5c',skill:2,jobs:{drill:{label:'Drill the armies',btn:'Drill',sign:'Drilling the armies',text:'Every army you have gets better month by month.',target:'none',max:1},order:{label:'Keep order in a town',btn:'Order',sign:'Keeping order',text:'That town grows calmer.',target:'own',max:3},border:{rogue:true,label:'Exercises on a border',btn:'Exercises',sign:'Exercises on the border',text:'Soldiers show themselves along another country’s border. You did not order it.',target:'court',max:1}}},
 steward:{ministry:'Ministry of Coin and Works',title:'Minister of Coin and Works',color:'#edc75a',skill:4,jobs:{taxes:{label:'Collect more in a town',btn:'Collect',sign:'Collecting more tax',text:'Extra coin each month from that town, but its people like it less.',target:'own',max:3},works:{label:'Build in a town',btn:'Build',sign:'Building',text:'Better fields and roads, for good.',target:'own',max:3}}},
 spymaster:{ministry:'Spy Agency',title:'Spymaster',color:'#c39bf5',skill:3,jobs:{stealchart:{label:'Steal a chart fragment',btn:'Steal chart',sign:'Searching archives',text:'Six working months. Discovery costs 30 opinion. At most one location, without diplomatic contact.',target:'court',max:2},network:{label:'Watch a place',btn:'Watch',sign:'Watching',text:'An agent goes there and keeps watch, free of charge, and warns you when armies move. A good spymaster is hard to catch.',target:'land',max:3},guard:{label:'Watch your own country',btn:'Watch home',sign:'Catching spies',text:'Catches foreign spies and keeps factions quieter.',target:'none',max:1},sow:{label:'Stir up trouble in a country',btn:'Stir trouble',sign:'Stirring up trouble',text:'Trouble builds up month by month: strikes, riots, then revolt. It spreads to their other towns at half the pace. If found out they will hate you for it.',target:'court',max:2},files:{rogue:true,label:'Files on your own families',btn:'Family files',sign:'Keeping files',text:'Someone is writing down what the great families of your country say and owe. You did not order it.',target:'none',max:1}}},
 scholar:{ministry:'Ministry of Schools and Faith',title:'Minister of Schools and Faith',color:'#86d694',skill:5,jobs:{bind:{label:'Bring a town closer',btn:'Integrate',sign:'Opening schools',text:'Shared schools and customs: it settles into your country faster.',target:'own',max:3},preach:{label:'Bring a town to your capital\'s faith',btn:'Teach your faith',sign:'Spreading your faith',text:'In time its people take up the faith of your capital.',target:'own',max:3}}}};
export const PLACE_LIMIT=2,FUND_MAX=3;
// ready: the day the work begins; end: the day a recalled team is free; own: the ministry gave itself this work.
export type Work={host?:string;open?:boolean;n:number;job:string;at:number;since:number;done:number;ready?:number;end?:number;own?:boolean;secret?:boolean;until?:number;auto?:boolean};
export type Seat={id:number;works:Work[];fund:number;next:number;since:number;home:number;raise:number;auto?:boolean};
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt),full=(q:any)=>`${q.n} ${q.f}`;
export const person=(s:any,id:number)=>s.sim.people[id-1];
const alive=(q:any)=>q&&q.d===null&&!q.x,ruler=(s:any,rt:string)=>{const q=person(s,s.sim.leaders[s.world.provinces[capitalOf(s.world,s.sim.game,rt)].id]?.id??0);return alive(q)?q:null;};
// Campaigns saved before there were ministries gave each seat a single job; it becomes that ministry's first team.
export function officers(g:any){const o=(g.officers??={}) as Record<string,Seat|undefined>;for(const x of Object.values(o) as any[])if(x&&!x.works){x.works=x.job?[{n:1,job:x.job,at:x.at,since:x.since,done:x.work||0}]:[];x.next=2;x.fund=0;for(const z of g.spies||[])if(z.who===x.id)z.work=1;delete x.job;delete x.at;delete x.work;}return o;}
export const claims=(g:any)=>(g.claims??={}) as Record<number,number>; // province -> the day the claim lapses
// A claim is either on paper (the Foreign Ministry's work) or in the blood: someone of your family is close kin of whoever
// rules there. Where rulers are elected blood counts for half, so it never makes a claim alone, but it still helps to forge one.
export const PROVEN=45;
export function bloodClaim(s:any,rt:string,of?:string){const g=s.sim.game,a=ruler(s,of??playerRoot(s.world,g)!),b=ruler(s,rt);if(!a||!b||a.id===b.id)return null;const cap=s.world.provinces[capitalOf(s.world,g,rt)].id,born=s.sim.charters[cap]?.lead==='dynasty',house=[a,person(s,a.sp),...a.ch.map((id:number)=>person(s,id)),...(a.fa>=0?person(s,a.fa).ch.map((id:number)=>person(s,id)):[])].filter(alive);
 let best:any=null;for(const q of house){const worth=Math.round(claimWorth(s.sim,q,b)*(born?1:.5)*(q===a?1:.9));if(worth>0&&(!best||worth>best.worth))best={q,worth};}
 return best?{...best,ruler:b,word:kinWord(s.sim,b,best.q)||'relative',proven:best.worth>=PROVEN,born}:null;}
export const hasClaim=(s:any,rt:string)=>Object.entries(claims(s.sim.game)).some(([i,d])=>d>s.sim.day&&sovereign(s.world,Number(i))===rt)||!!bloodClaim(s,rt)?.proven;
const me=(s:any)=>{const g=s.sim.game;if(!g.player||g.player.over)throw Error('No campaign');return playerRoot(s.world,g)!;};
const purse=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+Math.max(0,s.sim.game.treasury[i]),0);
export const payFor=(s:any,sum:number)=>pay(s,me(s),sum);
function pay(s:any,rt:string,sum:number){const g=s.sim.game;if(purse(s,rt)<sum)throw Error(`That costs ${sum} coin, more than you have.`);let due=sum;for(const i of [capitalOf(s.world,g,rt),...realm(s.world,rt)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}}
// The largest provinces after the capital expect one of their own at the table: one at three provinces, up to three.
export function greatProvinces(s:any,rt:string){const w=s.world,cap=capitalOf(w,s.sim.game,rt),l=realm(w,rt);if(l.length<3)return [] as number[];return l.filter((i:number)=>i!==cap).sort((a:number,b:number)=>w.provinces[b].population-w.provinces[a].population).slice(0,Math.min(3,1+Math.floor(l.length/6)));}
export const snubbed=(s:any,rt:string)=>{const homes=new Set(Object.values(officers(s.sim.game)).map(x=>x?.home));return greatProvinces(s,rt).filter(i=>!homes.has(i));};
const kinOf=(a:any,b:any)=>a.sp===b.id||a.ch.includes(b.id)||b.ch.includes(a.id)||a.fa>=0&&a.fa===b.fa;
// What a person thinks of the ruler, 0 to 100, with the reasons. Ministers add their years in office and any raise.
import {memoryOf} from './marks.ts';
/** `under`: how they would think of somebody else in the ruler's place. */
export function loyaltyWhy(s:any,q:any,x?:Seat,under?:any){const g=s.sim.game,rt=me(s),l=under||ruler(s,rt),T=(k:number)=>q.tr.includes(k),home=x?.home??q.p,ours=sovereign(s.world,home)===rt,b=ours?bondOf(s.world,g,home,s.sim.day).bond:.3,why:[string,number][]=[];
 if(l&&l.id===q.id)return {v:100,why:[['this is you',50]] as [string,number][]};
 const add=(t:string,v:number)=>{if(Math.abs(v)>=1)why.push([t,Math.round(v)]);};
 add('a loyal nature',T(2)?20:0);add('an ambitious nature',T(0)?-15:0);add('a proud nature',T(3)?-10:0);add(b>=.5?'their home feels part of your country':'their home feels apart from your country',(b-.5)*40);
 {const m=memoryOf(g,q.id);if(m)add(m.t,m.v*25);}add('family of yours',l&&kinOf(l,q)?15:0);add('your charm or lack of it',((l?.sk[6]??4)-5)*2);
 const shared=l?.c&&q.c?q.c.filter((c:number)=>l.c.includes(c)).length:0;add(shared?'they share your blood':'a different people from yours',shared?shared*6:l?-6:0);
 const liked=ours?g.mood?.liked?.[home]:undefined;if(liked!==undefined)add('what their town thinks of you',(liked-50)*.3);
 if(x){add('years in your service',Math.min(15,(s.sim.day-x.since)/YEAR*2));add('pay raises',x.raise);}add('ministers you have dismissed',-purges(g,s.sim.day)*5);
 why.sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]));return {v:Math.round(clamp(50+why.reduce((t,w)=>t+w[1],0),0,100)),why};}
export function loyalty(s:any,q:any,x?:Seat){return loyaltyWhy(s,q,x).v;}
/** Your ministers as they stand with you, and as they would stand with whoever comes after you. */
export function cabinetUnder(s:any,next:any){return councilView(s).filter((v:any)=>v.q&&v.q.id!==next.id).map((v:any)=>{const then=loyaltyWhy(s,v.q,v.seat,next),now=loyaltyWhy(s,v.q,v.seat);return {title:v.def.title,q:v.q,now:now.v,then:then.v,why:then.why.find(([t]:any)=>!now.why.some(([u]:any)=>u===t))?.[0]||''};}).sort((a:any,b:any)=>a.then-b.then);}
// Every minister dismissed in the last three years makes the others more careful of the ruler (-5 loyalty each, at most -15).
const purges=(g:any,day:number)=>Math.min(3,(g.purged||[]).filter((d:number)=>day-d<YEAR*3).length);
export function candidates(s:any,seat:string){const w=s.world,rt=me(s),k=SEATS[seat].skill,mine=new Set(realm(w,rt)),l=ruler(s,rt),taken=new Set(Object.values(officers(s.sim.game)).map(x=>x?.id)),great=greatProvinces(s,rt),
 all=s.sim.people.filter((q:any)=>alive(q)&&!(q.cm&&q.sp<0)&&mine.has(q.p)&&q.id!==l?.id&&!taken.has(q.id)&&age(s.sim,q)>=20&&age(s.sim,q)<=72).sort((a:any,b:any)=>b.sk[k]-a.sk[k]||a.id-b.id),out=all.slice(0,6);
 for(const i of great){const q=all.find((q:any)=>q.p===i);if(q&&!out.includes(q))out.push(q);}
 return out.map((q:any)=>({q,skill:q.sk[k],loyal:loyalty(s,q),great:great.includes(q.p),home:w.provinces[q.p].name}));}
export function appoint(s:any,seat:string,id:number){const g=s.sim.game,def=SEATS[seat];if(!def)throw Error('No such seat');const c=candidates(s,seat).find((c:any)=>c.q.id===id);if(!c)throw Error('That person cannot take this seat.');if(officers(g)[seat])dismiss(s,seat);
 // the offices outlive their ministers: whoever takes over finds the teams still at the work they were given
 const d=desk(g,seat),kept=d.left.filter((q:Work)=>!q.own);d.left=[];
 officers(g)[seat]={id,works:kept,fund:d.fund,next:d.next,since:s.sim.day,home:c.q.p,raise:0,...((d as any).auto?{auto:true}:{})};return `${full(c.q)} is now your ${def.title}.`;}
const callBack=(g:any,x:Seat,n?:number)=>{g.spies=ensureSpies(g).filter((q:any)=>q.who!==x.id||n!==undefined&&q.work!==n);};
// A minister goes. In a large realm that only makes the offices under them stronger.
function leave(s:any,key:string){const g=s.sim.game,x=officers(g)[key];if(!x)return;callBack(g,x);const d=desk(g,key);d.left=x.works.filter(q=>q.job!=='network'&&!q.end);d.fund=x.fund;d.next=x.next;if(realm(s.world,me(s)).length>=8)addGrip(g,key,8);delete g.officers[key];}
// ---- teams ---------------------------------------------------------------------------------------------------------
// How fast a minister gets things done. A middling one (5 of 10) is the baseline; the best are several times quicker, the worst crawl.
export const tempo=(k:number)=>Math.max(.2,.35+k*.13);
export const pace=(k:number)=>Math.min(2,Math.max(.3,1.7-k*.14));
export function teamsOf(s:any,key:string){const x=officers(s.sim.game)[key];if(!x)return 0;const n=realm(s.world,me(s)).length;return 1+Math.floor((person(s,x.id)?.sk[SEATS[key].skill]??0)/3.5)+(n>=5?1:0)+(n>=15?1:0)+(n>=40?1:0)+x.fund;}
export const thin=(teams:number)=>1/Math.sqrt(Math.max(1,teams));
export const fundCost=(s:any)=>12+realm(s.world,me(s)).length*2;
export function setFund(s:any,key:string,n:number){const x=officers(s.sim.game)[key];if(!x)throw Error('That ministry has no minister.');if(n<0||n>FUND_MAX)throw Error(`A ministry can have at most ${FUND_MAX} extra teams.`);
 if(n<x.fund&&x.works.length>teamsOf(s,key)-(x.fund-n))throw Error('Every team is at work. Call one back first.');x.fund=n;return `${SEATS[key].ministry}: ${teamsOf(s,key)} team${teamsOf(s,key)===1?'':'s'}${n?`, ${n*fundCost(s)} coin a month`:''}.`;}
// Where each team is: the place it works in, or the capital for work that covers the whole realm; an agent still on the road is wherever the road has brought them.
export function placed(s:any){const g=s.sim.game,out:{key:string;work:Work;job:Job;at:number;moving:boolean;waiting:boolean}[]=[];if(!g.player||g.player.over)return out;for(const [key,x] of Object.entries(officers(g)))if(x)for(const work of x.works){if(work.secret)continue;const sp=work.job==='network'?ensureSpies(g).find((z:any)=>z.who===x.id&&(z as any).work===work.n):null;out.push({key,work,job:SEATS[key].jobs[work.job],at:sp?sp.at:work.at>=0?work.at:g.player.prov,moving:!!sp?.path.length,waiting:(work.ready||0)>s.sim.day||!!work.end});}return out;}
export const worksAt=(s:any,i:number)=>{const g=s.sim.game,out:{key:string;work:Work}[]=[];for(const [key,x] of Object.entries(officers(g)))for(const work of x?.works||[])if(work.at===i&&!work.secret)out.push({key,work});return out;};
// Why an order cannot be given, or null. A ministry already at work in a place changes what it does there, so that needs no free team.
// Is there any order at all this ministry could still be given? With one town, three war teams have only two things to do.
export function hasWork(s:any,seat:string){const x=officers(s.sim.game)[seat];if(!x||x.auto)return false;const w=s.world,rt=me(s),mine=new Set(realm(w,rt));
 return Object.entries(SEATS[seat].jobs).some(([k,j])=>{if(j.rogue||x.works.filter(q=>q.job===k).length>=j.max)return false;if(j.target==='none')return true;return w.provinces.some((_:any,i:number)=>mine.has(i)===(j.target==='own')&&!x.works.some(q=>q.at===i)&&!orderRefusal(s,seat,k,i));});}
export function placeFor(s:any,seat:string,job:string){return realm(s.world,me(s)).some((i:number)=>!orderRefusal(s,seat,job,i));}
export function orderRefusal(s:any,seat:string,job:string,at=-1){const g=s.sim.game,x=officers(g)[seat],def=SEATS[seat],j=def?.jobs[job];if(!j||j.rogue)return 'No such work';if(!x)return `You have no ${def.title}. Appoint one first.`;const no=targetRefusal(s,seat,job,at);if(no)return no;
 const here=j.target==='none'?-1:at,same=here>=0?x.works.find(q=>q.at===here):undefined,others=x.works.filter(q=>q!==same&&!q.auto)/* everyday work gives way to an order */;if(same?.end)return 'That team is still packing up.';if(same?.job===job)return 'They are already doing that there.';
 if(others.filter(q=>q.job===job).length>=j.max)return j.max===1?'Only one team can do this at a time, and it is already at work.':`This can go on in ${j.max} places at most. Call one team back first.`;
 if(j.target==='court'&&others.some(q=>q.job===job&&sovereign(s.world,q.at)===sovereign(s.world,at)))return 'They are already doing that in this country.';
 if(!same&&here>=0&&new Set(worksAt(s,here).map(q=>q.key)).size>=PLACE_LIMIT)return `Two of your ministries already work here. That is the most one place can hold.`;
 if(!same&&others.length>=teamsOf(s,seat))return `All ${teamsOf(s,seat)} team${teamsOf(s,seat)===1?' is':'s are'} at work. Call one back, or pay for another.`;return null;}
const months=(d:number)=>d<45?`${Math.max(1,Math.round(d))} days`:`${Math.round(d/30)} months`;
export function recall(s:any,seat:string,n:number){const g=s.sim.game,x=officers(g)[seat],q=x?.works.find(q=>q.n===n);if(!x||!q)throw Error('That team is not at work.');if(q.end)throw Error('That team is already packing up.');const pack=q.ready&&q.ready>s.sim.day?0:packDays(g,seat);
 if(pack){q.end=s.sim.day+pack;q.secret=false;return `${SEATS[seat].ministry}: the order has gone out. In an office this old it will take about ${months(pack)} before the team is free.`;}callBack(g,x,n);x.works=x.works.filter(z=>z!==q);return `${SEATS[seat].ministry}: the team ${q.at>=0?'in '+(levelOf(s,q.at)?s.world.provinces[q.at].name:'unexplored land')+' ':''}is free again.`;}
// Dismissing a minister: their home province takes it badly, the other ministers grow warier, and someone able and loyal
// leaves embittered and stirs up their home for some years. Someone disloyal goes quietly; there is less to resent.
export function dismiss(s:any,seat:string){const g=s.sim.game,x=officers(g)[seat];if(!x)throw Error('That seat is empty.');const q=person(s,x.id),was=loyalty(s,q,x),able=q.sk[SEATS[seat].skill]>=6.5;leave(s,seat);
 if(sovereign(s.world,x.home)===me(s))shift(g,x.home,-(4));(g.purged??=[]).push(s.sim.day);const out=[`${full(q)} left the council. ${s.world.provinces[x.home].name} takes it badly.`,'The other ministers wonder who is next (-5 loyalty for three years).'];
 if(able&&was>=55){(g.exiles??=[]).push({id:q.id,rt:me(s),provs:[x.home],until:s.sim.day+YEAR*3,who:full(q)});out.push('They served you well and feel wronged: they will work against you in their home town for some years.');}
 return out.join(' ');}
export function targetRefusal(s:any,seat:string,job:string,at:number){const j=SEATS[seat]?.jobs[job],w=s.world,rt=me(s);if(!j)return 'No such job';if(j.target==='none')return null;if(!w.provinces[at])return 'Choose a place';const o=sovereign(w,at);
 if(j.target==='own')return o===rt?null:'Choose a town of your own.';if(o===rt)return 'Choose land that is not yours.';if(job==='introduce')return missionRefusal(s,job,at);
 if(levelOf(s,at)<1)return 'Choose a charted place.';
 if(job==='network')return null;
 if(fragmentOnly(s,at))return 'Send diplomats to make first contact.';
 if(job==='embassy'){const no=missionRefusal(s,job,at);if(no)return no;}
 if(!met(s,o)||levelOf(s,at)<1)return 'You have never met that country. Send a spy to find out who lives there.';
 if(job==='claim'&&(claims(s.sim.game)[at]||0)>s.sim.day)return 'You already have a claim there.';return null;}
export function assign(s:any,seat:string,job:string,at=-1){const g=s.sim.game,w=s.world,no=orderRefusal(s,seat,job,at);if(no)throw Error(no);const x=officers(g)[seat]!,j=SEATS[seat].jobs[job],here=j.target==='none'?-1:at,n=x.next,q=job==='network'?spyOffer(s,me(s),at):null;
 if(job==='network'&&!q?.path.length)throw Error('There is no way to get there.');const old=here>=0?x.works.find(z=>z.at===here):undefined;const wait=Math.round((setupDays(g,seat)+(old&&!(old.ready!>s.sim.day)?packDays(g,seat):0))*pace(person(s,x.id)?.sk[SEATS[seat].skill]??4));if(old){callBack(g,x,old.n);x.works=x.works.filter(z=>z!==old);}giveWay(x,job,j.max,teamsOf(s,seat));x.next++;
 if(q)ensureSpies(g).push({id:g.nextSpy++,owner:me(s),at:capitalOf(w,g,me(s)),path:q.path,left:wait+Math.max(1,Math.round(q.days/q.path.length)),target:at,since:s.sim.day,who:x.id,work:n} as any);
 x.works.push({n,job,at:here,host:['embassy','introduce','stealchart'].includes(job)?sovereign(w,here):undefined,since:s.sim.day,done:0,ready:s.sim.day+wait});return `${SEATS[seat].ministry}: ${j.label.toLowerCase()}${here>=0?' ('+(levelOf(s,at)?w.provinces[at].name:'unexplored land')+')':''}. ${wait?`It will be ${months(wait)} before the work begins. `:''}${teamsOf(s,seat)-x.works.length} of ${teamsOf(s,seat)} teams free.`;}
export function councilView(s:any){const g=s.sim.game;return Object.entries(SEATS).map(([key,def])=>{const x=officers(g)[key],q=x?person(s,x.id):null;return {key,def,seat:x,q,skill:q?q.sk[def.skill]:0,loyal:q?loyalty(s,q,x):0,teams:teamsOf(s,key),used:x?.works.length||0,grip:gripOf(g,key)};});}
export const raiseCost=(s:any,x:Seat)=>80+x.raise*4;
export function raisePay(s:any,seat:string){const x=officers(s.sim.game)[seat];if(!x)throw Error('That seat is empty.');if(x.raise>=30)throw Error('More coin will not make them more loyal.');pay(s,me(s),raiseCost(s,x));x.raise+=10;return `${full(person(s,x.id))} is better paid, and more loyal for it.`;}
// ---- other courts: marriages, visits and their people --------------------------------------------------------------
// The ruling family for marriages: the ruler, children and grandchildren, brothers and sisters and their children.
const family=(s:any,l:any)=>{const P=s.sim.people,sib=new Set(P.filter((q:any)=>l.fa>=0&&q.fa===l.fa&&q.id!==l.id).map((q:any)=>q.id)),kids=new Set(l.ch);
 return P.filter((q:any)=>alive(q)&&(q.id===l.id||kids.has(q.id)||sib.has(q.id)||kids.has(q.fa)||kids.has(q.mo)||sib.has(q.fa)||sib.has(q.mo)));};
export function matches(s:any,rt:string){const pr=me(s),l=ruler(s,pr),o=ruler(s,rt);if(!l||!o||rt===pr)return [] as any[];const w=s.world,free=(q:any)=>q.sp<0&&!betrothalOf(s.sim.game,q.id)&&age(s.sim,q)>=16 /* no upper age and no limit on the gap: a political match can join any two adults */,mine=family(s,l).filter(free).filter((q:any)=>sovereign(w,q.p)===pr),theirs=family(s,o).filter(free).filter((q:any)=>sovereign(w,q.p)===rt);
 // notables of the whole realm, those of the capital first: the best ten who are free to marry
 const nobles=(root:string,cap:number,kin:any[])=>{const home=new Set(realm(w,root));return s.sim.people.filter((q:any)=>alive(q)&&home.has(q.p)&&free(q)&&!kin.includes(q)&&q.id!==l.id&&q.id!==o.id).sort((a:any,b:any)=>(b.p===cap?3:0)+Math.max(...b.sk)-(a.p===cap?3:0)-Math.max(...a.sk)).slice(0,10);},court=nobles(rt,capitalOf(w,s.sim.game,rt),theirs),own=nobles(pr,s.sim.game.player.prov,mine),out:any[]=[];
 for(const a of [...mine,...own])for(const b of [...theirs,...court]){if(a.s===b.s||a.fa>=0&&a.fa===b.fa||a.fa===b.id||b.fa===a.id||a.mo===b.id||b.mo===a.id)continue;const kin=mine.includes(a),high=theirs.includes(b)&&kin,need=b.id===o.id&&!kin?40:(b.id===o.id?15:high?0:-15)-(a.id===l.id?10:0);out.push({a,b,high,need,rank:(b.id===o.id?4:high?2:0)+(a.id===l.id?1:0)});}
 return out.sort((x,y)=>y.rank-x.rank||Math.abs(x.a.b-x.b.b)-Math.abs(y.a.b-y.b.b)).filter((x,k,L)=>L.findIndex(z=>z.b===x.b)===k).slice(0,4);}
// Why this match and not another: what each of them stands to inherit, whether children are likely, and what the newcomer is good at.
export function matchNotes(s:any,rt:string,m:{a:any;b:any;high:boolean}):{t:string;good:boolean}[]{const w=s.world,sim=s.sim,g=sim.game,out:{t:string;good:boolean}[]=[],o=ruler(s,rt),pr=me(s),l=ruler(s,pr),wife=m.a.s===0?m.a:m.b,y=age(sim,wife);
 const next=(root:string,old:any)=>{const p=capitalOf(w,g,root),ch=sim.charters[w.provinces[p].id];return old&&ch?.lead==='dynasty'?heirs(sim,old,ch.succ,p)[0]?.id:-1;};
 if(m.b.id===o?.id)out.push({t:'Rules that country',good:true});else if(next(rt,o)===m.b.id)out.push({t:'Next to rule that country',good:true});
 if(next(pr,l)===m.a.id)out.push({t:'Your side is your heir: their children could rule after them',good:true});
 out.push(barren(w.settings.seed,m.a)||barren(w.settings.seed,m.b)?{t:'They cannot have children',good:false}:y>41?{t:'Too old for children',good:false}:y>36?{t:'Few years left for children',good:false}:{t:'Children likely',good:true});
 const k=m.b.sk.indexOf(Math.max(...m.b.sk));if(m.b.sk[k]>=7)out.push({t:`${full(m.b)} is very good at ${SKILLS[k].toLowerCase()}`,good:true});return out;}
export const weddingCost=(s:any,rt:string)=>60+realm(s.world,rt).length*20;
export function marry(s:any,rt:string,a:number,b:number,free=false){const g=s.sim.game,pr=me(s);mustKnow(s,rt);if(atWar(g,pr,rt))throw Error('You are at war with them.');const m=matches(s,rt).find(m=>m.a.id===a&&m.b.id===b);if(!m)throw Error('That match is no longer possible.');
 if(!free&&opinion(g,rt,pr)<m.need)throw Error(`They do not think well enough of you for this match (opinion ${Math.round(opinion(g,rt,pr))}, needs ${m.need}).`);if(!free)pay(s,pr,weddingCost(s,rt));
 return joinHouses(s,rt,m);}
export function joinHouses(s:any,rt:string,m:{a:any;b:any;high:boolean}){const g=s.sim.game,pr=me(s),{a:x,b:y}=m;x.home??=x.p;y.home??=y.p;x.sp=y.id;y.sp=x.id;const go=rulesElsewhere(s.sim,y)?rulesElsewhere(s.sim,x)?null:x:y;const w0=s.world,cross=sovereign(w0,x.p)!==sovereign(w0,y.p);if(go){if(cross)crossBorder(s,go);go.p=go===y?x.p:y.p;}
 if(go&&cross&&!rulesElsewhere(s.sim,x)&&!rulesElsewhere(s.sim,y)&&g.player&&!g.player.over){const cap=g.player.prov,mine=sovereign(w0,x.p)===pr?x:y,them=mine===x?y:x,fh=them.home??them.p;g.decisions.push({id:g.nextDecision++,kind:'event',cat:'Court',evId:'coupleHome',prov:cap,place:cap,day:s.sim.day,deadline:s.sim.day+30,person:mine.id,person2:them.id,status:'open',
  text:`Where will ${full(mine)} and ${full(them)} live?`,options:[{key:'there',label:'In their country',detail:`They settle in ${s.world.provinces[fh].name}. ${mine.n} keeps your citizenship there; ${nm(s,rt)} thinks better of you (+5).`,fx:{act:'coupleThere'},tone:'kind'},{key:'here',label:'In your country',detail:`They live in ${s.world.provinces[mine.p].name}. ${them.n} keeps their own citizenship until you grant yours.`,fx:{act:'coupleHere'},tone:'cautious'}]});}
 addOpinion(g,rt,pr,m.high?22:10);g.treaties??={};if(m.high){g.treaties[rt]=Math.max(g.treaties[rt]||0,s.sim.day+YEAR*10);(g.ties??={})[rt]=[x.id,y.id];}
 const text=`${full(x)} married ${full(y)} of ${nm(s,rt)}.${m.high?' The two houses are bound: ten years of friendship are sworn.':''}`;addEvent(s.sim,s.sim.day,'marriage',g.player.prov,[x.id,y.id],text);return text;}
export const visitCost=(s:any,rt:string)=>80+realm(s.world,rt).length*15;
export function inviteRuler(s:any,rt:string){const g=s.sim.game,pr=me(s),l=ruler(s,rt);mustKnow(s,rt);if(atWar(g,pr,rt))throw Error('You are at war with them.');if(!l)throw Error('That country has no ruler to invite.');g.askedAt??={};if((g.askedAt[rt]??-1e9)>s.sim.day-YEAR*2)throw Error('You asked them less than two years ago.');
 const cost=visitCost(s,rt);if(purse(s,pr)<cost)throw Error(`A fitting welcome costs ${cost} coin.`);g.askedAt[rt]=s.sim.day;const p=clamp(.5+opinion(g,rt,pr)/80,.05,.95);if(rng(s.world.settings.seed+'/visit/'+s.sim.day+rt)()>p)return `${full(l)} of ${nm(s,rt)} sent polite excuses.`;
 pay(s,pr,cost);addOpinion(g,rt,pr,12);(g.visits??={})[rt]=s.sim.day+YEAR;return `${full(l)} of ${nm(s,rt)} came to stay. They think better of you (+12), and talked freely: for a year you know their true strength and plans.`;}
export function courtPeople(s:any,rt:string){const w=s.world,pr=me(s),sure=insight(s,pr,rt),mine=new Set(realm(w,rt)),l=ruler(s,rt);return {sure,people:s.sim.people.filter((q:any)=>alive(q)&&mine.has(q.p)&&age(s.sim,q)>=20&&age(s.sim,q)<=65&&!rulesElsewhere(s.sim,q)&&q.id!==l?.id).map((q:any)=>{const k=[0,2,3,4,5].sort((a,b)=>q.sk[b]-q.sk[a])[0];return {q,k,skill:q.sk[k],word:SKILLS[k]};}).sort((a:any,b:any)=>b.skill-a.skill||a.q.id-b.q.id).slice(0,6).map((x:any)=>({...x,...inviteView(s,rt,x.q)}))};}
// People follow coin and a good name; they stay for kin, for a calm home, and for their own customs.
export function inviteView(s:any,rt:string,q:any){const g=s.sim.game,w=s.world,pr=me(s),l=ruler(s,rt),mine=ruler(s,pr),T=(k:number)=>q.tr.includes(k),best=Math.max(...q.sk);return {cost:40+best*best*4,chance:clamp(.3+(T(0)?.15:0)+(T(6)?.05:0)-(T(2)?.25:0)-(l&&kinOf(l,q)?.35:0)+(55-g.stab[q.p])/120+(kinship(w,g,q.p,g.player.prov)-.4)*.4+((mine?.sk[6]??4)-5)*.03+(q.sp>=0?-.05:0),.02,.85)};}
function moveIn(s:any,q:any,to:number){const W=ensureWar(s.sim.game),sp=q.sp>=0?person(s,q.sp):null;for(const z of [q,sp])if(z&&alive(z)&&(z===q||!rulesElsewhere(s.sim,z))){z.p=to;for(const a of W.armies)if(a.cmd===z.id)a.cmd=-1;}}
export function invitePerson(s:any,rt:string,id:number){const g=s.sim.game,pr=me(s),q=person(s,id);mustKnow(s,rt);if(!alive(q)||sovereign(s.world,q.p)!==rt||rulesElsewhere(s.sim,q))throw Error('That person is not in their capital.');g.pullAt??={};if((g.pullAt[rt]??-1e9)>s.sim.day-YEAR)throw Error('You tried to draw someone from that country less than a year ago. They are watching.');
 const v=inviteView(s,rt,q);if(purse(s,pr)<v.cost)throw Error(`The offer would cost ${v.cost} coin.`);g.pullAt[rt]=s.sim.day;if(rng(s.world.settings.seed+'/pull/'+s.sim.day+'/'+id)()>v.chance){addOpinion(g,rt,pr,-6);return `${full(q)} refused, and told the country of ${nm(s,rt)} about it (−6).`;}
 pay(s,pr,v.cost);moveIn(s,q,g.player.prov);addOpinion(g,rt,pr,-14);const text=`${full(q)} left ${nm(s,rt)} for your country. ${nm(s,rt)} is angry (−14).`;addEvent(s.sim,s.sim.day,'migration',g.player.prov,[id],text);return text;}
// ---- every month ------------------------------------------------------------------------------------------------------
export function councilMonth(s:any){const g=s.sim.game,sim=s.sim,w=s.world;
 // every other court has a marshal of its own: its armies improve at the pace of its ruler
 const pr=g.player&&!g.player.over?playerRoot(w,g):null;for(const a of ensureWar(g).armies)if(a.owner!==pr&&(a.drill??10)<60)a.drill=Math.min(60,(a.drill??10)+1+(ruler(s,a.owner)?.sk[2]??4)*.3);
 if(!pr)return;const cap=g.player.prov,r=rng(w.settings.seed+'/council/'+sim.day),say=(text:string,at=cap)=>notify(g,sim,'council',at,text),mine=new Set(realm(w,pr));
 for(const [i,d] of Object.entries(claims(g)))if(d<=sim.day||mine.has(Number(i)))delete claims(g)[Number(i)];
 for(const [key,def] of Object.entries(SEATS)){const x=officers(g)[key];if(!x)continue;const q=person(s,x.id),k=q.sk[def.skill];
  if(!alive(q)||!mine.has(q.p)||ruler(s,pr)?.id===q.id){leave(s,key);
   // Say exactly why, and stop the clock: an empty ministry is work left undone until the player picks someone.
   const died=q&&q.d!==null?[...sim.events].reverse().find((e:any)=>e.kind==='death'&&e.people?.includes(q.id)):null,
    m=died?.text.match(/(aged \d+.*?)\.?$/),why=q&&q.d!==null?`has died${m?' '+m[1]:''}`:q?.x?'has been driven out of public life':ruler(s,pr)?.id===q.id?'has become your ruler and gives up the seat':`now lives in ${w.provinces[q.p]?.name||'a foreign land'}, which is no longer part of your country, and can no longer serve`;
   say(`${full(q)}, your ${def.title}, ${why}. The seat is empty and its work waits until you choose someone: open the Council to appoint a new ${def.title}.`);bigNotice(g);continue;}
  const loyal=loyalty(s,q,x);if(loyal<40&&r()<(40-loyal)/500){const sum=Math.round(Math.max(0,g.treasury[cap])*.08);g.treasury[cap]-=sum;if(sum>0)say(`${sum.toLocaleString('en-US')} coin is missing from the treasury. People point at ${full(q)}, your ${def.title}, whose loyalty was always in doubt.`);}
  selfRun(s,key);gripMonth(s,key);act(s,key,x,teamsOf(s,key),r,say);
  // extra teams are paid for by the month
  if(x.fund){const due=x.fund*fundCost(s);if(purse(s,pr)<due){x.fund--;say(`There was no coin for all the teams of the ${def.ministry}. One was sent home.`);}else pay(s,pr,due);}
  for(const q of x.works.slice(teamsOf(s,key))){callBack(g,x,q.n);x.works=x.works.filter(z=>z!==q);say(`The ${def.ministry} has fewer teams now, and stopped “${def.jobs[q.job].label.toLowerCase()}”${q.at>=0?' in '+w.provinces[q.at].name:''}.`,q.at>=0?q.at:cap);}
  // a minister who doubts the ruler drags their feet: loyalty scales how much gets done (ability still matters as much)
  const gains:string[]=[],base=thin(x.works.length)*skilled(g,key)*tempo(k)*(.65+.45*clamp(loyal/100,0,1));for(const W of x.works.slice()){const share=base*(r()<clamp((k-8)*.03,0,.3)?2:1),t=W.at,o=t>=0?sovereign(w,t):null,e=k*share,stop=()=>{x.works=x.works.filter(z=>z!==W);callBack(g,x,W.n);},done=(text:string,caught=false)=>{stop();if(W.own)reckon(s,key,W,caught);else if(!W.auto)say(text,t>=0?t:cap);};
   if(W.end){if(sim.day>=W.end)stop();continue;}if((W.ready||0)>sim.day)continue;if(!W.open&&!W.own&&r()<clamp(.22-k*.03,0,.22))continue;if(W.own&&W.job==='claim'?sim.day>=W.until!:W.own&&sim.day>=W.until!){done('');continue;}
   // what is hidden comes out sooner or later
   if(W.secret&&r()<.05){W.secret=false;say(`It has come out that the ${def.ministry} is busy with something you never ordered: “${def.jobs[W.job].label.toLowerCase()}”${t>=0?' in '+w.provinces[t].name:''}.`,t>=0?t:cap);}
  if(def.jobs[W.job].target!=='none'&&W.job!=='network'&&(def.jobs[W.job].target==='own')!==(o===pr)){if(W.own)stop();else done(`${full(q)} has nothing left to do in ${w.provinces[t].name}.`);continue;}
  if(['embassy','introduce','stealchart'].includes(W.job)){missionMonth(s,pr,W,k,done);continue;}
  if(W.job==='explore'){if(!surveyMonth(s,pr,W))done('The Foreign Ministry has finished charting the world.');}
  else if(W.job==='befriend'){if(opinion(g,o!,pr)>=60)done(`${nm(s,o!)} counts you a friend. ${full(q)} is free for other work.`);else{addOpinion(g,o!,pr,e*.35);gains.push(`${nm(s,o!)} likes you ${(e*.35).toFixed(1)} better`);}}
  else if(W.job==='claim'){const kin=bloodClaim(s,o!)?.worth||0;W.done+=(3+k*1.1)*share*(1+kin/40);if(W.done<100)gains.push(`the papers on ${w.provinces[t].name} are ${Math.round(W.done)}% ready`);if(W.done>=100){if(!W.own)claims(g)[t]=sim.day+YEAR*25;done(`${full(q)} has papers proving that ${w.provinces[t].name} is rightfully yours. The claim holds for 25 years.`);}else if(r()<.02/(1+kin/40)){addOpinion(g,o!,pr,-10);say(`${nm(s,o!)} heard that ${full(q)} is asking about old deeds to ${w.provinces[t].name} (−10).`,t);}}
  else if(W.job==='border'){addOpinion(g,o!,pr,-1);for(const a of ensureWar(g).armies)if(a.owner===pr)a.drill=Math.min(100,(a.drill??10)+.5);}
  else if(W.job==='files'){for(const f of g.factions||[])f.discontent=Math.min(99,f.discontent+.3);}
  else if(W.job==='calm'){const was=g.player.infamy||0;g.player.infamy=Math.max(0,was-e*.12);if(was>0)gains.push(`infamy down ${(was-g.player.infamy).toFixed(1)}`);}
  else if(W.job==='drill'){let n=0;for(const a of ensureWar(g).armies)if(a.owner===pr){a.drill=Math.min(100,(a.drill??10)+(1+k*.4)*share);n++;}if(n)gains.push(`${n} arm${n===1?'y':'ies'} drilled +${((1+k*.4)*share).toFixed(1)}`);}
  else if(W.job==='order'){const was=g.stab[t];g.stab[t]=clamp(was+e*.45,0,100);gains.push(`${w.provinces[t].name} calmer by ${(g.stab[t]-was).toFixed(1)}`);}
  else if(W.job==='taxes'){const extra=Math.round((g.last[t]?.income||0)*(.1+k*.05)*share);g.treasury[cap]+=extra;shift(g,t,-(1));gains.push(`${extra.toLocaleString('en-US')} extra coin from ${w.provinces[t].name}`);}
  else if(W.job==='works'){const was=g.works[t];g.works[t]=Math.max(was,Math.min(.5,was+(.001+k*.0008)*share));gains.push(`${w.provinces[t].name} works +${((g.works[t]-was)*100).toFixed(2)}%`);}
  else if(W.job==='guard'){for(const f of g.factions||[])f.discontent=Math.max(0,f.discontent-e*.15);gains.push('factions quieter, spies watched for');}
  else if(W.job==='sow'){const v=stirUp(s,t,k,share);gains.push(`trouble in ${w.provinces[t].name} is at ${Math.round(v)}%`);if(r()<clamp(.07-k*.005,.015,.07)){if(!W.own){addOpinion(g,o!,pr,-25);g.player.infamy=(g.player.infamy||0)+5;}done(`${nm(s,o!)} caught the people ${full(q)} was paying to stir up trouble. They will not forget it (−25).`,true);}}
  else if(W.job==='network'){if(!ensureSpies(g).some((z:any)=>z.who===x.id&&z.work===W.n))stop();else if(o===pr)done(`${w.provinces[t].name} is yours now. The agent who watched it is free for other work.`);}
  else if(W.job==='bind'){const b=g.bond?.[t];if(b){b.since-=Math.round(e*7);gains.push(`${w.provinces[t].name} settles in ${Math.round(e*7)} days sooner`);}}
  else if(W.job==='preach'){const f=g.faith?.[cap]??-1;if(f<0||g.faith[t]===f)done(f<0?'Your capital has no faith to spread.':`${w.provinces[t].name} now shares the faith of your capital.`);else{gains.push(`faith spreading in ${w.provinces[t].name}`);preachBoost(s,t,f,.006+e*.004);g.devout[t]=Math.max(g.devout[t],.25);}}}if(gains.length)say(`${def.ministry}, ${full(q)}: ${gains.slice(0,3).join('; ')}${gains.length>3?'; and more':''}.`);}
 const left=snubbed(s,pr);for(const i of left)shift(g,i,-(.8));
 // houses joined by marriage stay warm while both are alive
 for(const [o,[a,b]] of Object.entries<any>(g.ties||{}))if(!alive(person(s,a))||!alive(person(s,b))||person(s,a).sp!==b)delete g.ties[o];else if(sim.day%YEAR===0)addOpinion(g,o,pr,8);
 const open=(k:string)=>g.decisions.some((d:any)=>d.status==='open'&&d.kind===k),ask=(d:any)=>g.decisions.push({id:g.nextDecision++,prov:cap,day:sim.day,deadline:sim.day+MONTH*2,status:'open',...d});
 // other courts look at your people too
 const courts=neighboursOfRealm(w,pr).filter(o=>knows(s,o,pr)&&!atWar(g,o,pr));if(!courts.length)return;const c=courts[Math.floor(r()*courts.length)];
 if(r()<.03&&!open('marriage')&&opinion(g,c,pr)>=10&&!g.ties?.[c]&&(g.wooAt??-1e9)<sim.day-YEAR*3){const m=matches(s,c).find(m=>m.high);if(m){g.wooAt=sim.day;ask({kind:'marriage',from:c,a:m.a.id,b:m.b.id,text:`${nm(s,c)} proposes a marriage: ${full(m.b)}, ${Math.floor(age(sim,m.b))}, to ${m.a.id===ruler(s,pr)?.id?'you, ':''}${full(m.a)}, ${Math.floor(age(sim,m.a))}.`,options:[{key:'accept',label:'Accept the match',detail:'Their opinion of you rises and ten years of friendship are sworn. You could not attack them without breaking your word.'},{key:'decline',label:'Decline politely',detail:'Their opinion falls a little (−5).'}]});}}
 const weak=councilView(s).filter(v=>v.seat&&v.loyal<45&&v.skill>=5)[0];if(weak&&r()<.04&&!open('poach')){const cost=60+weak.skill*15;ask({kind:'poach',from:c,seat:weak.key,who:weak.seat!.id,cost,text:`${nm(s,c)} has offered ${full(weak.q)}, your ${weak.def.title}, a place in their capital.`,options:[{key:'raise',label:`Pay them to stay (${cost} coin)`,detail:'They stay, and are more loyal for it.'},{key:'let',label:'Let them go',detail:'The seat empties, and that country gains a capable servant.'}]});}}
export function resolveCourt(s:any,d:any,key:string){const g=s.sim.game,pr=me(s);if(!s.world.provinces.some((_:any,i:number)=>sovereign(s.world,i)===d.from))return 'That country no longer exists.';
 if(d.kind==='marriage'){if(key!=='accept'){addOpinion(g,d.from,pr,-5);return `You declined the match with ${nm(s,d.from)}.`;}try{return marry(s,d.from,d.a,d.b,true);}catch(e:any){return e.message;}}
 const x=officers(g)[d.seat],q=person(s,d.who);if(!x||x.id!==d.who||!alive(q))return 'The matter settled itself.';if(key==='raise'&&purse(s,pr)>=d.cost){pay(s,pr,d.cost);x.raise=Math.min(30,x.raise+15);return `${full(q)} stays.`;}
 leave(s,d.seat);moveIn(s,q,capitalOf(s.world,g,d.from));return `${full(q)} left your council for ${nm(s,d.from)}.${key==='raise'?' You did not have the coin to keep them.':''}`;}
export function validateCouncil(s:{world:any,sim:any}){const g=s.sim.game,e:string[]=[];for(const [k,x] of Object.entries(g.officers||{}) as any)if(!SEATS[k]||!s.sim.people[x.id-1]||(x.works||[]).some((q:any)=>!SEATS[k].jobs[q.job]||q.at>=s.world.provinces.length)||(x.works||[]).length>12)e.push('council seat '+k);return [...e,...validateDeep(g)];}
