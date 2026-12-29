// The deep state: what a ministry becomes when the realm it serves grows large. Every ministry has a hold on power of its
// own, 0 to 100. In a small realm it is nothing and orders are carried out the same day. As the realm grows:
//  - the offices know their work better, so their teams get more done;
//  - but every new order, move or recall takes longer to go through, up to most of a year;
//  - and now and then they give themselves work nobody asked for, sometimes without telling. When it is over, or comes
//    out, the ruler has to live with what they did.
// It can be cut back by cleaning a ministry out, by keeping a loyal minister and by paying for fewer teams. Changing the
// minister makes it stronger: ministers come and go, the offices stay.
import {shift} from './calm.ts';import {preachBoost} from './faith.ts';
import {clamp} from './core.ts';
import {MONTH,YEAR} from './sim.ts';
import {realm,sovereign,capitalOf,playerRoot,realmName} from './game.ts';
import {ensureWar,neighboursOfRealm,atWar} from './war.ts';
import {addOpinion,opinion} from './events.ts';
import {knows} from './sight.ts';
import {SEATS,officers,claims,dismiss,loyalty,person,payFor} from './council.ts';
type Desk={grip:number;cleaned:number;left:any[];fund:number;next:number};
export const desk=(g:any,key:string):Desk=>(g.bureau??={})[key]??={grip:0,cleaned:-1e9,left:[],fund:0,next:1};
export const gripOf=(g:any,key:string)=>g.bureau?.[key]?.grip||0;
export const addGrip=(g:any,key:string,n:number)=>{const d=desk(g,key);d.grip=clamp(d.grip+n,0,100);};
export const gripWord=(n:number)=>n<15?'does as it is told':n<40?'set in its ways':n<65?'has a mind of its own':'a state within the state';
// Days before a new order takes hold; packing up takes half as long. Nothing at all in a small realm.
export const setupDays=(g:any,key:string)=>gripOf(g,key)<5?0:Math.round(gripOf(g,key)*3);
export const packDays=(g:any,key:string)=>gripOf(g,key)<15?0:Math.round(gripOf(g,key)*1.5);
export const skilled=(g:any,key:string)=>1+gripOf(g,key)/250;
const me=(s:any)=>playerRoot(s.world,s.sim.game)!,nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
// What the hold drifts towards: mostly the size of the realm, then the money, the years one minister has sat there, and their loyalty.
export function pull(s:any,key:string){const x=officers(s.sim.game)[key],n=realm(s.world,me(s)).length;if(n<8)return 0;return clamp(22*Math.log2(n/6)+(x?x.fund*6+Math.min(10,(s.sim.day-x.since)/YEAR*.7)-(loyalty(s,person(s,x.id),x)-50)*.25:8),0,95);}
export function gripMonth(s:any,key:string){const d=desk(s.sim.game,key),to=pull(s,key);d.grip=clamp(d.grip+clamp(to-d.grip,-.5,.8),0,100);}
// ---- work nobody asked for ------------------------------------------------------------------------------------------
type Idea=(s:any,x:any,r:()=>number)=>{job:string;at:number}|null;
const any=<T>(l:T[],r:()=>number)=>l.length?l[Math.floor(r()*l.length)]:null,courts=(s:any)=>neighboursOfRealm(s.world,me(s)).filter((o:string)=>knows(s,me(s),o)&&!atWar(s.sim.game,o,me(s))),seat=(s:any,o:string|null)=>o?capitalOf(s.world,s.sim.game,o):-1,own=(s:any)=>realm(s.world,me(s)) as number[];
const at=(job:string,i:number|null)=>i===null||i<0?null:{job,at:i};
const IDEAS:Record<string,Idea[]>={
 envoy:[(s,_x,r)=>at('befriend',seat(s,any(courts(s),r))),(s,_x,r)=>{const o=any(courts(s),r);return o?at('claim',any((realm(s.world,o) as number[]).filter(i=>!(claims(s.sim.game)[i]>s.sim.day)),r)):null;}],
 marshal:[(s,_x,r)=>at('order',any(own(s),r)),(s,_x,r)=>at('border',seat(s,any(courts(s),r)))],
 steward:[(s)=>at('taxes',own(s).slice().sort((a,b)=>(s.sim.game.last[b]?.income||0)-(s.sim.game.last[a]?.income||0))[0]),(_s,x)=>at('works',x.home)],
 spymaster:[(s)=>at('sow',seat(s,courts(s).sort((a:string,b:string)=>opinion(s.sim.game,b,me(s))-opinion(s.sim.game,a,me(s)))[0]||null)),()=>({job:'files',at:-1})],
 scholar:[(s,_x,r)=>at('bind',any(own(s),r)),(s,_x,r)=>{const g=s.sim.game,f=g.faith?.[g.player.prov]??-1;return f<0?null:at('preach',any(own(s).filter(i=>g.faith[i]!==f),r));}]};
export function act(s:any,key:string,x:any,teams:number,r:()=>number,say:(t:string,at?:number)=>void){const g=s.sim.game,def=SEATS[key],grip=gripOf(g,key);if(grip<25||x.works.some((q:any)=>q.own))return;
 if(r()>(grip-20)/2400*(1.5-loyalty(s,person(s,x.id),x)/100))return;const idea=any(IDEAS[key],r)!(s,x,r);if(!idea||idea.at>=0&&x.works.some((q:any)=>q.at===idea.at))return;
 const where=idea.at>=0?' in '+s.world.provinces[idea.at].name:'';
 // no team free: sometimes they take one off the work you gave it
 if(x.works.length>=teams){const old=x.works.filter((q:any)=>q.job!=='network'&&!q.end)[0];if(!old||r()>.35)return;x.works=x.works.filter((q:any)=>q!==old);say(`The ${def.ministry} took a team off your order “${def.jobs[old.job].label.toLowerCase()}”${old.at>=0?' in '+s.world.provinces[old.at].name:''}. It says it had more urgent work.`,old.at>=0?old.at:g.player.prov);}
 const secret=r()<grip/150,W={n:x.next++,job:idea.job,at:idea.at,since:s.sim.day,done:0,own:true,secret,until:s.sim.day+MONTH*(7+Math.floor(r()*9))};x.works.push(W);
 if(!secret)say(`The ${def.ministry} has started work you never ordered: “${def.jobs[idea.job].label.toLowerCase()}”${where}. You can stop it, or see where it leads.`,idea.at>=0?idea.at:g.player.prov);}
export const lookCost=(s:any)=>25+own(s).length*2;
export function lookInto(s:any,key:string){const x=officers(s.sim.game)[key],W:any=x?.works.find((q:any)=>q.secret);if(!W)throw Error('There is nothing hidden here.');payFor(s,lookCost(s));W.secret=false;return `The ${SEATS[key].ministry} has been at work on its own: “${SEATS[key].jobs[W.job].label.toLowerCase()}”${W.at>=0?' in '+s.world.provinces[W.at].name:''}.`;}
export const cleanCost=(s:any)=>60+own(s).length*8;
export function cleanOut(s:any,key:string){const g=s.sim.game,x=officers(g)[key],d=desk(g,key);if(!x)throw Error('That ministry has no minister.');if(d.cleaned>s.sim.day-YEAR*3)throw Error('It was cleaned out less than three years ago. Let the new people learn their work.');payFor(s,cleanCost(s));
 d.cleaned=s.sim.day;addGrip(g,key,-35);for(const q of x.works.filter((q:any)=>q.own))x.works=x.works.filter((z:any)=>z!==q);for(const q of x.works as any[])q.ready=s.sim.day+MONTH*4;x.raise=Math.max(-20,x.raise-10);return `The old hands of the ${SEATS[key].ministry} were sent home. Its teams need four months to find their feet, and its minister took it badly.`;}
// ---- what came of it --------------------------------------------------------------------------------------------------
type Card={text:string;options:{key:string;label:string;detail:string}[]};
const o=(key:string,label:string,detail:string)=>({key,label,detail}),AWAY=(t:string)=>o('away','Look the other way',t+' The ministry learns that it can.');
function card(s:any,key:string,W:any,caught:boolean):Card|null{const g=s.sim.game,w=s.world,def=SEATS[key],p=W.at>=0?w.provinces[W.at].name:'',c=W.at>=0?nm(s,sovereign(w,W.at)):'',M=`the ${def.ministry}`,start=W.secret?`It has come out that ${M}, without a word to you,`:`On its own authority, ${M}`;const n=own(s).length,fine=40+n*6;
 switch(W.job){
  case 'befriend':return {text:`${start} has been courting ${c}, and gave a promise of ten years of friendship in your name.`,options:[o('keep','Honour the promise','Ten years of friendship with '+c+'. To attack them would be to break your word.'),o('deny','Say it was never yours to give',`${c} feels cheated (−20). The ministry loses some of its hold.`),AWAY(`${c} hears nothing more (−8).`)]};
  case 'claim':return {text:`${start} has put together papers that say ${p} is rightfully yours. ${c} has heard of it.`,options:[o('keep','Keep the papers',`You hold a claim to ${p} for 25 years. ${c} is alarmed (−15).`),o('deny','Burn them in front of their envoy',`${c} thinks better of you (+8). The ministry loses some of its hold.`),AWAY(`${c} draws its own conclusions (−10), and the papers get lost.`)]};
  case 'order':return {text:`${start} sent soldiers into ${p}. A crowd was beaten, and the town wants to know who gave the order.`,options:[o('deny','Punish the officers',`${p} is calmer for it. The ministry loses some of its hold.`),o('keep','Say that you gave the order',`${p} grows angry, but no one there will try anything soon: your armies drill harder.`),AWAY(`${p} does not forget.`)]};
  case 'border':return {text:`${start} has been holding exercises along the border with ${c}. ${c} demands an explanation.`,options:[o('deny',`Apologise and pay (${fine} coin)`,`${c} accepts it (+8). The ministry loses some of its hold.`),o('keep','Stand by your soldiers',`Your armies are better drilled. ${c} is angry (−20) and other countries take note.`),AWAY(`${c} takes silence for an answer (−12).`)]};
  case 'taxes':return {text:`${start} has been collecting an extra tax in ${p} for months. The coin is sitting in a chest that is in nobody's books.`,options:[o('keep','Take the coin','A good sum for the treasury. '+p+' is bitter about it.'),o('deny','Give it back',`${p} is grateful. The ministry loses some of its hold.`),AWAY('The coin stays where it is.')]};
  case 'works':return {text:`${start} has been building fine roads and fields in ${p}, where its minister comes from. Other provinces ask why it was not their turn.`,options:[o('keep','It is done, let it stand',`${p} gains for good. The rest of the country grumbles.`),o('deny','Make the minister pay for it',`The coin comes back, the minister is offended, and the ministry loses some of its hold.`),AWAY(`${p} gains a little.`)]};
  case 'sow':return {text:caught||W.secret?`Agents of ${M} were caught stirring up trouble in ${c}. You had ordered nothing of the kind. ${c} wants an answer.`:`${start} has been stirring up trouble in ${c}. Their streets are restless, and they are beginning to ask who pays for it.`,options:[o('deny','Hand over your spymaster',`You lose the minister. ${c} is satisfied (+10), and the ministry loses much of its hold.`),o('pay',`Pay them for the harm (${fine*2} coin)`,`${c} lets it rest (−5).`),AWAY(`${c} will hate you for it (−30), and other countries hear of it.`)]};
  case 'files':return {text:`${start} has been keeping files on the great families of your own country: letters, debts, lovers. There is a great deal in them.`,options:[o('keep','Use them','Every faction loses its nerve. Your capital fears you more and loves you less, and the ministry gains hold.'),o('deny','Burn them in public','The families are relieved, and the ministry loses much of its hold.'),AWAY('The files stay in their cellar, and yours may be among them.')]};
  case 'bind':return {text:`${start} opened schools in ${p} that teach only the ways of the capital. The young like them. The old do not.`,options:[o('keep','Keep them open',`${p} settles into the country faster, but is unhappy now.`),o('deny','Let the town run them',`${p} is pleased. The ministry loses some of its hold.`),AWAY('The schools carry on, half empty.')]};
  case 'preach':return {text:`${start} has been closing the shrines of ${p} and sending its own preachers.`,options:[o('keep','Finish what they began',`${p} takes up the faith of your capital. It is furious.`),o('deny','Open the shrines again',`${p} is grateful. The ministry loses some of its hold.`),AWAY(`${p} worships in secret, and remembers.`)]};}
 return null;}
// The work is over, or was found out: the ruler is asked what to do about it.
export function reckon(s:any,key:string,W:any,caught=false){const g=s.sim.game,c=card(s,key,W,caught);if(!c)return;g.decisions.push({id:g.nextDecision++,kind:'deepstate',cat:'ministries',prov:own(s).includes(W.at)?W.at:g.player.prov,place:W.at,ministry:key,job:W.job,day:s.sim.day,deadline:s.sim.day+MONTH*3,status:'open',...c});}
export function resolveDeep(s:any,d:any,key:string){const g=s.sim.game,w=s.world,pr=me(s),k=d.ministry,x=officers(g)[k],i=d.place,ow=i>=0?sovereign(w,i):pr,mine=ow===pr,home=['order','taxes','works','bind','preach'].includes(d.job),M=`The ${SEATS[k].ministry}`,cap=g.player.prov,n=own(s).length,fine=40+n*6;
 if(home&&!mine||!home&&d.job!=='files'&&mine)return 'The land has changed hands since, and the matter with it.';
 const st=(j:number,v:number)=>{shift(g,j,(v));},op=(v:number)=>addOpinion(g,ow,pr,v),all=(v:number)=>{for(const j of own(s))st(j,v);},drill=(v:number)=>{for(const a of ensureWar(g).armies)if(a.owner===pr)a.drill=Math.min(100,(a.drill??10)+v);},shame=(v:number)=>{g.player.infamy=(g.player.infamy||0)+v;};
 if(key==='away')addGrip(g,k,6);if(key==='deny')addGrip(g,k,d.job==='sow'||d.job==='files'?-15:-8);if(key!=='deny'&&x)x.raise=Math.min(30,x.raise+3);else if(x)x.raise=Math.max(-20,x.raise-4);
 const affordable=(v:number)=>{try{payFor(s,v);return true;}catch{return false;}};
 switch(d.job+':'+key){
  case 'befriend:keep':(g.treaties??={})[ow]=Math.max(g.treaties[ow]||0,s.sim.day+YEAR*10);op(8);return `You are bound to ${nm(s,ow)} for ten years, by a promise you did not make.`;
  case 'befriend:deny':op(-20);return `${nm(s,ow)} was told that the promise is worth nothing.`;case 'befriend:away':op(-8);break;
  case 'claim:keep':claims(g)[i]=s.sim.day+YEAR*25;op(-15);return `You hold a claim to ${w.provinces[i].name}.`;case 'claim:deny':op(8);return `The papers were burned. ${nm(s,ow)} is reassured.`;case 'claim:away':op(-10);break;
  case 'order:deny':st(i,8);return `The officers were punished, and ${w.provinces[i].name} is calmer.`;case 'order:keep':st(i,-10);drill(4);return `${w.provinces[i].name} knows now who to blame.`;case 'order:away':st(i,-6);break;
  case 'border:deny':if(!affordable(fine)){op(-12);return `There was no coin to pay with. ${nm(s,ow)} calls it an empty apology (−12).`;}op(8);return `${nm(s,ow)} took the coin and the apology.`;case 'border:keep':op(-20);drill(6);shame(2);return `${nm(s,ow)} has begun to count its own soldiers.`;case 'border:away':op(-12);break;
  case 'taxes:keep':{const sum=Math.round(30+(g.last[i]?.income||20)*4);g.treasury[cap]+=sum;st(i,-10);return `${sum.toLocaleString('en-US')} coin went to the treasury. ${w.provinces[i].name} knows where it came from.`;}case 'taxes:deny':st(i,10);return `${w.provinces[i].name} got its coin back, and tells everyone about it.`;case 'taxes:away':st(i,-3);break;
  case 'works:keep':g.works[i]=Math.max(g.works[i],Math.min(.5,g.works[i]+.04));all(-2);return `${w.provinces[i].name} has the best roads in the country.`;case 'works:deny':g.treasury[cap]+=fine;if(x)x.raise=Math.max(-20,x.raise-8);return `The minister paid ${fine} coin, and will remember it.`;case 'works:away':g.works[i]=Math.max(g.works[i],Math.min(.5,g.works[i]+.02));all(-1);break;
  case 'sow:deny':{op(10);if(x)dismiss(s,k);return `The minister was handed over. ${nm(s,ow)} is satisfied.`;}case 'sow:pay':if(!affordable(fine*2)){op(-20);return `There was no coin to pay with, and ${nm(s,ow)} is insulted (−20).`;}op(-5);return `${nm(s,ow)} took the coin. The matter rests.`;case 'sow:away':op(-30);shame(4);return `${nm(s,ow)} believes you ordered it all. So do others.`;
  case 'files:keep':for(const f of g.factions||[])f.discontent=Math.max(0,f.discontent-25);st(cap,-8);addGrip(g,k,8);return 'The great families have gone very quiet.';case 'files:deny':for(const f of g.factions||[])f.discontent=Math.max(0,f.discontent-6);st(cap,4);return 'The files burned for a whole evening.';case 'files:away':break;
  case 'bind:keep':{const b=g.bond?.[i];if(b)b.since-=YEAR*2;st(i,-6);return `The schools of ${w.provinces[i].name} stay open.`;}case 'bind:deny':st(i,7);return `${w.provinces[i].name} runs its own schools now.`;case 'bind:away':st(i,-2);break;
  case 'preach:keep':{const f=g.faith?.[cap]??-1;if(f>=0){preachBoost(s,i,f,.5);g.devout[i]=.2;}st(i,-14);return `${w.provinces[i].name} prays as your capital does, for now.`;}case 'preach:deny':st(i,9);return `The shrines of ${w.provinces[i].name} are open again.`;case 'preach:away':st(i,-6);break;}
 return `${M} noticed that you said nothing.`;}
export function validateDeep(g:any){const e:string[]=[];for(const [k,d] of Object.entries(g.bureau||{}) as any)if(!SEATS[k]||!(d.grip>=0&&d.grip<=100))e.push('ministry hold '+k);return e;}
