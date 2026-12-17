import fs from 'node:fs';
import {aliasRows,bucket} from '../snp-lookup.js';
export function generateLookup(tree,version,tsv,people){
 const parts=Array.from({length:128},()=>Object.create(null));
 const add=(key,id)=>{
  const part=parts[bucket(key)],prev=part[key];
  if(prev===undefined)part[key]=id;
  else if(prev!==id){
   if(Array.isArray(prev)){if(!prev.includes(id))prev.push(id)}
   else part[key]=[prev,id];
  }
 };
 const catalog={},nodes=[],ages=new Set();
 for(const p of people){
  if(p.type!=='Y')continue;
  const key=p.branch.split('>').at(-1).trim().toUpperCase(),n=tree.resolve(key);
  if(!n)continue;
  catalog[key]=n.id;
  for(const ancestor of tree.path(n))ages.add(ancestor.id);
 }
 for(const n of tree.byId.values()){
  const row=[n.id,n.parent,n.name];
  if(ages.has(n.id))row.push(n.tmrca,n.interval);
  nodes.push(row);
  for(const k of n.snps||[])add(k.toUpperCase(),n.id);
 }
 aliasRows(tsv,(key,id,name)=>{
  if(tree.byId.get(id)?.name!==name)throw Error('Inconsistent SNP index');
  add(key,id);
 });
 const dir=new URL('../data/lookup/',import.meta.url);
 fs.mkdirSync(dir,{recursive:true});
 const write=(file,value)=>fs.writeFileSync(new URL(file+'.json',dir),JSON.stringify({version,...value}));
 parts.forEach((keys,i)=>write(i,{keys}));
 write('catalog',{source:'FTDNAStat · https://ftdnastat.github.io/data/ · CC BY 4.0 · derived lookup for the Genopoisk catalog',catalog,nodes});
}
