import {heading} from './calm.ts';// Peoples inside other peoples' countries. A country looks after those who share its language, customs, descent or faith
// wherever they live. From a twentieth of a town on they are a minority it watches: it does nothing while they are left
// alone, but a law against them, or people driven out, brings its complaint. From a fifth of a town on it calls itself
// their guardian and may demand the town. Several countries can demand the same town. Where no country is theirs, one of
// their own speaks for them and wants a town of their own.
import {sameLeague} from './leagues.ts';import {shift} from './calm.ts';import {rng,clamp} from './core.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.ts';
import {neighboursOfRealm,ensureWar,atWar,declareWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {peopleOf,nameOfPeople,type Kind} from './agendas.ts';
import {rootOf,peekLaw} from './faith.ts';
import {openOf} from './desk.ts';
import {lordOf} from './deals.ts';
import {warPower,guardsOf} from './rivals.ts';
import {judged} from './sight.ts';
import {subjectOf,grant} from './offices.ts';
import {breakAway} from './factions.ts';
import {giveTown} from './handover.ts';
import {command} from './politics.ts';
import {addEvent,age} from './sim.ts';
const MONTH=30,YEAR=360;
export const WATCHED=.05,CLAIMED=.2;
export const KINDS:Kind[]=['customs','tongue','descent','faith'];
export type Group={d:number;k:number;share:number};
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt),fmt=(n:number)=>Math.round(n).toLocaleString('en-US');
const pc=(x:number)=>Math.round(x*100)+'%';
/** How much of town i shares trait k of way d. A faith counts with all its branches. */
export function shareOf(s:any,i:number,d:number,k:number):number{const g=s.sim.game;if(k<0)return 0;if(d===3){const F=g.rel?.f?.[i];if(!F)return 0;let t=0;for(const q in F)if(rootOf(g,+q)===k)t+=F[q];return Math.min(1,t);}const p=s.world.provinces[i];return (p.populationShares||p.shares)?.[d]?.[k]||0;}
export function groupsOf(s:any,i:number,least:number):Group[]{const out:Group[]=[],g=s.sim.game,p=s.world.provinces[i],S=p.populationShares||p.shares;for(let d=0;d<3;d++)(S?.[d]||[]).forEach((v:number,k:number)=>{if(v>=least)out.push({d,k,share:v});});const F=g.rel?.f?.[i],by=new Map<number,number>();for(const q in F||{}){const k=rootOf(g,+q);by.set(k,(by.get(k)||0)+F[q]);}for(const [k,v] of by)if(v>=least)out.push({d:3,k,share:v});return out;}
/** What a country itself is, in each of the four ways. */
export const mainOf=(s:any,rt:string):number[]=>{const c=capitalOf(s.world,s.sim.game,rt);return peopleOf(s).map(v=>v[c]);};
const roots=(w:any)=>[...new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))];
const near=(s:any,a:string,b:string)=>{const N=neighboursOfRealm(s.world,b);return N.includes(a)||neighboursOfRealm(s.world,a).some(x=>N.includes(x));};
const player=(s:any)=>{const g=s.sim.game;return g.player&&!g.player.over?playerRoot(s.world,g):null;};
const busy=(g:any,rt:string)=>openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===rt||x.b===rt));
const who=(s:any,x:{d:number;k:number})=>nameOfPeople(s,KINDS[x.d],x.k);
/** Countries that care about this group and are not ruled by the same people as its host. */
export function guardiansOf(s:any,host:string,x:{d:number;k:number}):string[]{const V=peopleOf(s)[x.d],w=s.world,g=s.sim.game;if(V[capitalOf(w,g,host)]===x.k)return [];return roots(w).filter(o=>o!==host&&!(x.d===1&&sameLeague(g,o,host,'tongue')||x.d===3&&sameLeague(g,o,host,'faith'))&&V[capitalOf(w,g,o)]===x.k&&near(s,o,host));}
/** Someone hurt people of these groups. Their guardians think less of the country that did it, the more so the more people it touched. */
export function hurtPeople(s:any,host:string,at:number,what:string,weight:number,groups:Group[]=groupsOf(s,at,WATCHED)){const g=s.sim.game,done=new Map<string,Group>();for(const x of groups)for(const o of guardiansOf(s,host,x)){const b=done.get(o);if(!b||b.share<x.share)done.set(o,x);}
 for(const [o,x] of done){addOpinion(g,o,host,-Math.max(2,Math.round(weight*(.5+x.share))));if(host===player(s))(g.wronged??={})[o]={d:x.d,k:x.k,at,what,day:s.sim.day};}return [...done.keys()];}
/** Laws of a country against a group, as the group feels them: 0 none, 1 restricted, 2 forbidden. */
export function lawOn(s:any,host:string,x:{d:number;k:number}):number{const g=s.sim.game,L=peekLaw(g,host);if(!L)return 0;const v=(t:string|undefined)=>t==='illegal'?2:t==='restricted'?1:0;if(x.d===1)return v(L.lang[x.k]);if(x.d===0)return v(L.cult[x.k]);if(x.d===3)return Math.max(0,...Object.keys(L.st).filter(q=>rootOf(g,+q)===x.k).map(q=>v(L.st[q])));return 0;}
function liftLaw(s:any,host:string,x:{d:number;k:number}){const g=s.sim.game,L=peekLaw(g,host);if(!L)return;if(x.d===1)delete L.lang[x.k];if(x.d===0)delete L.cult[x.k];if(x.d===3){for(const q of Object.keys(L.st))if(rootOf(g,+q)===x.k&&(L.st[q]==='illegal'||L.st[q]==='restricted'))L.st[q]='tolerated';g.rel.ver++;}}
/* a country is remembered by its capital, for its political id changes when lands join */const seat=(s:any,o:string)=>o==='own'?'own':'c'+capitalOf(s.world,s.sim.game,o);
const quietKey=(o:string,x:{d:number;k:number})=>o+'/'+x.d+'/'+x.k;
export function guardiansMonth(s:any){const g=s.sim.game,w=s.world,day=s.sim.day,month=Math.floor(day/MONTH),P=w.provinces,pr=player(s),r=rng(w.settings.seed+'/guardians/'+month),R=roots(w);
 // laws against a minority wear on its guardians, whoever made the law
 if(month%3===0)for(const host of R){const L=peekLaw(g,host);if(!L||!Object.keys(L.lang).length&&!Object.keys(L.cult).length&&!Object.keys(L.st).length)continue;const seen=new Set<string>();for(const i of realm(w,host))for(const x of groupsOf(s,i,WATCHED)){const v=lawOn(s,host,x),key=x.d+'/'+x.k;if(!v||seen.has(key))continue;seen.add(key);for(const o of guardiansOf(s,host,x)){if(opinion(g,o,host)>-60)addOpinion(g,o,host,-2*v);if(host===pr)(g.wronged??={})[o]={d:x.d,k:x.k,at:i,what:'law',day};}}}
 if(!pr)return;const cap=capitalOf(w,g,pr),mine=realm(w,pr);
 // where a people grows by moving in, its guardian wakes up sooner
 if(month%12===0||!g.peopleWas){const now:Record<string,number>={};for(const i of mine)for(const x of groupsOf(s,i,WATCHED))now[i+'/'+x.d+'/'+x.k]=Math.round(x.share*1000)/1000;g.peopleOld=g.peopleWas||now;g.peopleWas=now;}
 if(day<YEAR*2)return;const open=g.decisions.filter((d:any)=>d.status==='open'&&d.kind==='guardian'),Q=(g.guardQuiet??={}) as Record<string,number>;if(open.length>=3)return;
 const push=(o:string|null,x:Group,at:number,ask:string,text:string,options:any[],extra:any={})=>{Q[quietKey(seat(s,o||'own'),x)]=day+YEAR*6;if(ask!=='wrong'){Q[seat(s,o||'own')+'@'+at]=day+YEAR*8;g.guardAt=day;}g.decisions.push({id:g.nextDecision++,kind:'guardian',ask,d:x.d,k:x.k,at,prov:g.player.prov,...(o?{from:o}:{}),day,deadline:day+MONTH*2,status:'open',text,options,...extra});};
 const ready=(o:string,x:any)=>!atWar(g,o,pr)&&lordOf(g,o)!==pr&&lordOf(g,pr)!==o&&!((Q[quietKey(seat(s,o),x)]||0)>day)&&!open.some((d:any)=>d.from===o);
 // a minority was wronged: its guardian complains
 for(const [o,h] of Object.entries(g.wronged||{}) as [string,any][]){if(!R.includes(o)||day-h.day>YEAR){delete g.wronged[o];continue;}if(!ready(o,h)||r()>.3)continue;const at=h.at,name=nm(s,o),law=lawOn(s,pr,h)>0,share=shareOf(s,at,h.d,h.k),cost=Math.max(40,Math.round(P[at].population*share*.6));delete g.wronged[o];
  push(o,{d:h.d,k:h.k,share},at,'wrong',`${name} speaks for the ${who(s,h)} everywhere, and ${pc(share)} of ${P[at].name} are ${who(s,h)}. ${law?'You made a law against them.':h.what} Its envoy wants it put right.`,[law?{key:'lift',label:'Lift the law',detail:`The law against the ${who(s,h)} ends. ${name} is satisfied (+12), and they are calmer in your towns (+4).`}:{key:'pay',label:`Make it good: ${fmt(cost)} coin`,detail:`Homes and lost goods are paid for. ${name} is satisfied (+12).`},{key:'refuse',label:'It is not their business',detail:`${name} is angry (−15) and stirs them up (−5 stability in ${P[at].name}). If it is strong enough it may come for them.`}],{cost,law});return;}
 // a fifth of a town: hand it over
 if(day-(g.guardAt??-1e9)<MONTH*8||r()>.4)return;const old=g.peopleOld||{},list:{o:string|null;x:Group;at:number;v:number}[]=[];for(const at of mine)for(const x of groupsOf(s,at,CLAIMED)){if(mainOf(s,pr)[x.d]===x.k)continue;const grew=Math.max(0,x.share-(old[at+'/'+x.d+'/'+x.k]??0)),G=guardiansOf(s,pr,x);
   for(const o of G)if(ready(o,x)&&!((Q[seat(s,o)+'@'+at]||0)>day)&&opinion(g,o,pr)<45&&!guardsOf(g,o,day).includes(pr)&&!((g.treaties?.[o]||0)>day))list.push({o,x,at,v:x.share+grew*4-opinion(g,o,pr)/100+(at===cap?-1:0)});
   if(!G.length&&at!==cap&&!((Q['own@'+at]||0)>day)&&!((Q[quietKey('own',x)]||0)>day)&&(x.d===2||x.d===1)&&g.stab[at]<65)list.push({o:null,x,at,v:x.share+grew*4+(50-g.stab[at])/60});}
 if(!list.length||r()>.25+Math.min(.5,list.length*.05))return;const {o,x,at}=list.sort((a,b)=>b.v-a.v||a.at-b.at)[0],T=P[at].name,W=who(s,x),cost=Math.max(60,Math.round(P[at].population*x.share*.5)),last=mine.length<2||at===cap,more=Math.max(0,x.share-(old[at+'/'+x.d+'/'+x.k]??x.share)),rise=more>=.03?` A year or two ago it was ${pc(x.share-more)}.`:'';
 const rights={key:'rights',label:`Give them rights: ${fmt(cost)} coin`,detail:`Their own schools, courts and offices in ${T}, and citizenship for those who lack it. ${T} is calmer (+8), the rest of your people grumble (−2), and this claim rests for ten years.`};
 if(o){const name=nm(s,o);push(o,x,at,'town',`${name} calls itself the guardian of the ${W}. They are ${pc(x.share)} of ${T} now.${rise} ${last?'It demands that you let them rule themselves.':`It demands that you hand ${T} over.`}`,[rights,...(last?[]:[{key:'town',label:`Hand over ${T}`,detail:`${name} takes the town, becomes your friend (+45) and signs ten years of peace.`}]),{key:'refuse',label:'Refuse',detail:`${name} is angry (−15) and calls on them to resist (−6 stability in ${T}). If it is strong enough it may come with an army.`}]);notify(g,s.sim,'rival',at,`${name} claims ${T} for the ${W}.`);return;}
 const voice=s.sim.people.filter((q:any)=>q.d===null&&q.p===at&&age(s.sim,q)>=22&&q.id!==s.sim.leaders[P[at].id]?.id).sort((a:any,b:any)=>b.sk[0]+b.sk[3]-a.sk[0]-a.sk[3]||a.id-b.id)[0];if(!voice)return;
 push(null,x,at,'own',`${voice.n} ${voice.f} speaks for the ${W}, who are ${pc(x.share)} of ${T}.${rise} No country is theirs, so they want ${T} to be their own.`,[rights,{key:'free',label:`Let ${T} go free`,detail:'It becomes a country of its own and parts from you as a friend.'},{key:'refuse',label:'Refuse',detail:`−8 stability in ${T}. If the town is angry enough they rise, and it breaks away with ${voice.n} at its head.`}],{who:voice.id});}
export function resolveGuardian(s:any,d:any,key:string):string{const g=s.sim.game,w=s.world,day=s.sim.day,pr=playerRoot(w,g)!,at=d.at,P=w.provinces,o=d.from,x={d:d.d,k:d.k},W=who(s,x),Q=(g.guardQuiet??={}),calm=(i:number,v:number)=>{shift(g,i,(v));},name=o?nm(s,o):'';
 if(o&&(!realm(w,o).length||o===pr))return 'That country no longer exists.';if(sovereign(w,at)!==pr)return `${P[at].name} is no longer yours.`;if(o&&atWar(g,o,pr))return `You are at war with ${name} now. There is nothing left to talk about.`;
 const pay=(n:number)=>{const L=[capitalOf(w,g,pr),...realm(w,pr)];if(realm(w,pr).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0)<n)return false;let due=n;for(const i of L){const v=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=v;due-=v;if(due<=0)break;}return true;};
 if(key==='lift'){liftLaw(s,pr,x);addOpinion(g,o,pr,12);for(const i of realm(w,pr))if(shareOf(s,i,x.d,x.k)>=WATCHED)calm(i,4);return `The law against the ${W} is gone. ${name} is satisfied.`;}
 if(key==='pay'){if(!pay(d.cost)){addOpinion(g,o,pr,-6);return `You promised to pay and could not. ${name} is not impressed.`;}addOpinion(g,o,pr,12);calm(at,3);return `You paid for what was done to the ${W} in ${P[at].name}. ${name} is satisfied.`;}
 if(key==='rights'){const cost=Math.max(60,Math.round(P[at].population*shareOf(s,at,x.d,x.k)*.5));if(!pay(cost))return `You could not pay the ${fmt(cost)} coin it would take, so nothing came of the promise.`;liftLaw(s,pr,x);if(subjectOf(w,g,at))try{grant(s,pr,at);}catch{}calm(at,8);for(const i of realm(w,pr))if(i!==at)calm(i,-2);if(g.mixing?.[at])g.mixing[at]*=.5;Q[quietKey(seat(s,o||'own'),x)]=day+YEAR*10;if(o)addOpinion(g,o,pr,14);return `The ${W} of ${P[at].name} have their own schools and courts.${o?` ${name} has no more to say about it for now.`:''}`;}
 if(key==='town'&&at!==capitalOf(w,g,pr)){const T=P[at].name;s.world=command(w,{tidy:true,type:'transfer',id:P[at].id,target:o});addOpinion(g,o,pr,45);(g.treaties??={})[o]=Math.max(g.treaties[o]||0,day+YEAR*10);return `${T} went over to ${name}, which signed ten years of peace.`;}
 if(key==='free')try{return giveTown(s,at,'free');}catch(e:any){return e.message;}
 const r=rng(w.settings.seed+'/guard-no/'+day+'/'+at);
 if(!o){calm(at,-8);if(at!==capitalOf(w,g,pr)&&realm(w,pr).length>1&&g.stab[at]<45&&r()<.6){const T=P[at].name;breakAway(s,[at],d.who||0,P[at].population*.02,T,pr,'freedom');return `The ${W} of ${T} rose the same night. ${T} has left your country and is at war with you.`;}return `You refused. ${P[at].name} is restless, and they will ask again.`;}
 addOpinion(g,o,pr,-15);calm(at,d.ask==='wrong'?-5:-6);
 if(day>=YEAR*8&&!busy(g,o)&&!((g.treaties?.[o]||0)>day)&&warPower(s,o)>judged(s,o,pr)*1.05&&r()<.4)try{declareWar(s,o,pr,x.d===3?'faithful':'people');return `You refused, and ${name} came for them with an army.`;}catch{}
 return `You refused. The radio of ${name} now calls on the ${W} in ${P[at].name} to resist you.`;}
/** For the town's page: which countries watch over whom here. */
export function watchers(s:any,i:number){const g=s.sim.game,host=sovereign(s.world,i),out:{who:string;share:number;by:string[];claim:boolean}[]=[];for(const x of groupsOf(s,i,WATCHED).sort((a,b)=>b.share-a.share)){const G=guardiansOf(s,host,x);if(G.length)out.push({who:who(s,x),share:x.share,by:G.map(o=>nm(s,o)),claim:x.share>=CLAIMED});}return out;}
/** What you have just taken, in a few plain facts, and the one thing to see to first. */
export function spoils(s:any,i:number):string{const w=s.world,g=s.sim.game,p=w.provinces[i],cap=capitalOf(w,g,sovereign(w,i)),V=peopleOf(s),alike=Math.round(shareOf(s,i,0,V[0][cap])*100),calm=Math.round(heading(g,i)),food=g.food[i]/Math.max(1,p.population),by=[...new Set(watchers(s,i).filter(x=>x.claim).flatMap(x=>x.by))].slice(0,2).map(o=>realmName(w,g,o));
 const pays=Math.round((g.tax?.[i]??0)*100),ours=Math.round((g.tax?.[cap]??0)*100),law=pays===ours?`It pays ${ours}% tax, as your country does.`:`From next month it pays your ${ours}% tax instead of ${pays}%.`;const first=food<1?'Send food first.':calm<40?'Keep soldiers there and its taxes low until it settles.':'';
 return `${p.name} is yours: ${Math.round(p.population).toLocaleString('en-US')} people, ${alike}% of your culture, food for ${food.toFixed(1)} months. Stability is heading for ${calm}%.${by.length?` ${by.join(' and ')} may demand it, for the sake of its people.`:''} ${law}${first?' '+first:''}`;}
