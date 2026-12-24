// Sound. One file of music played on a loop (audio/music.mp3); every other sound is made here, from nothing, so the game
// stays a handful of files: a soft click on every button, a two-note chime when news arrives, and the crackle of muskets
// and rifles when a battle is being fought on the part of the map you are looking at (louder the closer you are).
// Browsers allow sound only after the player first touches the page, so nothing starts before that. Off is remembered.
let ctx                  =null,music                      =null,master              =null,on=true,started=false;
try{on=localStorage.getItem('ua-sound')!=='0';}catch{}
export const soundOn=()=>on;
function audio(){if(!ctx){const C=(globalThis       ).AudioContext||(globalThis       ).webkitAudioContext;if(!C)return null;ctx=new C();master=ctx .createGain();master .gain.value=.5;master .connect(ctx .destination);}if(ctx .state==='suspended')ctx .resume();return ctx;}
function start(){if(started)return;started=true;audio();if(!music){music=new Audio('audio/music.mp3');music.loop=true;music.volume=.32;music.preload='auto';}if(on)music.play().catch(()=>{started=false;});}
export function setSound(v        ){on=v;try{localStorage.setItem('ua-sound',v?'1':'0');}catch{}if(v){started=false;start();}else music?.pause();}
function tone(f       ,t0       ,len       ,vol       ,type               ='sine'){const c=audio();if(!c||!master)return;const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.value=f;g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(vol,t0+.005);g.gain.exponentialRampToValueAtTime(.0001,t0+len);o.connect(g);g.connect(master);o.start(t0);o.stop(t0+len+.02);}
export function click(){if(!on)return;const c=audio();if(!c)return;tone(1800,c.currentTime,.03,.08,'triangle');}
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
 let lastNotice=-1,lastShots=0;
 setInterval(()=>{const s=get.state(),g=s?.sim?.game;if(!g)return;const n=g.nextNotice??0;if(lastNotice<0)lastNotice=n;else if(n>lastNotice){lastNotice=n;chime();}
  if(!get.running()||performance.now()-lastShots<450)return;const F=g.war?.fights;if(!F)return;const r=get.renderer,W=get.canvas.clientWidth,H=get.canvas.clientHeight,day=s.sim.day;
  let best=0,weight=0;for(const [k,ft] of Object.entries     (F)){if(!ft||ft.over||day-ft.last>3)continue;const p=s.world.provinces[Number(k)];if(!p)continue;const [x,y]=r.screen(p.x,p.y);if(x<-40||y<-40||x>W+40||y>H+40)continue;
   const zoom=Math.min(1,Math.max(.15,(r.scale||1)/2.5)),centre=1-Math.min(1,Math.hypot(x-W/2,y-H/2)/Math.max(W,H)),near=zoom*(.5+.5*centre);if(near>best){best=near;weight=Math.min(2,((ft.sa||0)+(ft.sb||0))/3000);}}
  if(best>0){lastShots=performance.now();volley(weight,best);}},150);}
