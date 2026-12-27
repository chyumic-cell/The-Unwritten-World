import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,resolve,openDecisions,sovereign} from '../src/game.ts';
import {goalView} from '../src/goals.ts';
const s={world:generate({seed:'goal1',count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);startCampaign(s,5,{lead:'dynasty',succ:'ability',defense:'levy'});
for(let m=0;m<12*12&&!s.sim.game.player.over;m++){advanceGame(s,30);for(const d of openDecisions(s.sim.game)){if(d.prov!==s.sim.game.player.prov)continue;try{resolve(s,d.id,d.options?.[Math.floor(Math.random()*0)]?.key??'a');}catch(e){try{resolve(s,d.id,d.options[0].key);}catch(e2){}}}}
const v=goalView(s);console.log('years',(s.sim.day/360).toFixed(1),'over',s.sim.game.player.over);console.log(v&&v.active.map(a=>a.title+' '+Math.round(a.cur)+'/'+Math.round(a.target)).join(' | '));console.log('done',v&&v.done.map(d=>d.title).join(', '));
console.log('errors',[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)].slice(0,3));
