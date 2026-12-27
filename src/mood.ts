// Public opinion of the ruler. Six things people in every province think of whoever rules them, each 0 to 100:
// honest or corrupt, competent or incompetent, strong or weak, just or cruel, generous or greedy, liked or disliked.
// Each has a level the facts would give it (the ruler's own qualities, the governor, hunger, taxes, war, rights) and drifts
// back toward it a tenth of the way each month, so events push it away and the facts slowly pull it home. A new ruler
// starts mostly afresh. Together with quality of life, the economy and war weariness they set stability.
import {openOf} from './desk.ts';
import {faithMoodTerms} from './faith.ts';
import {citShare,subjectHope} from './citizens.ts';import {clamp} from './core.ts';
import {realm,sovereign,capitalOf} from './game.ts';
import {corruption,subjectOf} from './offices.ts';
import {bondOf} from './bonds.ts';

export const MOODS=['honest','able','strong','just','generous','liked'] as const;
export type Mood=typeof MOODS[number];
export const MOOD_WORDS:Record<Mood,[string,string,string]>={honest:['Honest','Corrupt','Whether people believe the ruler and the ruler\'s officials are honest'],able:['Competent','Incompetent','Whether people think the ruler knows how to govern'],
 strong:['Strong','Weak','Whether people think the ruler can defend them and win'],just:['Just','Cruel','Whether people think the ruler treats them fairly'],
 generous:['Generous','Greedy','Whether people think the ruler gives back or only takes'],liked:['Liked','Disliked','Whether people simply like the ruler']};
const YEAR=360;

export function ensureMood(g:any,n:number){if(!g.mood||g.mood.honest?.length!==n){const old=g.mood||{};g.mood={};for(const k of MOODS)g.mood[k]=Array.from({length:n},(_,i)=>old[k]?.[i]??50);}return g.mood as Record<Mood,number[]>;}

const person=(sim:any,id?:number)=>id?sim.people[id-1]:null;
// What the facts alone would make people think, with the reasons.
type Realm={avgTax:number;war:boolean;score:number};
// what is the same for every town of a country
const realmFacts=(s:any,rt:string):Realm=>{const g=s.sim.game,mine=realm(s.world,rt),W=openOf(g.war?.wars);return {avgTax:mine.reduce((t:number,k:number)=>t+g.tax[k],0)/Math.max(1,mine.length),war:W.some((x:any)=>!x.quiet&&(x.a===rt||x.b===rt)),
 score:W.filter((x:any)=>x.a===rt||x.b===rt).reduce((t:number,x:any)=>t+(x.a===rt?1:-1)*(x.score||0),0)};};
export function moodBase(s:any,i:number,facts?:Realm):Record<Mood,{v:number;why:[string,number][]}>{const w=s.world,sim=s.sim,g=sim.game,rt=sovereign(w,i),cap=capitalOf(w,g,rt),
 ruler=person(sim,sim.leaders[w.provinces[cap].id]?.id),gov=person(sim,sim.leaders[w.provinces[i].id]?.id),local=gov&&gov.id!==ruler?.id?gov:null,
 hungry=Math.min(1,(sim.hunger?.[i]||0)*20),occ=g.war?.occ?.[i]!==undefined,{avgTax,war,score}=facts||realmFacts(s,rt),
 sub=subjectOf(w,g,i),kin=cap===i?1:bondOf(w,g,i,sim.day).kin,
 faithOff=g.faith&&g.faith[i]>=0&&g.faith[cap]>=0&&g.faith[i]!==g.faith[cap],reign=ruler?Math.max(0,(sim.day-(ruler.since??sim.leaders[w.provinces[cap].id]?.since??sim.day))/YEAR):0;
 // how foreign the rulers are to these people: 0 for the same culture, descent and language as the capital, 1 for none in common
 const lived=(j:number,d:number)=>(w.provinces[j].populationShares||w.provinces[j].shares)[d]||[];/* who lives there now, not who lived there when the world began */
 const foreign=[0,1,2].map(d=>{if(i===cap)return 0;const x=lived(i,d),y=lived(cap,d);if(!x.length||!y.length)return 0;return clamp(1-x.reduce((t:number,v:number,k:number)=>t+Math.min(v,y[k]||0),0),0,1);});
 // how much of the ruler's own blood these people share: a ruler with a parent from among them is half theirs
 // A people judges blood harshly: a ruler wholly of their stock is one of them, a half-blood only a quarter so, a stranger not at all.
 const blood=(q:any)=>{if(!q?.c)return 0;const sh=lived(i,0);const b=clamp(((sh[q.c[0]]||0)+(sh[q.c[1]]||0))/2*1.5,0,1);return b*b;},near=blood(ruler),govNear=local?blood(local):0;
 // Strangers living among them: the more evenly a town is split between peoples, the more its people resent it.
 const split=[0,1,2].map(d=>{const v=lived(i,d),sum=v.reduce((t:number,x:number)=>t+x,0)||1;return 1-v.reduce((t:number,x:number)=>t+(x/sum)**2,0);}),friction=Math.max(split[2],split[0]*.8,split[1]*.7);
 const make=(start:number,why:[string,number][])=>({v:Math.round(clamp(start+why.reduce((t,x)=>t+x[1],0),0,100)),why:why.filter(x=>Math.abs(x[1])>=1).map(x=>[x[0],Math.round(x[1])] as [string,number]).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1]))});
 return {
  honest:make(62,[['the ruler\'s reputation',-(corruption(ruler)-3)*3],['the local governor',local?-(corruption(local)-3)*3:0],['taxes taken',-(g.tax[i]-.15)*40]]),
  able:make(40,[['the ruler\'s administration',((ruler?.sk[1]??3)-5)*4],['the local governor',local?((local.sk[1]??3)-5)*2:0],['hunger',-hungry*35],['better fields',Math.min(10,(g.works?.[i]||0)*8)]]),
  strong:make(50,[['the ruler\'s soldiering',((ruler?.sk[2]??3)-5)*3],['the war going well or badly',clamp(score/4,-15,15)],['enemy soldiers here',occ?-20:0],['war weariness',-(g.worn?.[i]||0)*.15]]),
  just:make(55,[['the ruler\'s judgement',((ruler?.sk[9]??3)-5)*3],['governed in a tongue they do not speak',-foreign[1]*18],['taxes higher than elsewhere in the country',-(g.tax[i]-avgTax)*200],['ruled without citizens\' rights',-18*(1-citShare(w,g,i))*subjectHope(g,sovereign(w,i))],...faithMoodTerms(s,i)]),
  generous:make(55,[['taxes',-(g.tax[i]-.15)*90],['better fields',Math.min(12,(g.works?.[i]||0)*8)],['hunger left unrelieved',-hungry*20]]),
  liked:make(50,[['the ruler\'s charisma',((ruler?.sk[6]??3)-5)*3],['years of steady rule',Math.min(10,reign)],['rulers of another descent',-foreign[2]*30*(1-near)],['the ruler has their blood',foreign[2]>.15?near*foreign[2]*10:0],['strangers of other peoples living among them',-friction*28],['a governor from among them',local&&foreign[0]>.15?govNear*6:0],['rulers who speak another tongue',-foreign[1]*16],['rulers with other ways and customs',-foreign[0]*16],['ruled by a foreign capital',sub?-10:0]])};}

// Monthly: drift toward the facts. Returns nothing; stability reads the result through moodCalm.
export function moodMonth(s:any){const w=s.world,g=s.sim.game,M=ensureMood(g,w.provinces.length);
 // a new ruler starts mostly afresh: seven tenths of the old opinion is forgotten
 const R=g.moodRuler??={};for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))){const id=s.sim.leaders[w.provinces[capitalOf(w,g,rt)].id]?.id??0;if(R[rt]!==undefined&&R[rt]!==id)for(const i of realm(w,rt))for(const k of MOODS)M[k][i]=50+(M[k][i]-50)*.3;R[rt]=id;}const F=new Map<string,Realm>();for(let i=0;i<w.provinces.length;i++){const rt=sovereign(w,i);let f=F.get(rt);if(!f)F.set(rt,f=realmFacts(s,rt));const b=moodBase(s,i,f);for(const k of MOODS)M[k][i]=clamp(M[k][i]+(b[k].v-M[k][i])*.1,0,100);}}
// How much public opinion adds to or takes from the stability a province drifts toward: each measure 20 points from the middle moves it 1.
export function moodCalm(g:any,i:number){if(!g.mood)return 0;let t=0;for(const k of MOODS)t+=((g.mood[k][i]??50)-50)*.05;return t;}
// An event's choice moves these. Codes: h honesty, a competence, q prosperity, d safety, j fairness, g pride.
export const MOOD_CODES:Record<string,Mood>={h:'honest',a:'able',g:'strong',j:'just',e:'generous',l:'liked'};
export function shiftMood(g:any,n:number,i:number,d:Partial<Record<Mood,number>>):string[]{const M=ensureMood(g,n),out:string[]=[];for(const k of MOODS){const v=d[k];if(!v)continue;M[k][i]=clamp(M[k][i]+v,0,100);out.push(`${v>0?'+':''}${Math.round(v)} ${v>0?MOOD_WORDS[k][0].toLowerCase():MOOD_WORDS[k][1].toLowerCase()}`);}return out;}
// Every choice says something about the ruler, even when it names no measure: kindness looks just and generous, a hard
// hand looks strong but cruel, care looks competent, daring looks strong and wins liking, and doing nothing looks weak and
// incompetent. The kind of event decides which it touches most.
export function toneMood(tone:string,cat:string):Partial<Record<Mood,number>>{const d:any={};const add=(k:Mood,v:number)=>{d[k]=(d[k]||0)+v;};
 if(tone==='kind'){add('generous',2);add('just',1);if(cat==='People')add('liked',2);if(cat==='Land'||cat==='Trade')add('generous',1);}
 else if(tone==='harsh'){add('just',-3);add('strong',2);if(cat==='Court')add('honest',2);if(cat==='War')add('strong',1);}
 else if(tone==='cautious'){add('able',2);if(cat==='Court'||cat==='Trade')add('honest',1);}
 else if(tone==='bold'){add('strong',2);add('liked',1);if(cat==='War'||cat==='Diplomacy')add('strong',1);add('able',-1);}
 else if(tone==='neutral'){add('able',-2);add('strong',-2);}
 else if(tone==='devout'){add('liked',2);add('just',-1);}
 return d;}
export function moodView(s:any,i:number){const g=s.sim.game,M=ensureMood(g,s.world.provinces.length),b=moodBase(s,i);return MOODS.map(k=>({k,v:Math.round(M[k][i]),base:b[k].v,why:b[k].why,word:MOOD_WORDS[k][M[k][i]>=50?0:1],pair:MOOD_WORDS[k][0]+' / '+MOOD_WORDS[k][1].toLowerCase(),help:MOOD_WORDS[k][2]}));}
