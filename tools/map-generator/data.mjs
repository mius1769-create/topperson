import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const root=new URL('../../',import.meta.url);
const dest=new URL('data/map-statistics/',root);
const base='https://ftdnastat.github.io/data/latest/';
const sha=b=>createHash('sha256').update(b).digest('hex');
const all=process.argv.includes('--all');
const pilots={Y:['R-M269','R-M198','R-L1029','N-L550','G-M201','G-Y346578'],mt:['H1','U5a2']};
const env=vm.createContext({window:{}});
for(const p of ['data.js','display-records.js'])vm.runInContext(fs.readFileSync(new URL(p,root),'utf8'),env);
const catalog=env.window.HAPLO_DISPLAY_RECORDS.map(p=>({i:p.id,t:p.type,s:env.window.HAPLO_SUBCLADE_LABEL(p,'ru')}));
const longPH='E-V13 > CTS12223 > BY3880 > E5017 > CTS9320 > Z17264 > PH1173';
for(const r of catalog)if(r.t==='Y'&&r.s===longPH)r.s='E-PH1173';
async function get(path){
 if(process.env.TREE_DIR)return fs.readFileSync(process.env.TREE_DIR+'/'+path);
 const r=await fetch(base+path,{signal:AbortSignal.timeout(90000)});
 if(!r.ok)throw Error(path+' HTTP '+r.status);
 return Buffer.from(await r.arrayBuffer());
}
const manifestBytes=await get('datapackage.json'),manifest=JSON.parse(manifestBytes);
assert.match(manifest.version,/^\d{4}\.\d\d\.\d\d$/);
const out={version:manifest.version,sha256:sha(manifestBytes),source:base,hashes:{},audit:{},rows:[]};
const codes=new Map(Object.entries(JSON.parse(fs.readFileSync(new URL('./country-codes.json',import.meta.url)))));
function country(label){
 const plain=label.split(' (')[0].trim();
 if(['Unknown Origin','Sápmi','Netherlands Antilles'].includes(plain))return null;
 const iso=codes.get(plain);
 assert(iso,'Unknown geographic label '+label);
 return iso;
}
const sum=obj=>Object.values(obj).reduce((a,b)=>a+b,0);
const add=(counts,key,n)=>counts[key]=(counts[key]||0)+n;
const regions=Object.fromEntries(Object.entries({
 Adygea:'AD',Altai:'AL',Bashkortostan:'BA',Buryatia:'BU',Chechnya:'CE',Chuvashia:'CU',
 Dagestan:'DA',Ingushetia:'IN','Kabardino-Balkaria':'KB',Kalmykia:'KL','Karachay-Cherkessia':'KC',
 Karelia:'KR',Komi:'KO','Mari El':'ME',Mordovia:'MO','North Ossetia-Alania':'SE',Tatarstan:'TA',Udmurtia:'UD'
}).map(([label,id])=>['Russia (Republic of '+label+')','RU-'+id]));
for(const dna of ['Y','mt']){
 const file=dna.toLowerCase()+'dna_tree.json.gz';
 const bytes=await get(file),res=manifest.resources.find(r=>r.path===file);
 assert.equal(res.bytes,bytes.length);
 assert.equal(res.hash,'sha256:'+sha(bytes));
 out.hashes[file]=sha(bytes);
 const nodes=JSON.parse(gunzipSync(bytes));
 const byId=new Map(nodes.map(n=>[n.id,n]));
 assert.equal(nodes.length,byId.size);
 const denominator={},excluded={},labels={},roots=[],seen=new Set();
 const regionTotals={};
 let discrepancies=0;
 for(const node of nodes){
  if(node.parent===null)roots.push(node.id);
  if(sum(node.countries)!==node.kits)discrepancies++;
  node.counts={};
  for(const [label,n] of Object.entries(node.countries)){
   assert(Number.isSafeInteger(n)&&n>=0);
   const iso=country(label);
   if(!iso){add(excluded,label,n);continue}
   labels[label]=iso;
   add(denominator,iso,n);
   add(node.counts,iso,n);
   if(all&&label.startsWith('Russia (')){
    const key=regions[label];
    assert(key,'Unreviewed region '+label);
    add(regionTotals,key,n);
    add(node.regions??={},key,n);
   }
  }
 }
 const stack=[...roots];
 while(stack.length){
  const id=stack.pop();
  assert(!seen.has(id),'Duplicate child or cycle');
  seen.add(id);
  for(const child of byId.get(id).children){
   assert.equal(byId.get(child)?.parent,id);
   stack.push(child);
  }
 }
 assert.equal(seen.size,nodes.length);
 const records=catalog.filter(r=>r.t===(dna==='Y'?'Y':'MT'));
 const unique=new Set(records.map(r=>r.s));
 out.audit[dna]={nodes:nodes.length,roots:roots.length,records:records.length,unique:unique.size,discrepancies,
  excluded,labels,denominator,total:sum(denominator)};
 const targets=all?new Set([...pilots[dna],...unique]):pilots[dna];
 const lookup=new Map();
 for(const value of targets)lookup.set(value.toUpperCase(),new Map());
 function index(value,node,kind){
  const hits=lookup.get(value?.toUpperCase());
  if(hits&&!hits.has(node.id))hits.set(node.id,kind);
 }
 for(const node of nodes){
  index(node.name,node,'exact');
  if(dna==='Y'){
   if(node.yf)index(node.yf,node,'YFull');
   for(const s of node.snps)index(node.name.split('-')[0]+'-'+s,node,'SNP');
  }
 }
 const verified=new Set();
 if(all&&dna==='Y'){
  const file='snp_index.tsv.gz',buf=await get(file);
  const entry=manifest.resources.find(r=>r.path===file);
  assert.equal(entry.hash,'sha256:'+sha(buf));
  assert.equal(entry.bytes,buf.length);
  out.hashes[file]=sha(buf);
  const table=gunzipSync(buf).toString().split('\n');
  assert.equal(table[0].split('\t').slice(0,6).join(','),'dna,id,name,snp,ftdna_snp_id,aliases');
  for(const line of table){
   if(!/\b(M438|M46|PH1173)\b/.test(line))continue;
   const [type,id,branch,snp,,field]=line.split('\t');
   if(type!=='y'||!field)continue;
   const node=byId.get(+id);
   assert.equal(node?.name,branch);
   const aliases=JSON.parse(field.startsWith('"')?field.slice(1,-1).replaceAll('""','"'):field);
   for(const alias of aliases){
    const k=branch.split('-')[0]+'-'+alias;
    if(!['I-M438','N-M46','E-PH1173'].includes(k))continue;
    assert(node.snps.includes(snp));
    index(k,node,'SNP alias');
    verified.add(k+':'+id);
   }
  }
 }
 if(all)Object.assign(out.audit[dna],{regions,regionTotals});
 for(const name of targets){
  const row={dna,name,countries:{},total:0};
  if(all)row.ids=records.filter(r=>r.s===name).map(r=>r.i);
  out.rows.push(row);
  const hits=lookup.get(name.toUpperCase());
  row.candidates=[...hits].map(([id,method])=>({id,method,name:byId.get(id).name}));
  if(name.endsWith('*')){row.reason='Парагруппа не равнозначна всей ветви';continue}
  const exact=row.candidates.filter(c=>c.method==='exact');
  const hit=exact.length===1?exact[0]:hits.size===1?row.candidates[0]:null;
  if(!hit){row.reason=hits.size?'Неоднозначное обозначение ветви':'Нет однозначного соответствия в дереве';continue}
  if(all&&verified.has(name+':'+hit.id))row.aliasSource='snp_index.tsv.gz';
  if(name==='E-PH1173'){
   row.display=longPH;
   const lineage=[];
   for(let n=byId.get(hit.id);n;n=byId.get(n.parent))lineage.push(n.name);
   if(!row.aliasSource||!['E-V13','E-BY3880','E-CTS9320','E-Z17264'].every(k=>lineage.includes(k))){
    row.reason='Требуется проверка пути по дереву';continue;
   }
  }
  row.canonical=hit.name;
  row.method=hit.method;
  aggregate(row,hit.id);
 }
 function aggregate(row,id){
  const numerator={},regional={},todo=[id];
  row.nodes=0;
  while(todo.length){
   const n=byId.get(todo.pop());
   row.nodes++;
   for(const [iso,k] of Object.entries(n.counts))add(numerator,iso,k);
   if(n.regions)for(const [iso,k] of Object.entries(n.regions))add(regional,iso,k);
   todo.push(...n.children);
  }
  for(const [iso,n] of Object.entries(denominator).sort()){
   const k=numerator[iso]||0;
   assert(k<=n);
   if(n>0)row.countries[iso]=[k,n];
  }
  row.total=sum(numerator);
  if(all){
   row.regions={};
   for(const [iso,n] of Object.entries(regionTotals).sort()){
    const k=regional[iso]||0;
    assert(k<=n);
    if(n>0)row.regions[iso]=[k,n];
   }
   assert(sum(regional)<=numerator.RU||!sum(regional));
  }
  if(row.total<10)row.reason='Менее 10 записей с определённой страной происхождения';
 }
 if(all){
  const existing=out.rows.filter(r=>r.dna===dna);
  const names=new Map(existing.map(r=>[r.name.toUpperCase(),r]));
  // Only compare against an actual node of the released tree. For a star
  // paragroup, the unstarred node includes descendant branches and is not exact.
  const exactNames=new Map();
  for(const node of nodes){
   const k=node.name.toUpperCase();
   if(!exactNames.has(k))exactNames.set(k,[]);
   exactNames.get(k).push(node);
  }
  for(const r of existing){
   if(!r.reason||!r.ids.length)continue;
   const paragroup=r.name.endsWith('*');
   const base=paragroup?exactNames.get(r.name.slice(0,-1).toUpperCase()):null;
   if(paragroup?base?.length!==1:!r.canonical)continue;
   let node=paragroup?base[0]:byId.get(r.candidates.find(c=>c.name===r.canonical).id);
   let levels=0;
   if(!paragroup){node=byId.get(node.parent);levels=1}
   // Walk to the nearest adequately sampled ancestor, never the tree root.
   for(;node&&node.parent!==null;node=byId.get(node.parent),levels++){
    const {id,name}=node;
    let parent=names.get(name.toUpperCase());
    if(!parent){
     parent={dna,name,canonical:name,ids:[],parentOnly:true,countries:{},method:'exact',candidates:[{id,name,method:'exact'}]};
     aggregate(parent,id);
     if(parent.reason)continue;
     names.set(name.toUpperCase(),parent);
     out.rows.push(parent);
    }
    if(!parent.reason&&parent.canonical===name){
     r.fallback={name,levels,...(paragroup?{kind:'paragroup'}:{})};
     break;
    }
   }
  }
 }
}
fs.mkdirSync(dest,{recursive:true});
const path=new URL(all?'all.json':'pilot.json',dest);
const tmp=new URL(path.href+'.tmp-'+process.pid);
fs.writeFileSync(tmp,JSON.stringify(out)+'\n');
fs.renameSync(tmp,path);
console.table(out.rows.filter(r=>!all||pilots[r.dna].includes(r.name)).map(({dna,name,canonical,nodes,total,reason})=>({dna,name,canonical,nodes,total,reason})));
for(const [dna,a] of Object.entries(out.audit))console.log(dna,a.records,a.unique,a.total,a.excluded);
