import {wholeNumbers} from './desk.js';
import {pts,rarity,rareTag} from './core.js';
// A person's page: who they are, whom they are married or betrothed to, whether they rule, are a ruler's child, or can
// truly claim a throne by blood. Everything here is read from the world as it is; no claim is ever made up.
import {age,dateText,SKILLS,TRAITS,barren} from './sim.js';
import {sovereign,capitalOf,successionOutlook,realmName} from './game.js';import {citizenships} from './citizens.js';
import {kinWord,blood,claimWorth} from './kin.js';
import {betrothalOf} from './betrothal.js';
import {facePic} from './face.js';
import {identityNames} from './naming.js';import {lineage,tongues,birthplace} from './heritage.js';import {loyaltyWhy} from './council.js';
const esc=(t    )=>wholeNumbers(String(t)).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]          ));
                                                                     
// Every realm's ruler right now, from the realm's capital.
export function rulers(s    )         {const w=s.world,g=s.sim.game,out         =[],seen=new Set        ();
 for(const p of w.provinces){const root=sovereign(w,p.index);if(seen.has(root))continue;seen.add(root);const cap=capitalOf(w,g,root),l=s.sim.leaders[w.provinces[cap].id];const q=l?s.sim.people[l.id-1]:null;if(q&&q.d===null)out.push({root,prov:cap,realm:w.provinces[cap].name,person:q});}
 return out;}
const link=(s    ,id       )=>{const q=s.sim.people[id-1];return q?`<a href="#" data-pid="${q.id}">${esc(q.n+' '+q.f)}</a>`:'unrecorded';};
// The facts as lines of text, for the page and for tests.
export function personFacts(s    ,id       ){const sim=s.sim,w=s.world,g=sim.game,q=sim.people[id-1];if(!q)return null;
 const R=rulers(s),role         =[],claims         =[],marriage         =[];
 for(const r of R)if(r.person.id===q.id)role.push(`Ruler of ${r.realm}`);
 for(const r of R){if(r.person.id===q.id)continue;const kin=q.fa===r.person.id||q.mo===r.person.id;if(kin)role.push(`Child of ${r.person.n} ${r.person.f}, ruler of ${r.realm}`);}
 const out=successionOutlook(s);if(out&&out.ruler&&out.heirs.some((h    )=>h.id===q.id)){const k=out.heirs.findIndex((h    )=>h.id===q.id);role.push(`${k===0?'Heir':'In the line of succession (number '+(k+1)+')'} to ${w.provinces[g.player.prov].name}`);}
 // claims: only through real blood or marriage to a living ruler, as the game itself weighs them
 for(const r of R){if(r.person.id===q.id)continue;const worth=Math.round(claimWorth(sim,q,r.person));if(worth<10)continue;const bl=blood(sim,q,r.person),word=kinWord(sim,r.person,q),sp=q.sp>=0?sim.people[q.sp-1]:null;
  claims.push(`${bl?`By blood: ${word||'kin'} of ${r.person.n} ${r.person.f}`:q.sp===r.person.id?`By marriage: consort of ${r.person.n} ${r.person.f}`:`By marriage: wed to ${sp.n} ${sp.f}, ${kinWord(sim,r.person,sp)||'kin'} of ${r.person.n} ${r.person.f}`}, ruler of ${r.realm}. Strength of claim ${worth} out of 100.`);}
 const sp=q.sp>=0?sim.people[q.sp-1]:null,bt=betrothalOf(g,q.id);
 if(sp){const ev=sim.events.find((e    )=>e.kind==='marriage'&&e.people.includes(q.id)&&e.people.includes(sp.id));marriage.push(`Married to ${sp.n} ${sp.f}${ev&&/arranged/.test(ev.text)?' (an arranged marriage)':ev&&/promised/.test(ev.text)?' (agreed when they were betrothed)':''}.`);}
 else if(bt){const o=sim.people[(bt.a===q.id?bt.b:bt.a)-1];marriage.push(`Betrothed to ${o.n} ${o.f} (${bt.houseA} and ${bt.houseB}). They will wed when both are 18.`);}
 else marriage.push(q.d===null?'Not married, and not betrothed.':'Died unmarried.');
 return {q,role,claims,marriage,sp,bt};}
// What this person thinks of the player's ruler, and why: shown for anyone living, the player's governors and ministers above all.
function thinksPart(s    ,q    ){const g=s.sim.game;if(!g.player||g.player.over||q.d!==null)return '';const x=loyaltyWhy(s,q);if(x.v===100&&x.why[0]?.[0]==='this is you')return '';
 const word=x.v>=75?'devoted to you':x.v>=60?'warm toward you':x.v>=40?'wary of you':x.v>=25?'cold toward you':'hostile to you';
 return `<h4>What they think of you</h4><div class="warbar f"><i style="width:${x.v}%"></i></div><small><b>${x.v} / 100: ${word}.</b></small><ul>${x.why.map(([t,v])=>`<li><small>${esc(t)}: ${v>0?'+':''}${v}</small></li>`).join('')}</ul>`;}
function heritageHtml(s    ,q    ){const w=s.world,row=(d    ,title       )=>{const L=[...lineage(s,q,d)].filter(([k,v])=>k>=0&&v>=.005).sort((a,b)=>b[1]-a[1]);return L.length?`<div><b>${title}</b> ${L.map(([k,v])=>`${esc(identityNames(w,d)[k]||'?')} ${Math.round(v*1000)/10}%`).join(' · ')}</div>`:'';},t=tongues(s,q),ln=identityNames(w,1);return `<div class="heritage"><small>${row(0,'Culture')}${row(2,'Ethnicity')}${t.native>=0?`<div><b>Language</b> ${esc(ln[t.native]||'?')} from birth${t.also>=0?`; also ${esc(ln[t.also]||'?')}, spoken where they live`:''}</div>`:''}<span class="muted">Culture and ethnicity come half from each parent, back through the family.</span></small></div>`;}
export function personHtml(s    ,id       ){const f=personFacts(s,id);if(!f)return '<p>No such person.</p>';const {q,role,claims,marriage,sp,bt}=f,sim=s.sim,w=s.world;
 const a=age(sim,q),list=(L         )=>L.map(x=>`<li>${esc(x)}</li>`).join('');
 const other=sp||(bt?sim.people[(bt.a===q.id?bt.b:bt.a)-1]:null);
 return `<div class="personpage"><div class="armyHead"><span class="face big">${facePic(q,a,{size:120,dead:q.d!==null})}</span><div><h3>${esc(q.n+' '+q.f)} ${q.s?'♂':'♀'}</h3><small>${q.d===null?'Age '+Math.floor(a):'Died aged '+Math.floor(a)+', '+esc(dateText(q.d))}<br>Born in ${esc(w.provinces[birthplace(q,sim)].name)}${birthplace(q,sim)!==q.p?' · lives in '+esc(w.provinces[q.p].name):''}${barren(w.settings.seed,q)?'<br><b>Cannot have children.</b>':''}<br>${(()=>{const L=citizenships(s,q);return L.length?'Citizen of '+L.map((r       )=>esc(realmName(w,sim.game,r))).join(' and '):'<b>Stateless</b>: a citizen of no country';})()}</small></div></div>${heritageHtml(s,q)}
 ${thinksPart(s,q)}<h4>Place in the country</h4>${role.length?`<ul>${list(role)}</ul>`:'<p class="muted"><small>Rules nothing and is not a ruler\'s child.</small></p>'}
 <h4>Marriage</h4><ul>${list(marriage)}</ul>${other?`<small>Partner: ${link(s,other.id)}</small>`:''}
 ${(()=>{const c=(s.sim.game.thrones||[]).find((x    )=>x.who===q.id);if(!c||q.d!==null)return '';const T=(c.towns||[]).map((i       )=>w.provinces[i].name);return `<h4>Wants a seat of power</h4><small>Claims the seat of ${esc(w.provinces[c.cap].name)}. Support ${Math.round(c.heat)}%.${T.length?` Declared for them: ${esc(T.join(', '))}.`:''}${c.host>=0?` Sheltered in ${esc(w.provinces[c.host].name)}.`:''}</small>`;})()}
 <h4>Claim to rule a country</h4>${claims.length?`<ul>${list(claims)}</ul>`:role.some(r=>/^Ruler of/.test(r))?'<p class="muted"><small>Already rules a country.</small></p>':'<p class="muted"><small>No claim to rule any country: no blood tie close enough to a living ruler.</small></p>'}
 <h4>Family</h4><small>Father: ${q.fa>=0?link(s,q.fa):'unrecorded'}<br>Mother: ${q.mo>=0?link(s,q.mo):'unrecorded'}<br>Children: ${q.ch.length?q.ch.map((c       )=>link(s,c)).join(', '):'none'}</small>
 <h4>Gifts</h4><div class="skills">${SKILLS.map((k       ,i       )=>`<span title="${k} ${pts(q.sk[i])} of 100, ${rarity(q.sk[i])}"><i style="width:${Math.min(100,q.sk[i]*10)}%"></i><em>${k} ${pts(q.sk[i])}${rareTag(q.sk[i])?' · '+rareTag(q.sk[i]):''}</em></span>`).join('')}</div><small>Traits: ${[...new Set(q.tr.map((t       )=>TRAITS[t]))].join(', ')||'none'}</small></div>`;}

// The claims a person would carry if they married this partner: today's claims plus any that come through the marriage. Nothing is changed.
export function claimsIfWed(s    ,xId       ,yId       ){const sim=s.sim,x=sim.people[xId-1],y=sim.people[yId-1];if(!x||!y)return {now:[]            ,after:[]            };const now=personFacts(s,xId) .claims,ox=x.sp,oy=y.sp;x.sp=y.id;y.sp=x.id;let after         =[];try{after=personFacts(s,xId) .claims;}finally{x.sp=ox;y.sp=oy;}return {now,after};}
