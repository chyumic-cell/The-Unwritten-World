// The first minute, and what makes a campaign one's own: a crisis on the first night, one rival with a face and a grudge,
// the firsts worth a cheer, and a line that says what is coming next.
import {rng} from './core.js';import {playerRoot,realm,realmName,capitalOf,sovereign,notify} from './game.js';import {ensureWar,neighboursOfRealm,siegeView} from './war.js';import {addOpinion,opinion} from './events.js';import {guardsOf} from './rivals.js';import {ensureTrade} from './trade.js';
const MONTH=30,YEAR=360,n0=(n       )=>Math.round(n).toLocaleString('en-US');
                                                                                                            
const chief=(s    ,rt       )=>{const w=s.world,g=s.sim.game,l=s.sim.leaders[w.provinces[capitalOf(w,g,rt)].id];return l?s.sim.people[l.id-1]:null;};
// Each beginning: what they did, why they hold it against you, and what the bold answer is.
const SCENES=[
 {why:'the pump on the old pipeline',text:(q       ,t       )=>`The first night, and the taps run dry. A voice on the emergency band: “This is ${q}, ${t}. The pump on the old pipeline is ours. Your town drank from it for years and never paid.”`,hit:'Take the pump at night',hitText:'Your people drive out with the lights off and come back with the pump and its fuel.',done:(q       )=>`Your people brought the pump home before dawn. ${q} heard about it on the radio.`},
 {why:'the stolen fuel trucks',text:(q       ,t       )=>`Engines in the dark: pickup trucks are at your fuel store. Over the radio, ${q} of ${t} does not even pretend: “You have fuel, we have guns. Share, or we come back every week.”`,hit:'Chase them and take their trucks',hitText:'Your drivers know the roads better than theirs.',done:(q       )=>`You caught them at the bridge and took two of their trucks. ${q} will not forget it.`},
 {why:'the town that was promised to them',text:(q       ,t       )=>`Before you have slept one night in office, ${q} of ${t} speaks to your people over the loudspeakers at the border: “That town was promised to my family. Whoever sits there sits in my chair.”`,hit:'Cut their loudspeakers and take the generator',hitText:'The generator is worth good coin, and your town will sleep.',done:(q       )=>`The loudspeakers are silent and their generator lights your clinic. ${q} swore on the radio to get it back.`},
 {why:'the relief convoy',text:(q       ,t       )=>`A relief convoy meant for your town was stopped on the road. ${q} of ${t} is on the radio: “It drove through my land, so it is mine. You can buy it back.”`,hit:'Take the convoy back',hitText:'It is guarded by a handful of men who would rather be at home.',done:(q       )=>`Your people drove the convoy home with a few of the guards' rifles besides. ${q} calls you a thief to anyone who will listen.`}];
/** The neighbour who will be the player's rival: close, about as strong, led by somebody. */
function pickRival(s    ,pr       ,not        )            {const w=s.world,g=s.sim.game,size=(r       )=>realm(w,r).reduce((t       ,i       )=>t+w.provinces[i].population,0),me=size(pr);
 return neighboursOfRealm(w,pr).filter((r       )=>r!==not&&chief(s,r)).map((r       )=>({r,v:Math.abs(Math.log(size(r)/Math.max(1,me)))+opinion(g,pr,r)/60})).sort((a    ,b    )=>a.v-b.v||(a.r<b.r?-1:1))[0]?.r??null;}
const adopt=(s    ,rt       ,why       )=>{const q=chief(s,rt) ;return s.sim.game.player.nemesis={root:rt,cap:capitalOf(s.world,s.sim.game,rt),person:q.id,name:`${q.n} ${q.f}`,why,since:s.sim.day,spoke:s.sim.day}           ;};
/** The first night of a new campaign. Asked for by the screen when the player has founded the country. */
export function firstNight(s    ){const w=s.world,g=s.sim.game,p=g.player;if(!p||p.nemesis||g.firstNight)return null;const pr=playerRoot(w,g) ,rt=pickRival(s,pr);if(!rt)return null;const sc=Math.floor(rng(w.settings.seed+'/first/'+p.prov)()*SCENES.length),S=SCENES[sc],v=adopt(s,rt,S.why);g.firstNight=1;
 const pop=w.provinces[p.prov].population,coin=Math.max(60,Math.round(Math.min(pop*.06,Math.max(0,g.treasury[p.prov])*.2)/10)*10);
 g.decisions.push({id:g.nextDecision++,kind:'opening',scene:sc,prov:p.prov,from:rt,coin,day:s.sim.day,deadline:s.sim.day+MONTH,status:'open',text:S.text(v.name,realmName(w,g,rt)),options:[
  {key:'hit',label:S.hit,detail:`${S.hitText} +${n0(coin)} coin, +3 stability. ${v.name} will hate you (opinion −35).`},
  {key:'pay',label:`Pay ${n0(coin)} coin`,detail:`Two years of peace with ${realmName(w,g,rt)} and a better opinion (+10). Your people grumble (−3 stability).`},
  {key:'stand',label:'Stand your ground',detail:`You give nothing and take nothing. Your people like it (+6 stability). Opinion −15.`}]});return v;}
export function resolveOpening(s    ,d    ,key       )       {const w=s.world,g=s.sim.game,pr=playerRoot(w,g) ,i=d.prov,name=g.player?.nemesis?.name||'Your rival',st=(n       )=>{g.stab[i]=Math.max(0,Math.min(100,g.stab[i]+n));};if(!realm(w,d.from).length)return 'That country no longer exists.';
 if(key==='hit'){g.treasury[i]+=d.coin;st(3);addOpinion(g,pr,d.from,-35);return SCENES[d.scene].done(name);}
 if(key==='pay'){const c=Math.min(d.coin,Math.max(0,g.treasury[i]));g.treasury[i]-=c;st(-3);addOpinion(g,pr,d.from,10);(g.treaties??={})[d.from]=Math.max(g.treaties[d.from]||0,s.sim.day+YEAR*2);return `You paid ${n0(c)} coin. ${name} keeps the peace, for two years.`;}
 st(6);addOpinion(g,pr,d.from,-15);return `You told ${name} no, over an open channel. Your whole town heard it.`;}
const SAYS=[(n       ,y       )=>`${n} on the radio: “I have not forgotten ${y}.”`,(n       ,y       )=>`${n} told a crowd that ${y} will be settled in this lifetime.`,(n       ,y       )=>`A song about you is going round across the border. It is about ${y}, and ${n} paid for it.`];
const now=(g    ,f              )=>f(g.notices[g.notices.length-1]);
/** Once a month: the rival grows old, dies, falls or is beaten, and is never quite silent. */
export function nemesisMonth(s    ){const w=s.world,g=s.sim.game,p=g.player;if(!p||p.over||!p.nemesis)return;const pr=playerRoot(w,g) ,v        =p.nemesis,day=s.sim.day;
 if(v.root===pr||!realm(w,v.root).length){const by=sovereign(w,v.cap);p.beaten=[...(p.beaten||[]),{name:v.name,day,by:by===pr?'you':realmName(w,g,by)}].slice(-8);
  if(by===pr||v.root===pr){notify(g,s.sim,'first',v.cap,`You have beaten your rival. The country of ${v.name} is yours, and ${v.why} is settled at last. +8 stability everywhere.`);now(g,n=>n.urgent=true);for(const i of realm(w,pr))g.stab[i]=Math.min(100,g.stab[i]+8);}
  else notify(g,s.sim,'rival',v.cap,`Your rival ${v.name} has fallen, and not to you: ${realmName(w,g,by)} holds the town now.`);
  const next=pickRival(s,pr);if(next){const x=adopt(s,next,'the land between you');notify(g,s.sim,'rival',x.cap,`${x.name} of ${realmName(w,g,next)} is your rival now. The quarrel is about ${x.why}.`);}else delete p.nemesis;return;}
 v.cap=capitalOf(w,g,v.root);const q=chief(s,v.root);if(q&&q.id!==v.person){const old=v.name;v.person=q.id;v.name=`${q.n} ${q.f}`;notify(g,s.sim,'rival',v.cap,`Your rival ${old} no longer rules. ${v.name} has taken over, and the quarrel with it: ${v.why}.`);v.spoke=day;return;}
 if(day-v.spoke>=YEAR*2&&opinion(g,pr,v.root)<25){v.spoke=day;const r=rng(w.settings.seed+'/says/'+day);addOpinion(g,pr,v.root,-3);notify(g,s.sim,'rival',v.cap,SAYS[Math.floor(r()*SAYS.length)](v.name,v.why));}}
export const rivalOf=(s    ,rt       )             =>{const v=s.sim.game.player?.nemesis;return v&&v.root===rt?v:null;};

// ---- the firsts: each is cheered once in a campaign ---------------------------------------------------------------------------
                                                                                       
const kids=(s    )=>{const l=s.sim.leaders[s.world.provinces[s.sim.game.player.prov].id],q=l?s.sim.people[l.id-1]:null;return q?q.ch.map((id       )=>s.sim.people[id-1]).filter((k    )=>k&&k.b>=s.sim.game.player.since):[];};
const FIRSTS        =[
 {key:'pact',done:(s,pr)=>guardsOf(s.sim.game,pr,s.sim.day).length>0,text:(s,pr)=>`Your first sworn friend: ${realmName(s.world,s.sim.game,guardsOf(s.sim.game,pr,s.sim.day)[0])} will fight for you, and you for them.`},
 {key:'trade',done:(s,pr)=>ensureTrade(s.sim.game).deals.some((d    )=>d.a===pr||d.b===pr),text:()=>'Your first trade pact. Trucks from another country are parked in your market for the first time since the old world fell.'},
 {key:'town',done:(s,pr)=>realm(s.world,pr).length>1,text:()=>'Your first new town. You rule more than the place you were born to; from here on it is a country.'},
 {key:'child',done:s=>kids(s).length>0,text:s=>`${kids(s)[0].n} is born, the first child of your reign. Somebody to leave all this to.`},
 {key:'war',done:(s,pr)=>ensureWar(s.sim.game).wars.some((x    )=>!x.open&&(x.a===pr&&x.score>=20||x.b===pr&&x.score<=-20)),text:()=>'Your first war is won. People you have never met have started to say your name carefully.'},
 {key:'ten',done:(s,pr)=>realm(s.world,pr).length>=10,text:()=>'Ten towns. From the roof of the radio mast nobody can see the end of your country any more.'},
 {key:'heir',done:s=>(s.sim.game.player.generation||1)>1,text:()=>'The second ruler of your line. The hardest thing a new country can do is outlive the one who began it, and yours has.'}];
export function firstsMonth(s    ){const g=s.sim.game,p=g.player;if(!p||p.over)return;const pr=playerRoot(s.world,g) ;
 if(!p.firsts){p.firsts={};for(const f of FIRSTS)if(f.done(s,pr))p.firsts[f.key]=0;/* a game from before this, or a start that already has it */return;}
 for(const f of FIRSTS)if(p.firsts[f.key]===undefined&&f.done(s,pr)){p.firsts[f.key]=s.sim.day;for(const i of realm(s.world,pr))g.stab[i]=Math.min(100,g.stab[i]+3);notify(g,s.sim,'first',p.prov,f.text(s,pr)+' +3 stability.');now(g,n=>n.urgent=true);return;}}

// ---- what is coming next --------------------------------------------------------------------------------------------------------
export function comingUp(s    )                                                       {const w=s.world,g=s.sim.game,p=g.player;if(!p||p.over)return null;const pr=playerRoot(w,g) ,day=s.sim.day,L                                                    =[],when=(d       )=>d<=1?'tomorrow':d<60?`in ${Math.ceil(d)} days`:d<YEAR?`in ${Math.round(d/MONTH)} months`:'';
 for(const a of ensureWar(g).armies){if(a.owner!==pr||a.path.length)continue;const v=siegeView(s,a);if(v.state==='running'&&v.days>0&&v.days<YEAR)L.push({text:`${w.provinces[a.at].name} falls to you ${when(v.days)}.`,button:'See the siege',go:'army:'+a.id,days:v.days});}
 const l=s.sim.leaders[w.provinces[p.prov].id],me=l?s.sim.people[l.id-1]:null;for(const id of me?.ch||[]){const q=s.sim.people[id-1];if(!q||q.d!==null||q.x)continue;const d=q.b+18*YEAR-day;if(d>0&&d<YEAR)L.push({text:`Your child ${q.n} comes of age ${when(d)}.`,button:'Family',go:'tab:family',days:d});}
 for(const [rt,t] of Object.entries(g.treaties||{})                     ){const d=t-day;if(d>0&&d<MONTH*4&&realm(w,rt).length&&neighboursOfRealm(w,pr).includes(rt))L.push({text:`Your treaty with ${realmName(w,g,rt)} ends ${when(d)}.`,button:'Diplomacy',go:'tab:diplomacy:Countries you know',days:d});}
 for(const x of g.guards||[]){const o=x.a===pr?x.b:x.b===pr?x.a:null,d=x.until-day;if(o&&d>0&&d<MONTH*4&&realm(w,o).length)L.push({text:`Your defence pact with ${realmName(w,g,o)} ends ${when(d)}.`,button:'Diplomacy',go:'tab:diplomacy:Countries you know',days:d});}
 return L.sort((a,b)=>a.days-b.days)[0]??null;}
