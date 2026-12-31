import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {buildTree,nodeAge} from '../ftdnastat-tree.js';
import {distribution} from '../distribution.js';
const root=new URL('../',import.meta.url);
const cache=new URL('data/distributions.json',root);
const ref=JSON.parse(fs.readFileSync(new URL('data/branch-summary.json',root)));
const read=async file=>{
 if(process.env.TREE_DIR)return fs.readFileSync(process.env.TREE_DIR+'/'+file);
 const res=await fetch('https://ftdnastat.github.io/data/latest/'+file,{signal:AbortSignal.timeout(40000)});
 if(!res.ok)throw Error('Tree download '+res.status);
 return Buffer.from(await res.arrayBuffer());
};
export async function refresh(people){
 const manifest=JSON.parse(await read('datapackage.json'));
 const data={version:manifest.version,groups:{...ref.groups,'MT:N':'MT:N','Y:Q1b':'Y:Q-L275'},branches:{},nodes:{},ages:{},lineages:{}};
 for(const type of ['Y','MT']){
  const file=type.toLowerCase()+'dna_tree.json.gz';
  const bytes=await read(file);
  if('sha256:'+createHash('sha256').update(bytes).digest('hex')!==manifest.resources.find(r=>r.path===file).hash)throw Error('Inconsistent release');
  const tree=buildTree(JSON.parse(gunzipSync(bytes)),type);
  if(type==='Y'){
   try{
    const index=await read('snp_index.tsv.gz');
    if('sha256:'+createHash('sha256').update(index).digest('hex')!==manifest.resources.find(r=>r.path==='snp_index.tsv.gz').hash)throw Error('Inconsistent index');
    const {generateLookup}=await import('./lookup.mjs');
    generateLookup(tree,manifest.version,gunzipSync(index).toString('utf8'),people);
   }catch(e){if(process.env.TREE_DIR)throw e;console.warn('Live SNP lookup only',e.message)}
  }
  // Match exact group names only. A broad label is not always a unique node.
  for(const p of people.filter(p=>p.type===type)){
   const key=type+':'+p.group;
   if(!data.groups[key]&&type==='MT'&&tree.resolve(p.group)?.name===p.group)data.groups[key]=key;
  }
  function record(node){
   const key=type+':'+node.name;
   if(!(key in data.nodes))data.nodes[key]=distribution(node,tree.byId);
   const parent=tree.byId.get(node.parent);
   const childNames=(node.children||[]).map(id=>tree.byId.get(id)?.name).filter(Boolean);
   data.lineages[key]={ancestry:tree.path(node).map(n=>n.name),parent:parent?.name||null,children:childNames.slice(0,3),count:childNames.length};
   const age=nodeAge(node);if(age?.low&&age.high)data.ages[key]=age;
   return key;
  }
  for(const key of new Set(Object.values(data.groups))){
   if(!key?.startsWith(type+':'))continue;
   const node=tree.resolve(key.slice(type.length+1));
   if(node&&node.name===key.slice(type.length+1))record(node);
  }
  for(const p of people.filter(p=>p.type===type)){
   const key=type+':'+p.branch;
   const mapped=ref.branches[key]||data.groups[key];
   const token=p.branch.split('>').at(-1).trim();
   // The FTDNAStat SNP index lists PH1173 as an alias of BY4281 at E-BY4280.
   const label=type==='Y'&&token==='PH1173'?'E-BY4280':token;
   const node=tree.resolve(mapped?mapped.slice(type.length+1):label);
   if(!node||node.name[0]!==p.group[0])continue;
   data.branches[key]=record(node);
  }
  if(type==='Y'){
   const example=tree.resolve('N-L550');
   if(example)record(example);
  }
 }
 if(Object.keys(data.nodes).length<300)throw Error('Incomplete tree data');
 fs.writeFileSync(cache,JSON.stringify(data));
}
