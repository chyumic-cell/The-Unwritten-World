import {readdir,mkdir,readFile,writeFile,copyFile} from 'node:fs/promises';
import {stripTypeScriptTypes} from 'node:module';
await mkdir('dist/src',{recursive:true});
for(const name of await readdir('src')) if(name.endsWith('.ts')) {
 const source=await readFile(`src/${name}`,'utf8');
 const js=stripTypeScriptTypes(source).replace(/from '(\.\/[^']+)\.ts'/g,"from '$1.js'");
 await writeFile(`dist/src/${name.replace('.ts','.js')}`,js);
}
for(const name of ['index.html','style.css']) await copyFile(name,`dist/${name}`);
await mkdir('dist/audio',{recursive:true});for(const name of await readdir('audio'))await copyFile(`audio/${name}`,`dist/audio/${name}`);
console.log('Built dependency-free offline application in dist/.');
