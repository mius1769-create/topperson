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
let checked=0,regionalChecked=0,fallbackCount=0;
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
 const regional=new Map([...stats.keys()].map(name=>[name,{}]));
 const regions=data.audit[dna].regions;
 const regionTotals={},subtreeTotals=new Map();
 if(all){
  assert.equal(new Set(Object.values(regions)).size,18);
  assert.equal(regions['Russia (Republic of Dagestan)'],'RU-DA');
  assert.equal(regions['Russia (Republic of Tatarstan)'],'RU-TA');
  assert(!regions['Russian Federation']);
 }
 assert.equal(rows.filter(r=>r.ids?.length).length,all?data.audit[dna].unique:0);
 const totals={};
 for(const n of nodes){
  const applicable=[totals];
  const regionalTargets=[regionTotals];
  const direct=Object.entries(n.countries).reduce((s,[label,count])=>s+(label in excluded?0:count),0);
  for(let p=n;p;p=index.get(p.parent)){
   subtreeTotals.set(p.id,(subtreeTotals.get(p.id)||0)+direct);
   if(stats.has(p.name)){
    applicable.push(stats.get(p.name));
    regionalTargets.push(regional.get(p.name));
   }
  }
  for(const [label,count] of Object.entries(n.countries)){
   if(label in excluded)continue;
   const iso=labels[label];
   assert.ok(iso);
   for(const s of applicable)s[iso]=(s[iso]||0)+count;
   if(all&&label.startsWith('Russia (Republic of ')){
    assert.match(regions[label],/^RU-[A-Z]{2}$/);
    for(const s of regionalTargets)s[regions[label]]=(s[regions[label]]||0)+count;
   }
  }
 }
 for(const r of rows){
  if(!r.canonical){

   assert.ok(r.reason&&r.total===0&&!Object.keys(r.countries).length);
   assert.ok(r.name.endsWith('*')||r.candidates.length!==1);
   let expected;
   if(all&&r.ids.length&&r.name.endsWith('*')){
    const base=nodes.filter(n=>n.name.toUpperCase()===r.name.slice(0,-1).toUpperCase());
    if(base.length===1){
     let levels=0;
     for(let p=base[0];p&&p.parent!==null;p=index.get(p.parent),levels++){
      if(subtreeTotals.get(p.id)<10)continue;
      const target=rows.find(t=>t.name===p.name);
      assert(target&&!target.reason&&target.canonical===p.name);
      expected={name:p.name,levels,kind:'paragroup'};
      fallbackCount+=r.ids.length;
      break;
     }
    }
   }
   assert.deepEqual(r.fallback,expected,r.name);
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
  if(all){
   assert.equal(r.total,subtreeTotals.get(n.id));
   assert.deepEqual(regionTotals,data.audit[dna].regionTotals);
   assert.deepEqual(Object.keys(r.regions).sort(),Object.keys(regionTotals).filter(iso=>regionTotals[iso]>0).sort());
   for(const [iso,pair] of Object.entries(r.regions)){
    assert.deepEqual(pair,[regional.get(r.canonical)[iso]||0,regionTotals[iso]]);
    regionalChecked++;
   }
   let expected;
   if(r.total<10&&r.ids.length){
    let ancestor=n;
    for(let levels=1;ancestor.parent!==null;levels++){
     ancestor=index.get(ancestor.parent);
     if(ancestor.parent===null)break;
     if(subtreeTotals.get(ancestor.id)<10)continue;
     expected={name:ancestor.name,levels};
     const target=rows.find(t=>t.name===ancestor.name);
     assert(target&&!target.reason&&target.canonical===ancestor.name);
     fallbackCount+=r.ids.length;
     break;
    }
   }
   assert.deepEqual(r.fallback,expected,r.name);
   if(r.parentOnly)assert(!r.ids.length&&rows.some(t=>t.fallback?.name===r.name));
  }
  checked+=Object.keys(r.countries).length;
  if(!all)console.log(r.name,Object.keys(r.countries).length,'pairs OK');
 }
}
console.log(checked,'country pairs validated from parent links');
if(all)console.log(regionalChecked,'regional pairs checked,',fallbackCount,'fallback profiles');
