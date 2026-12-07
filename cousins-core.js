const baseUrl='https://ftdnastat.github.io';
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
 const pathNav=String(html).match(/<nav class="path"[^>]*>([\s\S]*?)<\/nav>/i)?.[1]||'';
 const path=[...pathNav.matchAll(/<span>(?:<a href="([^"]+)">)?<b>([A-Z0-9._-]+)<\/b>(?:<\/a>)?(?:\s*<span class="age">([^<]+)<\/span>)?<\/span>/gi)].map(x=>{
  const ageText=x[3]||'';const n=Number(ageText.replace(/[^\d.,]/g,'').replaceAll(',',''));
  const years=Number.isFinite(n)&&n>0?(ageText.includes('k')?Math.round(n*1000):n):null;
  return {name:x[2],url:x[1]?new URL(x[1],baseUrl).href:null,snp:x[2].split('-').slice(1).join('-').toUpperCase(),years};
 });
 if(!path.length)path.push(...crumbs.filter(x=>/\/clade\/[^/]+\/$/.test(x.item||'')).map(x=>({name:x.name,url:x.item,snp:String(x.name).split('-').slice(1).join('-').toUpperCase(),years:null})));
 const row=String(html).match(/<th[^>]*class="discover"[^>]*>[\s\S]*?<\/th>\s*<td>[\s\S]*?<\/td>\s*<td>([\s\S]*?)<\/td>/i);
 const value=row?.[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()||'';
 const numbers=[...value.matchAll(/[\d,]+/g)].map(x=>Number(x[0].replaceAll(',','')));
 const dataset=scripts.find(x=>x['@type']==='Dataset');
 return {path,age:numbers.length>=3?{mean:numbers[0],low:numbers[1],high:numbers[2]}:null,updated:dataset?.dateModified||null};
}

export function findCatalogKin(people,userSnp,path,kinPaths={},maxSharedYears=5000){
 const candidates=[];
 for(const person of people.filter(x=>x.type==='Y'&&!x.unpublished&&['A','B','A/B'].includes(x.reviewGrade))){
  const recordPath=kinPaths[person.id]?.path||[];
  let common=null;
  if(path.length&&recordPath.length){
   for(let i=0;i<Math.min(path.length,recordPath.length);i++){
    if(path[i].snp!==recordPath[i].snp)break;
    common={snp:path[i].snp,index:i,years:path[i].years};
   }
  }else if(recordSnps(person.branch).includes(userSnp)){
   common={snp:userSnp,index:path.findIndex(x=>x.snp===userSnp),years:path.find(x=>x.snp===userSnp)?.years||null};
  }
  if(common&&(common.years===null||common.years<=maxSharedYears))candidates.push({person,shared:common.snp,depth:common.index,exact:common.snp===userSnp,sharedYears:common.years});
 }
 return candidates.sort((a,b)=>b.depth-a.depth||a.person.id-b.person.id);
}

export function mtClade(value){
 const token=String(value||'').toUpperCase().replace(/^MT-?/,'').trim().split(/[\s(>/*]/)[0];
 return /^[A-Z]{1,3}[0-9A-Z]*$/.test(token)?token:null;
}

export function findMtKin(people,input){
 const query=mtClade(input);
 if(!query)return {shared:null,matches:[]};
 const candidates=people.filter(p=>p.type==='MT'&&!p.unpublished).map(person=>{
  const clade=mtClade(person.branch)||mtClade(person.group);
  let n=0;while(n<Math.min(query.length,clade?.length||0)&&query[n]===clade[n])n++;
  return {person,clade,common:query.slice(0,n)};
 }).filter(x=>x.common&&/^[A-Z]/.test(x.common));
 const depth=Math.max(0,...candidates.map(x=>x.common.length));
 const shared=query.slice(0,depth);
 return {shared:shared||null,matches:candidates.filter(x=>x.common===shared).sort((a,b)=>a.person.id-b.person.id)};
}

const yGroupAnchors=[
 ['I2a1a','M26'],['E1b1a','M2'],['E1b1b','M35'],['Q1b','L275'],
 ['R1a','M420'],['R1b','M343'],['I1','M253'],['I2','P215'],
 ['J1','M267'],['J2','M172'],['G2a','P15'],['G2','P287'],
 ['A','A'],['E','M96'],['G','M201'],['Q','M242'],['T','M184']
];

export function findBroadYKin(people,query,path){
 const snps=new Set((path||[]).map(x=>x.snp));
 const prefix=String(query||'').trim().toUpperCase().split('-')[0];
 const group=yGroupAnchors.find(([name,anchor])=>snps.has(anchor)&&people.some(p=>p.type==='Y'&&p.group===name))?.[0]
  ||(people.some(p=>p.type==='Y'&&p.group===prefix)?prefix:null);
 return {group,matches:group?people.filter(p=>p.type==='Y'&&!p.unpublished&&p.group===group).sort((a,b)=>a.id-b.id).map(person=>({person,shared:group,broad:true})):[]};
}
