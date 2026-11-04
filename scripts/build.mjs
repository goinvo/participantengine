import {mkdir,copyFile} from 'node:fs/promises';
await mkdir('dist/src',{recursive:true});
for(const file of ['index.html','src/app.js','src/data.js','src/engine.js','src/styles.css','src/journey.js','src/JourneyUI.js']) await copyFile(file,`dist/${file}`);
console.log('Built 7 browser files into dist/.');
