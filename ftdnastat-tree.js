// ftdnastat data package, CC BY 4.0 for compilation; original source terms apply.
// https://ftdnastat.github.io/data/ — fetch upstream, do not redistribute raw exports.
const base='https://ftdnastat.github.io/data/latest/';
const pending=new Map();
async function readGzip(file){
 const r=await fetch(base+file,{signal:AbortSignal.timeout(60000)});
 if(!r.ok||!r.body)throw Error('FTDNAStat download '+r.status);
 return new Response(r.body.pipeThrough(new DecompressionStream('gzip')));
}
export function buildTree(rows,type,version=null){
 const byId=new Map(),names=new Map(),variants=new Map();
 const add=(map,key,id)=>{key=String(key).toUpperCase();if(!map.has(key))map.set(key,new Set());map.get(key).add(id)};
 for(const n of rows){byId.set(n.id,n);add(names,n.name,n.id);if(n.yf)add(names,n.yf,n.id);if(type==='Y')for(const s of n.snps||[])add(variants,s,n.id)}
 const resolve=value=>{
  const q=String(value||'').trim().toUpperCase().replace(/\*$/,'');
  const label=q.includes('-')?q.split('-')[0]:null;
  const ids=names.get(q)||((type==='Y')?variants.get(q.split('-').at(-1)):null);
  const hits=[...(ids||[])].filter(id=>!label||byId.get(id).name[0]===label[0]);
  return hits.length===1?byId.get(hits[0]):null;
 };
 const path=node=>{const out=[],seen=new Set();while(node&&!seen.has(node.id)){out.push(node);seen.add(node.id);node=byId.get(node.parent)}return out.reverse()};
 return {type,version,byId,resolve,path};
}
export function nodeAge(n){
 if(!Number.isFinite(n?.tmrca))return null;
 const bp=y=>1950-(y<0?y+1:y);
 const mean=bp(n.tmrca);
 if(mean<=0)return null;
 const low=Number.isFinite(n.interval?.[1])?bp(n.interval[1]):null;
 const high=Number.isFinite(n.interval?.[0])?bp(n.interval[0]):null;
 return {mean,low,high};
}
export function commonNode(tree,a,b){
 const ids=new Set(tree.path(b).map(n=>n.id));
 return tree.path(a).reverse().find(n=>ids.has(n.id))||null;
}
export function exactMatches(tree,people,user){
 const path=tree.path(user),depths=new Map(path.map((n,i)=>[n.id,i])),matches=[];
 for(const person of people){
  if(person.type!==tree.type||person.unpublished)continue;
  if(tree.type==='Y'&&!(['A','B','A/B','F'].includes(person.reviewGrade)||person.source==='FTDNAStat'||person.source==='Scientific research'))continue;
  if(tree.type==='MT'&&person.reviewGrade==='C')continue;
  const branch=String(person.branch||'').trim();
  // Only an unambiguous reported terminal variant; do not infer from group names.
  const key=tree.type==='Y'?branch.split('>').at(-1).trim():branch;
  const node=tree.resolve(key);
  if(!node||node.name[0]!==person.group[0])continue;
  const shared=tree.path(node).reverse().find(n=>depths.has(n.id));if(!shared)continue;
  const age=nodeAge(shared);
  matches.push({person,shared:shared.name,depth:depths.get(shared.id),sharedNode:shared,sharedYears:age?.mean??null,exact:shared.id===user.id});
 }
 matches.sort((a,b)=>b.depth-a.depth||a.person.id-b.person.id);
 const nearby=matches.filter(m=>m.sharedYears!==null&&m.sharedYears<=5000);
 return nearby.length?nearby:matches.filter(m=>m.depth===matches[0]?.depth);
}
export function loadTree(type){
 if(!pending.has(type))pending.set(type,Promise.all([
  readGzip(type==='Y'?'ydna_tree.json.gz':'mtdna_tree.json.gz').then(r=>r.json()),
  fetch(base+'datapackage.json',{signal:AbortSignal.timeout(15000)}).then(r=>r.ok?r.json():null).catch(()=>null)
 ]).then(([rows,pkg])=>buildTree(rows,type,pkg?.version||null)).catch(e=>{pending.delete(type);throw e}));
 return pending.get(type);
}
let aliasPromise;
export async function resolveAlias(tree,input){
 if(tree.type!=='Y')return null;
 if(!aliasPromise)aliasPromise=readGzip('snp_index.tsv.gz').then(r=>r.text()).catch(e=>{aliasPromise=null;throw e});
 const q=input.toUpperCase(),snp=q.split('-').at(-1),prefix=q.includes('-')?q[0]:null,ids=new Set();
 for(const line of (await aliasPromise).split('\n')){
  if(!line.startsWith('y\t'))continue;
  const [,id,name,variant,,aliases]=line.split('\t',6);
  if(prefix&&name[0]!==prefix)continue;
  let a=[];if(aliases)try{a=JSON.parse(aliases)}catch{}
  if(variant.toUpperCase()===snp||a.some(x=>String(x).toUpperCase()===snp))ids.add(Number(id));
 }
 return ids.size===1?tree.byId.get([...ids][0]):null;
}
