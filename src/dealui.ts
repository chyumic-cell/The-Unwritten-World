// The deal screen, drawn: two columns (what you give, what they give), a plain list of what each side can put on the table,
// their live answer, and buttons that suggest a fair amount.
import {giftOffer,sendGift} from './game.ts';import {inviteRuler,visitCost} from './council.ts';import {askPassage,ensureWar} from './war.ts';import {judgeDeal,strikeDeal,limits,luxuriesOf,emptyDeal,suggest,type Deal} from './dealscreen.ts';
import {playerRoot,capitalOf} from './game.ts';
import {opinion} from './events.ts';
export function openDealScreen(c:{state:()=>any;esc:(t:any)=>string;status:(t:string,e?:boolean)=>void;afterChange:()=>void;war:(f:string)=>void;peace:(f:string)=>void;tab:(t:string)=>void},rt:string){
 const s=c.state(),w=s.world,g=s.sim.game,pr=playerRoot(w,g)!,esc=c.esc,name=esc(w.provinces[capitalOf(w,g,rt)].name);let d:Deal=emptyDeal();
 const o=document.createElement('div');o.className='askveil';document.body.appendChild(o);
 const mood=(op:number)=>op<=-40?'Hostile':op<=-15?'Cold':op<15?'Neutral':op<40?'Friendly':'Devoted';
 const draw=()=>{const L=limits(s,rt),op=Math.round(opinion(g,rt,pr)),atWar=ensureWar(g).wars.some((x:any)=>x.open&&(x.a===rt&&x.b===pr||x.a===pr&&x.b===rt)),mineLux=luxuriesOf(s,pr),theirLux=luxuriesOf(s,rt);
  const col=(side:'mine'|'theirs',title:string,lim:any,lux:string[],pass:string)=>{const x=d[side];const sl=(k:'coin'|'tribute'|'iron'|'fuel',label:string)=>lim[k]>0?`<label>${label} <b data-out="${side}:${k}">${x[k]}</b><input type="range" data-side="${side}" data-k="${k}" min="0" max="${lim[k]}" value="${x[k]}"></label>`:`<small class="muted">${label}: none to spare</small><br>`;
   return `<div class="dealcol"><h4>${title}</h4>${sl('coin','Coin now')}${sl('tribute','Coin every year, for ten years')}${sl('iron','Iron')}${sl('fuel','Fuel')}
    <b>Luxuries</b> <small class="muted">sent every year for five years</small>${lux.length?lux.map(l=>`<label class="check"><input type="checkbox" data-side="${side}" data-lux="${esc(l)}" ${x.lux.includes(l)?'checked':''}> ${esc(l)}</label>`).join(''):'<br><small class="muted">None to spare yet. Luxuries come from rich land or from trade.</small>'}
    <label class="check"><input type="checkbox" data-side="${side}" data-pass ${x.passage?'checked':''}> ${pass}</label></div>`;};
  const theirNew=theirLux.filter(l=>!mineLux.includes(l)),v=judgeDeal(s,rt,d);
  o.innerHTML=`<div class="askbox dealbox"><h3>Talk to ${name}</h3><div class="askbody"><p><b class="${atWar||op<-15?'badtext':op>=15?'goodtext':''}">${atWar?'At war':mood(op)}</b> <small class="muted">(they think of you at ${op})</small></p>
   <div class="talkbar">${atWar?`<button data-act="peace">Make peace…</button>`:`<button data-act="gift">Send a gift (${giftOffer(s,rt,'token').cost} coin)</button><button data-act="visit">Invite their ruler (${visitCost(s,rt)} coin)</button><button data-act="passage">Ask for passage</button><button data-act="war">Declare war…</button>`}<button data-act="more">All diplomacy…</button></div>
   <small class="muted">${atWar?'You are at war: peace is the only deal on offer.':'Below: put coin, goods, luxuries, passage or a treaty on the table and see their answer. To arrange a marriage, click any portrait.'}</small>
   <small class="muted">${theirNew.length?'They have luxuries you do not: <b>'+theirNew.map(esc).join(', ')+'</b>.':'They have no luxury you lack.'} ${mineLux.length?'You can offer: '+mineLux.map(esc).join(', ')+'.':'You have no spare luxuries.'}</small>
   ${atWar?'':`<div class="dealgrid">${col('mine','You give',L.mine,mineLux,'Their armies may cross my land (2 years)')}${col('theirs','They give',L.theirs,theirLux,'My armies may cross their land (2 years)')}</div>
   <div class="dealboth"><label class="check"><input type="checkbox" data-trade ${d.trade?'checked':''}> Open trade between us: both sides earn coin each month</label><label class="check"><input type="checkbox" data-treaty ${d.treaty?'checked':''}> Friendship treaty for ten years (costs you coin to seal)</label></div>
   <div class="row"><button data-sug="theirs">What would they give for this?</button><button data-sug="mine">What would they want for this?</button></div>`}
   ${atWar?'':`<p class="verdict ${v.ok?'goodtext':v.empty?'muted':'badtext'}"><b>${v.ok?'They accept.':v.empty?'':'They refuse.'}</b> ${v.lines.map(esc).join(' ')}</p>`}</div>
   <div class="askbtns">${atWar?'':`<button data-go class="gold" ${v.ok?'':'disabled'}>Propose this deal</button>`}<button data-close>Close</button></div></div>`;
  o.querySelectorAll('input[type=range]').forEach((x:any)=>x.oninput=()=>{(d as any)[x.dataset.side][x.dataset.k]=Number(x.value);const t=o.querySelector(`[data-out="${x.dataset.side}:${x.dataset.k}"]`);if(t)t.textContent=x.value;verdict();});
  o.querySelectorAll('input[data-lux]').forEach((x:any)=>x.onchange=()=>{const arr=(d as any)[x.dataset.side].lux as string[];(d as any)[x.dataset.side].lux=x.checked?[...arr,x.dataset.lux]:arr.filter(q=>q!==x.dataset.lux);verdict();});
  o.querySelectorAll('input[data-pass]').forEach((x:any)=>x.onchange=()=>{(d as any)[x.dataset.side].passage=x.checked;verdict();});
  const tr=o.querySelector('[data-trade]') as any,tt=o.querySelector('[data-treaty]') as any;if(tr)tr.onchange=(e:any)=>{d.trade=e.target.checked;verdict();};if(tt)tt.onchange=(e:any)=>{d.treaty=e.target.checked;verdict();};
  o.querySelectorAll('[data-sug]').forEach((x:any)=>x.onclick=()=>{d=suggest(s,rt,d,x.dataset.sug);draw();});
  (o.querySelector('[data-close]') as any).onclick=()=>o.remove();
  const go=o.querySelector('[data-go]') as any;if(go)go.onclick=()=>{try{c.status(strikeDeal(s,rt,d));o.remove();c.afterChange();}catch(e:any){c.status(e.message,true);draw();}};
  o.querySelectorAll('[data-act]').forEach((x:any)=>x.onclick=()=>{const k=x.dataset.act;if(k==='peace'){o.remove();c.peace(rt);return;}if(k==='war'){o.remove();c.war(rt);return;}if(k==='more'){o.remove();c.tab('diplomacy');return;}try{c.status(k==='gift'?sendGift(s,rt,'token'):k==='visit'?inviteRuler(s,rt):askPassage(s,rt));c.afterChange();}catch(e:any){c.status(e.message,true);}draw();});};
 // sliders keep their focus: only the answer is redrawn while they move
 const verdict=()=>{const v=judgeDeal(s,rt,d),p=o.querySelector('.verdict') as HTMLElement,go=o.querySelector('[data-go]') as any;if(!p||!go)return;p.className='verdict '+(v.ok?'goodtext':v.empty?'muted':'badtext');p.innerHTML=`<b>${v.ok?'They accept.':v.empty?'':'They refuse.'}</b> ${v.lines.map(esc).join(' ')}`;go.disabled=!v.ok;};
 o.onclick=(e:any)=>{if(e.target===o)o.remove();};draw();}
