// Pure helpers: birth-year filtering, map grouping and deterministic pixel clustering.
export function birthYear(years){
 const s=String(years||'').trim();
 if(/\b(?:century|c\.)\s*$|век|вв\./iu.test(s)||/^(?:d\.|†|умер)/i.test(s))return null;
 const n=s.match(/\d{1,5}(?![\d?])/);if(!n||/\d\?/.test(s)||Number(n[0])===0)return null;
 return /BCE|BC\b|до\s*н\.?\s*э/iu.test(s)?-Number(n[0]):Number(n[0]);
}
// Discrete catalog dates keep modern years navigable even with prehistoric records.
export function mapYears(records,now=new Date().getFullYear()){
 return [...new Set([...records.map(p=>birthYear(p.years)).filter(y=>y!==null&&y<=now),now])].sort((a,b)=>a-b);
}
export function formatMapYear(year,lang='ru'){
 const n=Math.abs(year).toLocaleString(lang==='ru'?'ru-RU':'en-US');
 return year<0?n+(lang==='ru'?' до н. э.':' BCE'):n;
}
// Map legend is a broad grouping, never a change to the original DNA record.
export function mapGroupName(p){
 if(p.type!=='Y')return p.group;
 const group=String(p.group||'');
 // Keep the two established R1 branches separate; all other Y lineages use their root letter.
 if(/^R1[ab](?:[a-zA-Z0-9.].*)?$/.test(group))return group.slice(0,3);
 return group.match(/^[A-Z]/)?.[0]||group;
}
export const groupKey=p=>p.type+':'+mapGroupName(p);
export const groupLabel=k=>{const [type,group]=k.split(':');return (type==='MT'?'mtDNA':'Y-DNA')+' '+group};
// Distinct fixed colors for every catalog group in each DNA mode.
const colors={
 Y:{C:'#b46b30',H:'#987c4a',L:'#5d9ba4',A:'#8e4b25',D:'#866326',E:'#a03b48',G:'#247548',I:'#275b9b',J:'#946014',N:'#34793c',O:'#506d26',Q:'#636575',R1a:'#b52843',R1b:'#185c82',T:'#6b4c85'},
 MT:{F:'#166d85',N:'#8b4b26',U:'#9a6a22',A:'#a23b38',B:'#a95c17',C:'#84671b',D:'#87365a',H:'#146e56',I:'#307e83',J:'#255b9b',K:'#7152a1',L:'#8d376e',M:'#5e622b',R:'#b13d64',R0:'#9c477a',T:'#a05c42',V:'#356b36',W:'#5b687a',X:'#424a8a'}
};
export function groupColor(key){const [type,group]=key.split(':');return colors[type]?.[group]||'#475569'}
export function mapDnaMode(requested,records,ids=null){
 if(['Y','MT','ALL'].includes(requested))return requested;
 const types=new Set(ids?records.filter(p=>ids.has(p.id)).map(p=>p.type):[]);
 return types.size===1?[...types][0]:'ALL';
}
export function clusterGroups(items){
 const counts=new Map();
 for(const {p} of items){const key=groupKey(p);counts.set(key,(counts.get(key)||0)+1)}
 return [...counts].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
}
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

