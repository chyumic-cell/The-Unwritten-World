// Marriages in events are real. An event that speaks of a wedding or a betrothal first finds two living, unmarried people who
// are not kin, names them with their ages and families, and when the answer says so they are truly wed or promised.
import {age,addEvent,rulesElsewhere,commoners} from './sim.ts';
import {closeKin,kinWord} from './kin.ts';
import {betrothals,betrothalOf,WED_AGE} from './betrothal.ts';
import {crossBorder} from './citizens.ts';
import {sovereign,realm,capitalOf,realmName,playerRoot} from './game.ts';
export type Couple={a:any;b:any};
const by=(s:any,id:number)=>id>0?s.sim.people[id-1]:null;
const alive=(q:any)=>!!q&&q.d===null&&!q.x;
export const nameOf=(q:any)=>`${q.n} ${q.f}`;
export const rulerOf=(s:any,rt:string)=>by(s,s.sim.leaders[s.world.provinces[capitalOf(s.world,s.sim.game,rt)].id]?.id??0);
export const freeToWed=(s:any,q:any)=>alive(q)&&q.sp<0&&!betrothalOf(s.sim.game,q.id);
const fit=(s:any,a:any,b:any,gap:number)=>a.id!==b.id&&a.s!==b.s&&Math.abs(a.b-b.b)<=gap*360&&!closeKin(s.sim,a,b);
const adult=(s:any,q:any)=>age(s.sim,q)>=WED_AGE&&age(s.sim,q)<=55;
const closest=(a:any,l:any[])=>l.sort((x,y)=>Math.abs(x.b-a.b)-Math.abs(y.b-a.b)||x.id-y.id)[0];
// The ruling family: the ruler, children, grandchildren, brothers and sisters, living in the realm.
export function houseOf(s:any,rt:string):any[]{const l=rulerOf(s,rt);if(!l)return [];const ids=new Set<number>([l.id,...l.ch]);for(const c of l.ch)for(const k of by(s,c)?.ch||[])ids.add(k);for(const c of by(s,l.fa)?.ch||[])ids.add(c);
 return [...ids].map(id=>by(s,id)).filter(q=>alive(q)&&sovereign(s.world,q.p)===rt);}
// "your daughter", "brother of the ruler", or where they come from
export function relOf(s:any,q:any,rt:string,yours:boolean){const l=rulerOf(s,rt),home=`of ${s.world.provinces[q.p].name}`;if(!l)return home;if(q.id===l.id)return yours?'you, the ruler':`ruler of ${realmName(s.world,s.sim.game,rt)}`;const k=kinWord(s.sim,l,q);return k?(yours?`your ${k}`:`${k} of ${nameOf(l)}`):home;}
export const introduce=(s:any,q:any,yours:boolean)=>`${nameOf(q)} (${relOf(s,q,sovereign(s.world,q.p),yours)}, ${age(s.sim,q)<1?'a newborn':'aged '+Math.floor(age(s.sim,q))})`;
const notables=(s:any,rt:string)=>{const R=new Set(realm(s.world,rt));return s.sim.people.filter((q:any)=>alive(q)&&!q.cm&&R.has(q.p));};
// One of your house and one of theirs, both of age; if their ruling family has no one free, a notable of their realm.
export function courtCouple(s:any,rt:string,other:string,sex?:number):Couple|null{const mine=houseOf(s,rt).filter(q=>freeToWed(s,q)&&adult(s,q)&&(sex===undefined||q.s===sex)).sort((x,y)=>x.b-y.b);if(!mine.length)return null;
 for(const pool of [()=>houseOf(s,other),()=>notables(s,other).filter((q:any)=>!rulesElsewhere(s.sim,q))]){const free=pool().filter((q:any)=>freeToWed(s,q)&&adult(s,q));for(const a of mine){const b=closest(a,free.filter((q:any)=>fit(s,a,q,15)&&!(rulesElsewhere(s.sim,a)&&rulesElsewhere(s.sim,q))));if(b)return {a,b};}}return null;}
// A promise between houses: at least one of the two is still too young to wed.
export function promiseCouple(s:any,rt:string,other:string):Couple|null{const free=(q:any)=>freeToWed(s,q)&&age(s.sim,q)<=30,mine=houseOf(s,rt).filter(free).sort((x,y)=>y.b-x.b);if(!mine.length)return null;
 for(const pool of [()=>houseOf(s,other),()=>notables(s,other).filter((q:any)=>!rulesElsewhere(s.sim,q))]){const list=pool().filter(free);for(const a of mine){const b=closest(a,list.filter((q:any)=>fit(s,a,q,10)&&(age(s.sim,a)<WED_AGE||age(s.sim,q)<WED_AGE)));if(b)return {a,b};}}return null;}
// Two townspeople of one place; ordinary folk step forward if no named ones are free.
export function townCouple(s:any,i:number,r:()=>number,not:number[]=[]):Couple|null{const w=s.world;commoners(w,s.sim,i,0);commoners(w,s.sim,i,1);const house=new Set(houseOf(s,sovereign(w,i)).map(q=>q.id));
 const L=s.sim.people.filter((q:any)=>q.p===i&&freeToWed(s,q)&&adult(s,q)&&age(s.sim,q)<=45&&!house.has(q.id)&&!not.includes(q.id)&&!rulesElsewhere(s.sim,q)),men=L.filter((q:any)=>q.s),women=L.filter((q:any)=>!q.s);
 for(let k=0;k<6&&men.length;k++){const a=men[Math.floor(r()*men.length)],b=closest(a,women.filter((q:any)=>fit(s,a,q,12)));if(b)return {a,b};}return null;}
// One of the ruling family (never the ruler) and someone of the realm.
export function homeCouple(s:any,rt:string,r:()=>number,child=false):Couple|null{const w=s.world,l=rulerOf(s,rt);if(!l)return null;const house=houseOf(s,rt),mine=house.filter(q=>q.id!==l.id&&freeToWed(s,q)&&adult(s,q)&&!rulesElsewhere(s.sim,q)&&(!child||l.ch.includes(q.id))).sort((x,y)=>x.b-y.b);if(!mine.length)return null;
 const a=mine[0],R=realm(w,rt),i=R[Math.floor(r()*R.length)],kin=new Set(house.map(q=>q.id));commoners(w,s.sim,i,a.s?0:1);const b=closest(a,s.sim.people.filter((q:any)=>q.p===i&&!kin.has(q.id)&&freeToWed(s,q)&&adult(s,q)&&fit(s,a,q,15)&&!rulesElsewhere(s.sim,q)));return b?{a,b}:null;}
const gone=(q:any)=>!alive(q)?`no wedding: ${nameOf(q)} is gone`:q.sp>=0?`no wedding: ${nameOf(q)} had already married`:'';
/* Wed two people now. The one who holds no office moves to the other's home; someone from abroad keeps their old citizenship.
   Two ruling houses are bound by it: ten years of friendship, when the player is one of them. */
export function wedPair(s:any,ids:number[]|undefined,why=''):string{const w=s.world,sim=s.sim,g=sim.game,a=by(s,ids?.[0]??0),b=by(s,ids?.[1]??0);if(!a||!b)return '';const no=gone(a)||gone(b);if(no)return no;
 const ra=sovereign(w,a.p),rb=sovereign(w,b.p),from=b.p,ha=houseOf(s,ra).some(q=>q.id===a.id),hb=houseOf(s,rb).some(q=>q.id===b.id);
 a.sp=b.id;b.sp=a.id;a.home??=a.p;b.home??=b.p;g.betrothals=betrothals(g).filter(t=>![t.a,t.b].some(x=>x===a.id||x===b.id));
 const go=rulesElsewhere(sim,b)?rulesElsewhere(sim,a)?null:a:b,to=go===b?a.p:b.p;if(go&&go.p!==to){if(ra!==rb)crossBorder(s,go);go.p=to;}
 if(ra!==rb&&ha&&hb&&g.player&&!g.player.over){const pr=playerRoot(w,g),o=ra===pr?rb:rb===pr?ra:null;if(o){g.treaties??={};g.treaties[o]=Math.max(g.treaties[o]||0,sim.day+3600);(g.ties??={})[o]=[a.id,b.id];}}
 addEvent(sim,sim.day,'marriage',a.p,[a.id,b.id],`${nameOf(a)} married ${nameOf(b)} of ${w.provinces[from].name}.${why?' '+why:''}`);
 return `${nameOf(a)} and ${nameOf(b)} are now married${go?` and live in ${w.provinces[to].name}`:''}`;}
// Promise two people. hold keeps them waiting for a storyline to set the day, for five years at most.
export function promisePair(s:any,ids:number[]|undefined,hold=false):string{const w=s.world,sim=s.sim,g=sim.game,a=by(s,ids?.[0]??0),b=by(s,ids?.[1]??0);if(!a||!b)return '';const no=gone(a)||gone(b);if(no)return no.replace('wedding','betrothal');if(betrothalOf(g,a.id)||betrothalOf(g,b.id))return 'one of them was already promised to another';
 betrothals(g).push({a:a.id,b:b.id,day:sim.day,houseA:w.provinces[a.p].name,houseB:w.provinces[b.p].name,...(hold?{hold:true}:{})});
 const y=Math.ceil(Math.max(0,WED_AGE-Math.min(age(sim,a),age(sim,b)))),when=hold?'the wedding is being prepared':y>0?`they will wed when both are ${WED_AGE}, in about ${y} year${y===1?'':'s'}`:'they will wed within the month';
 addEvent(sim,sim.day,'betrothal',a.p,[a.id,b.id],`${nameOf(a)} was betrothed to ${nameOf(b)} of ${w.provinces[b.p].name}; ${when}.`);return `${nameOf(a)} and ${nameOf(b)} are betrothed: ${when}`;}
// A marriage or promise undone: both are free again, and whoever moved for it goes home.
export function partPair(s:any,ids:number[]|undefined):string{const w=s.world,g=s.sim.game,a=by(s,ids?.[0]??0),b=by(s,ids?.[1]??0);if(!a||!b)return '';g.betrothals=betrothals(g).filter(t=>!(t.a===a.id&&t.b===b.id));if(a.sp!==b.id)return '';a.sp=-1;b.sp=-1;for(const q of [a,b])if(alive(q)&&q.home!==undefined&&q.home!==q.p&&w.provinces[q.home]&&!rulesElsewhere(s.sim,q))q.p=q.home;
 addEvent(s.sim,s.sim.day,'marriage',a.p,[a.id,b.id],`The marriage of ${nameOf(a)} and ${nameOf(b)} was ended.`);return `${nameOf(a)} and ${nameOf(b)} have parted`;}
// Story answers that speak of a marriage: a real couple is found and named in the answer; if there is none, the answer goes.
const ABROAD=new Set(['alliancecall','hostages']);
export const speaksOfMarriage=(label:string)=>/\b(marry|marriages?)\b/i.test(label)&&!/^bless mixed/i.test(label);
export function nameCouples(s:any,i:number,kit:string,opts:any[],others:string[],r:()=>number):any[]{const out:any[]=[],used:number[]=[];for(const o of opts){if(!speaksOfMarriage(o.label)||o.fx.act){out.push(o);continue;}
  const abroad=ABROAD.has(kit),c=abroad?others.map(o2=>courtCouple(s,sovereign(s.world,i),o2)).find(Boolean):/your family/i.test(o.label)?homeCouple(s,sovereign(s.world,i),r):townCouple(s,i,r,used);if(!c)continue;const own=abroad||/your family/i.test(o.label);used.push(c.a.id,c.b.id);
  out.push({...o,detail:`${kit==='ward'?'The ward, ':''}${introduce(s,c.a,own)}${kit==='ward'?',':''} marries ${introduce(s,c.b,false)}${abroad?`, from ${realmName(s.world,s.sim.game,sovereign(s.world,c.b.p))}`:''}. ${o.detail}`,fx:{...o.fx,act:'wed',pair:[c.a.id,c.b.id]}});}
 return out;}
