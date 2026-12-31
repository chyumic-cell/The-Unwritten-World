// What an answer does, as a player reads it. The full list stands in square brackets at the end of the answer's text; here it
// is taken apart, so that a window can show the few things that weigh most and keep the rest for whoever presses Explain.
                                                                    
const num=(t       )=>Number((/\d[\d,.]*/.exec(t)?.[0]||'0').replace(/,/g,''))||0;
/** How much one effect matters to somebody deciding, and whether it is a gain or a price. purse: the coin at hand. */
export function weigh(text       ,purse=1000)       {const v=num(text),minus=/^(for \d+ years?: )?[-−]/.test(text),sign=/^(for \d+ years?: )?[+\-−]/.test(text);
 let tone               =sign?(minus?'bad':'good'):'',weight=30;
 if(/% chance: /.test(text)){weight=1000;tone='bad';}/* a danger is never hidden */
 else if(/ die$/.test(text)){weight=1000;tone='bad';}
 else if(/this can mean war|claim your own seat|swear to defend/.test(text)){weight=1000;tone=/claim/.test(text)?'bad':'';}
 else if(/^[+\-−][\d,.]+ coin$/.test(text))weight=(minus?45:35)+Math.min(60,100*v/Math.max(1,purse));
 else if(/stability in every town$/.test(text))weight=45+v*12;
 else if(/stability here$/.test(text))weight=30+v*10;
 else if(/^for \d+ years?: /.test(text)){const up=/\+/.test(text),down=/[-−]/.test(text);weight=52+v;tone=up===down?'':up?'good':'bad';}
 else if(/ relations$/.test(text))weight=30+v*1.5;
 else if(/ grain$/.test(text))weight=38;
 else if(/ harvests$/.test(text)){weight=25+v*4;tone=/worse/.test(text)?'bad':'good';}
 else if(/for life$/.test(text))weight=70;
 else if(/settlers come$/.test(text)){weight=40;tone='good';}
 else if(/^people see you as/.test(text)||/^seen as /.test(text))weight=8;
 else if(/more will come/.test(text))weight=10;
 else if(/^the mayor /.test(text)){weight=28;tone=/less loyal|more corrupt/.test(text)?'bad':'good';}
 else if(/soldiers go home/.test(text)){weight=80;tone='bad';}
 else if(/ army morale$/.test(text))weight=36;
 else if(/^(they marry|they are betrothed|armies drill|soldiers are mustered|lower taxes|a standing trade deal|they live in your|your claimant|everyone here)/.test(text))weight=60;
 return {text,weight,tone};}
/** The words of an answer, and its effects one by one. An answer without a list of effects keeps all its words. */
export function takeApart(detail       ,purse=1000)                              {const m=/^([\s\S]*?)\s*\[([^\[\]]+)\]\s*$/.exec(detail);
 return m?{say:m[1],effects:m[2].split('; ').map(t=>weigh(t,purse))}:{say:detail,effects:[]};}
/** The main effects, in the order they were written: every danger, and the heaviest others up to `most` in all. */
export function mainEffects(L         ,most=3)         {if(L.length<=most)return L;
 const top=new Set([...L].sort((a,b)=>b.weight-a.weight).filter((e,i)=>i<most||e.weight>=1000));return L.filter(e=>top.has(e));}
