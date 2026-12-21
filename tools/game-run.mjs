import {generate} from '../src/world.ts';import {initSim,validateSim,dateText} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,startCampaign,openDecisions,resolve,sovereign,realm} from '../src/game.ts';
const years=Number(process.argv[2]||30),count=Number(process.argv[3]||100),camp=process.argv[4]==='play';
const s={world:generate({seed:'game-run',count}),sim:null};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);
const g=s.sim.game;if(camp){const c=startCampaign(s,0,{lead:'dynasty',succ:'eldest',defense:'levy'});console.log('started',c);}
const t=performance.now();
for(let y=0;y<years;y++){advanceGame(s,360);
 for(const d of openDecisions(g)){if(g.player&&!g.player.over)resolve(s,d.id,d.options[0].key);}
 const e=[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];if(e.length){console.log('ERR year',y+1,e.slice(0,5));break;}
 if(g.player?.over){console.log('GAME OVER',g.player.reason);break;}
 if((y+1)%10===0||y===0){const roots=new Set(s.world.provinces.map((_,i)=>sovereign(s.world,i)));const pop=s.world.provinces.reduce((a,p)=>a+p.population,0);console.log('year',y+1,'pop',pop,'realms',roots.size,'events',JSON.stringify(s.sim.stats),'stab',Math.round(g.stab.reduce((a,b)=>a+b,0)/g.stab.length),'decisions',g.decisions.length);}
}
console.log('ms',Math.round(performance.now()-t));
const kinds={};for(const d of g.decisions)kinds[d.kind+':'+(d.chosen||d.status)]=(kinds[d.kind+':'+(d.chosen||d.status)]||0)+1;console.log(kinds);
