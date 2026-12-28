// Independent upward traversal. Run with TREE_DIR pointing at the release used in data.mjs.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
const all=process.argv.includes('--all');
const data=JSON.parse(fs.readFileSync(new URL('../../data/map-statistics/'+(all?'all':'pilot')+'.json',import.meta.url)));
const read=file=>fs.readFileSync(process.env.TREE_DIR+'/'+file);
const sha=b=>createHash('sha256').update(b).digest('hex');
assert.equal(sha(read('datapackage.json')),data.sha256);
if(all){
 const ids=data.rows.flatMap(r=>r.ids);
 assert.equal(new Set(ids).size,ids.length);
 assert.equal(ids.length,data.audit.Y.records+data.audit.mt.records);
 assert.equal(data.rows.filter(r=>r.ids.length).length,data.audit.Y.unique+data.audit.mt.unique);
}else assert.equal(data.rows.length,8);
let checked=0;
const aliasIds=new Map();
if(all){
 const file='snp_index.tsv.gz',buf=read(file);
 assert.equal(sha(buf),data.hashes[file]);
 for(const line of gunzipSync(buf).toString().split('\n')){
  if(!line.startsWith('y\t')||!/\b(PH1173|M46|M438)\b/.test(line))continue;
  const [,id,label,,,field]=line.split('\t');
  for(const code of ['I-M438','N-M46','E-PH1173']){
   const [group,snp]=code.split('-');
   if(!label.startsWith(group+'-')||!field.includes('"'+snp+'"'))continue;
   const matched=aliasIds.get(code)||new Set();
   matched.add(+id);
   aliasIds.set(code,matched);
  }
 }
}
for(const dna of ['Y','mt']){
 const file=dna.toLowerCase()+'dna_tree.json.gz',bytes=read(file);
 assert.equal(sha(bytes),data.hashes[file]);
 const nodes=JSON.parse(gunzipSync(bytes)),index=new Map(nodes.map(n=>[n.id,n]));
 const {labels,excluded}=data.audit[dna];
 for(const [label,code] of Object.entries({'United Kingdom':'GB','England':'GB','Russian Federation':'RU','Russia (Republic of Tatarstan)':'RU','France':'FR','Germany':'DE','Serbia':'RS','Burkina Faso':'BF','Benin':'BJ'})){
  if(label in labels)assert.equal(labels[label],code);
 }
 const rows=data.rows.filter(r=>r.dna===dna);
 const stats=new Map(rows.filter(r=>r.canonical).map(r=>[r.canonical,{}]));
 assert.equal(rows.filter(r=>r.ids?.length).length,all?data.audit[dna].unique:0);
 const totals={};
 for(const n of nodes){
  const applicable=[totals];
  for(let p=n;p;p=index.get(p.parent)){
   if(stats.has(p.name))applicable.push(stats.get(p.name));
  }
  for(const [label,count] of Object.entries(n.countries)){
   if(label in excluded)continue;
   const iso=labels[label];
   assert.ok(iso);
   for(const s of applicable)s[iso]=(s[iso]||0)+count;
  }
 }
 for(const r of rows){
  if(!r.canonical){
   assert.ok(r.reason&&r.total===0&&!Object.keys(r.countries).length);
   assert.ok(r.name.endsWith('*')||r.candidates.length!==1);
   continue;
  }
  const match=r.candidates.filter(c=>c.name===r.canonical);
  assert.equal(match.length,1);
  if(r.candidates.length>1)assert.equal(r.method,'exact');
  const n=index.get(match[0].id);
  assert.equal(n.name,r.canonical);
  const markers=[n.name,...(dna==='Y'?[n.yf,...n.snps.map(s=>n.name.split('-')[0]+'-'+s)]:[])];
  if(r.aliasSource)assert.deepEqual(aliasIds.get(r.name),new Set([n.id]));
  assert.ok(markers.some(m=>m?.toUpperCase()===r.name.toUpperCase())||r.aliasSource&&aliasIds.get(r.name).has(n.id),r.name);
  const k=stats.get(r.canonical);
  assert.deepEqual(Object.keys(r.countries).sort(),Object.keys(totals).filter(code=>totals[code]).sort());
  for(const [iso,pair] of Object.entries(r.countries))assert.deepEqual(pair,[k[iso]||0,totals[iso]]);
  assert.equal(r.total,Object.values(k).reduce((a,b)=>a+b,0));
  assert.equal(!!r.reason,r.total<10);
  checked+=Object.keys(r.countries).length;
  if(!all)console.log(r.name,Object.keys(r.countries).length,'pairs OK');
 }
}
console.log(checked,'country pairs validated from parent links');
