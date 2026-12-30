// Sagas: long storylines of up to ten decisions, months apart. A saga is not a tree (a tree ten levels deep would need
// tens of thousands of scenes): it is a braid. It carries a few dials (a pretender's loyalty, the people's love for him,
// the danger he is in) and marks (#spared), and every answer turns the dials. Each chapter is written in a few versions, and
// the dials pick which one comes: so the story remembers every choice, all the way down, while each level costs only a
// handful of scenes. A dial pushed to its limit ends the saga early, for good or ill; some endings start another saga
// years later. Each saga is told in ten variations (different people, things and stakes), and the computer's courts live
// through them as well, answering as their rulers are.
import {worth} from './evbalance.js';import {leaveMark} from './marks.js';                                      
import {applyEvent,ctxOf,sagaHook,effectLine} from './events.js';import {clocked,mayGoOn,eventCame} from './pace.js';
import {fxOf} from './stories.js';
import {sovereign,realm,capitalOf,realmName,playerRoot,notify} from './game.js';
import {neighboursOfRealm} from './war.js';
import {addEvent,MONTH} from './sim.js';
import {rng} from './core.js';
import {courtCouple,townCouple,houseOf,rulerOf,freeToWed,nameOf,introduce,relOf} from './weddings.js';
import {rulesElsewhere} from './sim.js';import {betrothals} from './betrothal.js';
// an answer: label, what it means, effects (c coin, f grain, p people, s stability, w works, h/a/g/j/e/l moods,
// o opinion of the other court, A:act), its tone, how it turns the dials ('loyal+2 danger-1 #spared'), and an ending
// to go to at once ('' = carry on)
                                                                                             
                                                   
                                                                                                                                                                                                         
export const LIMIT=6;
import {SAGAS as STORE,addSagas,sagaList} from './sagastore.js';
const SAGAS=STORE          ;export {addSagas,sagaList};
// 'danger>=2&#spared&!#fled' against the dials and marks
export function holds(cond                 ,d                      ,m                      ){if(!cond)return true;return cond.split('&').every(c=>{c=c.trim();if(c.startsWith('!#'))return !m[c.slice(2)];if(c.startsWith('#'))return !!m[c.slice(1)];
 const k=c.match(/^([a-z]+)(>=|<=|>|<|=)(-?\d+)$/);if(!k)throw Error('Bad saga condition '+c);const v=d[k[1]]??0,n=Number(k[3]);return k[2]==='>='?v>=n:k[2]==='<='?v<=n:k[2]==='>'?v>n:k[2]==='<'?v<n:v===n;});}
export function turn(spec       ,d                      ,m                      ){for(const tok of spec.split(' ').filter(Boolean)){if(tok.startsWith('#')){m[tok.slice(1)]=1;continue;}const k=tok.match(/^([a-z]+)([+-]\d+)$/);if(!k)throw Error('Bad saga dial '+tok);d[k[1]]=(d[k[1]]??0)+Number(k[2]);}}
export function pickVersion(ch          ,d                      ,m                      ){return ch.find(v=>holds(v.if,d,m))||ch[ch.length-1];}
// the dial that has gone past its limit, if any: 'loyal+' or 'danger-'
export function overLimit(sg     ,d                      ){for(const k of Object.keys(sg.dials)){const v=d[k]??0;if(v>=LIMIT&&sg.ends[k+'+'])return k+'+';if(v<=-LIMIT&&sg.ends[k+'-'])return k+'-';}return '';}
// Sagas about marriages are played by real people. 'A:wed:groom:bride' weds the two who hold those parts; a run begun before
// this was so has no cast, and tells its story with the old names and without the deed.
const personOf=(s    ,id    )=>id>0?s.sim.people[id-1]:null;
const CAST                                                                                                            ={
 bride:(s,rt)=>{for(const o of neighboursOfRealm(s.world,rt)){const c=courtCouple(s,rt,o,1);if(c)return {ids:{groom:c.a.id,bride:c.b.id},other:o,place:c.a.p};}return null;},
 pretender:(s,rt,r)=>{const R=realm(s.world,rt);for(let k=0;k<4;k++){const i=R[Math.floor(r()*R.length)],c=townCouple(s,i,r);if(c&&s.sim.day-c.a.b<=35*360)return {ids:{who:c.a.id},place:i};}return null;}};
// the pretender's match, and the daughter the people would give him, are found when the question comes up
function recast(s    ,run    ){if(run.id!=='pretender'||run.ch!==6||!run.ids?.who||run.m.match||run.m.daughter)return;const who=personOf(s,run.ids.who),r=rng(s.world.settings.seed+'/cast/'+run.n);if(!freeToWed(s,who))return;const near=(q    )=>Math.abs(q.b-who.b)<=15*360;
 const c=[0,1,2,3].map(()=>townCouple(s,who.p,r,[who.id])).find(c=>c&&near(c.b));if(c){run.ids.match=c.b.id;run.m.match=1;}
 const l=rulerOf(s,run.root),d=houseOf(s,run.root).find(q=>q.id!==l?.id&&!q.s&&freeToWed(s,q)&&s.sim.day-q.b>=18*360&&near(q)&&!rulesElsewhere(s.sim,q));if(!d)return;const o=[0,1,2].map(()=>townCouple(s,d.p,r,[who.id])).find(c=>c&&Math.abs(c.a.b-d.b)<=15*360);if(o){run.ids.daughter=d.id;run.ids.suitor=o.a.id;run.m.daughter=1;}}
// why the story cannot go on: someone in it has died, been sent away, or married elsewhere
function castLost(s    ,run    )       {if(!run.ids)return '';for(const k of ['groom','bride','who']){const q=personOf(s,run.ids[k]);if(!q)continue;if(q.d!==null)return `${nameOf(q)} has died, and the story ends there.`;if(q.x&&run.id!=='exilereturn')return `${nameOf(q)} was banished, and the story ends there.`;}
 const a=personOf(s,run.ids.groom),b=personOf(s,run.ids.bride);if(a&&b&&a.sp!==b.id&&(run.ch>=4||a.sp>=0||b.sp>=0))return `${nameOf(a)} and ${nameOf(b)} are not to be a couple after all.`;return '';}
function castWords(s    ,run    )                      {const I=run.ids;if(!I)return {};const O                      ={},P=(k       )=>personOf(s,I[k]),g=P('groom'),b=P('bride'),w=P('who');
 if(w){O.who=w.n;O.whofull=nameOf(w);}if(b&&g){const l=rulerOf(s,run.root);O.bride=b.n;O.bridefull=`${nameOf(b)} (aged ${Math.floor((s.sim.day-b.b)/360)})`;O.groom=g.n;O.groomis=l&&l.id===g.id?'you':`${relOf(s,g,run.root,true)} ${nameOf(g)}`;O.land=s.world.provinces[b.home??b.p].name;}
 for(const k of ['match','daughter','suitor']){const q=P(k);if(q){O[k]=q.n;O[k+'is']=introduce(s,q,k==='daughter');}}return O;}
function effects(code       ,pop       ,ids                       ){const acts         =[];let op=0,pair              =null;const rest=code.split(' ').filter(t=>{if(t.startsWith('A:')){const [a,x,y]=t.slice(2).split(':');if(!x)acts.push(a);else if(ids?.[x]&&(!y||ids[y])){acts.push(a);if(y)pair=[ids[x],ids[y]];}return false;}if(/^o-?\d/.test(t)){op+=Number(t.slice(1));return false;}return true;}).join(' ');
 const fx    =fxOf(rest,pop);if(op)fx.op=op;if(acts.length)fx.act=acts[0];if(pair)fx.pair=pair;for(const k of ['coin','food','pop'])if(fx[k])fx[k]=Math.round(fx[k]);return fx;}
/** Somebody or something a story brings in is introduced once ("an old herb-woman, Mother Grell, has arrived"); after that
 *  it is "Mother Grell", "the red comet", or no article at all after "the", "more" or "his". */
export function known(v       ,before       ,after       ,intro        )       {if(!/^an? /.test(v))return v;const bare=v.replace(/^an? /,'');if(/\b(?:the|more|same|his|her|your)\s$/i.test(before))return bare;const nm=/(?:, | called )([A-Z].*)$/.exec(v);if(intro)return nm&&v.includes(', ')&&/^\s/.test(after)?v+',':v;return nm?nm[1]:'the '+bare;}
function filler(sg     ,run    ,s    ){const w=s.world,g=s.sim.game,V=sg.V[run.v%sg.V.length]||{},P=w.provinces[run.place],ruler=(()=>{const l=s.sim.leaders[w.provinces[capitalOf(w,g,run.root)]?.id];const q=l?s.sim.people[l.id-1]:null;return q?q.n+' '+q.f:'the ruler';})();
 const C=castWords(s,run),other=run.other&&realm(w,run.other).length?realmName(w,g,run.other):'a neighbouring country',faith=(()=>{try{return ctxOf(s,run.place,0).faithName||'the old faith';}catch{return 'the old faith';}})();
 return (t       ,first=false)=>{const met=new Set        (),v1=(k       ,at       ,m0       )=>{const v=V[k];if(v===undefined||/is$|full$/.test(k)||k==='gift')return v??m0;const intro=first&&!met.has(k);met.add(k);return known(v,t.slice(0,at),t.slice(at+m0.length),intro);};return t.replace(/\{([a-zA-Z]+)\}/g,(m0       ,k       ,at       )=>k==='p'?P?.name||'the town':k==='n'?other:k==='ruler'?ruler:k==='faith'?faith:k==='realm'?realmName(w,g,run.root):C[k]??v1(k,at,m0)).replace(/^./,m=>m.toUpperCase()).replace(/([.!?]\s+)([a-z])/g,(m0       ,a       ,b       )=>a+b.toUpperCase());};}
// one chapter as a decision for the court that is living the saga
function chapterDecision(s    ,run    ,month       ){const w=s.world,sim=s.sim,g=sim.game,sg=SAGAS.find(x=>x.id===run.id);if(!sg)return null;recast(s,run);const ver=pickVersion(sg.ch[run.ch],run.d,run.m),F=filler(sg,run,s),pop=w.provinces[run.place]?.population||1000;
 const options       =ver.o.map((o,k)=>({key:'o'+k,label:F(o[0]),detail:F(o[1]),fx:effects(o[2],pop,run.ids),tone:o[3]}        )).map(o=>({...o,detail:o.detail+effectLine(o.fx,pop)}));
 /* an unanswered chapter takes the last answer: put the quietest one there (neutral, else cautious) */
 const quiet=options.findIndex(o=>o.tone==='neutral')>=0?options.findIndex(o=>o.tone==='neutral'):options.findIndex(o=>o.tone==='cautious');if(quiet>=0&&quiet<options.length-1)options.push(...options.splice(quiet,1));
 const cap=capitalOf(w,g,run.root);return {id:g.nextDecision++,kind:'event',cat:sg.cat,evId:'saga:'+sg.id,saga:run.n,prov:cap,place:run.place,other:run.other,...(run.ids?{person:run.ids.who||run.ids.groom,person2:run.ids.bride||run.ids.match}:{}),day:sim.day,deadline:sim.day+MONTH*3,
  text:`${F(sg.title)} · chapter ${run.ch+1}. ${F(ver.t,run.ch===0)}`,options,status:'open'};}
const runsOf=(g    )=>(g.sagaRuns??=[])         ;
// a court's answer turns the dials; the saga ends, or the next chapter is set for some months on
export function sagaChose(s    ,d    ,key       ){const g=s.sim.game,run=runsOf(g).find(x=>x.n===d.saga);if(!run)return;const sg=SAGAS.find(x=>x.id===run.id);if(!sg)return;
 const ver=pickVersion(sg.ch[run.ch],run.d,run.m),o=ver.o[Number(key.slice(1))];if(!o)return;turn(o[4],run.d,run.m);run.path.push(Number(key.slice(1)));
 const end=o[5]||overLimit(sg,run.d)||(run.ch>=sg.ch.length-1?'done':'');if(end){finish(s,run,sg,end);return;}
 run.ch++;run.due=Math.floor(s.sim.day/MONTH)+3+((run.n*7+run.ch*5)%6);}
function finish(s    ,run    ,sg     ,end       ){const w=s.world,sim=s.sim,g=sim.game,e=sg.ends[end]||sg.ends.done;run.over=end;g.sagaRuns=runsOf(g).filter(x=>x!==run);(g.sagaDone??=[]).push({id:sg.id,root:run.root,end,day:sim.day,path:run.path.join('')});if(g.sagaDone.length>200)g.sagaDone.shift();
 if(!e)return;const F=filler(sg,run,s),text=`${F(sg.title)}: ${F(e[0])}`,pop=w.provinces[run.place]?.population||1000;
 if(e[1]){const tmp    ={id:-run.n,place:run.place,prov:run.place,other:run.other,person:run.ids?.who,options:[{key:'end',label:F(sg.title),detail:'',fx:effects(e[1],pop,run.ids),tone:'neutral'}]};try{applyEvent(s,tmp,'end');}catch{}
  const good=worth(tmp.options[0].fx,pop)>=0;leaveMark(s,run.place,F(sg.title),{...(sg.cat==='Land'?{food:good?.12:-.12}:sg.cat==='Trade'?{coin:good?.12:-.12}:{calm:good?6:-6}),years:10});}
 addEvent(sim,sim.day,'decision',run.place,[],text);const pr=g.player&&!g.player.over?playerRoot(w,g):null;if(pr&&run.root===pr)notify(g,sim,'event',run.place,text);
 if(e[2])start(s,run.root,e[2],run,Math.floor(sim.day/MONTH)+24+((run.n*13)%36));}
function start(s    ,rt       ,id       ,from    ,due       ){const w=s.world,g=s.sim.game,R=realm(w,rt);if(!R.length)return null;const sg=SAGAS.find(x=>x.id===id);if(!sg)return null;
 const cast=!from&&CAST[id]?CAST[id](s,rt,rng(w.settings.seed+'/cast/'+id+'/'+s.sim.day+'/'+rt)):null;if(!from&&CAST[id]&&!cast)return null;/* no one could play the parts */
 const r=rng(w.settings.seed+'/saga/'+id+'/'+s.sim.day+'/'+rt),place=cast?.place!==undefined?cast.place:from&&sovereign(w,from.place)===rt?from.place:R[Math.floor(r()*R.length)],nb=neighboursOfRealm(w,rt),other=cast?.other?cast.other:from?.other&&realm(w,from.other).length?from.other:nb.length?nb[Math.floor(r()*nb.length)]:null;
 g.sagaN=(g.sagaN||0)+1;const run={n:g.sagaN,id,v:from?from.v:Math.floor(r()*Math.max(1,sg.V.length)),root:rt,place,other,...(cast||from?.ids?{ids:{...(cast?.ids||from.ids)}}:{}),ch:0,d:{...sg.dials},m:{...(from?.m||{})},path:[],due,from:from?.id};runsOf(g).push(run);
 ((g.sagaSeen??={})[rt]??=[]).push(id);if(g.sagaSeen[rt].length>40)g.sagaSeen[rt].shift();return run;}
// monthly: chapters that are due become decisions; now and then a court with no saga under way begins one
export function sagasMonth(s    ,month       ){sagaHook.fn=onSagaAnswer;const w=s.world,sim=s.sim,g=sim.game;if(!SAGAS.length)return;const r=rng(w.settings.seed+'/sagas/'+month),pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const run of runsOf(g).slice()){if(run.root!==pr/* only the player lives through sagas */||!realm(w,run.root).length){g.sagaRuns=runsOf(g).filter(x=>x!==run);continue;}if(run.due>month||run.waiting)continue;if(sovereign(w,run.place)!==run.root)run.place=capitalOf(w,g,run.root);
  const lost=castLost(s,run);if(lost){g.sagaRuns=runsOf(g).filter(x=>x!==run);if(run.ids.bride)g.betrothals=betrothals(g).filter((t    )=>!(t.hold&&t.a===run.ids.groom&&t.b===run.ids.bride));const T=`${filler(SAGAS.find(x=>x.id===run.id) ,run,s)(SAGAS.find(x=>x.id===run.id) .title)}: ${lost}`;addEvent(sim,sim.day,'decision',run.place,[],T);if(run.root===pr)notify(g,sim,'event',run.place,T);continue;}
  if(!mayGoOn(g))continue;/* the next chapter waits for the time played */const dd    =chapterDecision(s,run,month);if(!dd)continue;g.decisions.push(dd);eventCame(g);run.waiting=dd.id;
  }
 if(pr&&realm(w,pr).length){const rt=pr;const turn=!!g.evPace?.saga;if(turn)delete g.evPace.saga;if(runsOf(g).some(x=>x.root===rt)||(clocked(g)?!turn:r()>.05))return;
  const seen=g.sagaSeen?.[rt]||[],pool=SAGAS.filter(x=>x.w>0&&!seen.includes(x.id)),list=pool.length?pool:SAGAS.filter(x=>x.w>0),tot=list.reduce((t,x)=>t+x.w,0);let k=r()*tot,pick=list[0];for(const x of list){k-=x.w;if(k<=0){pick=x;break;}}
  start(s,rt,pick.id,null,month);}}
// called by applyEvent once a saga chapter is answered (by anyone: the player, the council, or a computer court)
export function onSagaAnswer(s    ,d    ,key       ){const g=s.sim.game,run=runsOf(g).find(x=>x.n===d.saga);if(run)run.waiting=0;sagaChose(s,d,key);}
// for tests: every saga can be walked to an end from any path, and its text has no empty slots
export function checkSaga(sg     ){const errs         =[];if(sg.ch.length<1||sg.ch.length>10)errs.push(sg.id+': chapters '+sg.ch.length);if(!sg.ends.done)errs.push(sg.id+': no done ending');
 for(const k of Object.keys(sg.dials)){if(!sg.ends[k+'+']&&!sg.ends[k+'-'])errs.push(sg.id+': dial '+k+' has no ending');}
 sg.ch.forEach((vs,i)=>{if(!vs.length)errs.push(sg.id+': chapter '+(i+1)+' empty');if(vs[vs.length-1].if)errs.push(sg.id+': chapter '+(i+1)+' has no fallback version');for(const v of vs){try{holds(v.if,{},{});}catch(e    ){errs.push(sg.id+': '+e.message);}
  if(v.o.length<2||v.o.length>4)errs.push(sg.id+': chapter '+(i+1)+' needs 2-4 answers');for(const o of v.o){try{turn(o[4],{},{});}catch(e    ){errs.push(sg.id+': '+e.message);}if(o[5]&&!sg.ends[o[5]])errs.push(sg.id+': missing ending '+o[5]);
   if(!['kind','harsh','bold','cautious','neutral','devout'].includes(o[3]))errs.push(sg.id+': tone '+o[3]);}}});
 const keys=new Set        ();const scan=(t       )=>{for(const m of t.matchAll(/\{([a-zA-Z]+)\}/g))keys.add(m[1]);};sg.ch.flat().forEach(v=>{scan(v.t);v.o.forEach(o=>{scan(o[0]);scan(o[1]);});});Object.values(sg.ends).forEach(e=>scan(e[0]));
 for(const k of keys)if(!['p','n','ruler','faith','realm'].includes(k))for(const [vi,V] of sg.V.entries())if(V[k]===undefined)errs.push(`${sg.id}: variation ${vi} lacks {${k}}`);
 if(sg.V.length<10)errs.push(sg.id+': only '+sg.V.length+' variations');for(const e of Object.values(sg.ends))if(e[2]&&!SAGAS.some(x=>x.id===e[2]))errs.push(sg.id+': links to unknown saga '+e[2]);
 return errs;}
