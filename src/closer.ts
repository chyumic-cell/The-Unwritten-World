// Every window can be closed the same way: an X in its top right corner, the Escape key, or the Back button of a phone.
const $=(id:string)=>document.getElementById(id) as any;
const mk=(label='Close')=>{const b=document.createElement('button');b.type='button';b.className='winX';b.setAttribute('aria-label',label);b.textContent='×';return b;};
function shutVeil(v:any){const b=v.querySelector('[data-close],[data-v=""],#spNo');if(b)b.click();else v.remove();}
function dress(v:any){const put=()=>{const box=v.firstElementChild;if(!box||box.querySelector(':scope > .winX'))return;const b=mk();b.onclick=e=>{e.stopPropagation();shutVeil(v);};box.prepend(b);};put();new MutationObserver(put).observe(v,{childList:true,subtree:true});}
/** Closes whatever lies on top; false when nothing is open. */
export function closeTop():boolean{const veils=document.querySelectorAll('.askveil');if(veils.length){shutVeil(veils[veils.length-1]);return true;}
 const d=[...document.querySelectorAll('dialog[open]')] as any[];if(d.length){d[d.length-1].close();return true;}
 if(document.body.classList.contains('menuOpen')){$('menuToggle').click();return true;}
 if(document.body.classList.contains('showMe')){$('meToggle').click();return true;}
 for(const [p,x] of [['mapOptions','optionsClose'],['realm','realmClose'],['chronicle','chronicleClose'],['inspector','inspectorClose']])if($(p)&&!$(p).hidden){$(x).click();return true;}
 const a=$('armyX');if(a&&!$('armyCard').hidden){a.click();return true;}return false;}
const isOpen=()=>!!document.querySelector('.askveil,dialog[open]')||['menuOpen','showMe','sheet'].some(k=>document.body.classList.contains(k));
// On a phone a window is also put away by pulling its top edge down.
function pullDown(e:any){let at:any=null;e.addEventListener('pointerdown',(d:PointerEvent)=>{if(!document.body.classList.contains('phone')||d.clientY-e.getBoundingClientRect().top>56||(d.target as any).closest('button,select,input,a'))return;at={y:d.clientY,x:d.clientX,id:d.pointerId};try{e.setPointerCapture(d.pointerId);}catch{}});
 e.addEventListener('pointermove',(m:PointerEvent)=>{if(!at||m.pointerId!==at.id)return;const dy=Math.max(0,m.clientY-at.y);e.style.translate=`0 ${dy}px`;e.style.opacity=String(1-Math.min(.5,dy/400));});
 const end=(u:PointerEvent)=>{if(!at||u.pointerId!==at.id)return;const far=u.type==='pointerup'&&u.clientY-at.y>70&&Math.abs(u.clientX-at.x)<120;at=null;e.style.translate='';e.style.opacity='';if(far)closeTop();};e.addEventListener('pointerup',end);e.addEventListener('pointercancel',end);}
export function initCloser(){
 for(const id of ['realm','inspector','chronicle','mapOptions','me'])if($(id))pullDown($(id));
 for(const v of document.querySelectorAll('.askveil'))dress(v);
 new MutationObserver(L=>{for(const m of L)for(const n of m.addedNodes as any)if(n.classList?.contains('askveil'))dress(n);}).observe(document.body,{childList:true});
 for(const d of document.querySelectorAll('dialog') as any){const b=mk();b.onclick=()=>d.close();d.prepend(b);}
 document.addEventListener('click',(e:any)=>{if(e.target.closest?.('[data-mex]')){if(document.body.classList.contains('showMe'))$('meToggle').click();}});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&closeTop())e.preventDefault();});
 // The Back button of a phone closes the open window instead of leaving the game.
 let kept=false;const keep=()=>{if(kept||!document.body.classList.contains('phone')||!isOpen())return;try{history.pushState({open:1},'');kept=true;}catch{}};
 document.addEventListener('click',()=>setTimeout(keep,60));addEventListener('popstate',()=>{kept=false;closeTop();setTimeout(keep,60);});}
