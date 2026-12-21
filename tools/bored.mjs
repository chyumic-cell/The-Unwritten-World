// A bored player: tracks, per day, whether anything demanded attention; reports dead stretches and repetition.
import {generate} from '../src/world.ts';import {initSim} from '../src/sim.ts';
import {initGame,advanceGame,startCampaign,resolve,openDecisions,sovereign,realm} from '../src/game.ts';
const seed=process.argv[2]||'bored',years=Number(process.argv[3]||30);
const s={world:generate({seed,count:100})};s.sim=initSim(s.world,15);s.sim.game=initGame(s.world,s.sim);
startCampaign(s,5,{lead:'dynasty',succ:'ability',defense:'levy'});
const handled=new Set();const g=s.sim.game;const seen=new Map(),by=[];let lastEvt=0,gaps=[],noticeDays=[],decDays=[];let nSeen=0;
for(let day=0;day<years*360&&!g.player.over;day+=5){advanceGame(s,5);
 for(const d of openDecisions(g)){if(d.prov!==g.player.prov&&sovereign(s.world,d.prov)!==sovereign(s.world,g.player.prov))continue;if(handled.has(d.id))continue;handled.add(d.id);decDays.push(s.sim.day);const k=d.evId||d.kind;seen.set(k,(seen.get(k)||0)+1);try{resolve(s,d.id,0);}catch(e){}}
 while(nSeen<g.notices.length){const n=g.notices[nSeen++];if(n.day!==undefined||true)noticeDays.push(s.sim.day);}
}
const ev=[...new Set([...decDays,...noticeDays])].sort((a,b)=>a-b);const gap=[];for(let i=1;i<ev.length;i++)gap.push(ev[i]-ev[i-1]);
gap.sort((a,b)=>a-b);const med=gap[gap.length>>1]||0,max=gap[gap.length-1]||0,p90=gap[Math.floor(gap.length*.9)]||0;
const yrs=s.sim.day/360;const perYearDec=decDays.length/yrs,perYearNot=noticeDays.length/yrs;
const dead=gap.filter(x=>x>=45).length;
console.log({years:+yrs.toFixed(1),over:g.player.over,decPerYear:+perYearDec.toFixed(1),noticePerYear:+perYearNot.toFixed(1),medianGapDays:med,p90GapDays:p90,maxGapDays:max,gapsOver45d:dead});
const top=[...seen.entries()].sort((a,b)=>b[1]-a[1]);console.log('distinct decision kinds',seen.size,'top',top.slice(0,6).map(x=>x.join(':')).join(' '),'rare',top.slice(-4).map(x=>x.join(':')).join(' '));
console.log('realm provs',realm(s.world,sovereign(s.world,g.player.prov)).length,'wars involving player',g.war.wars.length);
// what does a player have to *do* when no decision: count own actions available
console.log('open goals/objectives field present:',!!g.goals||!!g.player.goals||!!g.player.ambition);
