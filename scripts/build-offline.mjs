import { readFile, writeFile, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';

async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(e => e.isDirectory() ? files(`${dir}/${e.name}`) : `${dir}/${e.name}`))).flat();
}
const manifest = JSON.parse(await readFile('.next/prerender-manifest.json', 'utf8'));
const assets = (await files('.next/static')).map(p => p.replace('.next/', '/_next/'));
const routes = Object.keys(manifest.routes).filter(p => !p.includes('.') && !p.startsWith('/_'));
const urls = [...new Set([...routes, ...assets, '/manifest.json'])];
const version = createHash('sha256').update(JSON.stringify(urls)).digest('hex').slice(0, 16);
await writeFile('public/offline-manifest.js', `self.KEYSEC_OFFLINE = ${JSON.stringify({ version, urls })};\n`);
console.log(`Offline manifest: ${routes.length} routes, ${assets.length} assets`);
