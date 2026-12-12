export function buildCatalogTree(people,paths,labels,rootName,lang='ru'){
 const node=(name,kind='branch')=>({name,label:labels[name]||name,kind,children:new Map(),people:[],count:0,skipped:[]});
 const root=node(rootName,'root');
 function child(parent,name,kind){if(!parent.children.has(name))parent.children.set(name,node(name,kind));return parent.children.get(name)}
 for(const person of people){
  const path=paths[person.id];let n=root;
  if(path?.length){for(const name of path)n=child(n,name,labels[name]?'major':'branch');}
  else {n=child(n,lang==='ru'?'Не установлено на дереве':'Unresolved on tree','unspecified');n=child(n,person.branch,'unspecified')}
  n.people.push(person);
 }
 function compact(n){let out=new Map();for(let c of n.children.values()){let skipped=[];while(!c.people.length&&c.children.size===1&&!labels[c.name]&&c.kind!=='unspecified'){skipped.push(c.name);c=[...c.children.values()][0]}c.skipped=skipped;compact(c);out.set(c.name,c)}n.children=out;n.count=n.people.length+[...out.values()].reduce((s,c)=>s+c.count,0)}
 compact(root);return root;
}
