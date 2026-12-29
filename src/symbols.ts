// What is happening where, as map symbols. Every marker is derived from real simulation state; nothing decorative.
// `sign` is the short wording written beside a symbol: only things that are yours, or need you, carry one.
import {openOf} from './desk.ts';
import {playerSight} from './sight.ts';
import {realm,playerRoot,sovereign,capitalOf,realmName} from './game.ts';
import {adjacency} from './sim.ts';
import {nationalColor,clamp} from './core.ts';
import {legOf,atWar} from './war.ts';import {lordOf} from './deals.ts';import {isSea} from './sea.ts';import {wayIndex} from './ways.ts';
import {SEATS,placed,teamsOf} from './council.ts';
export type Marker={siege?:boolean;way?:number;to?:number;prog?:number;sea?:boolean;motor?:boolean;str?:number;prov:number;kind:string;title:string;detail:string;color:string;count?:number|string;armyId?:number;fighting?:boolean;mine?:boolean;sign?:string};
// What each symbol means, in the words of the key beside the map.
export const MEANING:Record<string,string>={seat:'Seat of a ruler',army:'Army and its soldiers',decision:'Needs your answer',raid:'Raiders',battle:'Battle fought',siege:'Held by an enemy army',unrest:'People are angry',hunger:'Food is short',spy:'Paid spy',...Object.fromEntries(Object.entries(SEATS).map(([k,d])=>[k,d.ministry]))};
export const SIDE={mine:'#2f6fe0',enemy:'#e0302c',ally:'#9b4fd6',other:'#f08a24'};
export function markersFor(s:any):Marker[]{
 const w=s.world,sim=s.sim,g=sim.game,out:Marker[]=[],adj=adjacency(w),n=w.provinces.length,pl=g.player&&!g.player.over;
 let mine=new Set<number>(),known=new Set<number>();
 if(pl){const rl=realm(w,playerRoot(w,g));mine=new Set(rl);known=new Set(rl);for(const i of rl)for(const j of adj[i])known.add(j);}
 const sight=playerSight(s),sees=(i:number)=>!sight||sight.lv[i]===2,knows=(i:number)=>!sight||sight.lv[i]>0&&!sight.stale[i];void known;
 const seen=new Set<number>();
 for(let i=0;i<n;i++){const p=w.provinces[i],root=sovereign(w,i);
  if(capitalOf(w,g,root)===i&&(realm(w,root).length>1||mine.has(i))&&knows(i)&&!seen.has(i)){seen.add(i);out.push({prov:i,kind:'seat',title:'Seat of '+w.nodes[root].name,detail:`${realm(w,root).length} provinces. ${mine.has(i)?'Your capital.':'Capital of a foreign country.'}`,color:'#e2c28a'});}
  if(!sees(i))continue;
  const months=g.food[i]/Math.max(1,p.population),exact=!g.player||mine.has(i);
  if(months<1.5)out.push({prov:i,kind:'hunger',title:'Food shortage',sign:mine.has(i)?'Food is short':undefined,detail:exact?`Grain for ${months.toFixed(1)} months in ${p.name}.`:`${p.name} looks short of food (estimate).`,color:'#e0a040'});
  if(g.stab[i]<35)out.push({prov:i,kind:'unrest',title:'Unrest',sign:mine.has(i)?'People are angry':undefined,detail:exact?`Stability ${Math.round(g.stab[i])}% in ${p.name}.`:`${p.name} appears restless (estimate).`,color:'#e0505a'});}
 for(const x of g.spies||[])if(pl&&x.owner===playerRoot(w,g)&&!x.who)out.push({prov:x.at,kind:'spy',sign:x.path.length?'Spy on the road':'Your spy',title:'Your spy',detail:x.path.length?`On the way to ${sight&&!sight.lv[x.target]?'unexplored land':w.provinces[x.target].name}.`:`Watching ${w.provinces[x.at].name}.`,color:'#c9a6f2'});
 if(pl)for(const q of placed(s)){const def=SEATS[q.key],where=sight&&!sight.lv[q.at]?'unexplored land':w.provinces[q.at].name;out.push({prov:q.at,kind:q.key,sign:(q.work.own?'Unordered: ':'')+(q.work.end?'Packing up':q.waiting?'Getting ready':q.moving?'Agent on the road':q.job.sign),title:def.ministry+': '+q.job.label.toLowerCase(),detail:`${q.work.at<0?'For the whole country, from your capital':q.moving?'On the way, now at '+where:'In '+where}. ${q.job.text}${q.work.job==='claim'?` ${Math.round(q.work.done)}% done.`:''} The ministry has ${g.officers[q.key].works.length} of ${teamsOf(s,q.key)} teams at work.`,color:q.work.own?'#ff6b6b':def.color});}
 for(const d of g.decisions){if(d.status!=='open')continue;if(g.player&&!mine.has(d.prov))continue;out.push({prov:d.prov,kind:d.kind==='raid'?'raid':'decision',title:d.kind==='raid'?'Raiders':'Decision waiting',sign:pl?(d.kind==='raid'?'Raiders':'Needs your answer'):undefined,detail:d.text,color:d.kind==='raid'?'#e07a5f':'#f2c14e'});}
 const W=g.war;if(W){const me=pl?playerRoot(w,g):null,foes=me?openOf(W.wars).filter((x:any)=>x.open&&(x.a===me||x.b===me)).map((x:any)=>x.a===me?x.b:x.a):[];
  /* Armies in the colour of their side: blue yours, red at war with you, purple your allies, orange everyone else. */
  const hexOf=(rt:string)=>!me?'#'+nationalColor(w.nodes[rt].color).map((v:number)=>Math.round(v).toString(16).padStart(2,'0')).join(''):rt===me?SIDE.mine:atWar(g,me,rt)?SIDE.enemy:(lordOf(g,rt)===me||lordOf(g,me)===rt||(g.treaties?.[rt]||0)>sim.day||foes.some((f:string)=>atWar(g,rt,f)))?SIDE.ally:SIDE.other;
  for(const a of W.armies){const own=!!pl&&a.owner===playerRoot(w,g);if(!own&&!sees(a.at))continue;const cn=realmName(w,g,a.owner),exact=own||!g.player;
   out.push({prov:a.at,kind:'army',armyId:a.id,fighting:!!(W.fights?.[a.at]&&!W.fights[a.at].over&&sim.day-W.fights[a.at].last<=2)||W.battles.some((b:any)=>b.prov===a.at&&sim.day-b.day<=1),mine:own,title:a.name,detail:`${exact?a.str:'About '+Math.round(a.str/10)*10} soldiers of ${cn}${a.path.length?', marching':a.siege>0?', besieging':''}.`,color:hexOf(a.owner),count:exact?a.str:'~'+Math.round(a.str/10)*10,siege:!a.path.length&&a.siege>0&&sovereign(w,a.at)!==a.owner,way:a.way??wayIndex(w,g,a.owner),str:a.str,motor:!!a.motor&&!a.dry,...(a.path.length?(()=>{const prog=clamp(1-a.left/Math.max(1,legOf(w,a)));return {to:a.path[0],prog,sea:isSea(w,a.at,a.path[0])&&prog>.1&&prog<.95};})():{})});}
  for(const b of W.battles)if(sees(b.prov))out.push({prov:b.prov,kind:'battle',title:'Battle',detail:`A battle was fought at ${w.provinces[b.prov].name}; ${b.dead} soldiers fell.`,color:'#e0505a'});
  for(const [p,o] of Object.entries(W.occ)){if(sees(Number(p)))out.push({prov:Number(p),kind:'siege',title:'Occupied',sign:mine.has(Number(p))?'Enemy holds it':undefined,detail:`${w.provinces[Number(p)].name} is held by the army of ${realmName(w,g,o as string)}. It passes to the besieger within days.`,color:hexOf(o as string)});}}
 return out;}
/** Seen from far away, your own armies that stand close together are drawn as one, with all their soldiers counted. One that is marching, fighting, besieging or chosen stays itself. */
export function groupHosts(hosts:any[],pos:(m:any)=>[number,number],near:number,chosen:number|null):any[]{const out:any[]=[],heads:{m:any;x:number;y:number}[]=[];
 for(const m of [...hosts].sort((a,b)=>(b.str||0)-(a.str||0))){if(!m.mine||m.to!==undefined||m.fighting||m.siege||m.sea||m.armyId===chosen){out.push(m);continue;}
  const [x,y]=pos(m),h=heads.find(h=>Math.hypot(h.x-x,h.y-y)<near);if(h){h.m.str+=m.str||0;h.m.count=h.m.str;h.m.group=(h.m.group||1)+1;}else{const c={...m,str:m.str||0};heads.push({m:c,x,y});out.push(c);}}
 return out;}
