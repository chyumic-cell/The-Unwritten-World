// A realm's political id changes when it unites with another. Everything that remembers a realm by id (opinions,
// truces, wars, armies, treaties, trade, the coalition) must follow it, or a conqueror's past is wiped clean each time
// it annexes someone. `rekeyRealm` renames `from` to `to`; `absorbRealm` folds a realm that no longer exists into its
// new owner: its soldiers serve on, its wars end, and the opinions others held of it are forgotten.
const swap=(m:any,a:string,b:string)=>{if(m&&m[a]!==undefined){if(m[b]===undefined)m[b]=m[a];delete m[a];}};
// The faith book names countries in many places (standing with the clergy, sides in a quarrel, missions, demands), often as one part
// of a longer key such as "g12|3". Every one of them is renamed, whatever its shape; what is written in the history log stays.
const part=(k:string,a:string,b:string)=>k.includes(a)?k.split(/([|>:])/).map(x=>x===a?b:x).join(''):k;
function rename(o:any,a:string,b:string,deep=0){if(!o||typeof o!=='object'||deep>6||ArrayBuffer.isView(o))return;
 for(const k of Object.keys(o)){const v=o[k];if(typeof v==='string'){if(v===a)o[k]=b;}else rename(v,a,b,deep+1);if(Array.isArray(o))continue;const n=part(k,a,b);if(n!==k){if(o[n]===undefined)o[n]=o[k];delete o[k];}}}
export function rekeyRealm(g:any,from:string,to:string){if(from===to)return;
 {const R=g.rel;if(R)for(const k of Object.keys(R))if(!['log','f','tot','prev','inst'].includes(k))rename(R[k],from,to);}
 // what belongs to the country itself: its budget, its people on the way to citizenship, the stories it has already had
 for(const m of [g.aiGiftAt,g.budgets?.ai,g.growth?.ai,g.cityCustoms,g.moodRuler,g.storySeen,g.sagaSeen])swap(m,from,to);
 for(const x of Object.values(g.citMix||{}) as any[])if(x.of===from)x.of=to;
 for(const i of Object.keys(g.held||{}))if(g.held[i]===from)g.held[i]=to;for(const L of Object.values(g.past||{}) as any[])for(const x of L||[])if(x.r===from)x.r=to;
 for(const x of g.war?.wars||[])swap(x.rally,from,to);for(const f of g.faiths||[])if(f.leader?.from===from)f.leader.from=to;
 for(const K of Object.values(g.knowledge||{}) as any[])for(const i in K)if(K[i]?.o===from)K[i].o=to;
 if(g.pairTrade&&Object.keys(g.pairTrade).some(k=>k.split('|').includes(from))){const P:any={};for(const k of Object.keys(g.pairTrade)){const q=k.split('|').map(x=>x===from?to:x).sort();if(q[0]!==q[1])P[q.join('|')]=(P[q.join('|')]||0)+g.pairTrade[k];}g.pairTrade=P;/* a new list, so nobody answers from the old one */}
 if(g.player?.nemesis?.root===from)g.player.nemesis.root=to;for(const d of g.player?.demands||[])if(d.to===from)d.to=to;for(const m of [g.agendas,g.business,g.commercial,g.surveys,g.realmNames,g.realmSeats])swap(m,from,to);/* a country that grows by joining another keeps its name */
 for(const m of Object.values(g.commercial||{}))swap(m,from,to);
 for(const seat of Object.values(g.officers||{}) as any[])for(const job of seat?.works||[])if(job.host===from)job.host=to;
 if(g.knowledge?.[from]){const into=g.knowledge[to]??={};for(const [i,q] of Object.entries(g.knowledge[from]) as [string,any][])if(!into[i]||q.d>into[i].d)into[i]=q;delete g.knowledge[from];}
 for(const l of g.mapLinks||[]){if(l.a===from)l.a=to;if(l.b===from)l.b=to;}g.mapLinks=(g.mapLinks||[]).filter((l:any)=>l.a!==l.b);
 if(g.mapSwaps)for(const k of Object.keys(g.mapSwaps)){const parts=k.split('|');if(!parts.includes(from))continue;const v=g.mapSwaps[k];delete g.mapSwaps[k];const next=parts.map(x=>x===from?to:x).sort();if(next[0]!==next[1])g.mapSwaps[next.join('|')]=Math.max(v,g.mapSwaps[next.join('|')]||0);}

 if(g.leagues)for(const L of g.leagues){L.members=[...new Set(L.members.map((m:string)=>m===from?to:m))];for(const k of Object.keys(L.bought)){const [x,y]=k.split('>');if(x!==from&&y!==from)continue;const v=L.bought[k];delete L.bought[k];L.bought[(x===from?to:x)+'>'+(y===from?to:y)]=v;}}
 if(g.opin)for(const k of Object.keys(g.opin)){const [x,y]=k.split('>');if(x!==from&&y!==from)continue;const v=g.opin[k];delete g.opin[k];const nx=x===from?to:x,ny=y===from?to:y;if(nx!==ny)g.opin[nx+'>'+ny]=v;}
 for(const m of [g.giftAt,g.treaties,g.ultAt,g.submitAsk,g.aiRuler,g.crackAt,g.rivals,g.coalition?.out,g.coalition?.sworn,g.coalition?.bought,g.soldAt,g.coalition?.gifts,g.ties,g.visits,g.askedAt,g.pullAt,g.grip,g.gripAt,g.decree,g.decreeAt,g.gates,g.officeAt,g.goodsAskAt,g.oaths,g.customs,g.citLaw,g.citLawAt,g.control,g.controlAt,g.rel?.law,g.rel?.pers,g.passage,g.seatHeld,g.plans,g.wronged,g.condemned])swap(m,from,to);for(const q of Object.values(g.plans||{}) as any[])if(q.foe===from)q.foe=to;
 for(const m of Object.values(g.passage||{}))swap(m,from,to);for(const k in g.seatHeld||{})if(g.seatHeld[k]===from)g.seatHeld[k]=to;
 if(g.evHist)for(const k of Object.keys(g.evHist))if(k.startsWith(from+':')){g.evHist[to+k.slice(from.length)]=g.evHist[k];delete g.evHist[k];}
 if(g.coalition)g.coalition.members=[...new Set(g.coalition.members.map((m:string)=>m===from?to:m))];
 if(g.colonies)for(const k of Object.keys(g.colonies))if(k.startsWith(from+'@')){g.colonies[to+k.slice(from.length)]=g.colonies[k];delete g.colonies[k];}
 for(const d of g.decisions||[])if(d.status==='open'&&d.colony?.startsWith(from+'@'))d.colony=to+d.colony.slice(from.length);
 for(const x of Object.values(g.subject||{}) as any[])if(x.of===from)x.of=to;for(const x of Object.values(g.citTown||{}) as any[])if(x.of===from)x.of=to;
 for(const x of g.spies||[])if(x.owner===from)x.owner=to;for(const q of g.seen||[])if(q&&q.o===from)q.o=to;
 for(const x of g.wards||[]){if(x.lord===from)x.lord=to;if(x.ward===from)x.ward=to;}
 for(const x of g.aside||[]){if(x.rt===from)x.rt=to;if(x.foe===from)x.foe=to;}
 for(const t of g.tribute||[])if(t.to===from)t.to=to;
 for(const x of g.guards||[]){if(x.a===from)x.a=to;if(x.b===from)x.b=to;if(x.cover===from)x.cover=to;}
 for(const p of g.pacts||[])for(const f of ['host','joiner','enemy'])if(p[f]===from)p[f]=to;
 for(const f of g.factions||[])if(f.target===from)f.target=to;
 for(const d of g.decisions||[])if(d.status==='open')for(const f of ['from','other','enemy','target','by'])if(d[f]===from)d[f]=to;
 for(const c of g.chains||[]){if(c.root===from)c.root=to;if(c.other===from)c.other=to;}
 const W=g.war;if(W){for(const x of W.wars){if(x.a===from)x.a=to;if(x.b===from)x.b=to;}for(const a of W.armies)if(a.owner===from)a.owner=to;for(const p of Object.keys(W.occ))if(W.occ[p]===from)W.occ[p]=to;}
 if(g.goods){for(const d of g.goods.deals){if(d.from===from)d.from=to;if(d.to===from)d.to=to;}g.goods.deals=g.goods.deals.filter((d:any)=>d.from!==d.to);}
 const T=g.trade;if(T){for(const d of T.deals){if(d.a===from)d.a=to;if(d.b===from)d.b=to;}
  for(const x of T.sanctions){if(x.by===from)x.by=to;if(x.target===from)x.target=to;for(const f of ['followers','refusers'])x[f]=[...new Set(x[f].map((q:string)=>q===from?to:q))];}}}
export function absorbRealm(g:any,gone:string,into:string,day:number){
 if(g.knowledge?.[gone]){const K=g.knowledge[into]??={};for(const [i,q] of Object.entries(g.knowledge[gone]) as [string,any][])if(!K[i]||q.d>K[i].d)K[i]=q;delete g.knowledge[gone];}g.mapLinks=(g.mapLinks||[]).filter((l:any)=>l.a!==gone&&l.b!==gone);
 if(g.opin)for(const k of Object.keys(g.opin)){const [x,y]=k.split('>');if(x===gone||y===gone)delete g.opin[k];}
 for(const L of g.leagues||[])L.members=L.members.filter((m:string)=>m!==gone);if(g.condemned)delete g.condemned[gone];if(g.wronged)delete g.wronged[gone];
 const W=g.war;if(W){for(const x of W.wars)if(x.open&&(x.a===gone||x.b===gone)){x.open=false;x.end=day;}
  for(const a of W.armies)if(a.owner===gone){a.owner=into;a.path=[];a.siege=0;}for(const p of Object.keys(W.occ))if(W.occ[p]===gone)delete W.occ[p];}
 if(g.spies)g.spies=g.spies.filter((x:any)=>x.owner!==gone);
 if(g.wards)g.wards=g.wards.filter((x:any)=>x.lord!==gone&&x.ward!==gone);
 if(g.guards)g.guards=g.guards.filter((x:any)=>x.a!==gone&&x.b!==gone);if(g.rivals)delete g.rivals[gone];
 if(g.passage){delete g.passage[gone];for(const m of Object.values(g.passage) as any[])delete m[gone];}
 if(g.coalition)g.coalition.members=g.coalition.members.filter((m:string)=>m!==gone);
 if(g.business)delete g.business[gone];if(g.agendas)delete g.agendas[gone];
 if(g.commercial){delete g.commercial[gone];for(const m of Object.values(g.commercial) as any[])delete m[gone];}
 if(g.goods)g.goods.deals=g.goods.deals.filter((d:any)=>d.from!==gone&&d.to!==gone);
 const T=g.trade;if(T){T.deals=T.deals.filter((d:any)=>d.a!==gone&&d.b!==gone);T.sanctions=T.sanctions.filter((x:any)=>x.by!==gone&&x.target!==gone);for(const x of T.sanctions)for(const f of ['followers','refusers'])x[f]=x[f].filter((q:string)=>q!==gone);}}
