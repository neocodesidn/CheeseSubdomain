import { readdir } from 'node:fs/promises';
export async function loadPlugins(){
 const plugins=[]; for(const d of await readdir(new URL('../plugins/',import.meta.url),{withFileTypes:true})) if(d.isDirectory()) plugins.push((await import(`../plugins/${d.name}/index.js`)).default);
 const names=new Set(); for(const p of plugins) for(const c of p.commands||[]){if(names.has(c.name)) throw Error('Duplicate command '+c.name);names.add(c.name);} return plugins;
}
