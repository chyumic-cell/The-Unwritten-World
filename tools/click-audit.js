// Clicks everything. For testing only: tools/click-audit.cjs loads it into a running game. Every visible control in
// `scope` is clicked with the world put back afterwards, and so is every choice in any pop-up a control opens.
// Reports controls that throw, do nothing, are covered by something else, or are greyed out without a reason.
window.clickAudit=async(scope='body')=>{const A=window.atlas,save=A.snapshot(),errs=[];const onerr=e=>errs.push(String(e.message||e.reason));addEventListener('error',onerr);addEventListener('unhandledrejection',onerr);
 const wait=ms=>new Promise(q=>setTimeout(q,ms)),open=()=>{if(window.auditOpen)window.auditOpen();};
 const vis=e=>{const r=e.getBoundingClientRect(),c=getComputedStyle(e);return r.width>1&&r.height>1&&c.visibility!=='hidden'&&c.display!=='none'&&!e.closest('[hidden]');};
 const name=e=>((e.id?'#'+e.id+' ':'')+(e.getAttribute('aria-label')||e.textContent||e.title||e.placeholder||'').trim().replace(/\s+/g,' ')).slice(0,60)+(e.dataset.dip?' ['+e.dataset.dip+']':'');
 const list=()=>[...document.querySelectorAll(scope.split(',').map(s=>['button','a[href]','select','input','summary'].map(t=>s+' '+t).join(',')).join(','))].filter(vis);
 const keyOf=e=>e.tagName+'|'+e.id+'|'+JSON.stringify(e.dataset)+'|'+(Object.keys(e.dataset).length||e.id?'':name(e));
 const out={total:0,ok:0,said:[],disabledNoReason:[],covered:[],nothing:[],threw:[],popups:0},many={};open();
 const put=()=>{document.querySelectorAll('.askveil').forEach(x=>x.remove());document.querySelectorAll('dialog[open]').forEach(x=>x.close());if(A.snapshot()!==save){A.restore(save);A.realmUi.fresh();}open();};
 const press=e=>{if(e.tagName==='SELECT'){if(e.options.length>1)e.selectedIndex=(e.selectedIndex+1)%e.options.length;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true;}if(e.type==='range'){e.value=String((+e.min+ +e.max)/2);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true;}if(['text','number'].includes(e.type))return true;e.click();return false;};
 const keys=[...new Set(list().map(keyOf))];
 for(const k of keys){const kind=k.includes('"dip"')?k.replace(/"r":"[^"]*"/,''):k.replace(/"levels":"\d+"/,m=>m.replace(/\d/,d=>'abcdefghij'[+d])).replace(/\d+/g,'#');if((many[kind]=(many[kind]||0)+1)>3)continue;open();const e=list().find(x=>keyOf(x)===k);if(!e)continue;out.total++;
  e.scrollIntoView({block:'center'});const r=e.getBoundingClientRect(),top=document.elementFromPoint(Math.max(0,Math.min(innerWidth-1,r.left+r.width/2)),Math.max(0,Math.min(innerHeight-1,r.top+r.height/2)));
  if(!top||!(e.contains(top)||top.contains(e)&&top.closest('label,button,a')))out.covered.push(name(e)+' <- '+(top?(top.id||top.className||top.tagName):'off screen'));
  if(e.disabled){if(!e.title)out.disabledNoReason.push(name(e));else out.ok++;continue;}
  if(['save','load','export','import','fileInput','smoke','generatorClose'].includes(e.id)||e.type==='file'){out.ok++;continue;}
  let changed=0;const mo=new MutationObserver(m=>changed+=m.length);mo.observe(document.body,{subtree:true,childList:true,attributes:true,characterData:true});const n=errs.length,label=name(e),st=document.getElementById('status');st.textContent='';
  try{if(press(e))changed++;}catch(x){errs.push(x.message);}await wait(40);mo.disconnect();
  if(errs.length>n)out.threw.push(label+': '+errs.slice(n).join('; '));else if(!changed)out.nothing.push(label);else out.ok++;
  if(st.textContent&&st.style.color)out.said.push(label+' → '+st.textContent.slice(0,90));
  const veil=()=>document.querySelector('.askveil');if(veil()){const m=veil().querySelectorAll('button').length;for(let j=0;j<m;j++){put();const e2=list().find(x=>keyOf(x)===k);if(!e2)break;press(e2);await wait(30);const b=veil()?.querySelectorAll('button')[j];if(!b)continue;out.popups++;const n2=errs.length,l2=label+' > '+name(b);if(b.disabled){if(!b.title)out.disabledNoReason.push(l2);continue;}st.textContent='';b.click();await wait(40);if(errs.length>n2)out.threw.push(l2+': '+errs.slice(n2).join('; '));if(st.textContent&&st.style.color)out.said.push(l2+' → '+st.textContent.slice(0,90));}}
  put();}
 removeEventListener('error',onerr);removeEventListener('unhandledrejection',onerr);return out;};
