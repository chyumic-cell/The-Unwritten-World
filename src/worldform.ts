// The new game window: how hard the start should be, what kind of world to make, and whether to be shown around first.
import {PLANETS,AGES} from './maps.ts';import {sketchSteps} from './land.ts';import {defaults,WRAPS,COUNTS,COUNT_NAMES} from './core.ts';import type {Tone} from './coach.ts';
const $=(id:string)=>document.getElementById(id) as any;
export type Wish={settings:any;tone:Tone;tour:boolean};
export const freshSeed=()=>'world-'+Math.floor(Math.random()*0xffffffff).toString(36);
const labels:any={variety:'Province size variety · even to extreme',ocean:'Ocean coverage',fragmentation:'Continental fragmentation',isolation:'Isolation',mountains:'Mountain frequency',climate:'Rainfall · dry to wet',warmth:'Warmth · cold to hot',resources:'Resource abundance',islands:'Island frequency',variation:'Starting development variation'};
let hurry=false;/** The player asked to start at once; asking clears it. */
export const inHurry=()=>{const h=hurry;hurry=false;return h;};
// The same world for everybody, a new one every Monday.
export const weekSeed=(d=new Date())=>{const m=Math.floor((d.getTime()/864e5+3)/7);return 'week-'+m;};
let take:(w:Wish)=>void=()=>{},previewTimer:any=0;
/** Whoever asks last is given the next world the player describes. */
export const onWorld=(f:(w:Wish)=>void)=>{take=f;};
const settings=()=>{const s:any={...defaults,seed:$('seed').value,count:Number($('count').value),demo:$('demo').value==='true',pattern:$('pattern').value,age:$('mapAge').value,wrap:$('mapWrap').value};for(const k of Object.keys(labels))s[k]=Number($('setting-'+k).value)/100;return s;};
const tellMap=()=>{$('mapText').textContent=PLANETS.find(p=>p.id===$('pattern').value)!.text+' '+AGES[$('mapAge').value].text;$('worldForm').dataset.tone=$('difficulty').value;};
// The sketch is made in short pieces, and dropped as soon as another setting changes: the form must always answer at once.
const preview=(wait=120)=>{clearTimeout(previewTimer);tellMap();previewTimer=setTimeout(()=>{const c=$('preview'),it=sketchSteps(settings(),c.width,c.height);let slow=0;const go=()=>{const end=performance.now()+9;/* a slow computer is told that the picture is coming */if(++slow===30){const x=c.getContext('2d');x.fillStyle='#14171acc';x.fillRect(0,0,c.width,c.height);x.fillStyle='#e7e6d9';x.font='15px sans-serif';x.textAlign='center';x.fillText('Drawing…',c.width/2,c.height/2);}let x;do x=it.next();while(!x.done&&performance.now()<end);if(!x.done){if($('generator').open)previewTimer=setTimeout(go,4);return;}if(x.value)c.getContext('2d').putImageData(new ImageData(x.value as any,c.width,c.height),0,0);};go();},wait);};
export function openForm(){$('seed').value=freshSeed();$('pattern').value=PLANETS[Math.floor(Math.random()*PLANETS.length)].id;$('wantTour').checked=false;$('generator').showModal();if(document.body.classList.contains('phone'))(document.activeElement as any)?.blur?.();preview(10);}
export function initForm(){$('generatorClose').onclick=()=>$('generator').close();
 $('count').innerHTML=COUNTS.map(n=>`<option value="${n}">${COUNT_NAMES[n]}</option>`).join('');
 $('generationSettings').innerHTML=Object.entries(labels).map(([id,label])=>`<label>${label}<input type="range" id="setting-${id}" min="0" max="100" value="${(defaults as any)[id]*100}"></label>`).join('');
 $('pattern').innerHTML=PLANETS.map(p=>`<option value="${p.id}">${p.name}</option>`).join('');$('pattern').value=defaults.pattern;$('mapAge').innerHTML=Object.entries(AGES).map(([id,a]:any)=>`<option value="${id}">${a.name}</option>`).join('');$('mapWrap').innerHTML=Object.entries(WRAPS).map(([id,n])=>`<option value="${id}">${n}</option>`).join('');$('mapWrap').value='ew';$('mapAge').value=defaults.age;
 try{$('difficulty').value=localStorage.getItem('difficulty')||'good';}catch{}if(!$('difficulty').value)$('difficulty').value='good';tellMap();
 $('worldForm').addEventListener('input',(e:any)=>{if(['difficulty','wantTour'].includes(e.target.id))tellMap();else preview(250);});$('randomSeed').onclick=$('another').onclick=()=>{$('seed').value=freshSeed();preview(10);};
 $('weekly').onclick=()=>{const s=weekSeed(),n=Number(s.slice(5));$('seed').value=s;$('pattern').value=PLANETS[n%PLANETS.length].id;$('count').value='100';$('mapAge').value=defaults.age;$('mapWrap').value='ew';for(const k of Object.keys(labels))$('setting-'+k).value=String((defaults as any)[k]*100);preview(10);};$('quick').onclick=()=>{hurry=true;$('worldForm').requestSubmit();};
 $('worldForm').onsubmit=(e:Event)=>{e.preventDefault();const tone=$('difficulty').value as Tone;try{localStorage.setItem('difficulty',tone);}catch{}const w={settings:settings(),tone,tour:$('wantTour').checked};$('generator').close();take(w);};}
