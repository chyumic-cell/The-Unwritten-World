// How the whole world's map changes over the centuries, with no player: how many realms, how big the largest grow,
// how many reach 30 provinces, how many break up. node tools/world-history.mjs [seed] [years]
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,advanceGame,sovereign,capitalOf} from '../src/game.ts';
const seed=process.argv[2]||'hist',years=Number(process.argv[3]||200),s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);
const rows=[];let lastStats={};const peak={};
for(let y=0;y<=years;y++){if(y)advanceGame(s,360);const w=s.world,g=s.sim.game,size={};w.provinces.forEach((p,i)=>{const r=sovereign(w,i);size[r]=(size[r]||0)+1;});
 for(const [r,n] of Object.entries(size)){const name=w.provinces[capitalOf(w,g,r)].name;if(!peak[r]||peak[r].n<n)peak[r]={n,y,name};}
 if(y%25===0){const sz=Object.values(size).sort((a,b)=>b-a),st=s.sim.stats,d=k=>(st[k]||0)-(lastStats[k]||0);
  rows.push({year:y,realms:sz.length,top:sz.slice(0,5).join('/'),'≥30':sz.filter(n=>n>=30).length,'≥10':sz.filter(n=>n>=10).length,single:sz.filter(n=>n===1).length,wars:d('war'),secessions:d('secession'),revolts:d('revolt'),deals:g.trade?.deals.length||0,sanctions:d('sanction')});lastStats={...st};}}
console.table(rows);
const big=Object.values(peak).filter(p=>p.n>=15).sort((a,b)=>b.n-a.n).slice(0,6);console.log('largest realms ever:',big.map(p=>`${p.name} ${p.n} (year ${p.y})`).join('; ')||'none reached 15');
