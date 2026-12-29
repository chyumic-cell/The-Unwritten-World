import {sure} from './askbox.js';import {pactNote} from './oaths.js';
import {openOf} from './desk.js';
import {rights,shipment,routeText} from './commerce.js';
import {worth} from './goods.js';
import {dealValue,pactNet} from './trade.js';
import {immediate,landWorth,giveableLand} from './dealscreen.js';import {aidView} from './aid.js';const n0=(n       )=>Math.round(n).toLocaleString('en-US');
import {mapQuotes,describeMap} from './charts.js';
// The deal screen, drawn: two columns (what you give, what they give), a plain list of what each side can put on the table,
// their live answer, and buttons that suggest a fair amount.
import {giftOffer,sendGift,realmName} from './game.js';import {inviteRuler,visitCost} from './council.js';import {askPassage,ensureWar} from './war.js';import {neighboursOfRealm} from './war.js';import {judgeDeal,strikeDeal,limits,luxuriesOf,emptyDeal,suggest,         } from './dealscreen.js';
import {playerRoot,capitalOf,sovereign,realm} from './game.js';import {partners} from './matchmaking.js';import {household,folk} from './people.js';import {claimsIfWed} from './personpage.js';import {betrothalOf} from './betrothal.js';import {age} from './sim.js';
import {opinion} from './events.js';import {agendaView} from './agendas.js';
export function reviewDeal(name       ,d     ){
 const side=(x             )=>[
  x.coin.toLocaleString('en-US')+' coin now',
  x.tribute&&x.tribute.toLocaleString('en-US')+' coin each year for 10 years',
  x.iron&&x.iron+' iron',x.fuel&&x.fuel+' fuel',...x.lux,
  x.carriers&&'commercial open borders (5 years)',x.freeTrade&&'customs waiver (5 years)',x.maps&&'map copy',x.passage&&'passage',x.warpass&&'wartime passage',x.defend&&'defence oath'
 ].filter(Boolean).join(', ');
 const terms=[d.trade&&'Trade pact',d.treaty&&'Friendship treaty',d.joint&&'Joint war',d.marriage&&'Marriage'].filter(Boolean);
 return [`Propose this deal to ${name}?`,`You give: ${side(d.mine)}`,`You receive: ${side(d.theirs)}`,...terms].join('\n\n');
}
export function openDealScreen(c                                                                                                                                                             ,rt       ){
 const s=c.state(),w=s.world,g=s.sim.game,pr=playerRoot(w,g) ,esc=c.esc,name=esc(realmName(w,g,rt));let d     =emptyDeal();
 const o=document.createElement('div');o.className='askveil';document.body.appendChild(o);
 const mood=(op       )=>op<=-40?'Hostile':op<=-15?'Cold':op<15?'Neutral':op<40?'Friendly':'Devoted';

 // Marriage: pick someone of yours, then someone of theirs who could marry them, and see what claims each would carry.
 let pickA=0;
 const mineFree=()=>{const seen=new Set        (),out      =[];for(const k of household(s)){const q=k.q;if(q.sp<0&&q.d===null&&!betrothalOf(g,q.id)&&!seen.has(q.id)){seen.add(q.id);out.push(q);}}for(const q of folk(s,{text:'',where:'mine',sort:'single'})){if(q.sp<0&&!betrothalOf(g,q.id)&&!seen.has(q.id)&&out.length<14){seen.add(q.id);out.push(q);}}return out;};
 const claimLines=(id       ,other       )=>{const x=claimsIfWed(s,id,other);return x.after.length?x.after.map(esc).join('<br>'):'No claim to rule any country, before or after the marriage.';};
 const marriageHtml=()=>{const A=mineFree(),cur=d.marriage;const a=cur?.a??pickA??0;const B=a?partners(s,a,'').filter((b    )=>sovereign(w,b.p)===rt):[];
  const opt=(q    ,sel       )=>`<option value="${q.id}" ${q.id===sel?'selected':''}>${esc(q.n+' '+q.f)}, ${Math.floor(age(s.sim,q))}</option>`;
  const person=(id       ,other       ,label       )=>id&&other?`<div class="dealcol"><b>${label}</b><br><small class="muted">Claims ${esc(s.sim.people[id-1].n)} would carry:<br>${claimLines(id,other)}</small></div>`:'';
  return `<div class="dealmarry"><h4>Marriage <small class="muted">(optional)</small></h4><div class="dealgrid"><label>Someone of yours <select data-wa><option value="0">No marriage</option>${A.map(q=>opt(q,a)).join('')}</select></label><label>Someone of theirs <select data-wb ${a?'':'disabled'}><option value="0">${a?(B.length?'Choose':'No one fits'):'Choose yours first'}</option>${B.map((q    )=>opt(q,cur?.b??0)).join('')}</select></label></div>${cur?`<div class="dealgrid">${person(cur.a,cur.b,'Your side')}${person(cur.b,cur.a,'Their side')}</div>`:''}</div>`;};
 const routeSummary=()=>{
  const lines         =[];
  for(const [from,to,x] of [[pr,rt,d.mine],[rt,pr,d.theirs]]         ){
   const cargo=immediate(s,from,to,x),dir=to===pr?'Inbound':'Outbound';
   if(cargo)lines.push(dir+' shipment · '+routeText(s,cargo));
   for(const good of x.lux)lines.push(dir+' '+good+' per month · '+routeText(s,shipment(s,from,to,Math.round(worth(s,to,good,1)),x)));
   if(d.trade){
    if(dir==='Inbound')lines.push('Trade pact · the towns of both countries trade half as much again (about '+pactNet(s,pr,rt)+' coin a month more for your towns)');
   }
  }
  return lines.join('\n');
 };
 const draw=()=>{const quotes=mapQuotes(s,pr,rt),L=limits(s,rt),op=Math.round(opinion(g,rt,pr)),atWar=openOf(ensureWar(g).wars).some((x    )=>x.open&&(x.a===rt&&x.b===pr||x.a===pr&&x.b===rt)),mineLux=luxuriesOf(s,pr),theirLux=luxuriesOf(s,rt);
  const col=(side                ,title       ,lim    ,lux         ,who       )=>{const x=d[side];const sl=(k                               ,label       )=>lim[k]>0?`<label style="display:block;margin:8px 0">${label} <small>· max ${lim[k].toLocaleString('en-US')}</small><input style="display:block;width:100%;min-height:42px;font-size:16px;touch-action:pan-y" type="text" inputmode="numeric" autocomplete="off" pattern="[0-9]*" data-side="${side}" data-k="${k}" value="${x[k]}"></label>`:`<small class="muted">${label}: none to spare</small><br>`;
   const ck=(k       ,label       ,hint       )=>`<label class="check" title="${esc(hint)}"><input type="checkbox" data-side="${side}" data-flag="${k}" ${(x       )[k]?'checked':''}> ${label}</label>`;
   return `<div class="dealcol"><h4>${title}</h4><h5>Money</h5>${sl('coin','Coin now')}${sl('tribute','Coin every year, for ten years')}<h5>Goods</h5>${sl('iron','Iron')}${sl('fuel','Fuel')}
    <h5>Luxuries <small class="muted">five years of supply</small></h5>${lux.length?lux.map(l=>`<label class="check"><input type="checkbox" data-side="${side}" data-lux="${esc(l)}" ${x.lux.includes(l)?'checked':''}> ${esc(l)}</label>`).join(''):'<small class="muted">None to spare yet.</small>'}
    <h5>Commerce · five years</h5>${rights(s,side==='mine'?pr:rt,side==='mine'?rt:pr).carriers?'Commercial borders open':ck('carriers',side==='mine'?'Allow their carriers':'Allow our carriers','Waives local shipping fees. No military access.')}<br>${rights(s,side==='mine'?pr:rt,side==='mine'?rt:pr).freeTrade?'Customs waived':ck('freeTrade',side==='mine'?'Waive our customs':'Waive their customs','Free trade removes customs in the granting country.')}<small>Commercial open borders remove local shipping fees. Free trade removes customs.</small>
    <h5>Land</h5>${(()=>{const L0=giveableLand(s,side==='mine'?pr:rt);return L0.length?`<div class="landlist">${L0.map((i       )=>`<label class="check"><input type="checkbox" data-side="${side}" data-land="${i}" ${x.land.includes(i)?'checked':''}> ${esc(w.provinces[i].name)} <small class="muted">${n0(w.provinces[i].population)} people · worth about ${n0(landWorth(s,side==='mine'?pr:rt,i)*(side==='mine'?1:3))}</small></label>`).join('')}</div>`:'<small class="muted">No land to give but the capital.</small>';})()}<h5>Military passage</h5>${ck('passage',side==='mine'?'You open your borders to their armies (5 years)':'They open their borders to your armies (5 years)','Armies may cross at any time, in peace or war.')}${ck('warpass',side==='mine'?'Their armies may cross your land to fight a war (1 year)':'Your armies may cross their land to fight a war (1 year)','A shorter, narrower permission.')}
    <h5>Knowledge and promises</h5>${ck('maps',side==='mine'?'You show them your maps':'They show you their maps','A one-time copy of what the government knows.')}<small>${describeMap(side==='mine'?quotes.out:quotes.incoming)}. Common knowledge is cheaper. Overlap adds no value.</small>${ck('defend',side==='mine'?'You swear to defend them (10 years)':'They swear to defend you (10 years)','If the other side is attacked, the oath-giver is called to join the war.')}${side==='theirs'&&x.defend?((L         )=>L.length?`<p class="forecast bad"><small>${L.map(esc).join('<br>')}</small></p>`:'<p class="forecast good"><small>As things stand today, they would come.</small></p>')(pactNote(s,rt,pr)):''}</div>`;};
  const foes=neighboursOfRealm(w,rt).filter((f       )=>f!==pr&&neighboursOfRealm(w,pr).includes(f));
  const theirNew=theirLux.filter(l=>!mineLux.includes(l)),v=judgeDeal(s,rt,d);
  const scroll=(o.querySelector('.askbody')               )?.scrollTop||0;
  o.innerHTML=`<div class="askbox dealbox"><h3>Talk to ${name}</h3><div class="askbody"><p><b class="${atWar||op<-15?'badtext':op>=15?'goodtext':''}">${atWar?'At war':mood(op)}</b> <small class="muted">(they think of you at ${op})</small></p>${(()=>{const v=agendaView(s,rt);return v?`<div class="want ${v.side}"><span>${v.icon}</span><span>${esc(v.text[0].toUpperCase()+v.text.slice(1))}${v.part?` <small class="muted">(${v.part})</small>`:''}.${v.side?`<br><b class="${v.side==='with'?'goodtext':'badtext'}">${v.side==='with'?'With you':'Against you'}</b>: ${esc(v.why)}.`:''}</span></div>`:'';})()}
   <div class="talkbar">${atWar?`<button data-act="peace">Make peace…</button>`:`<button data-act="gift">Gift (${giftOffer(s,rt,'token').cost} coin)</button><button data-act="visit">Invite ruler (${visitCost(s,rt)} coin)</button><button data-act="passage">Ask passage</button><button data-act="war">Declare war</button>${aidView(s,rt).ok?'<button data-act="aid" class="gold">Join war</button>':''}`}<button data-act="more">All diplomacy…</button></div>
   <small class="muted">${atWar?'You are at war: peace is the only deal on offer.':'Each side has its own list, so a term can go one way only. Their answer shows at the bottom before you send anything.'}</small>
   <small class="muted">${theirNew.length?'They have luxuries you do not: <b>'+theirNew.map(esc).join(', ')+'</b>.':'They have no luxury you lack.'} ${mineLux.length?'You can offer: '+mineLux.map(esc).join(', ')+'.':'You have no spare luxuries.'}</small>
   ${atWar?'':`<div class="dealgrid">${col('mine','You give',L.mine,mineLux,'Their armies: my')}${col('theirs','They give',L.theirs,theirLux,'Your armies: their')}</div>
   ${atWar?'':marriageHtml()}<div class="dealboth"><h5>Together</h5><label>Make war together on <select data-joint><option value="">No joint war</option>${foes.map((f       )=>`<option value="${f}" ${d.joint===f?'selected':''}>${esc(realmName(w,g,f))}</option>`).join('')}</select></label><label class="check"><input type="checkbox" data-trade ${d.trade?'checked':''}> Open trade between us: both sides earn coin each month</label><label class="check"><input type="checkbox" data-treaty ${d.treaty?'checked':''}> Friendship treaty for ten years (costs you coin to seal)</label></div>
   <p data-freight style="white-space:pre-line">${esc(routeSummary())}</p><div class="row"><button data-sug="theirs">Their offer?</button><button data-sug="mine">Their price?</button></div>`}
   ${atWar?'':`<p class="verdict ${v.ok?'goodtext':v.empty?'muted':'badtext'}"><b>${v.ok?'They accept.':v.empty?'':'They refuse.'}</b> ${v.lines.map(esc).join(' ')}</p>`}</div>
   <div class="askbtns">${atWar?'':`<button data-go class="gold" ${v.ok?'':'disabled'}>Propose</button>`}<button data-close>Close</button></div></div>`;
  const body=o.querySelector('.askbody')               ;
  if(body)body.scrollTop=scroll;
  o.querySelectorAll('input[data-land]').forEach((x    )=>x.onchange=()=>{const side=x.dataset.side                   ,i=Number(x.dataset.land);d[side].land=x.checked?[...d[side].land,i]:d[side].land.filter((q       )=>q!==i);draw();});
  o.querySelectorAll('input[data-k]').forEach((x    )=>{
   x.onfocus=()=>x.select();
   x.oninput=()=>{
    const valid=/^[0-9]*$/.test(x.value)&&Number.isSafeInteger(Number(x.value));
    x.setCustomValidity(valid?'':'Use whole numbers only.');
    (d       )[x.dataset.side][x.dataset.k]=valid?Number(x.value):0;
    verdict();
   };
   x.onblur=()=>{if(!x.value)x.value='0';};
  });
  o.querySelectorAll('input[data-lux]').forEach((x    )=>x.onchange=()=>{const arr=(d       )[x.dataset.side].lux            ;(d       )[x.dataset.side].lux=x.checked?[...arr,x.dataset.lux]:arr.filter(q=>q!==x.dataset.lux);verdict();});
  o.querySelectorAll('input[data-flag]').forEach((x    )=>x.onchange=()=>{(d       )[x.dataset.side][x.dataset.flag]=x.checked;verdict();});
  const jt=o.querySelector('[data-joint]')       ;if(jt)jt.onchange=()=>{d.joint=jt.value||null;verdict();};
  const wa=o.querySelector('[data-wa]')       ,wb=o.querySelector('[data-wb]')       ;if(wa)wa.onchange=()=>{pickA=Number(wa.value);d.marriage=null;draw();};if(wb)wb.onchange=()=>{const b2=Number(wb.value);d.marriage=b2&&pickA?{a:pickA,b:b2}:null;draw();};
  const tr=o.querySelector('[data-trade]')       ,tt=o.querySelector('[data-treaty]')       ;if(tr)tr.onchange=(e    )=>{d.trade=e.target.checked;verdict();};if(tt)tt.onchange=(e    )=>{d.treaty=e.target.checked;verdict();};
  o.querySelectorAll('[data-sug]').forEach((x    )=>x.onclick=()=>{d=suggest(s,rt,d,x.dataset.sug);draw();});
  (o.querySelector('[data-close]')       ).onclick=()=>o.remove();
  const go=o.querySelector('[data-go]')       ;if(go)go.onclick=async()=>{try{
   if(o.querySelector('input:invalid')||!judgeDeal(s,rt,d).ok){verdict();return;}
   if(!await sure('Send this deal?',esc(reviewDeal(name,d)+"\n"+routeSummary()),'Send'))return;
   c.status(strikeDeal(s,rt,d));o.remove();c.afterChange();}catch(e    ){c.status(e.message,true);draw();}};
  o.querySelectorAll('[data-act]').forEach((x    )=>x.onclick=()=>{const k=x.dataset.act;if(k==='peace'){o.remove();c.peace(rt);return;}if(k==='war'){o.remove();c.war(rt);return;}if(k==='more'){o.remove();c.tab('diplomacy',rt);return;}if(k==='aid'){o.remove();c.tab('diplomacy');setTimeout(()=>{const b=document.querySelector(`button[data-dip="aid"][data-r="${rt}"]`)       ;if(b){const f=b.closest('details');if(f)f.open=true;b.scrollIntoView({block:'center'});b.click();}},250);return;}try{c.status(k==='gift'?sendGift(s,rt,'token'):k==='visit'?inviteRuler(s,rt):askPassage(s,rt));c.afterChange();}catch(e    ){c.status(e.message,true);}draw();});};
 // Amount fields keep their focus: only the answer is redrawn while they move
 const verdict=()=>{const route=o.querySelector('[data-freight]');if(route)route.textContent=routeSummary();const v=judgeDeal(s,rt,d),p=o.querySelector('.verdict')               ,go=o.querySelector('[data-go]')       ;if(!p||!go)return;p.className='verdict '+(v.ok?'goodtext':v.empty?'muted':'badtext');p.innerHTML=`<b>${v.ok?'They accept.':v.empty?'':'They refuse.'}</b> ${v.lines.map(esc).join(' ')}`;const bad=o.querySelector('input:invalid');
  if(bad)p.textContent='Amounts must be whole numbers.';
  go.disabled=!!bad||!v.ok;};
 o.onclick=(e    )=>{if(e.target===o)o.remove();};draw();}
