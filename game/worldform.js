// The new game window: how hard the start should be, what kind of world to make, and whether to be shown around first.
import {PLANETS,AGES} from './maps.js';import {sketch} from './land.js';import {defaults,WRAPS,COUNTS,COUNT_NAMES} from './core.js';                                     
const $=(id       )=>document.getElementById(id)       ;
                                                       
export const freshSeed=()=>'world-'+Math.floor(Math.random()*0xffffffff).toString(36);
const labels    ={variety:'Province size variety · even to extreme',ocean:'Ocean coverage',fragmentation:'Continental fragmentation',isolation:'Isolation',mountains:'Mountain frequency',climate:'Rainfall · dry to wet',warmth:'Warmth · cold to hot',resources:'Resource abundance',islands:'Island frequency',variation:'Starting development variation'};
let take               =()=>{},previewTimer    =0;
/** Whoever asks last is given the next world the player describes. */
export const onWorld=(f               )=>{take=f;};
const settings=()=>{const s    ={...defaults,seed:$('seed').value,count:Number($('count').value),demo:$('demo').value==='true',pattern:$('pattern').value,age:$('mapAge').value,wrap:$('mapWrap').value};for(const k of Object.keys(labels))s[k]=Number($('setting-'+k).value)/100;return s;};
const tellMap=()=>{$('mapText').textContent=PLANETS.find(p=>p.id===$('pattern').value) .text+' '+AGES[$('mapAge').value].text;$('worldForm').dataset.tone=$('difficulty').value;};
const preview=(wait=120)=>{clearTimeout(previewTimer);tellMap();previewTimer=setTimeout(()=>{const c=$('preview'),d=sketch(settings(),c.width,c.height);if(d)c.getContext('2d').putImageData(new ImageData(d       ,c.width,c.height),0,0);},wait);};
export function openForm(){$('seed').value=freshSeed();$('pattern').value=PLANETS[Math.floor(Math.random()*PLANETS.length)].id;$('wantTour').checked=false;$('generator').showModal();if(document.body.classList.contains('phone'))(document.activeElement       )?.blur?.();preview(10);}
export function initForm(){$('generatorClose').onclick=()=>$('generator').close();
 $('count').innerHTML=COUNTS.map(n=>`<option value="${n}">${COUNT_NAMES[n]}</option>`).join('');
 $('generationSettings').innerHTML=Object.entries(labels).map(([id,label])=>`<label>${label}<input type="range" id="setting-${id}" min="0" max="100" value="${(defaults       )[id]*100}"></label>`).join('');
 $('pattern').innerHTML=PLANETS.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');$('pattern').value=defaults.pattern;$('mapAge').innerHTML=Object.entries(AGES).map(([id,a]    )=>`<option value="${id}">${a.name}</option>`).join('');$('mapWrap').innerHTML=Object.entries(WRAPS).map(([id,n])=>`<option value="${id}">${n}</option>`).join('');$('mapWrap').value='ew';$('mapAge').value=defaults.age;
 try{$('difficulty').value=localStorage.getItem('difficulty')||'good';}catch{}if(!$('difficulty').value)$('difficulty').value='good';tellMap();
 $('worldForm').addEventListener('input',(e    )=>{if(['difficulty','wantTour'].includes(e.target.id))tellMap();else preview(250);});$('randomSeed').onclick=$('another').onclick=()=>{$('seed').value=freshSeed();preview(10);};
 $('worldForm').onsubmit=(e      )=>{e.preventDefault();const tone=$('difficulty').value        ;try{localStorage.setItem('difficulty',tone);}catch{}const w={settings:settings(),tone,tour:$('wantTour').checked};$('generator').close();take(w);};}
