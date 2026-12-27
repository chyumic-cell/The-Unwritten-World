// Temporary teams own their missions. Recall, dismissal or loss of the
// seat removes live access without erasing previously dated reports.
import {playerRoot,sovereign,notify} from './game.ts';
import {atWar} from './war.ts';
import {opinion,addOpinion} from './events.ts';
import {pay,recordKnowledge,memoryAt,playerSight} from './sight.ts';
import {rng} from './core.ts';

export function embassies(s:any,rt:string){
 const w=s.world,g=s.sim.game;
 if(!g.player||g.player.over||rt!==playerRoot(w,g))return [];
 return (g.officers?.envoy?.works||[]).filter((x:any)=>x.job==='embassy'&&x.host&&x.open&&!x.end&&
  sovereign(w,x.at)===x.host&&rt!==x.host&&!atWar(g,rt,x.host)&&opinion(g,x.host,rt)>=0);
}
export function fragmentOnly(s:any,i:number){
 const g=s.sim.game;
 if(!g.fragments?.[i])return false;
 return playerSight(s)?.seen[i]?.o==='';
}
export function missionRefusal(s:any,job:string,at:number){
 const g=s.sim.game,rt=playerRoot(s.world,g),host=sovereign(s.world,at);
 if(job==='introduce')return fragmentOnly(s,at)?null:'Choose an unverified landing from a stolen chart.';
 if(job==='embassy'){
  if(fragmentOnly(s,at))return 'Make diplomatic contact first.';
  if(atWar(g,rt,host))return 'You are at war.';
  if(opinion(g,host,rt)<25)return 'The host requires an opinion of at least +25.';
 }
 return null;
}
export function missionMonth(s:any,rt:string,x:any,skill:number,done:(message:string)=>void){
 const w=s.world,g=s.sim.game,host=x.host,i=x.at,day=s.sim.day;
 if(!host||sovereign(w,i)!==host||host===rt)return done('The government at the destination changed. Your team returned.');
 if(x.job==='introduce'){
  if(!fragmentOnly(s,i))return done('The landing has already been identified.');
  if(++x.done<3)return;
  (g.knowledge[rt]??={})[i]=memoryAt(s,i);delete g.fragments[i];
  return done(`Our diplomats reached ${w.provinces[i].name}. You can now talk to the local court.`);
 }
 if(x.job==='embassy'){
  if(atWar(g,rt,host)||opinion(g,host,rt)<(x.open?0:25))
   return done(x.open?'The host expelled our embassy. Live reports have ended.':'The host declined permission to open an embassy.');
  if(!x.open&&++x.done<3)return;
  if(!pay(s,rt,x.open?3:60))return done('The embassy could not be funded. Our diplomats came home.');
  if(!x.open){
   x.open=true;recordKnowledge(s,[rt]);
   notify(g,s.sim,'diplomacy',i,`The host accepted our diplomats in ${w.provinces[i].name}. The embassy now reports on the capital and nearby districts.`);
  }
  return;
 }
 if(++x.done<6)return;
 const roll=rng(w.settings.seed+'/stolen/'+day+'/'+host+'/'+x.n);
 if(roll()<Math.max(.2,.48-.025*skill)){
  addOpinion(g,host,rt,-30);
  return done('The archive guards caught our agents copying charts. The host expelled the team. Opinion fell by 30.');
 }
 const view=playerSight(s);
 const unknown=Object.keys(g.knowledge?.[host]||{}).map(Number).filter(j=>!view?.lv[j]);
 if(!unknown.length||roll()<.25)return done('Our agents recovered an incomplete chart. Nothing new could be verified.');
 const j=unknown[Math.floor(roll()*unknown.length)];
 (g.fragments??={})[j]={o:'',n:'Unknown country',d:day,c:0};
 return done(`A stolen chart marks ${w.provinces[j].name}. We have no local contacts. Send a Foreign Ministry team to make contact.`);
}
