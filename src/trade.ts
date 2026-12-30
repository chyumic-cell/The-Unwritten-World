import {sanctioned} from './leagues.ts';import {shift} from './calm.ts';import {grant,shipment,creditShipment,noWay} from './commerce.ts';
import {note} from './trace.ts';
// Standing trade pays gross earnings less directional fees. Trade is a small part
// of a great realm's income and a large part of a small one's. That difference is what makes sanctions work, and what
// makes them foolish for the weak. Every rule here is the same for the player and for AI realms.
import {knows} from './sight.ts';
import {rng,clamp} from './core.ts';import {addEvent,MONTH,YEAR} from './sim.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.ts';
import {neighboursOfRealm,atWar} from './war.ts';import {opinion,addOpinion} from './events.ts';
export const TRADE_RATE=.003,MAX_PARTNERS=5;
const fmt=(n:number)=>Math.round(n).toLocaleString('en-US');
export const ensureTrade=(g:any)=>g.trade??={deals:[],sanctions:[],next:1};
const pop=(s:any,rt:string)=>realm(s.world,rt).reduce((t:number,i:number)=>t+s.world.provinces[i].population,0);
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
const roots=(w:any)=>[...new Set(w.provinces.map((_:any,i:number)=>sovereign(w,i)))] as string[];
const me=(s:any)=>{const g=s.sim.game;return g.player&&!g.player.over?playerRoot(s.world,g):null;};
// how far trade reaches: across a shared border, or through one realm in between at lower value
export function reach(w:any,a:string,b:string){const n=neighboursOfRealm(w,a);if(n.includes(b))return 1;return neighboursOfRealm(w,b).some(x=>n.includes(x))?.6:0;}
// What two countries' towns trade with each other in a month, both ways (citytrade.ts), remembered while sanctions or war stop it.
export const pairTrade=(g:any,a:string,b:string)=>g.pairTrade?.[a<b?a+'|'+b:b+'|'+a]||0;
// The countries a realm's towns trade with.
const PARTNERS=new WeakMap<any,Map<string,string[]>>(); // read once from each month's list of trades
export function partnersOf(g:any,rt:string){const T=g.pairTrade;if(!T)return [];let m=PARTNERS.get(T);if(!m){m=new Map();const put=(a:string,b:string)=>{const l=m!.get(a);if(l)l.push(b);else m!.set(a,[b]);};for(const k of Object.keys(T)){const [a,b]=k.split('|');put(a,b);if(b!==a)put(b,a);}PARTNERS.set(T,m);}return (m.get(rt)||[]).slice();}
// coin a month that each side's towns earn from their trade with the other. A trade pact pays nothing by itself: it makes the
// merchants of both sides trade half as much again, and that is where its worth lies.
export function dealValue(s:any,a:string,b:string){void TRADE_RATE;void reach;void pop;return Math.round(pairTrade(s.sim.game,a,b)/2);}
export const dealsOf=(g:any,rt:string)=>ensureTrade(g).deals.filter((d:any)=>d.a===rt||d.b===rt);
const other=(d:any,rt:string)=>d.a===rt?d.b:d.a;
export const hasDeal=(g:any,a:string,b:string)=>ensureTrade(g).deals.some((d:any)=>d.a===a&&d.b===b||d.a===b&&d.b===a);
export function blocked(g:any,a:string,b:string){if(atWar(g,a,b))return true;return ensureTrade(g).sanctions.some((x:any)=>{const side=(p:string,q:string)=>(p===x.by||x.followers.includes(p))&&q===x.target||p===x.by&&x.refusers.includes(q);return side(a,b)||side(b,a);});}
const live=(s:any,a:string,b:string)=>!blocked(s.sim.game,a,b)?dealValue(s,a,b):0;
// What a trade pact is worth to a's towns each month: the extra trade it brings (a third of the trade once it stands, half again before).
export function pactNet(s:any,a:string,b:string){const g=s.sim.game,v=dealValue(s,a,b);return Math.round(hasDeal(g,a,b)?v/3:v*.5);}
// Trade income is asked for many times a day by prices, gifts and the AI; it is worked out once per court per day, and again
// whenever the deals, wars or sanctions change.
const incomeMemo=new WeakMap<any,{key:string;m:Map<string,number>}>();
export const tradeIncome=(s:any,rt:string)=>{const g=s.sim.game,T=ensureTrade(g),key=s.sim.day+'/'+T.deals.length+'/'+T.sanctions.length;/* a month's trade income: deals and wars change it next month */let c=incomeMemo.get(g);if(!c||c.key!==key)incomeMemo.set(g,c={key,m:new Map()});
 let v=c.m.get(rt);if(v===undefined){const A=g.cityCustoms?.[rt];v=Math.round((A?.earn||0)+(A?.customs||0));c.m.set(rt,v);}return v;}; /* what the towns earn from foreign trade, and the customs they take */
export function yearlyIncome(s:any,rt:string){const g=s.sim.game;return Math.max(1,12*(realm(s.world,rt).reduce((t:number,i:number)=>t+(g.last?.[i]?.income||s.world.provinces[i].population*g.tax[i]*.2),0)+tradeIncome(s,rt)));}
// ---- deals ----------------------------------------------------------------------------------------------------
export function dealRefusal(s:any,from:string,to:string):string|null{const g=s.sim.game,T=ensureTrade(g),w=s.world;
 if(hasDeal(g,from,to))return 'You already trade with them.';if(!knows(s,from,to)||!knows(s,to,from))return 'Your two countries have never met.';
 if(atWar(g,from,to))return 'You are at war with them.';if(T.sanctions.some((x:any)=>x.target===from&&(x.by===to||x.followers.includes(to))||x.target===to&&(x.by===from||x.followers.includes(from))))return 'Sanctions stand between you.';
 if(!shipment(s,from,to,1).path.length)return noWay(s,from,to);
 if(dealsOf(g,from).length>=MAX_PARTNERS)return `Your merchants can serve only ${MAX_PARTNERS} partners.`;if(dealsOf(g,to).length>=MAX_PARTNERS)return 'Their merchants already have all the partners they can serve.';
 const op=opinion(g,to,from);if(op<-25)return `They do not trust you enough to trade (opinion ${Math.round(op)}, needs -25).`;return null;}
export function openDeal(s:any,a:string,b:string){const g=s.sim.game;if(!hasDeal(g,a,b))ensureTrade(g).deals.push({a,b,since:s.sim.day});addOpinion(g,a,b,5);}
export function proposeDeal(s:any,to:string){const g=s.sim.game,pr=me(s);if(!pr)throw Error('No campaign');const no=dealRefusal(s,pr,to);if(no)throw Error(no);openDeal(s,pr,to);const v=pactNet(s,pr,to);
 notify(g,s.sim,'trade',g.player.prov,`Trade pact with ${nm(s,to)}: your towns and theirs will trade half as much again, about ${fmt(v)} coin a month more for your towns.`);return `Trade pact with ${nm(s,to)}: about ${fmt(v)} coin a month more for your towns.`;}
// ---- sanctions ------------------------------------------------------------------------------------------------
// What would happen if `by` sanctioned `target`. With `full`, every realm that trades with the target is told to stop or
// lose its trade with `by`. Each decides by money: following must be worth far more than it costs. The cost is the lost
// trade with the target, plus the price of being seen to hurt another state (higher the better the two get on, and
// doubled for allies in the same coalition). Only when the trade it would keep with `by` is at least about twice
// (1.5 to 2.5 times, by its opinion of `by`) the lost trade, and covers that price as well, does it follow.
export function weigh(s:any,by:string,target:string,x:string,full=true){const g=s.sim.game,keep=full?12*(!atWar(g,x,by)?dealValue(s,x,by):0):0,lose=12*(!atWar(g,x,target)?dealValue(s,x,target):0);
 const c=g.coalition?.members||[],allies=c.includes(x)&&c.includes(target),op=opinion(g,x,target),price=Math.round(yearlyIncome(s,x)*.04*(1+Math.max(-.5,op/60))*(allies?2:1)),ratio=2-opinion(g,x,by)/200,need=Math.round(lose*ratio+price);
 return {root:x,name:nm(s,x),keep,lose,price,need,follow:keep>=need&&keep>0};}
export function forecast(s:any,by:string,target:string,full:boolean){const g=s.sim.game,asked=full?partnersOf(g,target).filter((x:string)=>x!==by&&!blocked(g,x,target)).map((x:string)=>weigh(s,by,target,x)):[];
 const own=12*live(s,by,target),refused=asked.filter((a:any)=>!a.follow&&a.keep>0),followed=asked.filter((a:any)=>a.follow);
 const byLoss=own+refused.reduce((t:number,a:any)=>t+a.keep,0),targetLoss=own+followed.reduce((t:number,a:any)=>t+a.lose,0);
 return {asked,byLoss,targetLoss,byShare:byLoss/yearlyIncome(s,by),targetShare:targetLoss/yearlyIncome(s,target)};}
export const sanctionOn=(g:any,by:string,target:string)=>ensureTrade(g).sanctions.find((x:any)=>x.by===by&&x.target===target);
// share of the income a realm would have that sanctions and embargoes are now costing it
export function pain(s:any,rt:string){const g=s.sim.game;let lost=0;for(const o of partnersOf(g,rt)){if(blocked(g,rt,o)&&!atWar(g,rt,o))lost+=12*dealValue(s,rt,o);}return lost/(yearlyIncome(s,rt)+lost);}
export function sanctionRefusal(s:any,by:string,target:string,full:boolean){const g=s.sim.game;if(by===target)return 'Choose another country.';if(!knows(s,by,target))return 'You have never met that country.';if(sanctionOn(g,by,target))return 'You already have sanctions on them.';
 const f=forecast(s,by,target,full);if(!f.targetLoss&&!f.byLoss)return full?'Neither you nor anyone who would listen to you trades with them. Sanctions would cut nothing.':'You do not trade with them, so an embargo would cut nothing.';return null;}
export function impose(s:any,by:string,target:string,full:boolean){const w=s.world,sim=s.sim,g=sim.game,T=ensureTrade(g),no=sanctionRefusal(s,by,target,full);if(no)throw Error(no);
 const f=forecast(s,by,target,full),pr=me(s),x:any={id:T.next++,by,target,full,since:sim.day,followers:[],refusers:[]};T.sanctions.push(x);sanctioned(s,by,target);const bn=nm(s,by),tn=nm(s,target);
 addOpinion(g,by,target,-30);if(by===pr){g.player.infamy=(g.player.infamy||0)+(full?5:2);if((g.treaties?.[target]||0)>sim.day){delete g.treaties[target];g.player.infamy+=15;notify(g,sim,'treaty',g.player.prov,`Sanctioning ${tn} broke your treaty of friendship with them. Other countries took note.`);}}
 for(const a of f.asked){if(a.root===pr){g.decisions.push({id:g.nextDecision++,kind:'sanction',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',by,target,sanction:x.id,
   text:`${bn} has put sanctions on ${tn} and demands that you stop trading with them too. Your trade with ${tn} is worth ${fmt(a.lose)} coin a year; your trade with ${bn} is worth ${fmt(a.keep)}.`,
   options:[{key:'follow',label:`Stop trading with ${tn}`,detail:`You lose ${fmt(a.lose)} coin a year and ${tn} will hold it against you.`},{key:'refuse',label:'Refuse',detail:a.keep?`${bn} cuts its trade with you: ${fmt(a.keep)} coin a year.`:`You have no trade with ${bn} to lose. They will be displeased.`}]});continue;}
  settle(s,x,a.root,a.follow);}
 // friends of the target think less of those who strangle it
 for(const o of neighboursOfRealm(w,target))if(o!==by&&opinion(g,o,target)>=25)for(const q of [by,...x.followers])if(q!==o)addOpinion(g,o,q,-6);
 const text=`${bn} put ${full?'sanctions':'an embargo'} on ${tn}.${x.followers.length?` ${x.followers.map((r:string)=>nm(s,r)).join(', ')} followed.`:''}${x.refusers.length?` ${x.refusers.map((r:string)=>nm(s,r)).join(', ')} refused.`:''}`;
 addEvent(sim,sim.day,'sanction',capitalOf(w,g,target),[],text);if(pr&&(by===pr||target===pr))notify(g,sim,'sanction',g.player.prov,text);return text;}
function settle(s:any,x:any,rt:string,follow:boolean){const g=s.sim.game;if(follow){x.followers.push(rt);addOpinion(g,rt,x.target,-15);}else{x.refusers.push(rt);addOpinion(g,rt,x.by,-8);}}
export function lift(s:any,id:number,why=''){const g=s.sim.game,T=ensureTrade(g),x=T.sanctions.find((q:any)=>q.id===id);if(!x)throw Error('No such sanctions');T.sanctions.splice(T.sanctions.indexOf(x),1);addOpinion(g,x.by,x.target,8);
 const text=`${nm(s,x.by)} lifted its sanctions on ${nm(s,x.target)}${why?' '+why:''}.`;addEvent(s.sim,s.sim.day,'sanction',capitalOf(s.world,g,x.target),[],text);const pr=me(s);if(pr&&(x.by===pr||x.target===pr||x.followers.includes(pr)||x.refusers.includes(pr)))notify(g,s.sim,'sanction',g.player.prov,text);return text;}
export function playerSanction(s:any,target:string,full:boolean){const pr=me(s);if(!pr)throw Error('No campaign');return impose(s,pr,target,full);}
export function resolveSanction(s:any,d:any,key:string){const g=s.sim.game,x=ensureTrade(g).sanctions.find((q:any)=>q.id===d.sanction),pr=me(s);if(!x||!pr)return 'The sanctions had already ended.';settle(s,x,pr,key==='follow');
 return key==='follow'?`You joined the sanctions on ${nm(s,x.target)}.`:`You refused to join the sanctions on ${nm(s,x.target)}.`;}
// The target asks for terms: a member of the coalition offers to leave it, anyone else offers coin.
export function resolveTerms(s:any,d:any,key:string){const g=s.sim.game,sim=s.sim,x=ensureTrade(g).sanctions.find((q:any)=>q.id===d.sanction),pr=me(s);if(!x||!pr)return 'The sanctions had already ended.';
 if(key!=='accept')return x.by===pr?`You kept the sanctions on ${nm(s,x.target)}.`:`You refused the terms of ${nm(s,x.by)}.`;
 const c=g.coalition;if(d.leave&&c){c.members=c.members.filter((m:string)=>m!==x.target);c.out??={};c.out[x.target]=sim.day+YEAR*8;}
 else{const from=x.target,to=x.by,paid=pay(s,from,to,d.coin);if(paid<d.coin)return `The ${fmt(d.coin)} coin was not there to pay; the sanctions stand.`;}
 return lift(s,x.id,d.leave?'and they left the coalition':`for ${fmt(d.coin)} coin`);}
function pay(s:any,from:string,to:string,amount:number){const w=s.world,g=s.sim.game,ps=realm(w,from),have=ps.reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);if(have<amount)return 0;let due=amount;for(const i of [capitalOf(w,g,from),...ps]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}g.treasury[capitalOf(w,g,to)]+=amount;return amount;}
// ---- monthly ----------------------------------------------------------------------------------------------------
export function tradeMonth(s:any){const w=s.world,sim=s.sim,g=sim.game,T=ensureTrade(g),pr=me(s),R=roots(w),alive=new Set(R),r=rng(w.settings.seed+'/trade/'+sim.day),yearly=sim.day%YEAR===0;
 // deals end when a partner is gone, out of reach, or the two have come to hate each other
 if(yearly||T.deals.some((d:any)=>!alive.has(d.a)||!alive.has(d.b)))T.deals=T.deals.filter((d:any)=>alive.has(d.a)&&alive.has(d.b)&&(!yearly||(opinion(g,d.a,d.b)>-50||T.sanctions.some((x:any)=>x.by===d.a&&x.target===d.b||x.by===d.b&&x.target===d.a))));
 T.sanctions=T.sanctions.filter((x:any)=>alive.has(x.by)&&alive.has(x.target));for(const x of T.sanctions)for(const f of ['followers','refusers'])x[f]=x[f].filter((q:string)=>alive.has(q));
 for(const d of T.deals){if(blocked(g,d.a,d.b))continue;const v=dealValue(s,d.a,d.b);
  void v;void creditShipment;}/* a pact pays no coin by itself: its worth is the extra trade between the two countries' towns (citytrade.ts) */
 // lost trade is felt by the people on both sides, in proportion to how much of their living it was
 const hurt=new Set<string>();for(const x of T.sanctions){hurt.add(x.by);hurt.add(x.target);for(const q of [...x.followers,...x.refusers])hurt.add(q);}
 for(const rt of hurt){const p=pain(s,rt);if(p>0)for(const i of realm(w,rt))shift(g,i,-(Math.min(2.5,p*7)));}
 for(const x of T.sanctions.slice()){const age=sim.day-x.since;if(age<MONTH*6||!T.sanctions.includes(x))continue;const p=pain(s,x.target);
  // realms look at the money again each year, and change sides if it no longer adds up
  if(yearly&&x.full){for(const q of [...x.followers]){if(q===pr)continue;const v=weigh(s,x.by,x.target,q);if(v.keep<v.need*.75){x.followers.splice(x.followers.indexOf(q),1);x.refusers.push(q);if(x.by===pr||x.target===pr)notify(g,sim,'sanction',g.player.prov,`${nm(s,q)} has gone back to trading with ${nm(s,x.target)}: following the sanctions no longer paid.`);}}
   for(const q of [...x.refusers]){if(q===pr)continue;if(weigh(s,x.by,x.target,q).follow){x.refusers.splice(x.refusers.indexOf(q),1);x.followers.push(q);if(x.by===pr||x.target===pr)notify(g,sim,'sanction',g.player.prov,`${nm(s,q)} has now joined the sanctions on ${nm(s,x.target)}.`);}}}
  const open=g.decisions.some((d:any)=>d.status==='open'&&d.kind==='terms'&&d.sanction===x.id);
  if(p>=.08&&!open&&sim.day-(x.askedAt??-1e9)>=YEAR*2&&r()<p*.5){x.askedAt=sim.day;const coin=Math.round(yearlyIncome(s,x.target)*.3),leave=x.by===pr&&(g.coalition?.members||[]).includes(x.target),tn=nm(s,x.target),bn=nm(s,x.by);
   if(x.by===pr)g.decisions.push({id:g.nextDecision++,kind:'terms',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',sanction:x.id,by:x.by,target:x.target,leave,coin,text:`Your sanctions have cost ${tn} about ${Math.round(p*100)}% of its income. Its envoys ask for terms: ${leave?'they will leave the coalition against you for eight years':`they will pay you ${fmt(coin)} coin`} if you lift them.`,
     options:[{key:'accept',label:'Accept and lift the sanctions',detail:leave?'They leave the coalition and trade resumes.':`+${fmt(coin)} coin, and trade resumes.`},{key:'hold',label:'Keep up the pressure',detail:'The sanctions go on, for them and for you.'}]});
   else if(x.target===pr)g.decisions.push({id:g.nextDecision++,kind:'terms',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',sanction:x.id,by:x.by,target:x.target,leave:false,coin,text:`${bn} offers to lift its sanctions on you for ${fmt(coin)} coin. They are costing you about ${Math.round(p*100)}% of your income.`,
     options:[{key:'accept',label:`Pay ${fmt(coin)} coin`,detail:'The sanctions end and trade resumes.'},{key:'hold',label:'Refuse to pay',detail:'The sanctions go on.'}]});
   else if(pay(s,x.target,x.by,coin))lift(s,x.id,`for ${fmt(coin)} coin`);continue;}
  // an AI realm gives up sanctions that hurt it more than they are worth, or that have run their course
  if(x.by!==pr&&yearly&&T.sanctions.includes(x)&&(pain(s,x.by)>.08||age>YEAR*6)){note('liftSanction',{a:x.by,b:x.target,pain:Math.round(pain(s,x.by)*100),years:Math.round(age/YEAR)});}if(x.by!==pr&&yearly&&T.sanctions.includes(x)&&(pain(s,x.by)>.08||age>YEAR*6))lift(s,x.id,pain(s,x.by)>.08?'because they hurt its own people more':'after years without result');}
 if(!yearly)return;
 // merchants open new deals wherever two courts get on; the player is asked, never signed up
 let asked=g.decisions.some((d:any)=>d.status==='open'&&d.kind==='trade');
 for(const a of R){if(a===pr||dealsOf(g,a).length>=MAX_PARTNERS)continue;const near=neighboursOfRealm(w,a).filter(b=>!dealRefusal(s,a,b)).sort((x,y)=>dealValue(s,a,y)-dealValue(s,a,x));for(const b of near.slice(0,2)){if(r()>.45||dealRefusal(s,a,b))continue;
   if(b!==pr){note('pact',{a,b,value:dealValue(s,a,b),opinion:opinion(g,a,b)});openDeal(s,a,b);
    if(opinion(g,a,b)>=15&&opinion(g,b,a)>=15){const access={carriers:true,freeTrade:opinion(g,a,b)>=30&&opinion(g,b,a)>=30};grant(s,a,b,access);grant(s,b,a,access);}
    continue;}if(Math.round(pactNet(s,b,a))<1||pactNet(s,b,a)*12<yearlyIncome(s,pr)*.015)continue;/* nobody sends envoys over nothing */if(asked||sim.day-(g.tradeAskAt?.[a]??-1e9)<YEAR*4)continue;asked=true;(g.tradeAskAt??={})[a]=sim.day;const v=pactNet(s,b,a);
   g.decisions.push({id:g.nextDecision++,kind:'trade',prov:g.player.prov,day:sim.day,deadline:sim.day+MONTH*2,status:'open',other:a,text:`Merchants from ${nm(s,a)} ask for a trade pact. Their towns and yours would trade half as much again: about ${fmt(v)} coin a month more for your towns.`,options:[{key:'accept',label:'Open trade',detail:`About ${fmt(v)} coin a month for you: ${Math.round(100*v*12/yearlyIncome(s,pr))}% of your income, ${Math.round(100*v*12/yearlyIncome(s,a))}% of theirs.`},{key:'decline',label:'Decline',detail:'Nothing changes.'}]});}}
 // a strong realm may squeeze a rival it dislikes, but only when the figures say the rival will be hurt far more
 for(const a of R){if(a===pr||realm(w,a).length<2||T.sanctions.some((x:any)=>x.by===a)||r()>.5)continue;const foes=[...new Set([...neighboursOfRealm(w,a),...dealsOf(g,a).map((d:any)=>other(d,a))])].filter(b=>opinion(g,a,b)<=-20&&!atWar(g,a,b)&&!(b===pr&&sim.day<YEAR*8));
  /* anger is reason enough: a court that hates another puts it under sanctions so that everyone has to choose, them or us;
     a cooler court still does it when the figures say the other side will be hurt far more */
  for(const b of foes.sort((x,y)=>opinion(g,a,x)-opinion(g,a,y))){if(sanctionRefusal(s,a,b,true))continue;const f=forecast(s,a,b,true),op=opinion(g,a,b),angry=op<=-45&&f.byShare<=.25,sums=f.targetShare>=.1&&f.byShare<=.04&&f.targetShare>=f.byShare*3;if(angry||sums){note('sanction',{a,b,why:angry?'anger':'it hurts them far more',hurtsThem:Math.round(f.targetShare*100),hurtsUs:Math.round(f.byShare*100),opinion:op});impose(s,a,b,true);break;}}}}
export function resolveTrade(s:any,d:any,key:string){const pr=me(s);if(!pr||key!=='accept')return `You declined the merchants of ${nm(s,d.other)}.`;const no=dealRefusal(s,d.other,pr);if(no)return `The deal fell through: ${no}`;openDeal(s,d.other,pr);return `Trade opened with ${nm(s,d.other)}.`;}
export function tradeView(s:any){const g=s.sim.game,pr=me(s);if(!pr)return null;const inc=yearlyIncome(s,pr);return {income:tradeIncome(s,pr),yearly:inc,pain:pain(s,pr),partners:partnersOf(g,pr).map((o:string)=>{const v=dealValue(s,pr,o);return {root:o,name:nm(s,o),coin:v,pact:hasDeal(g,pr,o),blocked:blocked(g,pr,o),mine:12*v/inc,theirs:12*v/yearlyIncome(s,o)};}).sort((a:any,b:any)=>b.coin-a.coin),
 sanctions:ensureTrade(g).sanctions.filter((x:any)=>x.by===pr||x.target===pr||x.followers.includes(pr)||x.refusers.includes(pr)).map((x:any)=>({...x,byName:nm(s,x.by),targetName:nm(s,x.target),mine:x.by===pr,pain:pain(s,x.target),followNames:x.followers.map((q:string)=>nm(s,q)),refuseNames:x.refusers.map((q:string)=>nm(s,q))}))};}
export function validateTrade(w:any,sim:any){const T=sim.game.trade,e:string[]=[];if(!T)return e;const seen=new Set<string>();for(const d of T.deals){const k=[d.a,d.b].sort().join();if(d.a===d.b||seen.has(k))e.push('bad trade deal '+k);seen.add(k);}for(const x of T.sanctions)if(x.by===x.target||x.followers.some((q:string)=>x.refusers.includes(q)))e.push('bad sanctions '+x.id);return e;}
