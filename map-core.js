// Pure helpers: birth-year filtering, map grouping and deterministic pixel clustering.
export function birthYear(years){
 const s=String(years||'').trim();
 if(/\b(?:century|c\.)\s*$|век|вв\./iu.test(s)||/^d\./i.test(s))return null;
 const n=s.match(/\d{3,4}/);if(!n)return null;
 return /BCE|BC\b|до\s*н\.?\s*э/iu.test(s)?-Number(n[0]):Number(n[0]);
}
export const groupKey=p=>p.type+':'+p.group;
export const groupLabel=k=>{const [type,group]=k.split(':');return (type==='MT'?'mtDNA':'Y-DNA')+' '+group};
const palette=['#176b9b','#7b3fa0','#a55718','#166c52','#b13d4c','#555aa8','#8b6222','#336a8f','#398241','#a83c86','#6f6574','#527f81'];
export function groupColor(key){let n=0;for(const c of key)n=(n*31+c.charCodeAt(0))>>>0;return palette[n%palette.length]}
export const countryKey=loc=>loc.en.split(',').at(-1).trim();
export function countryName(loc,lang){return loc[lang].split(',').at(-1).trim()}
export function matchesMap(p,loc,{country='',group='',until=Infinity,ids=null}={}){
 const y=birthYear(p.years);
 return !!loc&&(!country||countryKey(loc)===country)&&(!group||groupKey(p)===group)&&(!ids||ids.has(p.id))&&(until===Infinity||(y!==null&&y<=until));
}
export function clusterPoints(rows,project,cell=48){
 const bins=new Map();
 for(const row of rows){const xy=project(row.loc);const key=Math.floor(xy.x/cell)+':'+Math.floor(xy.y/cell);if(!bins.has(key))bins.set(key,[]);bins.get(key).push(row)}
 return [...bins.values()].map(items=>({items,lat:items.reduce((s,x)=>s+x.loc.lat,0)/items.length,lon:items.reduce((s,x)=>s+x.loc.lon,0)/items.length}));
}
