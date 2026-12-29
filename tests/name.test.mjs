import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync,readdirSync} from 'node:fs';
test('the game is called Blood & Border wherever a player can read it, and old saves are still found',()=>{const page=readFileSync('index.html','utf8');
 assert(page.includes('<title>Blood &amp; Border</title>'));assert(page.includes('<h1>BLOOD &amp; BORDER</h1>'));assert(!/unwritten/i.test(page.replace('https://github.com/chyumic-cell/The-Unwritten-World',''))/* the address of the source still has the old name */);
 const left=[];for(const f of readdirSync('src'))for(const line of readFileSync('src/'+f,'utf8').split('\n'))for(const m of line.matchAll(/.{0,24}unwritten.{0,12}/gi))left.push(f+': '+m[0]);
 for(const l of left)assert(/indexedDB\.open\('unwritten-age'|'unwritten-starts'|seed:'unwritten-832'/.test(l),'the old name is still in '+l);
 assert.equal(readFileSync('src/persistence.ts','utf8').split("indexedDB.open('unwritten-age',1)").length-1,1);});
