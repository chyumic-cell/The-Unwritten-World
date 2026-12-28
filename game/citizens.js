// Citizenship belongs to people, not only to places. A district's share of citizens starts from its standing (a conquered district
// holds subjects, any other holds citizens), and people who move inside a realm keep what they were: citizens moved into a district
// of subjects stay citizens, and subjects moved into a citizens' town stay subjects. Granting citizenship to a district, or taking it
// away, applies to everyone living there at that moment. Moving into another realm, people take its standing.
// A realm's citizenship law decides how subjects become citizens: by grant (the ruler grants it, and only then do subjects
// ask), by birth (children of subjects are born citizens, so subjects fade out over about a generation) or by time (subjects
// become citizens after about ten years in the realm). Birth and time apply to subjects living among citizens; conquered
// districts and colonies still need the ruler's grant. Under any law a district that is nearly all citizens loses its
// subject standing by itself.
import {sovereign,realm,capitalOf} from './game.js';
import {note} from './trace.js';
import {similarity} from './world.js';
import {clamp} from './core.js';
import {coloniesOf} from './colonies.js';
import {moveHooks,capacity} from './sim.js';
const isSubject=(w    ,g    ,i       )=>{const x=g.subject?.[i];return !!(x&&x.of===sovereign(w,i));};
export function citShare(w    ,g    ,i       ){const o=g.citMix?.[i];if(o&&o.of===sovereign(w,i))return o.v;return isSubject(w,g,i)?0:1;}
export function carryStanding(w    ,g    ,i       ,j       ,n       ){if(!g||!(n>0)||i===j)return;const rt=sovereign(w,j);
 /* people from another country arrive as subjects: the realm's law decides when they become citizens */
 const P=w.provinces,a=sovereign(w,i)===rt?citShare(w,g,i):0,b=citShare(w,g,j);if(Math.abs(a-b)<1e-6)return;const v=(b*P[j].population+a*n)/(P[j].population+n),base=isSubject(w,g,j)?0:1;
 if(Math.abs(v-base)<.002){if(g.citMix)delete g.citMix[j];return;}(g.citMix??={})[j]={of:rt,v};}
export function resetStanding(g    ,i       ){if(g.citMix)delete g.citMix[i];}
moveHooks.standing=carryStanding;
const YEAR_DAYS=360;
export const CIT_LAWS                      ={grant:'By grant',birth:'By birth',time:'By time'};
export const citLaw=(g    ,rt       )=>g.citLaw?.[rt]||'grant';
// A town can have a rule of its own, which takes the place of the country's there, also in a conquered town or a colony. It
// lapses when the town changes hands.
export const ownLaw=(w    ,g    ,i       )            =>{const x=g.citTown?.[i];return x&&x.of===sovereign(w,i)?x.law:null;};
export const townLaw=(w    ,g    ,i       )=>ownLaw(w,g,i)||citLaw(g,sovereign(w,i));
export function setTownLaw(s    ,rt       ,i       ,law       ){const w=s.world,g=s.sim.game,P=w.provinces,name=P[i].name;if(sovereign(w,i)!==rt)throw Error('Not your town.');
 if(law===''){if(g.citTown)delete g.citTown[i];return `${name} follows the rule of the whole country again.`;}if(!CIT_LAWS[law])throw Error('Choose one of the rules.');if(ownLaw(w,g,i)===law)return 'That is the rule there already.';
 const opens=law!=='grant'&&townLaw(w,g,i)==='grant',fear=opens?townFear(s,rt,i):0;if(fear)for(const k of realm(w,rt))g.stab[k]=clamp(g.stab[k]-fear,0,100);(g.citTown??={})[i]={of:rt,law};
 return (fear?`Your citizens are uneasy about sharing citizenship (−${fear} stability everywhere). `:'')+(law==='grant'?`${name}: subjects stay subjects until you grant citizenship.`:law==='birth'?`${name}: the children of subjects are born citizens.`:`${name}: subjects become citizens after about ten years.`);}
// Opening citizenship to subjects frightens the citizens, the more so the more subjects there are and the more they differ
// from the heart of the realm in culture, language, faith and ancestry.
export function lawFear(s    ,rt       ){const w=s.world,g=s.sim.game,P=w.provinces,cap=capitalOf(w,g,rt),R=realm(w,rt),all=R.reduce((t       ,i       )=>t+P[i].population,0);
 let x=0;for(const i of R){const sub=P[i].population*(1-citShare(w,g,i));if(sub<1)continue;const diff=P[i].populationShares&&P[cap].populationShares?1-similarity(P[i].populationShares,P[cap].populationShares).value:.5;x+=sub*(.3+diff);}
 return Math.round(clamp(3+60*x/Math.max(1,all),3,25));}
// The same worry for one town alone: its subjects weighed against the whole country, so many towns one by one cost about what a law does.
export function townFear(s    ,rt       ,i       ){const w=s.world,g=s.sim.game,P=w.provinces,cap=capitalOf(w,g,rt),all=realm(w,rt).reduce((t       ,k       )=>t+P[k].population,0),sub=P[i].population*(1-citShare(w,g,i));
 const diff=P[i].populationShares&&P[cap].populationShares?1-similarity(P[i].populationShares,P[cap].populationShares).value:.5;return Math.round(clamp(1+60*sub*(.3+diff)/Math.max(1,all),1,25));}
export function setCitLaw(s    ,rt       ,law       ){if(!CIT_LAWS[law])throw Error('Choose one of the laws.');const w=s.world,g=s.sim.game,was=citLaw(g,rt);if(law===was)return 'That is the law already.';
 const fear=law==='grant'?0:lawFear(s,rt);if(fear)for(const i of realm(w,rt))g.stab[i]=clamp(g.stab[i]-fear,0,100);(g.citLaw??={})[rt]=law;
 return (fear?`Your citizens are uneasy about sharing citizenship (−${fear} stability everywhere). `:'')+(law==='grant'?'Citizenship by grant: subjects stay subjects until you grant it, and they will ask.':law==='birth'?'Citizenship by birth: subjects stay subjects, but their children are born citizens.':'Citizenship by time: subjects become citizens after about ten years in your country.');}
// What each law is good for. By grant keeps subjects paying a fifth more and the citizens at ease, but subjects bear it badly.
// By birth gives subjects hope for their children: they bear being subjects far better (half the anger), at only slow cost.
// By time is a promise to newcomers: subjects are calmer still, and people from other countries come to the realm much more
// readily, so an empty or thinly settled realm fills. Each one that opens citizenship worries the citizens when it is chosen.
export const subjectHope=(w    ,g    ,i       )=>({grant:1,birth:.5,time:.6}       )[townLaw(w,g,i)]??1;
export const lawDraw=(w    ,g    ,i       )=>({grant:0,birth:3,time:9}       )[townLaw(w,g,i)]??0;
// Other courts weigh the laws every year and change when one is clearly better (not more than once in twenty years).
export function aiCitLaw(s    ,rt       ,ruler    ){const w=s.world,g=s.sim.game,P=w.provinces,R=realm(w,rt),day=s.sim.day;if(!R.length)return;
 const tr=(k       )=>!!ruler?.tr?.includes(k),pop=R.reduce((t       ,i       )=>t+P[i].population,0),cap=R.reduce((t       ,i       )=>t+capacity(P[i]),0),fill=pop/Math.max(1,cap);
 let sub=0,subStab=0;for(const i of R){const n=P[i].population*(1-citShare(w,g,i));sub+=n;subStab+=n*g.stab[i];}subStab=sub>0?subStab/sub:70;sub/=Math.max(1,pop);
 const fear=lawFear(s,rt),was=citLaw(g,rt);
 const score                      ={
  grant:1+(sub<.03?.5:0)+(sub>=.03&&subStab>=65?.5:0)+((g.treasury[capitalOf(w,g,rt)]||0)<pop*.02&&sub>=.1?.5:0) /* content subjects, or a poor court, keep the subjects' extra coin */,
  birth:sub>=.1?1+sub*3+clamp((60-subStab)/20,0,1.5)-fear/30+(tr(9)?.4:0)+(tr(4)?.3:0):0 /* many restless subjects: give them hope; the citizens' fear passes, the subjects' anger does not */,
  time:sub>=.03||fill<.45?1+clamp((.55-fill)*5,0,1.2)+(sub>=.1&&subStab<55?.5:0)-fear/30+(tr(4)?.3:0)+(tr(6)?.3:0):0 /* an empty realm draws settlers */};
 let best=was;for(const k of Object.keys(score))if(score[k]>score[best])best=k;
 const at=(g.citLawAt??={})[rt];if(best===was||score[best]<score[was]+.4||at!==undefined&&day-at<YEAR_DAYS*20){if(!g.citLaw?.[rt])(g.citLaw??={})[rt]='grant';return;}
 note('citLaw',{rt,from:was,to:best,score,subjects:Math.round(sub*100),subjectStab:Math.round(subStab),fill:Math.round(fill*100),fear:Math.round(fear)});setCitLaw(s,rt,best);g.citLawAt[rt]=day;}
// Once a year: subjects turn into citizens as the law says, and a district of (nearly) only citizens stops being a subject district.
export function citizensYear(s    ,rt       ,day       ){const w=s.world,g=s.sim.game,pace=(l                      )=>l==='birth'?.035:l==='time'?.1:0,rate=pace(citLaw(g,rt));
 const col=new Set        ();try{for(const [,l] of coloniesOf(s,rt))for(const i of l)col.add(i);}catch{}
 for(const i of realm(w,rt)){let v=citShare(w,g,i);const x=isSubject(w,g,i)?g.subject[i]:null;
  /* conquered districts and colonies wait for the ruler's own answer to them: by birth, in ten years, or a grant */
  const own=ownLaw(w,g,i),k=own?pace(own):x?pace(x.path):col.has(i)?0:rate;
  if(x&&(own||x.path)==='time'&&g.bond?.[i])g.bond[i].since-=Math.round(YEAR_DAYS*.5); /* those studying for the citizenship test come to feel part of the realm sooner */
  if(k&&v<1){v=Math.min(1,v+(1-v)*k);const base=isSubject(w,g,i)?0:1;if(Math.abs(v-base)<.002){if(g.citMix)delete g.citMix[i];}else (g.citMix??={})[i]={of:rt,v};}
  if(isSubject(w,g,i)&&v>=.95) /* the old label clears itself */{delete g.subject[i];resetStanding(g,i);(g.citizenSince??={})[i]=day;}}}
// Citizenship by draft (set in the Military tab): subjects who serve earn citizenship for themselves and their families, so they come
// forward almost as readily as citizens instead of giving half the soldiers.
export const citDraft=(g    ,rt       )=>!!g.citDraft?.[rt];
export function setCitDraft(s    ,rt       ,on        ){const g=s.sim.game;(g.citDraft??={})[rt]=!!on;return on?'Citizenship by draft: subjects who serve become citizens, with their families. Subjects now give nearly as many soldiers as citizens.':'Citizenship by draft ended: subjects give half the soldiers again.';}
export const draftKeen=(w    ,g    ,i       )=>citDraft(g,sovereign(w,i))?.15:.5;
// After size soldiers are raised from town i (population before: pop): the drafted subjects, and a family of two each, are citizens now.
export function draftCitizens(w    ,g    ,i       ,size       ,pop       ){const rt=sovereign(w,i);if(!citDraft(g,rt))return;const v=citShare(w,g,i);if(v>=1)return;
 const sub=(1-v)*(1-draftKeen(w,g,i)),frac=sub/(v+sub),nSub=size*frac,left=Math.max(1,pop-size),cit=Math.min(left,v*pop-(size-nSub)+nSub*2),nv=Math.max(0,Math.min(1,cit/left));
 const base=isSubject(w,g,i)?0:1;if(Math.abs(nv-base)<.002){if(g.citMix)delete g.citMix[i];}else (g.citMix??={})[i]={of:rt,v:nv};}
// Sets the share of citizens in a town directly (for people leaving it).
export function setShare(w    ,g    ,i       ,v       ){const rt=sovereign(w,i),base=isSubject(w,g,i)?0:1;if(Math.abs(v-base)<.002){if(g.citMix)delete g.citMix[i];}else (g.citMix??={})[i]={of:rt,v};}
// ---- Personal citizenship
// A person is a citizen of the realm they live in, unless they live in a subject district. Someone who crosses into another
// realm keeps only the citizenships they held before, until a ruler grants theirs. A ruler may grant citizenship to anyone in
// person. A realm that ceases to exist takes its citizenship with it for good: those who held only that are stateless, and
// stay so even if the country is freed again, unless they live in it when it is.
export function citizenships(s    ,q    )         {const w=s.world,g=s.sim.game,L=(g.pcit?.[q.id]||[]).filter((r       )=>realm(w,r).length);if(q.xc)return L;
 const here=sovereign(w,q.p);return !isSubject(w,g,q.p)&&!L.includes(here)?[here,...L]:L;}
// Before someone moves to another realm: fix what they hold now.
export function crossBorder(s    ,q    ){const g=s.sim.game;(g.pcit??={})[q.id]=citizenships(s,q);q.xc=1;}
export function citPrune(s    ){const w=s.world,g=s.sim.game;for(const k of Object.keys(g.pcit||{})){const L=g.pcit[k].filter((r       )=>realm(w,r).length);if(L.length)g.pcit[k]=L;else delete g.pcit[k];}}
export function grantPerson(s    ,rt       ,id       ){const g=s.sim.game,q=s.sim.people[id-1];if(!q||q.d!==null)throw Error('No such living person.');const L=citizenships(s,q);if(L.includes(rt))throw Error(`${q.n} is your citizen already.`);
 if(!q.xc)crossBorder(s,q);(g.pcit??={})[q.id]=[...(g.pcit[q.id]||[]),rt];const o=g.officials?.[q.id];if(o)o.loyal=clamp(o.loyal+15,0,100);
 return `${q.n} ${q.f} is now your citizen${L.length?'':', no longer stateless'}${o?', and more loyal to you (+15)':''}.`;}
// Moves a living person of the realm, with their spouse, to another of its towns: for an office, a marriage or the capital.
export function movePerson(s    ,rt       ,id       ,to       ){const w=s.world,sim=s.sim,q=sim.people[id-1];if(!q||q.d!==null)throw Error('No such living person.');
 if(sovereign(w,q.p)!==rt)throw Error(`${q.n} does not live in your country.`);if(sovereign(w,to)!==rt)throw Error('Choose one of your own towns.');if(q.p===to)throw Error(`${q.n} lives there already.`);
 const leads=(x    )=>Object.values     (sim.leaders).some((l    )=>l?.id===x.id);if(leads(q))throw Error(`${q.n} leads a town and cannot leave it.`);
 const sp=q.sp>=0?sim.people[q.sp-1]:null,both=sp&&sp.d===null&&!leads(sp)&&sp.p===q.p;q.home??=q.p;q.p=to;if(both){sp.home??=sp.p;sp.p=to;}
 return `${q.n} ${q.f}${both?' and '+sp.n:''} moved to ${w.provinces[to].name}.`;}
