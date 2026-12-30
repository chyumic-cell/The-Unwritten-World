// Story kits: many different small events built from slot lists, each with its own follow-up chain.
// A kit has a scene sentence with slots {a} {b} {c} (and {n}, a neighbour's name, and {p}, the place). Eight things for {a} times eight for {b}
// give 64 distinct events per kit. Each of the three options leads, some months later, to a follow-up whose wording depends on the same slots and on
// a twist {d}, so one choice can come back in many ways. The follow-up then asks for a last decision.
// Effects are written short: c coin, f grain, p people (all fractions of the place's population), s stability, w works.
                                         import {MOOD_CODES} from './mood.js';import {endingsOf} from './fits.js';
                                                                                                              
                                                                                                                                                                          
const LEADS=['','At dawn, ','After a quiet week, ','On market day, ','As the season turned, ','Late one night, ','During the festival, ','Just before the rains, '];
export const LEAD_N=LEADS.length;
const LATER=['Some weeks on, ','A season later, ','By the next full moon, ','Not long after, ','Before the year was out, ','When the dust had settled, ','As word travelled, ','Once the talk had died down, '];
const TAIL=['The chroniclers took note.','In the bars they argue about it still.','Few had expected it to turn out so.','The clerks wrote it down in three different ways.','Opinion is divided, as ever.','Old women say they saw it coming.','The matter will be remembered for a while.','Travellers carry the tale to other towns.','No two people tell it the same.','It has become a story to frighten children.'];
export const fxOf=(code       ,pop       )   =>{const fx    ={};for(const tok of code.split(' ').filter(Boolean)){const k=tok[0],v=Number(tok.slice(1));if(k==='c')fx.coin=v*pop;else if(k==='f')fx.food=v*pop;else if(k==='p')fx.pop=v*pop;else if(k==='s')fx.stab=v;else if(k==='w')fx.works=v;else if(MOOD_CODES[k])(fx.mood??={})[MOOD_CODES[k]]=v;}return fx;};
const slot=(list         ,i       )=>list[((i%list.length)+list.length)%list.length];
export const variantsOf=(kit    )=>kit.A.length*kit.B.length*LEAD_N;
export function fill(kit    ,v       ,c    ,salt=0,o=-1){const ends=o<0?kit.D:endingsOf(kit,o), a=slot(kit.A,v),b=slot(kit.B,Math.floor(v/kit.A.length)),lead=LEADS[Math.floor(v/(kit.A.length*kit.B.length))%LEAD_N],cc=slot(kit.C,v*5+1),d=ends.length?slot(ends,v*3+salt):'';
 return (t       )=>t.replace(/\{a\}/g,a).replace(/\{b\}/g,b).replace(/\{c\}/g,cc).replace(/\{d\}/g,d).replace(/\{p\}/g,c.p.name).replace(/\{n\}/g,c.nb||'a neighbouring country').replace(/\ba neighbour(ing country)?\b(?!')|\ba neighbour(ing country)?(?='s\b)/gi,m=>c.nb||m).replace(/^./,m=>m.toUpperCase());}
export const leadOf=(kit    ,v       )=>LEADS[Math.floor(v/(kit.A.length*kit.B.length))%LEAD_N];
const risk=(r       ,pop       )=>r?{risk:{p:r[0],fx:fxOf(r[1],pop),text:r[2]}}:{};
const TONEFX                      ={kind:'c-.03 s3',harsh:'c.02 s-2',neutral:'s-3',cautious:'c-.01 s1 w.01',bold:'c.01 s-1'};
const FDETAIL=['Costs a little coin; people remember it.','Hard, and it works. Some resent it.','Costs nothing now, but everyone notices you did nothing. Stability falls.'];
// Builds the decision for a kit: a fresh event, or the follow-up if the chain says so.
export function makeStory(kit    ,c    ,chain    ,pickVariant                   ){const pop=c.pop;
 if(chain?.data&&chain.data.k===kit.id){const {v,o}=chain.data,F=fill(kit,v,c,1+o*2,o),op=kit.o[o];
  const ft=F(op[4]+' {d}').trim(),fo=LATER[(v+o)%LATER.length];return {text:fo+ft.charAt(0).toLowerCase()+ft.slice(1)+' '+TAIL[(v*7+o*3)%TAIL.length],options:kit.f.map((lab,k)=>k===2&&c.stab>=60?{key:'let',label:lab,detail:`${c.p.name} is calm enough to settle this itself.`,fx:fxOf('s1',pop),tone:'cautious',settles:true}        :k===2&&c.stab<35?{key:'let',label:lab,detail:`${c.p.name} is angry already. Doing nothing makes it much worse.`,fx:fxOf('s-7',pop),tone:'neutral'}        :({key:['kind','harsh','let'][k],label:lab,detail:FDETAIL[k],fx:fxOf(TONEFX[['kind','harsh','neutral'][k]],pop),tone:['kind','harsh','neutral'][k]}        ))};}
 const v=pickVariant(variantsOf(kit)),F=fill(kit,v,c);
 return {text:(()=>{const L=leadOf(kit,v),t=F(kit.t);return L?L+t.charAt(0).toLowerCase()+t.slice(1):t;})(),story:{k:kit.id,v},options:kit.o.map((op,o)=>({key:'o'+o,label:F(op[0]),detail:F(op[1])+(kit.sides&&(op[3]==='cautious'||op[3]==='neutral')?' Neither side will thank you.':''),fx:{...fxOf(op[2]+(kit.sides&&(op[3]==='cautious'||op[3]==='neutral')?' s-3':''),pop),...risk(op[5],pop),next:{id:'s:'+kit.id,months:2+((v+o*3)%7),data:{k:kit.id,v,o}}},tone:op[3]}        ))};}
