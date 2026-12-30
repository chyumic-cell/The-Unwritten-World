// Ambitions: the player always has three things to aim for, with visible progress and rewards.
// Pure bookkeeping over existing state: it changes nothing except the one-off reward (coin or stability) on completion.
import {pic} from './icons.js';import {shift} from './calm.js';import {realm,playerRoot,notify,capitalOf,hoardLeak} from './game.js';import {peopleOf,nameOfPeople} from './agendas.js';import {rootOf} from './faith.js';import {landOf} from './sea.js';import {guardsOf} from './rivals.js';import {learningOf} from './budgets.js';
import {neighboursOfRealm} from './war.js';
import {opinion,faithName} from './events.js';
const YEAR=360;
                                                                                                        
const ctxOf=(s    )         =>{const w=s.world,g=s.sim.game;if(!g.player||g.player.over)return null;const rt=playerRoot(w,g) ,prov=realm(w,rt);
 const pop=prov.reduce((t       ,i       )=>t+w.provinces[i].population,0),coin=prov.reduce((t       ,i       )=>t+g.treasury[i],0),stab=pop?prov.reduce((t       ,i       )=>t+g.stab[i]*w.provinces[i].population,0)/pop:0;
 const soldiers=(g.war?.armies||[]).filter((a    )=>prov.includes(a.home)).reduce((t       ,a    )=>t+a.str,0);return {s,w,g,rt,prov,pop,coin,stab,soldiers};};
const wonWars=(c    )=>(c.g.war?.wars||[]).filter((x    )=>!x.open&&((x.a===c.rt&&x.score>=20)||(x.b===c.rt&&x.score<=-20))).length;
const bestFriend=(c    )=>Math.max(-100,...[...neighboursOfRealm(c.w,c.rt)].map((r       )=>opinion(c.g,c.rt,r)));
const doneDecisions=(c    )=>c.g.decisions.filter((d    )=>d.status!=='open').length;
                                                                                                                                                                    
const earning=(c    )=>c.prov.reduce((t       ,i       )=>t+Math.max(0,c.g.last?.[i]?.income||0),0);
export const GOALS      =[
 {key:'grow',title:'A growing people',text:t=>`Reach ${Math.round(t).toLocaleString()} residents in your country.`,target:c=>Math.ceil(c.pop*1.25/10)*10,cur:c=>c.pop,reward:{coin:120}},
 {key:'land',title:'A larger country',text:t=>`Rule ${t} towns, by union, treaty or conquest.`,target:c=>c.prov.length+1,cur:c=>c.prov.length,reward:{coin:200,stab:5}},
 {key:'rich',title:'A full treasury',text:t=>`Hold ${Math.round(t).toLocaleString()} coin across your country.`,target:c=>{/* never a sum that would start to leak away */const want=c.coin*1.5+150,{keep}=hoardLeak(c.s,c.rt),t=Math.floor((c.coin>500?Math.min(want,keep):want)/10)*10;return t>=c.coin*1.15?t:null;},cur:c=>Math.round(c.coin),reward:{stab:8}},
 {key:'earn',title:'A richer country',text:t=>`Take in ${Math.round(t).toLocaleString('en-US')} coin a month.`,target:c=>{const v=earning(c);return v>=20?Math.ceil(v*1.15/5)*5:null;},cur:c=>Math.round(earning(c)),reward:{coin:120,stab:3}},
 {key:'order',title:'A contented country',text:t=>`Keep stability above 70% for ${t} months in a row.`,target:()=>6,cur:(c,g)=>{g.count=c.stab>=70?(g.count||0)+1:0;return g.count;},reward:{coin:150,stab:4}},
 {key:'host',title:'A standing army',text:t=>`Have ${t} soldiers under arms (raise them under Military).`,target:c=>Math.max(60,Math.ceil(c.pop*.04/10)*10),cur:c=>c.soldiers,reward:{coin:80}},
 {key:'victor',title:'Victory in war',text:()=>`Win a war: finish it with a clear lead.`,target:()=>1,cur:(c,g)=>wonWars(c)-(g.base||0),reward:{coin:250,stab:8}},
 {key:'friend',title:'A friend across the border',text:t=>`Raise a neighbour's opinion of you to ${t} (gifts, marriages, honest dealing).`,target:()=>30,cur:c=>Math.max(0,bestFriend(c)),reward:{coin:100}},
 {key:'faith',title:'A faith takes root',text:()=>`Let an organised faith take hold in your country.`,target:c=>c.prov.some((i       )=>faithName(c.g,i))?null:1,cur:c=>c.prov.some((i       )=>faithName(c.g,i))?1:0,reward:{stab:6}},
 {key:'reign',title:'A long reign',text:t=>`Hold power for ${t} more years.`,target:()=>5,cur:(c,g)=>Math.floor((c.s.sim.day-g.day)/YEAR),reward:{coin:150}},
 {key:'decide',title:'A firm hand',text:t=>`Settle ${t} petitions, disputes and crises that reach you.`,target:()=>8,cur:(c,g)=>doneDecisions(c)-(g.base||0),reward:{coin:100}},
];
/* a reward worth having in a town and in an empire: about what the country takes in over one or two months */
const coinFor=(c    ,d    )=>d.reward.coin?Math.round(Math.max(d.reward.coin,d.reward.coin/100*c.prov.reduce((t       ,i       )=>t+Math.max(0,c.g.last?.[i]?.income||0),0))/10)*10:0;
const ensure=(g    )=>{g.goals=g.goals||{active:[],done:[],next:1,recent:[]};return g.goals;};
function pick(c    ,gs    ){const taken=new Set([...gs.active.map((x    )=>x.key),...gs.recent]);let pool=GOALS.filter(d=>!taken.has(d.key)&&d.target(c)!==null);
 if(!pool.length)pool=GOALS.filter(d=>!gs.active.some((a    )=>a.key===d.key)&&d.target(c)!==null);if(!pool.length)return null;
 const d=pool[(c.s.sim.day+gs.next*7)%pool.length];const t=d.target(c) ;
 const goal    ={id:gs.next++,key:d.key,target:t,day:c.s.sim.day,count:0,base:d.key==='victor'?wonWars(c):d.key==='decide'?doneDecisions(c):0};gs.active.push(goal);return goal;}
export function goalsMonth(s    ){const c=ctxOf(s);if(!c)return;const g=c.g,gs=ensure(g);bigMonth(c,gs);
 for(let k=0;k<4&&gs.active.length<3;k++)pick(c,gs);
 // an ambition left unmet for four years is set aside so the list never goes stale
 for(const goal of [...gs.active])if(c.s.sim.day-goal.day>=YEAR*4){gs.active=gs.active.filter((x    )=>x!==goal);gs.recent=[goal.key,...gs.recent].slice(0,4);}
 for(let k=0;k<4&&gs.active.length<3;k++)pick(c,gs);
 for(const goal of [...gs.active]){const d=GOALS.find(x=>x.key===goal.key) ;const cur=d.cur(c,goal);goal.cur=cur;
  if(cur>=goal.target){gs.active=gs.active.filter((x    )=>x!==goal);gs.recent=[goal.key,...gs.recent].slice(0,4);const cap=c.s.sim.game.capital?.[c.rt]??g.player.prov;const bits         =[];
   const prize=coinFor(c,d);if(prize){g.treasury[g.player.prov]+=prize;bits.push(`+${prize.toLocaleString('en-US')} coin`);}
   if(d.reward.stab){for(const i of c.prov)shift(g,i,(d.reward.stab));bits.push(`+${d.reward.stab} stability`);}
   gs.done.push({key:goal.key,title:d.title,day:s.sim.day,reward:bits.join(', ')});notify(g,s.sim,'goal',g.player.prov,`Ambition achieved: ${d.title}. ${bits.join(', ')}.`);void cap;}}
 for(let k=0;k<4&&gs.active.length<3;k++)pick(c,gs);}
// ---- the long aims: a few for the whole campaign, each reached once. They never end the game; only the whole world does.
const lands=(c    )=>new Set((c.g.trade?.deals||[]).filter((d    )=>d.a===c.rt||d.b===c.rt).map((d    )=>landOf(c.w)[capitalOf(c.w,c.g,d.a===c.rt?d.b:d.a)])).size;
const kin=(c    ,d       )=>{const V=peopleOf(c.s)[d],k=V[capitalOf(c.w,c.g,c.rt)];let all=0,mine=0;if(k>=0)V.forEach((x,i)=>{if(x===k){all++;if(c.prov.includes(i))mine++;}});return {k,all,mine};};
                                                                                                                                   
const most=(n       )=>Math.max(1,Math.ceil(n*.8));
/* a people of five towns is soon gathered; it takes a country of some size to speak for one */
const grown=(c    ,cur       ,t       )=>c.prov.length<10?Math.min(cur,t-1):cur;
const homeLand=(c    )         =>{const L=landOf(c.w),at=L[c.g.player.prov];return c.w.provinces.map((_    ,i       )=>i).filter((i       )=>L[i]===at);};
export const BIG      =[
 {key:'tongue',icon:pic('tongue'),title:'One language, one country',text:(c,t)=>`Rule ${t} towns where most are ${nameOfPeople(c.s,'tongue',kin(c,1).k)}: four in five of all there are, in a country of at least ten towns.`,target:c=>most(kin(c,1).all),cur:c=>grown(c,kin(c,1).mine,most(kin(c,1).all)),tip:'Colour the map by Language to see where they live.'},
 {key:'descent',icon:pic('descent'),title:'One people, one country',text:(c,t)=>`Rule ${t} towns where most are ${nameOfPeople(c.s,'descent',kin(c,2).k)}: four in five of all there are, in a country of at least ten towns.`,target:c=>most(kin(c,2).all),cur:c=>grown(c,kin(c,2).mine,most(kin(c,2).all)),tip:'Colour the map by Ancestry to see where they live.'},
 {key:'faith',icon:pic('faith'),title:'Leader of the faithful',text:(c)=>{const k=kin(c,3).k;return k<0?'Let a faith take hold in your capital, then bring most of its followers under your protection.':`Have six in ten of all ${nameOfPeople(c.s,'faith',k)} living in your country, and at least ten towns.`;},target:()=>60,cur:c=>{const k=kin(c,3).k;if(k<0)return 0;let all=0,mine=0;c.w.provinces.forEach((p    ,i       )=>{let v=0;for(const [d,x] of Object.entries(c.g.rel?.f?.[i]||{})                     )if(rootOf(c.g,+d)===k)v+=x;all+=v*p.population;if(c.prov.includes(i))mine+=v*p.population;});return all?grown(c,Math.floor(mine/all*100),60):0;},tip:'Send missionaries, or take the towns where they live.'},
 {key:'lands',icon:pic('ship'),title:'Trade across the seas',text:(c,t)=>`Have trade pacts with countries on ${t} different lands at the same time.`,target:c=>Math.min(3,new Set(landOf(c.w)).size),cur:c=>lands(c),tip:'Diplomacy, Talk, Trade pact.'},
 {key:'sworn',icon:pic('diplomacy'),title:'Three sworn friends',text:(c,t)=>`Have defence pacts with ${t} countries at the same time.`,target:()=>3,cur:c=>guardsOf(c.g,c.rt,c.s.sim.day).length,tip:'Countries that share your enemies are easiest to win over. See what each one wants under Diplomacy.'},
 {key:'learned',icon:pic('books'),title:'A learned country',text:(c,t)=>`Bring the learning of your people to ${t} on average, with at least five towns.`,target:()=>70,cur:c=>c.prov.length<5?0:Math.floor(c.prov.reduce((t       ,i       )=>t+learningOf(c.s,i),0)/c.prov.length),tip:'Schools and scholars, under Treasury.'},
 {key:'island',icon:pic('island'),title:'One land, one country',text:(c,t)=>`Rule every town on the land you started on: ${t} towns. If it is small, the country needs at least ten towns in all.`,target:c=>homeLand(c).length,cur:c=>grown(c,homeLand(c).filter((i       )=>c.prov.includes(i)).length,homeLand(c).length),tip:'Take your neighbours one at a time, and make friends of the rest until their turn.'},
 {key:'fifty',icon:'⏳',title:'Fifty years',text:(c,t)=>`Keep your country alive for ${t} years.`,target:()=>50,cur:c=>Math.floor((c.s.sim.day-(c.g.player.since||0))/YEAR),tip:'Heirs, friends and a full store matter more than land.'},
 {key:'line',icon:pic('family'),title:'A house that lasts',text:(c,t)=>`Have the ${t}th ruler in a row lead your country.`,target:()=>5,cur:c=>c.g.player.generation||1,tip:'Marry early, name an heir, and keep the ministers loyal when a ruler dies.'},
 {key:'quarter',icon:pic('world'),title:'A quarter of the world',text:(c,t)=>`Rule ${t} towns. From here, the rest of the world will take you seriously.`,target:c=>Math.ceil(c.w.provinces.length/4),cur:c=>c.prov.length,tip:'Every country that wants to be safe will look for friends against you.'}];
/* paid once: about a year's taxes, a calmer country and a better name abroad */
const bigCoin=(c    )=>Math.round(Math.max(1000,c.prov.reduce((t       ,i       )=>t+Math.max(0,c.g.last?.[i]?.income||0),0)*12)/50)*50;
function bigMonth(c    ,gs    ){const got=(gs.big??={});for(const b of BIG){if(got[b.key]!==undefined)continue;const t=b.target(c);/* an aim that is met on the first day is not an aim: it has to be earned */if(b.cur(c)<t){(gs.open??={})[b.key]=1;continue;}if(!gs.open?.[b.key]||c.prov.length<3)continue;got[b.key]=c.s.sim.day;const coin=bigCoin(c);c.g.treasury[capitalOf(c.w,c.g,c.rt)]+=coin;for(const i of c.prov)shift(c.g,i,(10));if(c.g.player.infamy)c.g.player.infamy=Math.max(0,c.g.player.infamy-15);
  notify(c.g,c.s.sim,'goal',c.g.player.prov,`Great aim reached: ${b.title}. +${coin.toLocaleString('en-US')} coin, +10 stability everywhere, and your name stands higher abroad.`);c.g.notices[c.g.notices.length-1].urgent=true;return;}}
export function bigView(s    ){const c=ctxOf(s);if(!c)return [];const gs=ensure(c.g),coin=bigCoin(c);return BIG.map(b=>{const t=b.target(c),cur=b.cur(c),day=gs.big?.[b.key];return {key:b.key,icon:b.icon,title:b.title,text:b.text(c,t),tip:b.tip,cur:Math.min(cur,t),target:t,done:day!==undefined?Math.floor(day/YEAR)+1:0,reward:`${coin.toLocaleString('en-US')} coin, +10 stability, a better name abroad`};});}
export function goalView(s    ){const c=ctxOf(s);if(!c)return null;const gs=ensure(c.g);return {active:gs.active.map((goal    )=>{const d=GOALS.find(x=>x.key===goal.key) ;const cur=goal.key==='order'?goal.count||0:d.cur(c,{...goal});return {id:goal.id,title:d.title,text:d.text(goal.target),cur:Math.min(cur,goal.target),target:goal.target,reward:[d.reward.coin?`${coinFor(c,d).toLocaleString('en-US')} coin`:'',d.reward.stab?`+${d.reward.stab} stability`:''].filter(Boolean).join(' and ')};}),done:gs.done.slice(-6).reverse()};}
