import {generate} from '../src/world.ts';import {initSim,validateSim} from '../src/sim.ts';
import {initGame,advanceGame,validateGame,sovereign} from '../src/game.ts';
const seed=process.argv[2]||'warrun',years=Number(process.argv[3]||60);
const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);
const t=Date.now();const realms=()=>new Set(s.world.provinces.map((_,i)=>sovereign(s.world,i))).size;
for(let y=0;y<years;y+=5){advanceGame(s,360*5);const W=s.sim.game.war,st=s.sim.stats;console.log('y'+(y+5),'realms',realms(),'wars',W.wars.length,'open',W.wars.filter(x=>x.open).length,'armies',W.armies.length,'battles',st.battle||0,'sieges',st.siege||0,'peace',st.peace||0,'fallen',W.fallen);}
const err=[...validateSim(s.world,s.sim),...validateGame(s.world,s.sim)];console.log('errors',err.slice(0,5),'ms',Date.now()-t);
const g=s.sim.game;console.log('faiths',g.faiths.length,g.faiths.map(f=>f.name+':'+g.faith.filter(x=>x===f.id).length).join(' '));
const ev=g.decisions.filter(d=>d.kind==='event');const by={};for(const d of ev)by[d.evId]=(by[d.evId]||0)+1;console.log('events',ev.length,JSON.stringify(by));
