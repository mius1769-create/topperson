import {readFileSync,writeFileSync,mkdirSync,copyFileSync,statSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {resolve,join} from 'node:path';
import {credits,indexMaps,findMap,mapLabel,geoControls,fallbackNotice} from './profiles.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url));
const all=process.argv.includes('--all');
const out=resolve(process.argv.slice(2).find(a=>a!=='--all')||join(root,all?'../Genopoisk-Maps-All':'../Genopoisk-Maps-Pilot'));
const read=file=>readFileSync(join(root,file),'utf8');
const maps=indexMaps(root);
const rows=JSON.parse(read('data/map-manifest.json')).maps;
const stats=JSON.parse(read('data/map-statistics/'+(all?'all':'pilot')+'.json'));
const country=new Intl.DisplayNames(['ru'],{type:'region'});
const percent=new Intl.NumberFormat('ru',{maximumSignificantDigits:4,style:'percent'});
function details(map){
 const row=stats.rows.find(r=>r.name===map.name&&r.dna===map.dna);
 const items=Object.entries(row.countries).map(([iso,[k,n]])=>({iso,k,n,title:country.of(iso)}))
  .sort((a,b)=>a.title.localeCompare(b.title,'ru'));
 if(map.sha256!==stats.sha256||map.version!==stats.version||map.carriers!==row.total||items.reduce((sum,r)=>sum+r.n,0)!==map.sampleSize)throw Error('Stale pilot data '+map.name);
 const body=items.map(({title,k,n})=>'<tr><th scope="row">'+esc(title)+(n<30?' *':'')+'</th><td>'+k+' / '+n+'</td><td>'+percent.format(k/n)+'</td></tr>').join('');
 return '<details><summary>Данные по странам и территориям ('+items.length+')</summary><p>В таблице указаны число носителей ветви, размер сопоставимой выборки и доля носителей. Звёздочкой отмечены малые выборки до 30 записей. Страны без данных в таблицу не входят.</p><table><thead><tr><th>Территория</th><th>Носители / всего</th><th>Доля</th></tr></thead><tbody>'+body+'</tbody></table></details>';
}
const people=JSON.parse(read('lines15/records.js').slice(8,-1));
const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const titles=['R-M269','R-M198','R-L1029','N-L550','G-M201','G-Y346578','H1','U5a2'];
mkdirSync(join(out,'maps'),{recursive:true});
const selected=all?[...rows].sort((a,b)=>Number(a.dna==='mt')-Number(b.dna==='mt')||a.name.localeCompare(b.name,'en',{numeric:true})):titles.map((name,i)=>({name,dna:i<6?'Y':'mt'}));
const entries=[],copied=new Set();
const cards=selected.map(({name,dna},i)=>{
 const label=dna==='Y'?'Y-ДНК':'мтДНК';
 const row=rows.find(m=>m.name===name&&m.dna===dna);
 if(!row)throw Error('Missing pilot '+name);
 const matches=people.filter(p=>p.t.toUpperCase()===dna.toUpperCase()&&(p.s===name||mapLabel(p.s,p.t)===name));
 const links=matches.map(p=>'<a href="https://top.genopoisk.ru/#person/'+Number(p.i)+'" target="_blank" rel="noopener">'+esc(p.n)+' ↗</a>'+(p.proposed||p.v==='Предикция / спорная атрибуция'?' (спорная атрибуция)':''));
 entries.push({...row,matches,href:'line-'+(i+1)+'.html'});
 const title='<article id="'+(all?'line-'+(i+1):esc(name))+'"><div class="top"><h2>'+esc(name)+'</h2><span>'+label+' · '+esc(row.version)+'</span></div>'+(row.renderedName&&row.name!==row.renderedName?'<p>Обозначение узла на карте · '+esc(row.renderedName)+'</p>':'');
 const foot='<div class="people">'+(links.length?'Карточки на сайте · '+links.join(' · '):'В каталоге пока нет карточки с этим обозначением.')+'</div><a href="'+(all?'index.html':'#start')+'">К списку ↑</a></article>';
 if(row.reason&&!row.fallback)return title+'<p class="notice">Карта не построена. '+esc(row.reason)+'</p>'+foot;
 if(!findMap(maps,{type:dna,branch:name}))throw Error('Map not indexed '+name);
 const parent=row.fallback?rows.find(r=>r.dna===dna&&r.name===row.fallback.name):row;
 function localize(item,kind){
  if(!item)return;
  const files={...item};
  for(const k of ['path','png']){
   const path='maps/'+(all?dna+'-':'')+kind+item[k].split('/').at(-1);files[k]=path;
   if(!copied.has(path)){copyFileSync(join(root,item[k]),join(out,path));copied.add(path)}
  }
  return files;
 }
 const files=localize(parent,'');
 files.world=localize(parent.world,'world-');files.regional=localize(parent.regional,'regions-');
 return title+fallbackNotice(row)+geoControls(files,'')+'<a class="pic" href="'+files.png+'" target="_blank"><img src="'+files.path+'" loading="lazy" alt="'+esc(parent.name)+'" width="'+(+parent.width||1440)+'" height="'+(+parent.height||1020)+'"></a><div class="actions"><a href="'+files.png+'" target="_blank">Открыть крупно ↗</a><a href="'+files.png+'" download>Скачать PNG ↓</a></div>'+details(parent)+foot;
});
const html='<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Линии истории · Пилотные карты</title><style>'+
'body{max-width:1080px;margin:auto;background:#f5f4ef;color:#191a1c;padding:22px 4vw 48px;font:17px/1.5 "Segoe UI",Arial,sans-serif}header,article{border-top:3px solid;padding:20px 0}h1,h2{font-size:clamp(30px,5vw,54px);line-height:1.08;letter-spacing:-.02em;margin:12px 0}h2{font-size:32px}header b{font:700 14px/1.5 monospace;letter-spacing:.09em}p{max-width:840px}a{color:inherit;text-decoration-color:#f25838;text-underline-offset:4px}a:hover{color:#ad361b}nav,.top,.actions{display:flex;gap:10px 16px;flex-wrap:wrap;align-items:center}nav a{border:1px solid;padding:7px 12px;text-decoration:none;border-radius:4px;font-weight:bold}nav a:hover{background:#ff603a;color:#171717}.top{justify-content:space-between}.pic{cursor:zoom-in}img{display:block;width:100%;height:auto;margin:14px 0}.people,.notice{margin:18px 0}.notice{padding:16px;border-left:3px solid #ff603a;background:white}.actions a{font-weight:600}small,.top span,.actions span{color:#575753;font-size:15px}footer{border-top:1px solid;padding-top:18px}</style>'+
'<header id="start"><b>ГЕНОПОИСК / ЛИНИИ ИСТОРИИ</b><h1>География генетических линий</h1><p>Доля носителей ветви с учётом дочерних ветвей среди участников базы из каждой страны. Состав выборки не отражает частоты во всём населении. При сравнении карт сверяйте интервалы легенды.</p><nav>'+titles.map(name=>'<a href="#'+name+'">'+name+'</a>').join('')+'</nav><p>Пилотная серия для согласования. Карточки по ссылкам открываются на действующем сайте, где пилотные карты ещё не опубликованы.</p>'+credits+'</header>'+cards.join('')+'<footer>'+credits+'</footer></html>';
const tableCSS='details{margin:18px 0}summary{cursor:pointer;font-weight:650}table{font-size:clamp(13px,2vw,16px);width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}th,td{text-align:right;padding:8px 4px;border-bottom:1px solid #cbc9c1}th:first-child{text-align:left;overflow-wrap:anywhere}tbody th{font-weight:400}td{white-space:nowrap}thead{background:#191a1c;color:white;position:sticky;top:0}tbody tr:hover{background:#ece8de}';
if(all){
 const {writeCatalog}=await import('./catalog-gallery.mjs');
 writeCatalog({out,entries,cards,esc,credits,head:html.slice(0,html.indexOf('<header')).replace('Пилотные карты','Атлас линий').replace('</style>',tableCSS+'</style>'),people,version:stats.version});
}else writeFileSync(join(out,'index.html'),html.replace('</style>',tableCSS+'</style>'));
console.log('Gallery',join(out,'index.html'));
