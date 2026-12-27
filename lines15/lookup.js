import {parseCladePage,snpFromInput} from '../cousins-core.js';
import {loadTree,nodeAge,variantChoices} from '../ftdnastat-tree.js';

export const code=value=>value.trim().toUpperCase().replace(/[‐‑‒–—−]/g,'-').replace(/\s/g,'').replace(/\*$/,'').replace(/[АВСЕНКМОРТХУ]/g,c=>'ABCEHKMOPTXY'['АВСЕНКМОРТХУ'.indexOf(c)]);
const urlFor=(name,type)=>'https://ftdnastat.github.io/en/'+(type==='Y'?'clade':'mt-clade')+'/'+encodeURIComponent(name.toLowerCase())+'/';
const pages=new Map();
export async function dated(name,type){
 const url=urlFor(name,type);
 if(!pages.has(url))pages.set(url,(async()=>{
  const res=await fetch(url,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(8500)});
  if(!res.ok)throw Error('No page');
  const {path,age,updated}=parseCladePage(await res.text());
  if(path.at(-1)?.name.toUpperCase()!==name.toUpperCase()||!age?.mean||!(age.low>0&&age.low<=age.mean&&age.mean<=age.high))throw Error('Unverified date');
  return {...age,updated,url,live:true};
 })().catch(e=>{pages.delete(url);throw e}));
 return pages.get(url);
}
export async function branch(value,type){
 if(value.length>49||!(type==='Y'?snpFromInput(value):/^[A-Z][A-Z0-9.'+-]*$/.test(value)))return [];
 const tree=await loadTree(type);
 let nodes=[tree.resolve(value)].filter(Boolean);
 if(type==='Y'&&!nodes.length)nodes=await variantChoices(tree,value);
 return nodes.map(node=>({name:node.name,path:tree.path(node).map(n=>n.name),info:{...nodeAge(node),live:true,url:urlFor(node.name,type),updated:tree.version}}));
}
export function similar(a,b){
 if(a.length<4||a.length>45||Math.abs(a.length-b.length)>1)return false;
 if(a.length>b.length)return similarShort(b,a);
 return similarShort(a,b);
}
function similarShort(a,b){
 let k=0;while(k<a.length&&a[k]===b[k])k++;
 if(a.length!==b.length)return a.slice(k)===b.slice(k+1);
 return a.slice(k+1)===b.slice(k+1)||(a[k]===b[k+1]&&a[k+1]===b[k]&&a.slice(k+2)===b.slice(k+2));
}
