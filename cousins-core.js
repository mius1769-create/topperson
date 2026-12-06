export function snpFromInput(value){
 const input=String(value||'').trim().toUpperCase().replace(/\*$/,'');
 const m=/^(?:([A-Z]{1,3}\d*[A-Z]?)-)?([A-Z]{1,5}\d[A-Z0-9._-]*)$/.exec(input);
 if(!m)return null;
 return {input,prefix:m[1]||'',snp:m[2]};
}

export function recordSnps(branch){
 const text=String(branch||'');
 const found=[];
 for(const raw of text.split(/[>\/]/)){
  const token=raw.trim().split(/\s+/)[0];
  if(/^[A-Z]{1,5}\d[A-Z0-9]*$/.test(token)&&!found.includes(token))found.push(token);
  else if(/^[A-Z]{1,3}\d*[A-Z]?-[A-Z]{1,5}\d[A-Z0-9]*$/.test(token)){
   const snp=token.slice(token.indexOf('-')+1);
   if(!found.includes(snp))found.push(snp);
  }
 }
 return found;
}

export function exactClade(rows,requested){
 const {snp,prefix}=requested;
 const exact=(rows||[]).filter(row=>{
  const name=String(row[0]||'').toUpperCase();
  const head=name.split('-')[0],tail=name.split('-').slice(1).join('-');
  return (tail===snp||String(row[3]||'').toUpperCase()===requested.input)&&(!prefix||head[0]===prefix[0]);
 });
 const pages=new Map(exact.map(row=>[row[1],row]));
 return pages.size===1?[...pages.values()][0]:null;
}

export function parseCladePage(html){
 const scripts=[...String(html).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(x=>{try{return JSON.parse(x[1])}catch{return null}}).filter(Boolean);
 const crumbs=scripts.find(x=>x['@type']==='BreadcrumbList')?.itemListElement||[];
 const path=crumbs.filter(x=>/\/clade\/[^/]+\/$/.test(x.item||'')).map(x=>({name:x.name,url:x.item,snp:String(x.name).split('-').slice(1).join('-').toUpperCase()}));
 const row=String(html).match(/<th[^>]*class="discover"[^>]*>[\s\S]*?<\/th>\s*<td>[\s\S]*?<\/td>\s*<td>([\s\S]*?)<\/td>/i);
 const value=row?.[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()||'';
 const numbers=[...value.matchAll(/[\d,]+/g)].map(x=>Number(x[0].replaceAll(',','')));
 const dataset=scripts.find(x=>x['@type']==='Dataset');
 return {path,age:numbers.length>=3?{mean:numbers[0],low:numbers[1],high:numbers[2]}:null,updated:dataset?.dateModified||null};
}

export function findCatalogKin(people,userSnp,path){
 const ancestry=(path||[]).map(x=>x.snp).filter(Boolean);
 if(!ancestry.includes(userSnp))ancestry.push(userSnp);
 const candidates=[];
 for(const person of people.filter(x=>x.type==='Y'&&!x.unpublished&&!['C','D','B/C','A/C'].includes(x.reviewGrade))){
  const tokens=recordSnps(person.branch);
  const common=ancestry.map((snp,index)=>({snp,index})).filter(x=>tokens.includes(x.snp)).at(-1);
  if(common)candidates.push({person,shared:common.snp,depth:common.index,exact:common.snp===userSnp});
 }
 return candidates.sort((a,b)=>b.depth-a.depth||a.person.id-b.person.id);
}
