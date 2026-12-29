// Colonies: provinces held across the sea among a different people. They enrich the realm that holds them, and they
// drift toward independence. How fast is a choice:
//  extract    most goods sent home, resentment grows fast. Rich for a generation, then it turns on you.
//  develop    half the goods; works and order improve. Slow drift. Held long enough, shared history makes them part of
//             the realm and they stop being a colony at all.
//  self-rule  a small tribute, and the drift reverses.
// Every realm follows the same rules. One colony = everything one realm holds in one foreign land.
import {setCalm,shift} from './calm.ts';import {resetStanding} from './citizens.ts';import {rng,clamp} from './core.ts';
import {addEvent} from './sim.ts';
import {command} from './politics.ts';
import {realm,sovereign,capitalOf,playerRoot,notify,realmName} from './game.ts';
import {lateAge,declareWar,raiseArmy,maxRaise,ensureWar} from './war.ts';
import {addOpinion} from './events.ts';
import {bondOf} from './bonds.ts';
import {landOf} from './sea.ts';
import {openDeal,dealRefusal} from './trade.ts';import {wishOf,wishText} from './wishes.ts';
const MONTH=30,YEAR=360,fmt=(n:number)=>Math.round(n).toLocaleString('en-US');
export const POLICY:Record<string,{label:string;goods:number;drift:number;text:string}>={
 extract:{label:'Extract',goods:.05,drift:.42,text:'Most goods go home. Resentment grows fast.'},
 develop:{label:'Develop',goods:.022,drift:.1,text:'Half the goods. Works and order improve, and in time they may become one people with you.'},
 selfrule:{label:'Self-rule',goods:.008,drift:-.35,text:'A small tribute. The wish for independence fades.'}};
export type Colony={policy:string;pull:number;since:number;asked?:number;goods:number;citizens?:boolean;want?:string};
export const ensureColonies=(g:any)=>(g.colonies??={}) as Record<string,Colony>;
const RICH:Record<string,number>={Iron:.5,Minerals:.3,Timber:.2,'Ancient composite':1.2};
export const isColonial=(s:any,i:number,cap:number)=>{const w=s.world,L=landOf(w);if(L[i]===L[cap])return false;const b=bondOf(w,s.sim.game,i,s.sim.day);return b.kin<.45&&b.bond<.66;};
export function coloniesOf(s:any,rt:string){const w=s.world,g=s.sim.game,cap=capitalOf(w,g,rt),L=landOf(w),out=new Map<number,number[]>(),all=realm(w,rt);for(const i of all)if(L[i]!==L[cap]&&isColonial(s,i,cap)){const l=out.get(L[i]);if(l)l.push(i);else out.set(L[i],[i]);}return out;}
const goodsOf=(s:any,i:number,policy:string)=>s.world.provinces[i].population*POLICY[policy].goods*(1+s.world.provinces[i].resources.reduce((t:number,r:string)=>t+(RICH[r]||0),0))*clamp(s.sim.game.stab[i]/60,.2,1.2);
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
// How far the wish for independence moves in a month, and the reasons, largest first. The month itself and the page both ask here.
export function driftOf(s:any,rt:string,provs:number[],c:{policy:string;since:number;citizens?:boolean}){const w=s.world,g=s.sim.game,mine=realm(w,rt),P=POLICY[c.policy],pop=(l:number[])=>l.reduce((t,i)=>t+w.provinces[i].population,0);
 const kin=provs.reduce((t,i)=>t+bondOf(w,g,i,s.sim.day).bond,0)/provs.length,share=pop(provs)/Math.max(1,pop(mine)),years=(s.sim.day-c.since)/YEAR;
 const troops=ensureWar(g).armies.filter((a:any)=>a.owner===rt&&provs.includes(a.at)).reduce((t:number,a:any)=>t+a.str,0),watch=clamp(troops/Math.max(1,pop(provs)*.05),0,1);
 // what they want shapes how fast the wish grows: content people drift slowly, citizens slower still
 const wi=wishOf(s,rt,provs,{colony:true,policy:c.policy,since:c.since}),mood=(wi.want==='free'?1.3:wi.want==='stay'?.5:.8)*(c.citizens?.4:1);
 const by=P.drift>0?P.drift*(1.3-kin)*(.7+share)*(1+Math.min(1,years/60))*(1-.6*watch)*mood:P.drift-(wi.want==='stay'?.1:0);
 const F:[string,number][]=P.drift>0?[[kin<.3?'they are strangers to you':'they feel closer to you',1.3-kin],[share>.3?'they are many beside your homeland':'they are few beside your homeland',.7+share],['ruled from afar for '+Math.floor(years)+' years',1+Math.min(1,years/60)],['your soldiers keep watch there',1-.6*watch],['they are citizens',c.citizens?.4:1]]:[];
 return {by,want:wi.want,wi,why:F.filter(([,x])=>Math.abs(Math.log(x))>.04).sort((a,b)=>Math.abs(Math.log(b[1]))-Math.abs(Math.log(a[1]))).slice(0,3).map(([t])=>t)};}
export function coloniesMonth(s:any){const sim=s.sim,g=sim.game,C=ensureColonies(g),r=rng(s.world.settings.seed+'/colonies/'+sim.day),pr=g.player&&!g.player.over?playerRoot(s.world,g):null,seen=new Set<string>();
 const roots=[...new Set(s.world.provinces.map((_:any,i:number)=>sovereign(s.world,i)))] as string[];
 for(const rt of roots){const w=s.world,mine=realm(w,rt);if(mine.length<2)continue;const cap=capitalOf(w,g,rt),ld=sim.people[(sim.leaders[w.provinces[cap].id]?.id??0)-1];
  for(const [land,provs] of coloniesOf(s,rt)){const key=rt+'@'+land;seen.add(key);let c=C[key];
   if(!c){c=C[key]={policy:rt!==pr&&ld?.tr?.includes(0)?'extract':'develop',pull:10,since:sim.day,goods:0};addEvent(sim,sim.day,'colony',provs[0],[],`${nm(s,rt)} founded a colony over the sea at ${w.provinces[provs[0]].name}, among a people who are strangers to it.`);if(rt===pr)notify(g,sim,'colony',provs[0],`${w.provinces[provs[0]].name} is now a colony: a different people, across the sea. It sends goods home each month. Choose how to rule it in Country, Government.`);}
   const P=POLICY[c.policy];let goods=0;for(const i of provs){goods+=goodsOf(s,i,c.policy);if(c.policy==='extract')shift(g,i,-(.6));else{shift(g,i,((c.policy==='selfrule'?1.6:.8)));if(c.policy==='develop')g.works[i]+=.0008;}}
   c.goods=Math.round(goods);g.treasury[cap]+=c.goods;
   // the drift: how foreign they are, how big they have grown beside the homeland, and how long they have been ruled from afar
   const D=driftOf(s,rt,provs,c);c.want=D.want;c.pull=clamp(c.pull+D.by,0,100);const wi=D.wi;
   // a colony that has come to want citizenship asks for it, without waiting to be angry
   if(wi.want==='citizens'&&!c.citizens&&c.pull<60&&(c.asked===undefined||sim.day-c.asked>=YEAR*6)&&sim.day-c.since>=YEAR*5){c.asked=sim.day;
    if(rt===pr)g.decisions.push({id:g.nextDecision++,kind:'colony',prov:cap,day:sim.day,deadline:sim.day+MONTH*2,status:'open',colony:key,text:`The colony of ${w.provinces[provs[0]].name} asks to be made citizens of your country. ${wishText(wi)}`,options:[
      {key:'citizens',label:'Make them citizens',detail:'They vote, pay the same as everyone and move freely to your towns. The wish for independence falls by 30 and grows far more slowly; your old citizens grumble a little.'},
      {key:'selfrule',label:'Offer self-rule instead',detail:'They govern themselves inside your country and send only a small tribute. They stay foreigners.'},
      {key:'refuse',label:'Refuse',detail:'Nothing is granted. Their wish for independence rises by 12.'}]});
    else makeCitizens(s,rt,c,provs);}
   if(c.pull>=60&&(c.asked===undefined||sim.day-c.asked>=YEAR*6)&&c.policy!=='selfrule'){c.asked=sim.day;const names=provs.slice(0,3).map(i=>w.provinces[i].name).join(', ')+(provs.length>3?` and ${provs.length-3} more`:'');
    if(rt===pr)g.decisions.push({id:g.nextDecision++,kind:'colony',prov:cap,day:sim.day,deadline:sim.day+MONTH*2,status:'open',colony:key,text:`The colony of ${names} asks to govern itself. ${wishText(wi)} It sends you ${fmt(c.goods)} coin a month. Its wish for independence stands at ${Math.round(c.pull)} of 100; at 100 it will rise.`,options:[
      {key:'selfrule',label:'Grant self-rule',detail:'They stay in your country. Goods fall to a small tribute and the wish for independence fades.'},{key:'free',label:'Set them free',detail:'They become an independent friend: +60 opinion, a twenty-year treaty and a trade deal. Your infamy falls by 15.'},...(c.citizens?[]:[{key:'citizens',label:'Make them citizens',detail:'They vote, pay the same as everyone and move freely to your towns. The wish for independence falls by 30 and grows far more slowly; your old citizens grumble a little.'}]),{key:'refuse',label:'Refuse',detail:'Nothing is granted. Their wish for independence rises by 12.'}]});
    else if(ld?.tr?.some((t:number)=>[1,8].includes(t))||r()<.35+.65*lateAge(sim.day)){c.policy='selfrule';addEvent(sim,sim.day,'colony',provs[0],[],`${nm(s,rt)} granted self-rule to its colony at ${w.provinces[provs[0]].name}.`);}else c.pull=clamp(c.pull+12,0,100);}
   if(c.pull>=90&&c.pull-P.drift<90&&rt===pr)notify(g,sim,'colony',provs[0],`The colony at ${w.provinces[provs[0]].name} is arming. Unless you grant something, or garrison it, it will rise against you soon.`);
   if(c.pull>=100){breakFree(s,rt,provs,true);delete C[key];}}}
 for(const k of Object.keys(C))if(!seen.has(k))delete C[k];}
// The colony leaves as one new realm: in war if it had to rise, as a friend if it was let go.
export function breakFree(s:any,rt:string,provs:number[],war:boolean){const sim=s.sim,g=sim.game,old=nm(s,rt),pr=g.player&&!g.player.over?playerRoot(s.world,g):null,mine=realm(s.world,rt),pop=(l:number[])=>l.reduce((t,i)=>t+s.world.provinces[i].population,0),seat=provs.slice().sort((a,b)=>s.world.provinces[b].population-s.world.provinces[a].population)[0],name='Free '+s.world.provinces[seat].name;void mine;
 let w=command(s.world,{type:'split',id:s.world.provinces[seat].id,name}),nr=sovereign(w,seat);
 for(const i of provs)if(i!==seat)try{w=command(w,{tidy:true,type:'transfer',id:w.provinces[i].id,target:nr});}catch{}
 s.world=w;g.capital[nr]=seat;const gone=realm(w,nr);for(const i of gone){setCalm(g,i,60);g.low[i]=0;}
 if(war){for(const i of gone.slice(0,6)){g.treasury[i]+=Math.round(w.provinces[i].population*.08);const n=Math.floor(Math.min(maxRaise(w,g,sim,i),g.treasury[i]/1.5));if(n>=30)try{raiseArmy(s,i,n);}catch{}}
  addOpinion(g,nr,rt,-60);const t=`The colony of ${w.provinces[seat].name} rose against ${old} and declared itself free (${gone.length} province${gone.length===1?'':'s'}, ${fmt(pop(gone))} people).`;addEvent(sim,sim.day,'secession',seat,[],t);if(rt===pr)notify(g,sim,'secession',seat,t);try{declareWar(s,nr,rt,'freedom',true);}catch{}}
 else{addOpinion(g,nr,rt,60);if(rt===pr){(g.treaties??={})[nr]=sim.day+YEAR*20;g.player.infamy=Math.max(0,(g.player.infamy||0)-15);}if(!dealRefusal(s,rt,nr))openDeal(s,rt,nr);addEvent(sim,sim.day,'colony',seat,[],`${old} set its colony of ${w.provinces[seat].name} free. They parted as friends.`);}
 return nr;}
export function resolveColony(s:any,d:any,key:string){const g=s.sim.game,c=ensureColonies(g)[d.colony],rt=playerRoot(s.world,g)!,land=Number(d.colony.split('@')[1]),provs=coloniesOf(s,rt).get(land);if(!c||!provs)return 'The colony is no longer yours to decide about.';
 if(key==='selfrule'){c.policy='selfrule';return 'The colony will govern itself inside your country.';}
 if(key==='citizens')return makeCitizens(s,rt,c,provs);
 if(key==='free'){delete ensureColonies(g)[d.colony];breakFree(s,rt,provs,false);return 'You let them go. They parted as friends.';}
 c.pull=clamp(c.pull+12,0,99);return 'You refused. They will not forget it.';}
export function setColonyPolicy(s:any,key:string,policy:string){const g=s.sim.game,C=ensureColonies(g),rt=g.player?playerRoot(s.world,g)!:'';if(!rt||![...coloniesOf(s,rt).keys()].some(l=>rt+'@'+l===key))throw Error('Not your colony');const c=C[key]??={policy:'develop',pull:10,since:s.sim.day,goods:0} as any;if(!POLICY[policy])throw Error('No such policy');c.policy=policy;return POLICY[policy].text;}
// Citizenship for a colony: its people vote, pay like everyone, and may move anywhere in the realm. The wish to leave falls.
function makeCitizens(s:any,rt:string,c:Colony,provs:number[]){const g=s.sim.game,w=s.world,day=s.sim.day;if(c.citizens)return 'They are citizens already.';c.citizens=true;c.pull=clamp(c.pull-30,0,100);
 for(const i of provs){if(g.subject?.[i])delete g.subject[i];resetStanding(g,i);(g.citizenSince??={})[i]=day;shift(g,i,(8));}
 const kin=provs.reduce((t,i)=>t+bondOf(w,g,i,day).kin,0)/provs.length;for(const k of realm(w,rt))if(!provs.includes(k))shift(g,k,-((1-kin)*3));
 return `The people of ${w.provinces[provs[0]].name} are now citizens. Many will move to your great towns, and the wish to leave falls.`;}
export function citizenColony(s:any,key:string){const g=s.sim.game,rt=g.player?playerRoot(s.world,g)!:'',land=Number(key.split('@')[1]),provs=coloniesOf(s,rt).get(land),c=ensureColonies(g)[key];if(!provs||!c)throw Error('Not your colony');return makeCitizens(s,rt,c,provs);}
export function freeColony(s:any,key:string){const g=s.sim.game;if(!g.player||!key.startsWith(playerRoot(s.world,g)+'@'))throw Error('Not your colony');return resolveColony(s,{colony:key},'free');}
export function colonyView(s:any){const g=s.sim.game;if(!g.player||g.player.over)return [];const rt=playerRoot(s.world,g)!;return [...coloniesOf(s,rt)].map(([land,provs])=>{const key=rt+'@'+land,c=ensureColonies(g)[key]||{policy:'develop',pull:10,since:s.sim.day,goods:0};const now=driftOf(s,rt,provs,c);return {key,...c,drift:now.by,why:now.why,choices:Object.keys(POLICY).map(policy=>({policy,coin:Math.round(provs.reduce((t,i)=>t+goodsOf(s,i,policy),0)),drift:driftOf(s,rt,provs,{...c,policy}).by})),wish:wishText(wishOf(s,rt,provs,{colony:true,policy:c.policy,since:c.since})),provs,name:s.world.provinces[provs.slice().sort((a,b)=>s.world.provinces[b].population-s.world.provinces[a].population)[0]].name,years:(s.sim.day-c.since)/YEAR,bond:provs.reduce((t,i)=>t+bondOf(s.world,g,i,s.sim.day).bond,0)/provs.length};});}
export function validateColonies(g:any){const e:string[]=[];for(const [k,c] of Object.entries(g.colonies||{}) as any)if(!POLICY[c.policy]||!(c.pull>=0&&c.pull<=100))e.push('colony '+k);return e;}
