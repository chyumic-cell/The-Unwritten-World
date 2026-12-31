// What a service does years from now. Two things that no court can work out beforehand:
// - everything leans on everything else: what a town has had for years (its schools, its clean water, its heavy taxes, its
//   hunger) makes its other services work better or worse. Schools today mean better hospitals and workshops tomorrow.
// - nothing turns out quite as planned: over the years each service of each town does up to 40% better or worse than was hoped.
// The court is told what helps what, and whether something turned out well or badly, but never the figures.
import {clamp,rng} from './core.js';
export const SWING=.4;
/** giver -> what it helps (or, below zero, harms) when a town has had it for years. */
export const LINKS                                     ={
 schools:{health:.12,industry:.14,scholars:.18,courts:.07,farms:.06,markets:.06},
 scholars:{health:.1,industry:.1,water:.07,heralds:.06,temples:-.05},
 health:{schools:.09,industry:.08,farms:.07,relief:.05},
 water:{health:.12,housing:.08,markets:.05},
 police:{markets:.1,housing:.06,culture:.06,settlers:.06},
 courts:{police:.1,markets:.08,industry:.06,heralds:.05},
 relief:{police:.08,health:.06,schools:.06},
 housing:{settlers:.12,health:.06,culture:.05,walls:.04},
 markets:{industry:.08,farms:.08,culture:.06,courts:.03},
 farms:{relief:.09,health:.05,markets:.07},
 industry:{markets:.08,walls:.1,housing:.06,water:-.07},
 settlers:{industry:.07,farms:.06,housing:-.05,police:-.05},
 culture:{heralds:.08,temples:.06,schools:.05,settlers:.05},
 temples:{relief:.09,culture:.05,courts:.04,scholars:-.05},
 walls:{police:.06,settlers:.05,markets:-.03},
 heralds:{courts:.05,police:.05,settlers:.05},
 // and what is not a service: years of heavy taxes, of calm streets, of full or empty barns
 tax:{markets:-.12,industry:-.1,housing:-.08,settlers:-.1,farms:-.06},
 calm:{schools:.05,markets:.06,industry:.05,courts:.06,temples:.04,heralds:.05},
 food:{health:.07,schools:.06,police:.05,industry:.04}};
const KEYS=Object.keys(LINKS).filter(k=>!['tax','calm','food'].includes(k)),AT=new Map(KEYS.map((k,n)=>[k,n]));
const FROM                                 ={};for(const [a,L] of Object.entries(LINKS))for(const [b,v] of Object.entries(L))(FROM[b]??=[]).push([a,v]);
/** A little less than was promised where nothing stands behind it, clearly more where everything does. */
const ALONE=.84;
                                                  const ROWS=new WeakMap           ();
const luckAt=(s    ,i       ,era       )=>{const r=rng(`${s.world.settings?.seed}/${s.sim.game.player?.id??''}/turns/${i}/${era}`);return KEYS.map(()=>(r()*2-1)*SWING);};
const ERA=84;/* months from one turn of fortune to the next */
function row(s    ,i       )    {const g=s.sim.game,B=g.budgets,turn=B.turn||0;let R=ROWS.get(g);if(!R)ROWS.set(g,R=[]);const had=R[i];if(had&&had.turn===turn)return had;
 const D=B.deep||{},t=(turn+i*11)/ERA,e=Math.floor(t),u=t-e,m=u*u*(3-2*u),link         =[],tie         =[];let a              =null,z              =null;
 KEYS.forEach((k,n)=>{let v=ALONE;for(const [f,w] of FROM[k]||[]){const d=D[f]?.[i]||0;v+=w*(AT.has(f)?Math.min(1,d*1.7):d);}v=clamp(v,.6,1.45);link.push(v);
  const old=D[k]?.[i]||0,ripe=old>.004?clamp(old/Math.max(.05,B.stock?.[k]?.[i]||0),0,1):0;if(ripe&&!a){a=luckAt(s,i,e);z=luckAt(s,i,e+1);}tie.push(ripe?v*(1+(a [n]+(z [n]-a [n])*m)*ripe):v);});
 return R[i]={link,tie,turn};}
/** How well a service works here as the court can judge it: with what stands behind it, but not how it will turn out. */
export const linkOf=(s    ,k       ,i       )=>s.sim.game.budgets?row(s,i).link[AT.get(k) ]:1;
/** How well it really works. */
export const tieOf=(s    ,k       ,i       )=>s.sim.game.budgets?row(s,i).tie[AT.get(k) ]:1;
/** Once a month, after the services were paid: the years settle in. */
export function ripplesMonth(s    ){const w=s.world,g=s.sim.game,B=g.budgets,D=(B.deep??={}),n=w.provinces.length;
 for(const k of Object.keys(LINKS)){const A=(D[k]??=[]);while(A.length<n)A.push(0);}
 const step=(A         ,i       ,to       ,up       ,down       )=>{const v=A[i]+(to-A[i])/(Math.abs(to)>Math.abs(A[i])?up:down);A[i]=Math.abs(v)<.0005?0:Math.round(v*1e4)/1e4;};
 for(let i=0;i<n;i++){for(const k of KEYS)step(D[k],i,B.stock[k]?.[i]||0,60,45);const months=g.food[i]/Math.max(1,w.provinces[i].population);
  step(D.tax,i,clamp((g.tax[i]-.15)/.2,-.6,1),36,36);step(D.calm,i,clamp(((g.stab[i]??50)-55)/40,-1,1),36,36);step(D.food,i,months<1?-1:months<2?-.5:clamp((months-2)/6,0,1),36,24);}
 B.turn=(B.turn||0)+1;}
/** What a service helps and harms over the years, by key. */
export const helpsOf=(k       )=>({up:Object.entries(LINKS[k]||{}).filter(x=>x[1]>0).map(x=>x[0]),down:Object.entries(LINKS[k]||{}).filter(x=>x[1]<0).map(x=>x[0])});
/** How it turned out against the plan, once it has stood for years: never a figure. */
export function turnedOut(s    ,k       ,at         )                    {const P=s.world.provinces;let t=0,n=0;for(const i of at){t+=(tieOf(s,k,i)/linkOf(s,k,i)-1)*P[i].population;n+=P[i].population;}const x=n?t/n:0;return x>.12?'better':x<-.12?'worse':'';}
/** A figure as officials report it: never more than a tenth off, the same all year, and rounded. */
export function guess(s    ,x       ,tag       )       {if(!x)return 0;const v=x*(1+(rng(`${s.world.settings?.seed}/guess/${tag}/${Math.floor(s.sim.day/360)}`)()*2-1)*.095),a=Math.abs(v),to=a>=1000?50:a>=200?10:a>=100?5:1;return Math.round(v/to)*to;}
