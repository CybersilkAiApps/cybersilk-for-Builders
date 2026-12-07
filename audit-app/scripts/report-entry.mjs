import { mkdir, copyFile } from 'node:fs/promises';
// GitHub Pages needs a physical HTML entry for direct report navigation and reloads.
await mkdir(new URL('../dist/results/', import.meta.url), {recursive:true});
await copyFile(new URL('../dist/index.html',import.meta.url),new URL('../dist/results/index.html',import.meta.url));
