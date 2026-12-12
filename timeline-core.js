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

// Calendar dates are approximate: convert age estimates using the conventional BP epoch.
export const historicalYear=age=>1950-age;
export function historyDate(value){
 const s=String(value||'').trim();
 if(!s||/^(?:d\.|умер|†)/i.test(s)||/\d[?\/]|\bcentury\b|\b\d+(?:th|st|nd|rd)\s+c\.|век/i.test(s))return null;
 const match=s.match(/^(?:(?:c\.|ca\.|b\.|born|ок\.|около|~|р\.)\s*)?(\d{1,5})(?=\s|[-–—]|$)/i);
 if(!match)return null;
 const n=Number(match[1]);
 if(n<1||n>100000)return null;
 return /(?:BCE|BC\b|до\s*н\.?\s*э\.?)/i.test(s)?1-n:n;
}
const EPOCHS=[
 {from:-Infinity,to:-3299,ru:'Каменный век',en:'Stone Age',color:'#9b7941',wash:'#faf3e6'},
 {from:-3299,to:-1199,ru:'Бронзовый век',en:'Bronze Age',color:'#ad5938',wash:'#f9eee8'},
 {from:-1199,to:-499,ru:'Железный век',en:'Iron Age',color:'#8b5274',wash:'#f6edf3'},
 {from:-499,to:500,ru:'Античность',en:'Antiquity',color:'#62528f',wash:'#f0edf8'},
 {from:500,to:1500,ru:'Средневековье',en:'Middle Ages',color:'#385f90',wash:'#eaf0f9'},
 {from:1500,to:1800,ru:'Новое время',en:'Early modern',color:'#247c83',wash:'#e8f4f4'},
 {from:1800,to:Infinity,ru:'Современность',en:'Modern era',color:'#24745d',wash:'#eaf5ee'}
];
export function historicalScale(groups,now=new Date().getFullYear()){
 const oldest=Math.min(1500,...groups.map(g=>historicalYear(g.age.high??g.age.mean)));
 const from=Math.floor((oldest-100)/500)*500;
 const bands=EPOCHS.filter(e=>e.to>from&&e.from<now).map(e=>({...e,start:Math.max(from,e.from),end:Math.min(now,e.to)}));
 const weights=bands.map(b=>Math.sqrt(b.end-b.start)+20);
 const total=weights.reduce((a,b)=>a+b,0);
 let left=0;
 bands.forEach((b,i)=>{b.left=left;b.width=weights[i]/total;left+=b.width});
 function position(year){
  if(year<=from)return 0;if(year>=now)return 1;
  const b=bands.find(e=>year>=e.start&&year<=e.end);
  return b?b.left+b.width*(year-b.start)/(b.end-b.start):0;
 }
 return {from,to:now,bands,position};
}

// A catalog breadcrumb is evidence for its own node and ancestors, not for unlisted descendants.
export function lookupCatalogPath(records,requested){
 const hits=new Map();
 for(const record of Object.values(records||{})){
  const path=record.path||[];
  const i=path.findIndex(node=>node.snp===requested.snp&&(!requested.prefix||node.name.split('-')[0][0]===requested.prefix[0]));
  if(i<0)continue;
  const node=path[i],slug=node.name.toLowerCase();
  const prior=hits.get(slug);
  if(!prior||(!prior.path.at(-1).years&&node.years))hits.set(slug,{slug,path:path.slice(0,i+1),age:null,snapshot:true});
 }
 return hits.size===1?[...hits.values()][0]:null;
}
