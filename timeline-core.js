// Timelines represent a published branch TMRCA, never a pair's personal ancestor.
export function validAge(age){
 const {mean,low,high}=age||{};
 if(!Number.isFinite(mean)||mean<=0)return null;
 return Number.isFinite(low)&&Number.isFinite(high)&&low>0&&low<=mean&&mean<=high?{mean,low,high}:{mean,low:null,high:null};
}
export function timelineGroups(entries){
 const groups=new Map();
 for(const entry of entries){
  if(entry.match.broad)continue;
  const age=validAge(entry.info?.age);
  if(!age)continue;
  const name=entry.info.branch;
  if(!name)continue;
  if(!groups.has(name))groups.set(name,{name,age,url:entry.info.url,updated:entry.info.updated,snapshot:entry.info.snapshot,rounded:entry.info.rounded,people:[]});
  groups.get(name).people.push(entry.match.person);
 }
 return [...groups.values()].sort((a,b)=>a.age.mean-b.age.mean||a.name.localeCompare(b.name));
}
export function scaleFor(groups){
 const max=Math.max(1,...groups.map(g=>g.age.high??g.age.mean));
 const rough=max/4,power=10**Math.floor(Math.log10(rough)),step=([1,2,2.5,5,10].find(n=>n*power>=rough)||10)*power;
 const limit=Math.ceil(max/step)*step;
 return {limit,ticks:Array.from({length:Math.round(limit/step)+1},(_,i)=>limit-i*step)};
}
export function ageInfo(page,branch,sourceUrl,rounded=null){
 const age=validAge(page?.age)||validAge(Number.isFinite(rounded)&&rounded>0?{mean:rounded}:null);
 if(!age)return null;
 return {age,branch,url:sourceUrl,updated:page?.updated||null,snapshot:!!page?.snapshot,rounded:!validAge(page?.age)};
}
export function lookupSnapshot(pages,requested){
 const items=Object.entries(pages||{}).filter(([key,p])=>key.startsWith('clade/')&&p.path?.length);
 const hits=items.filter(([key,p])=>{const node=p.path.at(-1),prefix=node.name.split('-')[0];
  return (node.snp===requested.snp||p.aliases?.some(alias=>alias.split('-').at(-1)===requested.snp))&&(!requested.prefix||prefix[0]===requested.prefix[0]);});
 if(hits.length!==1)return null;
 const [key,page]=hits[0];return {...page,slug:key.split('/')[1],snapshot:true};
}
