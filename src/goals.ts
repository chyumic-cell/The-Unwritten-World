// Ambitions: the player always has three things to aim for, with visible progress and rewards.
// Pure bookkeeping over existing state: it changes nothing except the one-off reward (coin or stability) on completion.
import {realm,playerRoot,notify} from './game.ts';
import {neighboursOfRealm} from './war.ts';
import {opinion,faithName} from './events.ts';
const YEAR=360;
type Ctx={s:any;w:any;g:any;rt:string;prov:number[];pop:number;coin:number;stab:number;soldiers:number};
const ctxOf=(s:any):Ctx|null=>{const w=s.world,g=s.sim.game;if(!g.player||g.player.over)return null;const rt=playerRoot(w,g)!,prov=realm(w,rt);
 const pop=prov.reduce((t:number,i:number)=>t+w.provinces[i].population,0),coin=prov.reduce((t:number,i:number)=>t+g.treasury[i],0),stab=pop?prov.reduce((t:number,i:number)=>t+g.stab[i]*w.provinces[i].population,0)/pop:0;
 const soldiers=(g.war?.armies||[]).filter((a:any)=>prov.includes(a.home)).reduce((t:number,a:any)=>t+a.str,0);return {s,w,g,rt,prov,pop,coin,stab,soldiers};};
const wonWars=(c:Ctx)=>(c.g.war?.wars||[]).filter((x:any)=>!x.open&&((x.a===c.rt&&x.score>=20)||(x.b===c.rt&&x.score<=-20))).length;
const bestFriend=(c:Ctx)=>Math.max(-100,...[...neighboursOfRealm(c.w,c.rt)].map((r:string)=>opinion(c.g,c.rt,r)));
const doneDecisions=(c:Ctx)=>c.g.decisions.filter((d:any)=>d.status!=='open').length;
type Def={key:string;title:string;text:(t:number)=>string;target:(c:Ctx)=>number|null;cur:(c:Ctx,goal:any)=>number;reward:{coin?:number;stab?:number};unit?:string};
export const GOALS:Def[]=[
 {key:'grow',title:'A growing people',text:t=>`Reach ${Math.round(t).toLocaleString()} residents in your country.`,target:c=>Math.ceil(c.pop*1.25/10)*10,cur:c=>c.pop,reward:{coin:120}},
 {key:'land',title:'A larger country',text:t=>`Rule ${t} provinces, by union, treaty or conquest.`,target:c=>c.prov.length+1,cur:c=>c.prov.length,reward:{coin:200,stab:5}},
 {key:'rich',title:'A full treasury',text:t=>`Hold ${Math.round(t).toLocaleString()} coin across your country.`,target:c=>Math.ceil((c.coin*1.5+150)/10)*10,cur:c=>Math.round(c.coin),reward:{stab:8}},
 {key:'order',title:'A contented country',text:t=>`Keep stability above 70% for ${t} months in a row.`,target:()=>6,cur:(c,g)=>{g.count=c.stab>=70?(g.count||0)+1:0;return g.count;},reward:{coin:150,stab:4}},
 {key:'host',title:'A standing army',text:t=>`Have ${t} soldiers under arms (raise them under Military).`,target:c=>Math.max(60,Math.ceil(c.pop*.04/10)*10),cur:c=>c.soldiers,reward:{coin:80}},
 {key:'victor',title:'Victory in war',text:()=>`Win a war: finish it with a clear lead.`,target:()=>1,cur:(c,g)=>wonWars(c)-(g.base||0),reward:{coin:250,stab:8}},
 {key:'friend',title:'A friend across the border',text:t=>`Raise a neighbour's opinion of you to ${t} (gifts, marriages, honest dealing).`,target:()=>30,cur:c=>Math.max(0,bestFriend(c)),reward:{coin:100}},
 {key:'faith',title:'A faith takes root',text:()=>`Let an organised faith take hold in your country.`,target:c=>c.prov.some((i:number)=>faithName(c.g,i))?null:1,cur:c=>c.prov.some((i:number)=>faithName(c.g,i))?1:0,reward:{stab:6}},
 {key:'reign',title:'A long reign',text:t=>`Hold power for ${t} more years.`,target:()=>5,cur:(c,g)=>Math.floor((c.s.sim.day-g.day)/YEAR),reward:{coin:150}},
 {key:'decide',title:'A firm hand',text:t=>`Settle ${t} petitions, disputes and crises that reach you.`,target:()=>8,cur:(c,g)=>doneDecisions(c)-(g.base||0),reward:{coin:100}},
];
/* a reward worth having in a town and in an empire: about what the country takes in over one or two months */
const coinFor=(c:Ctx,d:Def)=>d.reward.coin?Math.round(Math.max(d.reward.coin,d.reward.coin/100*c.prov.reduce((t:number,i:number)=>t+Math.max(0,c.g.last?.[i]?.income||0),0))/10)*10:0;
const ensure=(g:any)=>{g.goals=g.goals||{active:[],done:[],next:1,recent:[]};return g.goals;};
function pick(c:Ctx,gs:any){const taken=new Set([...gs.active.map((x:any)=>x.key),...gs.recent]);let pool=GOALS.filter(d=>!taken.has(d.key)&&d.target(c)!==null);
 if(!pool.length)pool=GOALS.filter(d=>!gs.active.some((a:any)=>a.key===d.key)&&d.target(c)!==null);if(!pool.length)return null;
 const d=pool[(c.s.sim.day+gs.next*7)%pool.length];const t=d.target(c)!;
 const goal:any={id:gs.next++,key:d.key,target:t,day:c.s.sim.day,count:0,base:d.key==='victor'?wonWars(c):d.key==='decide'?doneDecisions(c):0};gs.active.push(goal);return goal;}
export function goalsMonth(s:any){const c=ctxOf(s);if(!c)return;const g=c.g,gs=ensure(g);
 for(let k=0;k<4&&gs.active.length<3;k++)pick(c,gs);
 // an ambition left unmet for four years is set aside so the list never goes stale
 for(const goal of [...gs.active])if(c.s.sim.day-goal.day>=YEAR*4){gs.active=gs.active.filter((x:any)=>x!==goal);gs.recent=[goal.key,...gs.recent].slice(0,4);}
 for(let k=0;k<4&&gs.active.length<3;k++)pick(c,gs);
 for(const goal of [...gs.active]){const d=GOALS.find(x=>x.key===goal.key)!;const cur=d.cur(c,goal);goal.cur=cur;
  if(cur>=goal.target){gs.active=gs.active.filter((x:any)=>x!==goal);gs.recent=[goal.key,...gs.recent].slice(0,4);const cap=c.s.sim.game.capital?.[c.rt]??g.player.prov;const bits:string[]=[];
   const prize=coinFor(c,d);if(prize){g.treasury[g.player.prov]+=prize;bits.push(`+${prize.toLocaleString('en-US')} coin`);}
   if(d.reward.stab){for(const i of c.prov)g.stab[i]=Math.min(100,g.stab[i]+d.reward.stab);bits.push(`+${d.reward.stab} stability`);}
   gs.done.push({key:goal.key,title:d.title,day:s.sim.day,reward:bits.join(', ')});notify(g,s.sim,'goal',g.player.prov,`Ambition achieved: ${d.title}. ${bits.join(', ')}.`);void cap;}}
 for(let k=0;k<4&&gs.active.length<3;k++)pick(c,gs);}
export function goalView(s:any){const c=ctxOf(s);if(!c)return null;const gs=ensure(c.g);return {active:gs.active.map((goal:any)=>{const d=GOALS.find(x=>x.key===goal.key)!;const cur=goal.key==='order'?goal.count||0:d.cur(c,{...goal});return {id:goal.id,title:d.title,text:d.text(goal.target),cur:Math.min(cur,goal.target),target:goal.target,reward:[d.reward.coin?`${coinFor(c,d).toLocaleString('en-US')} coin`:'',d.reward.stab?`+${d.reward.stab} stability`:''].filter(Boolean).join(' and ')};}),done:gs.done.slice(-6).reverse()};}
