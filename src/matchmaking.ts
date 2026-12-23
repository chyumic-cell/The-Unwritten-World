// Offer any two unmarried people, one man and one woman, to each other. The other side decides whether it is worth it.
import {age,addEvent,rulesElsewhere,commoners,barren} from './sim.ts';
import {realm,playerRoot,sovereign,capitalOf} from './game.ts';
import {ensureWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {met} from './sight.ts';
import {closeKin,relatives} from './kin.ts';
import {weddingCost,joinHouses} from './council.ts';
import {folk,homeWedding} from './people.ts';
import {betrothals,betrothalOf,WED_AGE} from './betrothal.ts';
const alive=(q:any)=>!!q&&q.d===null&&!q.x,by=(s:any,id:number)=>s.sim.people[id-1];
const related=(sim:any,a:any,b:any)=>a.id===b.id||a.fa>=0&&a.fa===b.fa||a.mo>=0&&a.mo===b.mo||[a.fa,a.mo].includes(b.id)||[b.fa,b.mo].includes(a.id)||closeKin(sim,a,b);
const full=(q:any)=>q.n+' '+q.f;
// How high a person stands in their own realm: the ruler, the ruler's family, or anyone else.
function rank(s:any,q:any,home?:string){const w=s.world,g=s.sim.game,rt=home||(w.provinces[q.p]?sovereign(w,q.p):null),seat=rt?w.provinces[capitalOf(w,g,rt)]:null;if(!seat)return 0;/* a realm without a seat has no ruler to rank by */const l=s.sim.leaders[seat.id],r=l?by(s,l.id):null;if(!r)return 0;if(r.id===q.id)return 40;return r.ch.includes(q.id)||r.fa>=0&&q.fa===r.fa||r.sp===q.id?20:0;}
export type Verdict={ok:boolean;kind:'wed'|'betroth';cost:number;why:string[];sides:{realm:string;name:string;need:number;op:number;yes:boolean}[]};
// Would this match go ahead? Reads the world; changes nothing.
export function judge(s:any,aId:number,bId:number):Verdict{const w=s.world,g=s.sim.game,sim=s.sim,a=by(s,aId),b=by(s,bId),pr=playerRoot(w,g)!,why:string[]=[],sides:Verdict['sides']=[];
 const kind=age(sim,a)>=WED_AGE&&age(sim,b)>=WED_AGE?'wed':'betroth';let cost=0;
 const bad=(t:string)=>{why.push(t);return {ok:false,kind,cost,why,sides} as Verdict;};
 if(!a||!b||a.id===b.id)return bad('Choose two different people.');
 if(!alive(a)||!alive(b))return bad('Both must be alive.');
 if(a.s===b.s)return bad('A match must be between a man and a woman.');
 for(const q of [a,b]){if(q.sp>=0)return bad(`${full(q)} is married already.`);if(betrothalOf(g,q.id))return bad(`${full(q)} is already betrothed.`);}
 if(related(sim,a,b))return bad('They are too closely related.');
 /* no age limit or age gap: a match made for the realm's sake can join any two grown people */const wife=a.s===0?a:b;if(age(sim,wife)>44)why.push(`${full(wife)} is past the age for children: this match will bring no heirs.`);for(const q of [a,b])if(barren(w.settings.seed,q))why.push(`${full(q)} cannot have children: this match will bring no heirs.`);
 /* your own family is yours to marry off wherever they live: only the other person's court has a say */const ruler=sim.leaders[w.provinces[capitalOf(w,g,pr)].id],R=ruler?by(s,ruler.id):null,fam=new Set<number>(R?[R.id,...relatives(sim,R).map((x:any)=>x.q.id)]:[]);const wars=ensureWar(g).wars,foreign=new Set<string>();for(const q of [a,b]){const rt=sovereign(w,q.p);if(rt!==pr&&!fam.has(q.id))foreign.add(rt);}
 if(!foreign.size){cost=homeWedding(s);why.push('No other court needs to agree: both are of your realm or your family.');}
 for(const rt of foreign){if(!met(s,rt))return bad('You have not met that realm.');const name=w.provinces[capitalOf(w,g,rt)].name;
  if(wars.some((x:any)=>x.open&&(x.a===pr&&x.b===rt||x.a===rt&&x.b===pr)))return bad(`You are at war with ${name}.`);
  /* the person you are marrying off is your side even when they live abroad, in the same realm as the match */const theirs=sovereign(w,b.p)===rt?b:a,mine=theirs===a?b:a;
  // Their court weighs their person against yours. A ruler's child going to a commoner is a hard sell; the reverse is easy.
  const need=rank(s,theirs)-Math.round(rank(s,mine,fam.has(mine.id)?pr:undefined)/2)-15+(theirs.s===0?5:0),op=Math.round(opinion(g,rt,pr)),yes=op>=need;
  sides.push({realm:rt,name,need,op,yes});if(!cost)cost=weddingCost(s,rt);
  if(!yes)why.push(`${name} would refuse: they think of you at ${op} and this match needs ${need}. Gifts and good deeds raise their opinion.`);else why.push(`${name} would agree (opinion ${op}, needs ${need}).`);}
 const purse=realm(w,pr).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);
 const ok=sides.every(x=>x.yes);if(ok&&purse<cost){why.push(`It costs ${cost} coin and you have ${Math.floor(purse)}.`);return {ok:false,kind,cost,why,sides};}
 return {ok,kind,cost,why,sides};}
function payCost(s:any,cost:number){const g=s.sim.game,pr=playerRoot(s.world,g)!;let due=cost;for(const i of [g.player.prov,...realm(s.world,pr).filter((q:number)=>q!==g.player.prov)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(due<=0)break;}}
// Put the offer. Refusals cost nothing. Agreement either weds them (both of age) or betroths them until they are.
export function proposeMatch(s:any,aId:number,bId:number):string{const v=judge(s,aId,bId),sim=s.sim,g=sim.game,w=s.world,a=by(s,aId),b=by(s,bId);
 if(!v.ok)throw Error(v.why.filter(x=>!/would agree|no one else/.test(x)).join(' ')||'That match is not possible.');
 payCost(s,v.cost);const pr=playerRoot(w,g)!,fr=v.sides.map(x=>x.realm);
 if(v.kind==='betroth'){betrothals(g).push({a:a.id,b:b.id,day:sim.day,houseA:w.provinces[a.p].name,houseB:w.provinces[b.p].name});for(const rt of fr)addOpinion(g,rt,pr,8);
  const t=`${full(a)} and ${full(b)} were betrothed, an arrangement you offered. They will wed when both are ${WED_AGE}.`;addEvent(sim,sim.day,'betrothal',a.p,[a.id,b.id],t);return t;}
 const o=fr[0];if(o){const high=rank(s,a)>=20&&rank(s,b)>=20;return joinHouses(s,o,{a:sovereign(w,a.p)===pr?a:b,b:sovereign(w,a.p)===pr?b:a,high});}
 a.home??=a.p;b.home??=b.p;a.sp=b.id;b.sp=a.id;if(rulesElsewhere(sim,b))a.p=b.p;else b.p=a.p;
 const t=`${full(a)} married ${full(b)}, a match you arranged.`;addEvent(sim,sim.day,'marriage',g.player.prov,[a.id,b.id],t);return t;}
// People who could be offered to this one, nearest in age first.
// How much of a place's blood a person carries: each of their two heritages counts as half, weighted by how common it is there.
export function bloodOf(s:any,q:any,place:number){const sh=s.world.provinces[place]?.shares[0]||[];let top=0;for(const v of sh)top=Math.max(top,v||0);if(!q?.c||!top)return 0;return Math.min(1,((sh[q.c[0]]||0)+(sh[q.c[1]]||0))/2/top);}
// Children take one heritage from each parent, so on average they carry the mean of both parents' share.
export const childBlood=(s:any,a:any,b:any,place:number)=>(bloodOf(s,a,place)+bloodOf(s,b,place))/2;
// People who could be offered to this one. With a place chosen, those whose children would most resemble its people come first;
// otherwise the nearest in age.
export function partners(s:any,id:number,text='',place=-1,live=-1){const sim=s.sim,a=by(s,id);if(!a)return [];{const w=s.world,mine=realm(w,playerRoot(w,sim.game)!),want=a.s?0:1;/* only where you look: the chosen district, or else your capital and the person's own home */for(const i of live>=0?[live]:[...new Set([capitalOf(w,sim.game,playerRoot(w,sim.game)!),a.p])])if(mine.includes(i))commoners(w,sim,i,want);}
 return folk(s,{text,where:'all',sort:'able',common:true}).filter((b:any)=>(live<0||b.p===live)&&b.id!==a.id&&b.s!==a.s&&b.sp<0&&!betrothalOf(sim.game,b.id)&&!related(sim,a,b)&&age(sim,b)>=16).sort((x:any,y:any)=>(place>=0?bloodOf(s,y,place)-bloodOf(s,x,place):0)||Math.abs(x.b-a.b)-Math.abs(y.b-a.b)||x.id-y.id).slice(0,20);}
