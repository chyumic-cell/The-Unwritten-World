import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,resolve,openDecisions,sovereign,realm} from '../src/game.ts';
const seed=process.argv[2]||'prun',years=Number(process.argv[3]||20);
const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);
startCampaign(s,Number(process.argv[4]||5),{lead:'dynasty',succ:'ability',defense:'levy'});
const per=[];let total=0;
for(let y=0;y<years&&!s.sim.game.player.over;y++){let n=0;for(let m=0;m<12;m++){advanceGame(s,30);for(const d of openDecisions(s.sim.game)){if(d.prov!==s.sim.game.player.prov&&sovereign(s.world,d.prov)!==sovereign(s.world,s.sim.game.player.prov))continue;n++;const k=d.options[0].key;try{resolve(s,d.id,k);}catch(e){}}}per.push(n);total+=n;}
const g=s.sim.game;console.log('decisions per year',per.join(' '),'total',total,'over',g.player.over,g.player.reason||'');
console.log('realm size',realm(s.world,sovereign(s.world,g.player.prov)).length,'wars',g.war.wars.length,'faiths',g.faiths.length,'notices',g.notices.length);
console.log('errors',[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)].slice(0,5));
