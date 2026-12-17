const baseUrl='https://ftdnastat.github.io';
export function snpFromInput(value){
 const input=String(value||'').trim().toUpperCase().replace(/[‐‑‒–—−]/g,'-').replace(/\*$/,'');
 const m=/^(?:(?!IMS-|DYS[0-9])([A-Z]{1,5}\d*[A-Z]?)-)?([A-Z]{1,5}\d[A-Z0-9._-]*|IMS-JST\d+[A-Z0-9-]*|YAP|TAT|APT|REC|D|50F2\(P\)|\d{7,8})$/.exec(input);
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
  return {name:x[2],url:x[1]?new URL(x[1],baseUrl).href:null,snp:(x[2].includes('-')?x[2].split('-').slice(1).join('-'):x[2]).toUpperCase(),years};
 });
 if(!path.length)path.push(...crumbs.filter(x=>/\/clade\/[^/]+\/$/.test(x.item||'')).map(x=>({name:x.name,url:x.item,snp:String(x.name).split('-').slice(1).join('-').toUpperCase(),years:null})));
 const row=String(html).match(/<th[^>]*class="discover"[^>]*>[\s\S]*?<\/th>\s*<td>[\s\S]*?<\/td>\s*<td>([\s\S]*?)<\/td>/i);
 const value=row?.[1].replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim()||'';
 const numbers=[...value.matchAll(/[\d,]+/g)].map(x=>Number(x[0].replaceAll(',','')));
 const mtMetric=String(html).match(/<div class="m-val">\s*([\d,.]+k?) years<\/div>\s*<div class="m-lab">age by Discover<\/div>\s*<div class="m-note">the common foremother lived\s*([\d,.]+k?) to ([\d,.]+k?) years ago/i);
 const yearsFromText=value=>{const n=Number(value.replaceAll(',','').replace('k',''));return Number.isFinite(n)?Math.round(n*(value.includes('k')?1000:1)):null};
 const mtAge=mtMetric?{mean:yearsFromText(mtMetric[1]),low:yearsFromText(mtMetric[2]),high:yearsFromText(mtMetric[3])}:null;
 const dataset=scripts.find(x=>x['@type']==='Dataset');
 return {path,age:numbers.length>=3?{mean:numbers[0],low:numbers[1],high:numbers[2]}:mtAge,updated:dataset?.dateModified||null};
}

export function findCatalogKin(people,userSnp,path,kinPaths={},maxSharedYears=5000){
 const candidates=[];
 for(const person of people.filter(x=>x.type==='Y'&&!x.unpublished&&(['A','B','A/B','F'].includes(x.reviewGrade)||x.source==='FTDNAStat'))){
  const indexed=kinPaths[person.id];
  const recordPath=indexed?.reportedBranch===person.branch?indexed.path||[]:[];
  let common=null;
  if(path.length&&recordPath.length){
   // A source update may insert or omit intermediate nodes. Match an explicit
   // shared named SNP, not merely an equal path-array position.
   const known=new Set(recordPath.map(node=>node.snp));
   for(let i=0;i<path.length;i++){
    if(known.has(path[i].snp))common={snp:path[i].snp,index:i,years:path[i].years??null};
   }
  }else if(recordSnps(person.branch).includes(userSnp)){
   common={snp:userSnp,index:path.findIndex(x=>x.snp===userSnp),years:path.find(x=>x.snp===userSnp)?.years||null};
  }
  // A reviewed anchor is not a complete path: only show the proven shared node.
  if(!common&&indexed?.reportedBranch===person.branch&&indexed.anchor&&path.length){
   const i=path.findIndex(n=>String(n.name||'').toUpperCase()===indexed.anchor.toUpperCase());
   if(i>=0)common={snp:path[i].snp,index:i,years:path[i].years??null,partial:true};
  }
  if(common&&(common.years===null||common.years<=maxSharedYears))candidates.push({person,shared:common.snp,depth:common.index,exact:common.snp===userSnp,sharedYears:common.years,...(common.partial?{partial:true,anchorSource:indexed.source}:{})});
 }
 return candidates.sort((a,b)=>b.depth-a.depth||a.person.id-b.person.id);
}

export function mtClade(value){
 const token=String(value||'').toUpperCase().replace(/^MT-?/,'').trim().split(/[\s(>/*]/)[0];
 return /^[A-Z]{1,3}[0-9A-Z]*(?:-[A-Z0-9]+)*$/.test(token)?token:null;
}

export function findMtKin(people,input){
 const query=mtClade(input);
 if(!query)return {shared:null,matches:[]};
 const rows=people.filter(p=>p.type==='MT'&&!p.unpublished).map(person=>({person,clade:mtClade(person.branch)||mtClade(person.group)})).filter(x=>x.clade);
 const root=query.match(/^[A-Z]+\d+[A-Z]/)?.[0]||query;
 let shared=root;
 while(shared&&!rows.some(x=>x.clade.startsWith(shared)))shared=shared.slice(0,-1);
 return {shared:shared||null,matches:shared?rows.filter(x=>x.clade.startsWith(shared)).sort((a,b)=>a.person.id-b.person.id):[]};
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

// Presentation only. Never truncate the paths used to calculate kinship.
export function displayLineage(path,type){
 if(!path?.length)return [];
 const names=path.map(n=>String(n.name||''));
 if(type==='MT'){
  const group=names.at(-1).match(/^[A-Z]/i)?.[0].toUpperCase();
  const i=names.findIndex(n=>n.toUpperCase()===group);
  const j=i<0?names.findIndex(n=>n.toUpperCase().startsWith(group)&&n.toUpperCase()!=='RSRS'):i;
  return names.slice(j<0?names.length-1:j);
 }
 const terminalPrefix=names.at(-1).split('-')[0];
 const anchors={
  M420:'R1a',M343:'R1b',M253:'I1',P215:'I2',M438:'I2',
  V38:'E1b1a',M2:'E1b1a',M215:'E1b1b',M35:'E1b1b',
  P287:'G2',P15:'G2a',M267:'J1',M172:'J2',M410:'J2a',
  M46:'N1a',L275:'Q1b',M207:'R',M170:'I',M96:'E',M201:'G',
  M304:'J',M231:'N',M175:'O',M242:'Q',M184:'T',M20:'L',
  M69:'H',M130:'C',M174:'D'
 };
 // Prefer the canonical upstream anchor for a group rather than a later synonym.
 let index=-1,label=null;
 for(let i=0;i<path.length;i++){
  const n=path[i],prefix=names[i].split('-')[0];
  if(prefix!==terminalPrefix)continue;
  const snps=[names[i].split('-').at(-1),n.snp,...(n.snps||[])].filter(Boolean).map(s=>String(s).toUpperCase());
  const group=snps.map(s=>anchors[s]).find(g=>g&&g[0]===terminalPrefix);
  if(group&&(!label||group.length>label.length)){index=i;label=group;}
 }
 if(index<0)index=names.findIndex(n=>n.split('-')[0]===terminalPrefix);
 if(index<0)return names;
 const result=names.slice(index);
 if(label)result[0]=label+' ('+result[0]+')';
 return result;
}
