import {mkdir,copyFile} from 'node:fs/promises';
// Materialize the unlinked review route for static hosts without SPA rewrites.
await mkdir('dist/mascot-lab',{recursive:true});
await copyFile('dist/index.html','dist/mascot-lab/index.html');
