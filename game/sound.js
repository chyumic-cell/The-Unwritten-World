import {SCORE,moodOf,callFor,markOf,                   } from './score.js';
// Sound. The music follows the realm (score.ts chooses: war, hard years, good years, quiet) and short calls mark a war, a
// victory or a loss; those are files in audio/. The small sounds are made here, from nothing: a soft click on every
// button, a two-note chime when news arrives, and the crackle of muskets and rifles when a battle is being fought on the
// part of the map you are looking at (louder the closer you are).
// Browsers allow sound only after the player first touches the page, so nothing starts before that. Off is remembered.
let ctx                  =null,music                      =null,master              =null,on=true,started=false;
let tunes=true;/* the music alone can be put off, and the small sounds stay */
try{on=localStorage.getItem('ua-sound')!=='0';tunes=localStorage.getItem('ua-music')!=='0';}catch{}
export const soundOn=()=>on,musicOn=()=>on&&tunes;
function audio(){if(!ctx){const C=(globalThis       ).AudioContext||(globalThis       ).webkitAudioContext;if(!C)return null;ctx=new C();master=ctx .createGain();master .gain.value=.5;master .connect(ctx .destination);}if(ctx .state==='suspended')ctx .resume();return ctx;}
// One player for all the music, given a new piece each time: phones let a page start only the player that was first touched.
const LOUD=.34;let mood     ='calm',want     ='calm',wantSince=0,piece='',pieceAt=0,fade=1,fadeTo=1,duckUntil=0;
const nextPiece=(m     )=>{const list=SCORE[m].filter(x=>x!==piece);return list[Math.floor(Math.random()*list.length)]||SCORE[m][0];};
function playPiece(name       ){if(!music)return;piece=name;pieceAt=performance.now();music.src=`audio/${name}.mp3`;fade=0;fadeTo=1;music.volume=0;music.play().catch(()=>{started=false;});}
function start(){if(started)return;started=true;audio();if(!music){music=new Audio();music.preload='auto';music.addEventListener('ended',()=>{if(on&&tunes)playPiece(nextPiece(mood));});}if(!on||!tunes)return;if(piece)music.play().catch(()=>{started=false;});else{mood=want;playPiece(SCORE[mood][0]);}}
// A new mood must last a few seconds before the music turns to it, and a piece is heard for a while before it is left, except for war.
function turnMusic(now       ,dt       ){if(!music||!on||!tunes||!started)return;if(want!==mood&&now-wantSince>4000&&(want==='war'||now-pieceAt>25000)){mood=want;if(!SCORE[mood].includes(piece)||mood==='war')fadeTo=0;}
 fade+=Math.sign(fadeTo-fade)*Math.min(Math.abs(fadeTo-fade),dt/2.5);if(fadeTo===0&&fade===0)playPiece(mood==='war'?SCORE.war[0]:nextPiece(mood));music.volume=LOUD*fade*(now<duckUntil?.35:1);}
const callBufs                                              ={};let lastCall=-1e9;
export function playCall(name       ){if(!on||!started||performance.now()-lastCall<15000)return;const c=audio();if(!c||!master)return;lastCall=performance.now();
 (callBufs[name]??=fetch(`audio/${name}.mp3`).then(r=>{if(!r.ok)throw Error(String(r.status));return r.arrayBuffer();}).then(b=>c.decodeAudioData(b))).then(b=>{if(!on)return;const s=c.createBufferSource(),g=c.createGain();s.buffer=b;g.gain.value=.95;s.connect(g);g.connect(master );s.start();duckUntil=performance.now()+b.duration*900;}).catch(()=>{delete callBufs[name];});}
export function setSound(v        ,m=true){on=v;tunes=m;try{localStorage.setItem('ua-sound',v?'1':'0');localStorage.setItem('ua-music',m?'1':'0');}catch{}if(!v||!m)music?.pause();if(v){started=false;start();}}
function tone(f       ,t0       ,len       ,vol       ,type               ='sine'){const c=audio();if(!c||!master)return;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.005);g.gain.exponentialRampToValueAtTime(.0001,t0+len);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+len+.02);}
export function click(){if(!on)return;const c=audio();if(!c)return;tone(1800,c.currentTime,.03,.08,'triangle');}
/** A heavy button going down: a dull knock, a metal tick, and on a phone a short buzz. */
export function thunk(){try{if((navigator       ).userActivation?.isActive)navigator.vibrate?.(14);}catch{}if(!on)return;const c=audio();if(!c)return;const t=c.currentTime;tone(95,t,.12,.5,'sine');tone(52,t+.01,.16,.45,'triangle');tone(1450,t,.03,.05,'square');}
export function chime(){if(!on)return;const c=audio();if(!c)return;const t=c.currentTime;tone(660,t,.25,.09);tone(990,t+.11,.3,.08);}
let noiseBuf                 =null;
function shot(t0       ,vol       ){const c=audio();if(!c||!master)return;if(!noiseBuf){noiseBuf=c.createBuffer(1,c.sampleRate*.3,c.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,3);}
 const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=noiseBuf;f.type='bandpass';f.frequency.value=700+Math.random()*1600;f.Q.value=.8;g.gain.setValueAtTime(vol,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+.18+Math.random()*.12);s.connect(f);f.connect(g);g.connect(master);s.start(t0);s.stop(t0+.32);}
// a volley: a few shots spread over half a second; heavier fighting, more shots
export function volley(weight       ,near       ){if(!on||near<=0)return;const c=audio();if(!c)return;const n=Math.min(7,1+Math.floor(weight*3+Math.random()*2));for(let k=0;k<n;k++)shot(c.currentTime+Math.random()*.55,.05+.22*near);}
// wiring: clicks on any button or choice, news chimes, and battles on screen, checked a few times a second
export function initSound(get                                                                          ){
 const first=()=>{if(on)start();};addEventListener('pointerdown',first,{capture:true});addEventListener('keydown',first,{capture:true});
 document.addEventListener('click',(e    )=>{const t=e.target?.closest?.('button,select,summary,[data-click],.tab,a');if(t)click();},{capture:true});
 let seen    =null,mark     ={notice:0,battle:''},lastTurn=performance.now(),lookAt=0;
 setInterval(()=>{const now=performance.now(),s=get.state();turnMusic(now,Math.min(.5,(now-lastTurn)/1000));lastTurn=now;if(now<lookAt||!s?.sim?.game)return;lookAt=now+1000;const g=s.sim.game,m=moodOf(s);if(m!==want){want=m;wantSince=now;}
  if(seen!==g){seen=g;mark=markOf(g);return;}const call=callFor(s,mark);mark=markOf(g);if(call)playCall(call);},100);
 let lastNotice=-1,lastShots=0;
 setInterval(()=>{const s=get.state(),g=s?.sim?.game;if(!g)return;const n=g.nextNotice??0;if(lastNotice<0)lastNotice=n;else if(n>lastNotice){lastNotice=n;chime();}
  if(!get.running()||performance.now()-lastShots<450)return;const F=g.war?.fights;if(!F)return;const r=get.renderer,W=get.canvas.clientWidth,H=get.canvas.clientHeight,day=s.sim.day;
  let best=0,weight=0;for(const [k,ft] of Object.entries     (F)){if(!ft||ft.over||day-ft.last>3)continue;const p=s.world.provinces[Number(k)];if(!p)continue;const [x,y]=r.screen(p.x,p.y);if(x<-40||y<-40||x>W+40||y>H+40)continue;
   const zoom=Math.min(1,Math.max(.15,(r.scale||1)/2.5)),centre=1-Math.min(1,Math.hypot(x-W/2,y-H/2)/Math.max(W,H)),near=zoom*(.5+.5*centre);if(near>best){best=near;weight=Math.min(2,((ft.sa||0)+(ft.sb||0))/3000);}}
  if(best>0){lastShots=performance.now();volley(weight,best);}},150);}
