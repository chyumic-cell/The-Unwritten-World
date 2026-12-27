// False flag: pay your spymaster to stage an outrage that looks like another court's work. If it holds, the victim turns on the court you framed and a war on
// the patsy costs you no infamy for a year. If it is found out, the victim turns on you, the framed court never forgives the attempt, and you may be at war.
import {openOf} from './desk.ts';
import {realm,playerRoot,capitalOf,notify,realmName} from './game.ts';
import {neighboursOfRealm,ensureWar,atWar,declareWar} from './war.ts';
import {opinion,addOpinion,warOnPlayer} from './events.ts';
import {officers,person} from './council.ts';
import {yearlyIncome} from './trade.ts';
import {met} from './sight.ts';
import {rng,clamp} from './core.ts';
import {YEAR} from './sim.ts';
export const flagCost=(s:any)=>{const pr=playerRoot(s.world,s.sim.game)!;return Math.round(120+yearlyIncome(s,pr)*.15);};
const nm=(s:any,rt:string)=>realmName(s.world,s.sim.game,rt);
export function flagView(s:any,victim:string,framed:string){const w=s.world,g=s.sim.game,pr=playerRoot(w,g)!,no=(why:string)=>({ok:false,why,risk:0});
 if(!g.player||g.player.over)return no('No campaign.');if(victim===framed||victim===pr||framed===pr)return no('Choose two other countries.');
 const x=officers(g).spymaster;if(!x)return no('You need a Spymaster to stage one.');
 if(!met(s,victim)||!met(s,framed))return no('You have not met both countries.');
 if(!neighboursOfRealm(w,victim).includes(framed))return no(`${nm(s,framed)} does not border ${nm(s,victim)}. No one would believe it.`);
 if(atWar(g,victim,framed))return no('They are already at war with each other.');
 if((g.falseFlags||[]).some((f:any)=>f.victim===victim&&f.framed===framed&&f.until>s.sim.day))return no('You have already framed them for that country.');
 const k=person(s,x.id)?.sk[3]??4,risk=clamp(.45-(k-5)*.05+(opinion(g,victim,pr)>40?-.05:0),.06,.8);
 return {ok:true,why:`Costs ${flagCost(s)} coin. About ${Math.round(risk*100)}% chance of being found out, because of your Spymaster's skill.`,risk};}
export function stageFlag(s:any,victim:string,framed:string){const v=flagView(s,victim,framed);if(!v.ok)throw Error(v.why);const w=s.world,g=s.sim.game,pr=playerRoot(w,g)!,cost=flagCost(s);
 const have=realm(w,pr).reduce((t:number,i:number)=>t+Math.max(0,g.treasury[i]),0);if(have<cost)throw Error(`That costs ${cost} coin.`);let due=cost;for(const i of [capitalOf(w,g,pr),...realm(w,pr)]){const t=Math.min(due,Math.max(0,g.treasury[i]));g.treasury[i]-=t;due-=t;if(!due)break;}
 const r=rng(w.settings.seed+'/flag/'+s.sim.day+victim+framed);g.falseFlags??=[];
 if(r()<v.risk){addOpinion(g,victim,pr,-45);addOpinion(g,framed,pr,-15);g.player.infamy=(g.player.infamy||0)+15;const msg=`Your agents were caught staging an outrage in ${nm(s,victim)} meant to be blamed on ${nm(s,framed)}. ${nm(s,victim)} (−45) and ${nm(s,framed)} (−15) will not forget it, and your name is blackened (+15 infamy).`;notify(g,s.sim,'diplomacy',g.player.prov,msg);
  if(r()<.4&&!openOf(ensureWar(g).wars).some((x:any)=>x.open&&(x.a===victim||x.b===victim))){try{declareWar(s,victim,playerRoot(s.world,g)!,'outrage');}catch{} /* a real war, so the player's pacts answer */}return msg;}
 addOpinion(g,victim,framed,-35);g.falseFlags.push({victim,framed,until:s.sim.day+YEAR});/* an outrage that holds can start a real war: more likely the more the victim now hates the court it blames */const hate=opinion(g,victim,framed),war=r()<(hate<=-30?.5:.25)&&!atWar(g,victim,framed);let fought=false;if(war){try{declareWar(s,victim,framed,'outrage');fought=true;}catch{}}const msg=`The outrage in ${nm(s,victim)} is blamed on ${nm(s,framed)}. ${nm(s,victim)} now thinks far worse of them (−35).${fought?` ${nm(s,victim)} has declared war on ${nm(s,framed)}.`:` They have not gone to war over it, yet.`} If you strike ${nm(s,framed)} within a year, other countries will not hold it against you.`;notify(g,s.sim,'diplomacy',g.player.prov,msg);return msg;}
export const framedByYou=(g:any,rt:string,day:number)=>(g.falseFlags||[]).some((f:any)=>f.framed===rt&&f.until>day);
