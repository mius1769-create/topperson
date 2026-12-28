import {readFileSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';

const esc=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const key=(dna,name)=>dna.toUpperCase()+':'+name.toUpperCase();
const label=m=>(m.dna==='Y'?'Y-ДНК':'мтДНК')+' · '+m.name;
const source='https://ftdnastat.github.io/en/data/';

export function indexMaps(root){
 const manifest=join(root,'data/map-manifest.json'),index=new Map();
 if(!existsSync(manifest))return index;
 for(const m of JSON.parse(readFileSync(manifest,'utf8')).maps){
  if(m.reason)continue;
  if(!['Y','mt'].includes(m.dna)||!m.name||!m.version)throw Error('Invalid lineage map metadata');
  const id=key(m.dna,m.name);
  if(index.has(id))throw Error('Duplicate map '+id);
  const dir='assets/maps/'+(m.dna==='Y'?'y':'mt')+'-dna/';
  for(const [field,format] of [['path',/\.(webp|svg)$/],['png',/\.png$/]]){
   const file=m[field];
   if(!file?.startsWith(dir)||!/^[-a-z0-9_.]+$/i.test(file.slice(dir.length))||!format.test(file))throw Error('Invalid path for '+id);
   const content=readFileSync(join(root,file));
   if(!content.length)throw Error('Empty map '+id);
   const digest=createHash('sha256').update(content).digest('hex');
   if(m[field+'Hash']&&m[field+'Hash']!==digest)throw Error('Invalid map checksum for '+id);
   m[field]+='?v='+digest.slice(0,12);
  }
  index.set(id,m);
 }
 return index;
}

export function findMap(index,person,display){
 if(!person)return;
 // Match only the branch of record or an unambiguous display alias. Never use tree anchors as substitutes.
 const branch=display||person.branch;
 if(branch)return index.get(key(person.type,mapLabel(branch,person.type)));
}
// Reviewed complete path for the Corvinus records. Never infer a node from an arbitrary free-text suffix.
export const mapLabel=(branch,type)=>type==='Y'&&branch==='E-V13 > CTS12223 > BY3880 > E5017 > CTS9320 > Z17264 > PH1173'?'E-PH1173':branch;

export function mapPanel(primary,other){
 if(!primary)return '';
 const maps=[primary,other].filter(Boolean);
 const tabs=other?'<div class="lm-switch">'+maps.map((m,i)=>'<button type="button" aria-pressed="'+(!i)+'">'+esc(label(m))+'</button>').join('')+'</div>':'';
 const views=maps.map((m,i)=>{
  const title=esc(label(m)),img=esc('../../'+m.path),full=esc('../../'+m.png);
  return '<div class="lm-view"'+(i?' hidden':'')+'>'+
   (m.tentative?'<p class="lm-caution">Принадлежность персоны к этой ветви предположительна. Карта показывает статистику самой ветви.</p>':'')+
   (m.renderedName&&m.name!==m.renderedName?'<p class="lm-alias muted"><span>Обозначение узла на карте</span> · '+esc(m.renderedName)+'</p>':'')+
   '<p class="lm-credit"><b>'+title+'</b> · FTDNAStat · '+esc(m.version)+'</p>'+
   '<a class="lm-open" href="'+full+'" target="_blank" rel="noopener"><img width="'+(+m.width||1440)+'" height="'+(+m.height||1020)+'" loading="lazy" decoding="async" fetchpriority="low" alt="Доля носителей по странам · '+title+'" '+(i?'data-src':'src')+'="'+img+'"></a>'+
   '<div class="lm-links"><a class="lm-open" href="'+full+'" target="_blank" rel="noopener">Увеличить карту ↗</a><a href="'+full+'" download>Скачать карту PNG ↓</a></div></div>';
 }).join('');
 return '<section class="panel lm-panel"><h2>География генетической линии</h2>'+tabs+views+
  '<p class="muted lm-note">Цвет показывает долю носителей этой ветви и её дочерних ветвей среди участников базы из каждой страны. Выборка не отражает частоту среди всего населения. Шкала подбирается для каждой карты отдельно.</p>'+credits.replace(source,'../../methodology.html')+'</section>';
}
export const credits='<small class="lm-attribution"><span>Пересчёт Генопоиска по данным </span><a href="'+source+'">FTDNAStat</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) · <span>Границы </span><a href="https://www.naturalearthdata.com/">Natural Earth</a></small>';
