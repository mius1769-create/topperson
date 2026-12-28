import fs from 'node:fs';

const norm = x => x.split('?')[0].replace(/^\/+/, '');
const manifest = JSON.parse(fs.readFileSync('data/map-manifest.json', 'utf8'));
const known = new Set();

for (const map of manifest.maps || []) {
  if (map.reason) continue;
  for (const key of ['path', 'png']) {
    if (!map[key]) continue;
    const p = norm(map[key]);
    if (!fs.existsSync(p)) throw new Error(`missing manifest file: ${p}`);
    known.add(p);
  }
}

const pages = fs.readdirSync('person')
  .map(id => `person/${id}/index.html`)
  .filter(fs.existsSync);

let pagesWithMaps = 0;
const refs = new Set();

for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  let hasMap = false;

  for (const m of html.matchAll(/(?:src|data-src|href)="([^"]+\.(?:webp|png))(?:\?[^"]*)?"/gi)) {
    const ref = norm(m[1].replace(/^(?:\.\.\/)+/, ''));
    if (!ref.startsWith("assets/maps/")) continue;
    if (!fs.existsSync(ref)) throw new Error(`missing referenced file: ${ref}`);
    if (!known.has(ref)) throw new Error(`not in manifest: ${ref}`);
    refs.add(ref);
    hasMap = true;
  }

  if (hasMap) pagesWithMaps++;
}

const webp = [...refs].filter(r => /\.webp$/i.test(r)).length;
const png = [...refs].filter(r => /\.png$/i.test(r)).length;

if (!pagesWithMaps || webp !== png) throw Error("Map references incomplete");
console.log(JSON.stringify({
  pages: pages.length,
  pagesWithMaps,
  webp,
  png,
  distinctRefs: refs.size
}));
