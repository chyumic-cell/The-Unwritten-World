// Sagas: long storylines of up to ten decisions, months apart. A saga is not a tree (a tree ten levels deep would need
// tens of thousands of scenes): it is a braid. It carries a few dials (a pretender's loyalty, the people's love for him,
// the danger he is in) and marks (#spared), and every answer turns the dials. Each chapter is written in a few versions, and
// the dials pick which one comes: so the story remembers every choice, all the way down, while each level costs only a
// handful of scenes. A dial pushed to its limit ends the saga early, for good or ill; some endings start another saga
// years later. Each saga is told in ten variations (different people, things and stakes), and the computer's courts live
// through them as well, answering as their rulers are.
import type {EOpt} from './events.ts';
import {applyEvent,aiPick,ctxOf,sagaHook,effectLine} from './events.ts';
import {fxOf} from './stories.ts';
import {sovereign,realm,capitalOf,realmName,playerRoot,notify} from './game.ts';
import {neighboursOfRealm} from './war.ts';
import {addEvent,MONTH} from './sim.ts';
import {rng} from './core.ts';
// an answer: label, what it means, effects (c coin, f grain, p people, s stability, w works, h/a/g/j/e/l moods,
// o opinion of the other court, A:act), its tone, how it turns the dials ('loyal+2 danger-1 #spared'), and an ending
// to go to at once ('' = carry on)
export type SOpt=[label:string,detail:string,fx:string,tone:string,dials:string,end?:string];
export type Version={if?:string;t:string;o:SOpt[]};
export type Saga={id:string;cat:string;title:string;w:number;when?:string;dials:Record<string,number>;V:Record<string,string>[];ch:Version[][];ends:Record<string,[text:string,fx:string,link?:string]>};
export const LIMIT=6;
import {SAGAS as STORE,addSagas,sagaList} from './sagastore.ts';
const SAGAS=STORE as Saga[];export {addSagas,sagaList};
// 'danger>=2&#spared&!#fled' against the dials and marks
export function holds(cond:string|undefined,d:Record<string,number>,m:Record<string,number>){if(!cond)return true;return cond.split('&').every(c=>{c=c.trim();if(c.startsWith('!#'))return !m[c.slice(2)];if(c.startsWith('#'))return !!m[c.slice(1)];
 const k=c.match(/^([a-z]+)(>=|<=|>|<|=)(-?\d+)$/);if(!k)throw Error('Bad saga condition '+c);const v=d[k[1]]??0,n=Number(k[3]);return k[2]==='>='?v>=n:k[2]==='<='?v<=n:k[2]==='>'?v>n:k[2]==='<'?v<n:v===n;});}
export function turn(spec:string,d:Record<string,number>,m:Record<string,number>){for(const tok of spec.split(' ').filter(Boolean)){if(tok.startsWith('#')){m[tok.slice(1)]=1;continue;}const k=tok.match(/^([a-z]+)([+-]\d+)$/);if(!k)throw Error('Bad saga dial '+tok);d[k[1]]=(d[k[1]]??0)+Number(k[2]);}}
export function pickVersion(ch:Version[],d:Record<string,number>,m:Record<string,number>){return ch.find(v=>holds(v.if,d,m))||ch[ch.length-1];}
// the dial that has gone past its limit, if any: 'loyal+' or 'danger-'
export function overLimit(sg:Saga,d:Record<string,number>){for(const k of Object.keys(sg.dials)){const v=d[k]??0;if(v>=LIMIT&&sg.ends[k+'+'])return k+'+';if(v<=-LIMIT&&sg.ends[k+'-'])return k+'-';}return '';}
function effects(code:string,pop:number){const acts:string[]=[];let op=0;const rest=code.split(' ').filter(t=>{if(t.startsWith('A:')){acts.push(t.slice(2));return false;}if(/^o-?\d/.test(t)){op+=Number(t.slice(1));return false;}return true;}).join(' ');
 const fx:any=fxOf(rest,pop);if(op)fx.op=op;if(acts.length)fx.act=acts[0];for(const k of ['coin','food','pop'])if(fx[k])fx[k]=Math.round(fx[k]);return fx;}
function filler(sg:Saga,run:any,s:any){const w=s.world,g=s.sim.game,V=sg.V[run.v%sg.V.length]||{},P=w.provinces[run.place],ruler=(()=>{const l=s.sim.leaders[w.provinces[capitalOf(w,g,run.root)]?.id];const q=l?s.sim.people[l.id-1]:null;return q?q.n+' '+q.f:'the ruler';})();
 const other=run.other&&realm(w,run.other).length?realmName(w,g,run.other):'a neighbouring court',faith=(()=>{try{return ctxOf(s,run.place,0).faithName||'the old faith';}catch{return 'the old faith';}})();
 return (t:string)=>t.replace(/\{([a-zA-Z]+)\}/g,(m0,k)=>k==='p'?P?.name||'the town':k==='n'?other:k==='ruler'?ruler:k==='faith'?faith:k==='realm'?realmName(w,g,run.root):V[k]??m0).replace(/^./,m=>m.toUpperCase()).replace(/([.!?]\s+)([a-z])/g,(m0,a,b)=>a+b.toUpperCase());}
// one chapter as a decision for the court that is living the saga
function chapterDecision(s:any,run:any,month:number){const w=s.world,sim=s.sim,g=sim.game,sg=SAGAS.find(x=>x.id===run.id);if(!sg)return null;const ver=pickVersion(sg.ch[run.ch],run.d,run.m),F=filler(sg,run,s),pop=w.provinces[run.place]?.population||1000;
 const options:EOpt[]=ver.o.map((o,k)=>({key:'o'+k,label:F(o[0]),detail:F(o[1]),fx:effects(o[2],pop),tone:o[3]} as EOpt)).map(o=>({...o,detail:o.detail+effectLine(o.fx,pop)}));
 /* an unanswered chapter takes the last answer: put the quietest one there (neutral, else cautious) */
 const quiet=options.findIndex(o=>o.tone==='neutral')>=0?options.findIndex(o=>o.tone==='neutral'):options.findIndex(o=>o.tone==='cautious');if(quiet>=0&&quiet<options.length-1)options.push(...options.splice(quiet,1));
 const cap=capitalOf(w,g,run.root);return {id:g.nextDecision++,kind:'event',cat:sg.cat,evId:'saga:'+sg.id,saga:run.n,prov:cap,place:run.place,other:run.other,day:sim.day,deadline:sim.day+MONTH*3,
  text:`${F(sg.title)} · chapter ${run.ch+1}. ${F(ver.t)}`,options,status:'open'};}
const runsOf=(g:any)=>(g.sagaRuns??=[]) as any[];
// a court's answer turns the dials; the saga ends, or the next chapter is set for some months on
export function sagaChose(s:any,d:any,key:string){const g=s.sim.game,run=runsOf(g).find(x=>x.n===d.saga);if(!run)return;const sg=SAGAS.find(x=>x.id===run.id);if(!sg)return;
 const ver=pickVersion(sg.ch[run.ch],run.d,run.m),o=ver.o[Number(key.slice(1))];if(!o)return;turn(o[4],run.d,run.m);run.path.push(Number(key.slice(1)));
 const end=o[5]||overLimit(sg,run.d)||(run.ch>=sg.ch.length-1?'done':'');if(end){finish(s,run,sg,end);return;}
 run.ch++;run.due=Math.floor(s.sim.day/MONTH)+3+((run.n*7+run.ch*5)%6);}
function finish(s:any,run:any,sg:Saga,end:string){const w=s.world,sim=s.sim,g=sim.game,e=sg.ends[end]||sg.ends.done;run.over=end;g.sagaRuns=runsOf(g).filter(x=>x!==run);(g.sagaDone??=[]).push({id:sg.id,root:run.root,end,day:sim.day,path:run.path.join('')});if(g.sagaDone.length>200)g.sagaDone.shift();
 if(!e)return;const F=filler(sg,run,s),text=`${F(sg.title)}: ${F(e[0])}`,pop=w.provinces[run.place]?.population||1000;
 if(e[1]){const tmp:any={id:-run.n,place:run.place,prov:run.place,other:run.other,options:[{key:'end',label:F(sg.title),detail:'',fx:effects(e[1],pop),tone:'neutral'}]};try{applyEvent(s,tmp,'end');}catch{}}
 addEvent(sim,sim.day,'decision',run.place,[],text);const pr=g.player&&!g.player.over?playerRoot(w,g):null;if(pr&&run.root===pr)notify(g,sim,'event',run.place,text);
 if(e[2])start(s,run.root,e[2],run,Math.floor(sim.day/MONTH)+24+((run.n*13)%36));}
function start(s:any,rt:string,id:string,from:any,due:number){const w=s.world,g=s.sim.game,R=realm(w,rt);if(!R.length)return null;const sg=SAGAS.find(x=>x.id===id);if(!sg)return null;
 const r=rng(w.settings.seed+'/saga/'+id+'/'+s.sim.day+'/'+rt),place=from&&sovereign(w,from.place)===rt?from.place:R[Math.floor(r()*R.length)],nb=neighboursOfRealm(w,rt),other=from?.other&&realm(w,from.other).length?from.other:nb.length?nb[Math.floor(r()*nb.length)]:null;
 g.sagaN=(g.sagaN||0)+1;const run={n:g.sagaN,id,v:from?from.v:Math.floor(r()*Math.max(1,sg.V.length)),root:rt,place,other,ch:0,d:{...sg.dials},m:{...(from?.m||{})},path:[],due,from:from?.id};runsOf(g).push(run);
 ((g.sagaSeen??={})[rt]??=[]).push(id);if(g.sagaSeen[rt].length>40)g.sagaSeen[rt].shift();return run;}
// monthly: chapters that are due become decisions; now and then a court with no saga under way begins one
export function sagasMonth(s:any,month:number){sagaHook.fn=onSagaAnswer;const w=s.world,sim=s.sim,g=sim.game;if(!SAGAS.length)return;const r=rng(w.settings.seed+'/sagas/'+month),pr=g.player&&!g.player.over?playerRoot(w,g):null;
 for(const run of runsOf(g).slice()){if(!realm(w,run.root).length){g.sagaRuns=runsOf(g).filter(x=>x!==run);continue;}if(run.due>month||run.waiting)continue;if(sovereign(w,run.place)!==run.root)run.place=capitalOf(w,g,run.root);
  const dd:any=chapterDecision(s,run,month);if(!dd)continue;g.decisions.push(dd);run.waiting=dd.id;
  if(run.root!==pr){const c=ctxOf(s,dd.place,month);const k=aiPick({options:dd.options,cat:dd.cat,id:dd.evId},c);const res=applyEvent(s,dd,k);dd.status='done';dd.chosen=k;dd.result=res;dd.resolved=sim.day;}}
 for(const rt of new Set<string>(w.provinces.map((_:any,i:number)=>sovereign(w,i)))){if(runsOf(g).some(x=>x.root===rt))continue;const chance=rt===pr?.05:.025;if(r()>chance)continue;
  const seen=g.sagaSeen?.[rt]||[],pool=SAGAS.filter(x=>x.w>0&&!seen.includes(x.id)),list=pool.length?pool:SAGAS.filter(x=>x.w>0),tot=list.reduce((t,x)=>t+x.w,0);let k=r()*tot,pick=list[0];for(const x of list){k-=x.w;if(k<=0){pick=x;break;}}
  start(s,rt,pick.id,null,month);}}
// called by applyEvent once a saga chapter is answered (by anyone: the player, the council, or a computer court)
export function onSagaAnswer(s:any,d:any,key:string){const g=s.sim.game,run=runsOf(g).find(x=>x.n===d.saga);if(run)run.waiting=0;sagaChose(s,d,key);}
// for tests: every saga can be walked to an end from any path, and its text has no empty slots
export function checkSaga(sg:Saga){const errs:string[]=[];if(sg.ch.length<1||sg.ch.length>10)errs.push(sg.id+': chapters '+sg.ch.length);if(!sg.ends.done)errs.push(sg.id+': no done ending');
 for(const k of Object.keys(sg.dials)){if(!sg.ends[k+'+']&&!sg.ends[k+'-'])errs.push(sg.id+': dial '+k+' has no ending');}
 sg.ch.forEach((vs,i)=>{if(!vs.length)errs.push(sg.id+': chapter '+(i+1)+' empty');if(vs[vs.length-1].if)errs.push(sg.id+': chapter '+(i+1)+' has no fallback version');for(const v of vs){try{holds(v.if,{},{});}catch(e:any){errs.push(sg.id+': '+e.message);}
  if(v.o.length<2||v.o.length>4)errs.push(sg.id+': chapter '+(i+1)+' needs 2-4 answers');for(const o of v.o){try{turn(o[4],{},{});}catch(e:any){errs.push(sg.id+': '+e.message);}if(o[5]&&!sg.ends[o[5]])errs.push(sg.id+': missing ending '+o[5]);
   if(!['kind','harsh','bold','cautious','neutral','devout'].includes(o[3]))errs.push(sg.id+': tone '+o[3]);}}});
 const keys=new Set<string>();const scan=(t:string)=>{for(const m of t.matchAll(/\{([a-zA-Z]+)\}/g))keys.add(m[1]);};sg.ch.flat().forEach(v=>{scan(v.t);v.o.forEach(o=>{scan(o[0]);scan(o[1]);});});Object.values(sg.ends).forEach(e=>scan(e[0]));
 for(const k of keys)if(!['p','n','ruler','faith','realm'].includes(k))for(const [vi,V] of sg.V.entries())if(V[k]===undefined)errs.push(`${sg.id}: variation ${vi} lacks {${k}}`);
 if(sg.V.length<10)errs.push(sg.id+': only '+sg.V.length+' variations');for(const e of Object.values(sg.ends))if(e[2]&&!SAGAS.some(x=>x.id===e[2]))errs.push(sg.id+': links to unknown saga '+e[2]);
 return errs;}
