// How to play, in words anyone can follow. Shown when a first campaign begins, and always under Menu.
const WORDS:[string,string][]=[
 ['Stability','How calm and happy a town is, from 0 to 100%. Under 35% people may rebel. Lower taxes, enough food and peace raise it.'],
 ['Months of food','How long your people can eat from the stores. Below 2 is dangerous: buy extra food under Government, Taxes and spending.'],
 ['Opinion','What another country thinks of you, from -100 (hates you) to +100 (loves you). Gifts and treaties raise it. War lowers it.'],
 ['Infamy','How much the world fears you. It goes up when you attack countries that did nothing to you, and fades with time. When it is high, others join together against you.'],
 ['Siege','Your army sits in an enemy town until the bar is full. Then the town is yours.'],
 ['Minister','Someone who runs one part of your country for you: war, money, diplomacy, spies, or schools and faith. Without one, that part does nothing.'],
 ['Skill points','How good a person is at something, usually from 1 to 100. Higher means better at that job.'],
 ['Better fields','Coin spent on canals, fields and farm roads. It slowly raises every harvest, by a quarter at most. The game used to call this “public works”.'],
 ['Heir','Who rules after you die. In a family rule, no heir means the game ends, so marry and have children.']];
export function howTo(first=false,tour=false):Promise<boolean>{const o=document.createElement('div');o.className='askveil';o.innerHTML=`<div class="askbox howto"><h3>How to play</h3><div class="askbody">
 <p><b>You rule one town. The goal is to rule the whole world.</b> Take it one neighbour at a time, by war or by friendship.</p>
 <ol><li><b>Press ▶ to make time pass.</b> ⏸ stops it. More arrows are faster.</li>
 <li><b>Follow the box at the top of the map.</b> It always says what to do next, and its gold button takes you there.</li>
 <li><b>Marry, and pick ministers.</b> Children carry on your rule when you die. Ministers do the work for you.</li>
 <li><b>Attack a neighbour weaker than you.</b> Government, Military, “Who should I attack?” lists them, weakest first. Declare war, raise soldiers, and send them to the town.</li>
 <li><b>Wait there until the siege bar is full.</b> The town is now yours. Then make peace, rest, and choose the next one.</li></ol>
 <p><b>You lose</b> if your last town is taken, or if you die with nobody to rule after you.</p>
 <p><b>Lost in a menu?</b> Press the × in its top right corner.</p>
 <details><summary>What the words mean</summary>${WORDS.map(([k,v])=>`<p><b>${k}.</b> ${v}</p>`).join('')}</details></div>
 <div class="askbtns">${tour?'<button data-tour>Guided tour</button>':''}<button data-close class="gold">${first?'Start playing':'Got it'}</button></div></div>`;
 return new Promise<boolean>(done=>{const end=(t:boolean)=>()=>{o.remove();done(t);},b=o.querySelector('[data-tour]') as any;if(b)b.onclick=end(true);(o.querySelector('[data-close]') as any).onclick=end(false);document.body.append(o);});}
