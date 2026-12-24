// Puts the finished game in docs/, the folder GitHub Pages serves to browsers and phones.
import {readdir,mkdir,copyFile,rm,writeFile} from 'node:fs/promises';
await import('./build.mjs');
await rm('docs',{recursive:true,force:true});await mkdir('docs/src',{recursive:true});
const made=new Set((await readdir('src')).map(n=>n.replace('.ts','.js')));
for(const n of await readdir('dist/src'))if(made.has(n))await copyFile(`dist/src/${n}`,`docs/src/${n}`);
for(const n of ['index.html','style.css'])await copyFile(`dist/${n}`,`docs/${n}`);
await mkdir('docs/audio',{recursive:true});for(const n of await readdir('dist/audio'))await copyFile(`dist/audio/${n}`,`docs/audio/${n}`);
await writeFile('docs/.nojekyll','');console.log('Ready to publish: docs/');
