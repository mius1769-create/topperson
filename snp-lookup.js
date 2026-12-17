// Inputs are already normalised by snpFromInput.
export function markerKey(input){
 return input.toUpperCase().replace(/^(?!IMS-|DYS[0-9])[A-Z]{1,5}\d*[A-Z]?-/,'');
}
export function bucket(snp){
 let hash=0;
 for(const c of snp)hash=(hash*31+c.charCodeAt(0))&127;
 return hash;
}
export function candidates(nodes,input){
 const q=input.toUpperCase(),snp=markerKey(q);
 const hits=[...new Map(nodes.filter(Boolean).map(n=>[n.id,n])).values()];
 const canonical=hits.filter(n=>n.name.toUpperCase()===q);
 if(canonical.length===1)return canonical;
 return hits.filter(n=>q===snp||n.name[0]===q[0]).sort((a,b)=>a.name.localeCompare(b.name));
}
export function aliasRows(text,visit){
 for(const line of text.split('\n')){
  if(!line.startsWith('y\t'))continue;
  const [,id,name,variant,,field]=line.split('\t',6);
  if(!field)continue;
  // TSV quotes a JSON array with doubled inner quotation marks.
  const values=JSON.parse(field.startsWith('"')?field.slice(1,-1).replaceAll('""','"'):field);
  for(const key of values)visit(String(key).toUpperCase(),Number(id),name,variant);
 }
}
const requests=new Map();
function read(file){
 if(!requests.has(file))requests.set(file,fetch('data/lookup/'+file+'.json',{signal:AbortSignal.timeout(12000)})
  .then(r=>{if(!r.ok)throw Error('Missing local branch index');return r.json()})
  .catch(e=>{requests.delete(file);throw e}));
 return requests.get(file);
}
let current;
export async function lookup(input){
 const key=markerKey(input);
 const [data,part]=await Promise.all([read('catalog'),read(bucket(key))]);
 if(data.version!==part.version)throw Error('Different releases');
 if(!current){
  const byId=new Map(),names=new Map();
  for(const [id,parent,name,tmrca,interval] of data.nodes){
   const n={id,parent,name,tmrca,interval};byId.set(id,n);names.set(name.toUpperCase(),n);
  }
  const path=node=>{const out=[];while(node){out.push(node);node=byId.get(node.parent)}return out.reverse()};
  const resolve=value=>byId.get(data.catalog[value.toUpperCase()])||null;
  current={byId,names,path,resolve,type:'Y',version:data.version};
 }
 const ids=Object.hasOwn(part.keys,key)?part.keys[key]:[];
 const nodes=candidates([current.names.get(input),...[].concat(ids).map(id=>current.byId.get(id))],input);
 return {tree:current,nodes};
}
