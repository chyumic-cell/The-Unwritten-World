// Do the twenty ways of war stay fair? Runs AI-only worlds and counts, for each way, battles won and lost and
// provinces held at the start and the end. node tools/ways-run.mjs [worlds] [years]
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';import {initGame,advanceGame,sovereign,realm} from '../src/game.ts';
import {WAYS,wayIndex} from '../src/ways.ts';
const [,,N='8',Y='120']=process.argv,T=WAYS.map(v=>({name:v.name,won:0,lost:0,start:0,end:0,realms:0}));
for(let k=0;k<Number(N);k++){const s={world:generate({seed:'ways'+k,count:100})};s.sim=initSim(s.world,15);const g=s.sim.game=initGame(s.world,s.sim);
 const held=()=>{const out=new Array(20).fill(0);for(let i=0;i<s.world.provinces.length;i++)out[wayIndex(s.world,g,sovereign(s.world,i))]++;return out;};
 held().forEach((n,i)=>T[i].start+=n);let seen=0;
 for(let d=0;d<Number(Y)*12;d++){advanceGame(s,30);const B=g.war?.battles||[];for(const b of B){if(b.day<=seen)continue;T[wayIndex(s.world,g,b.winner)].won++;T[wayIndex(s.world,g,b.loser)].lost++;}seen=s.sim.day;}
 held().forEach((n,i)=>T[i].end+=n);console.error('world',k,'done');}
console.log('way                  won  lost  win%   start  end');for(const t of T)console.log(t.name.padEnd(20),String(t.won).padStart(4),String(t.lost).padStart(5),String(t.won+t.lost?Math.round(100*t.won/(t.won+t.lost)):'-').padStart(5),String(t.start).padStart(7),String(t.end).padStart(5));
