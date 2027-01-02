import fs from 'node:fs';

const norm = x => x.split('?')[0].replace(/^\/+/, '');
const manifest = JSON.parse(fs.readFileSync('data/map-manifest.json', 'utf8'));
const known = new Set();
const expected = new Map();
const byName = new Map(manifest.maps.map(m=>[m.dna+':'+m.name,m]));
for(const r of JSON.parse(fs.readFileSync('data/map-statistics/all.json','utf8')).rows){
  const line=byName.get(r.dna+':'+(r.fallback?.name||r.name));
  if(!line || (r.fallback && line.reason))throw Error('Missing target '+r.name);
  for(const id of r.ids)expected.set('person/'+id+'/index.html',{line,r});
}

for (const map of manifest.maps || []) {
  if (map.reason) continue;
  for (const part of [map,map.world,map.regional].filter(Boolean))for (const key of ['path', 'png']) {
    if (!part[key]) continue;
    const p = norm(part[key]);
    if (!fs.existsSync(p)) throw new Error(`missing manifest file: ${p}`);
    known.add(p);
  }
}

const pages = fs.readdirSync('person')
  .map(id => `person/${id}/index.html`)
  .filter(fs.existsSync);

let pagesWithMaps = 0;
let fallbackPages = 0;
const refs = new Set();

for (const file of pages) {
  const html = fs.readFileSync(file, 'utf8');
  let hasMap = false;
  const paths=new Set();

  for (const m of html.matchAll(/(?:src|data-src|data-img|data-png|href)="([^"]+\.(?:webp|png))(?:\?[^"]*)?"/gi)) {
    const ref = norm(m[1].replace(/^(?:\.\.\/)+/, ''));
    if (!ref.startsWith("assets/maps/")) continue;
    if (!fs.existsSync(ref)) throw new Error(`missing referenced file: ${ref}`);
    if (!known.has(ref)) throw new Error(`not in manifest: ${ref}`);
    refs.add(ref);
    paths.add(ref);
    hasMap = true;
  }

  if (hasMap) pagesWithMaps++;
  const entry=expected.get(file);
  if(!entry)throw Error('Unexpected page '+file);
  const {line,r}=entry;
  if(hasMap===!!line.reason)throw Error('Wrong visibility '+file);
  if(!line.reason){
    for(const asset of [line,line.world,line.regional].filter(Boolean)){
      if(!paths.has(asset.path)||!paths.has(asset.png))throw Error('Wrong map '+asset.path+' on '+file);
    }
    if(r.fallback){
      const esc=s=>s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('>','&gt;').replaceAll('<','&lt;');
      const notice='data-child="'+esc(r.name)+'" data-parent="'+esc(r.fallback.name)+'" data-levels="'+r.fallback.levels+'"';
      if(!html.includes(notice))throw Error('Missing parent notice on '+file);
      if(r.fallback.kind==='paragroup'&&!html.includes(notice+' data-kind="paragroup"'))throw Error('Missing paragroup notice on '+file);
      fallbackPages++;
    }
  }
}

// Regression: these three public profiles must have a verified geographic map.
for(const id of [97,27,184]){
 const file='person/'+id+'/index.html',entry=expected.get(file);
 if(!entry||entry.line.reason||!fs.readFileSync(file,'utf8').includes('class="panel lm-panel"'))throw Error('Missing regression map '+file);
 console.log('Verified map:',id,entry.r.name,'=>',entry.line.name,'carriers',entry.line.carriers);
}
const webp = [...refs].filter(r => /\.webp$/i.test(r)).length;
const png = [...refs].filter(r => /\.png$/i.test(r)).length;

if (!pagesWithMaps || webp !== png || pages.length!==expected.size) throw Error("Map references incomplete");
console.log(JSON.stringify({
  pages: pages.length,
  pagesWithMaps,
  fallbackPages,
  webp,
  png,
  distinctRefs: refs.size
}));
