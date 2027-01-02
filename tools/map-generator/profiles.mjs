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
 const rows=JSON.parse(readFileSync(manifest,'utf8')).maps;
 for(const m of rows){
  if(m.reason)continue;
  if(!['Y','mt'].includes(m.dna)||!m.name||!m.version)throw Error('Invalid lineage map metadata');
  const id=key(m.dna,m.name);
  if(index.has(id))throw Error('Duplicate map '+id);
  for(const [folder,asset] of [['',m],['regions/',m.regional],['world/',m.world]]){
  if(!asset)continue;
  const dir='assets/maps/'+folder;
  for(const [field,format] of [['path',/\.(webp|svg)$/],['png',/\.png$/]]){
   const file=asset[field];
   if(!file?.startsWith(dir)||!new RegExp('^'+m.dna.toLowerCase()+'-(?:dna/)?[-a-z0-9_.]+$','i').test(file.slice(dir.length))||!format.test(file))throw Error('Invalid path for '+id);
   const content=readFileSync(join(root,file));
   if(!content.length)throw Error('Empty map '+id);
   const digest=createHash('sha256').update(content).digest('hex');
   if(asset[field+'Hash']&&asset[field+'Hash']!==digest)throw Error('Invalid map checksum for '+id);
   asset[field]+='?v='+digest.slice(0,12);
  }
  }
  index.set(id,m);
 }
 for(const r of rows)if(r.reason&&r.fallback){
  const {name,levels}=r.fallback, parent=index.get(key(r.dna,name));
  if(!parent||parent.fallback||!Number.isInteger(levels)||levels<(r.fallback.kind==='paragroup'?0:1)||r.fallback.kind==='paragroup'&&!r.name.endsWith('*')||index.has(key(r.dna,r.name)))throw Error('Invalid map fallback '+r.name);
  index.set(key(r.dna,r.name),{...parent,name:r.name,fallback:r.fallback});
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

export const borderNote='Границы субъектов показаны по российской административной системе, включая Крым, Севастополь, ДНР, ЛНР, Запорожскую и Херсонскую области. Они отличаются от международно признанных границ. Фактический контроль не показан.';
export function geoControls(m,prefix){
 if(!m.regional&&!m.world)return '';
 const buttons=[['main',m,'Основной регион'],['world',m.world,'Весь мир'],['regional',m.regional,'Субъекты России']].filter(a=>a[1]);
 return '<div class="lm-geo">'+buttons.map(([id,a,title])=>'<button type="button" data-view="'+id+'" aria-pressed="'+(id==='main')+'" data-img="'+esc(prefix+a.path)+'" data-png="'+esc(prefix+a.png)+'" data-width="'+(+a.width||1440)+'" data-height="'+(+a.height||1020)+'">'+title+'</button>').join('')+'</div>'+(m.regional?'<p class="lm-border muted" hidden>'+borderNote+'</p>':'');
}
export function fallbackNotice(m){
 if(m.fallback?.kind==='paragroup')return '<p class="lm-parent" data-child="'+esc(m.name)+'" data-parent="'+esc(m.fallback.name)+'" data-levels="'+m.fallback.levels+'" data-kind="paragroup">Отдельной карты парагруппы '+esc(m.name)+' нет. Для ориентира показана вся более широкая ветвь '+esc(m.fallback.name)+', включая дочерние ветви. Её частоты нельзя приписывать парагруппе '+esc(m.name)+'.</p>';
 return m.fallback?'<p class="lm-parent" data-child="'+esc(m.name)+'" data-parent="'+esc(m.fallback.name)+'" data-levels="'+m.fallback.levels+'">Для ветви '+esc(m.name)+' недостаточно данных. Показана более широкая родительская ветвь '+esc(m.fallback.name)+' (уровней выше — '+m.fallback.levels+'). Её частоты нельзя приписывать ветви '+esc(m.name)+'.</p>':'';
}
export function mapPanel(primary,other){
 if(!primary)return '';
 const maps=[primary,other].filter(Boolean);
 const tabs=other?'<div class="lm-switch">'+maps.map((m,i)=>'<button type="button" aria-pressed="'+(!i)+'">'+esc(label(m))+'</button>').join('')+'</div>':'';
 const views=maps.map((m,i)=>{
  const title=esc(label({...m,name:m.fallback?.name||m.name})),img=esc('../../'+m.path),full=esc('../../'+m.png);
  return '<div class="lm-view"'+(i?' hidden':'')+'>'+
   (m.tentative?'<p class="lm-caution">Принадлежность персоны к этой ветви предположительна. Карта показывает статистику самой ветви.</p>':'')+
   fallbackNotice(m)+(m.renderedName&&(m.fallback?.name||m.name)!==m.renderedName?'<p class="lm-alias muted"><span>Обозначение узла на карте</span> · '+esc(m.renderedName)+'</p>':'')+
   '<p class="lm-credit"><b>'+title+'</b> · FTDNAStat · '+esc(m.version)+'</p>'+
   geoControls(m,'../../')+
   '<a class="lm-open" href="'+full+'" target="_blank" rel="noopener"><img width="'+(+m.width||1440)+'" height="'+(+m.height||1020)+'" loading="lazy" decoding="async" fetchpriority="low" alt="Доля носителей по странам · '+title+'" '+(i?'data-src':'src')+'="'+img+'"></a>'+
   '<div class="lm-links"><a class="lm-open" href="'+full+'" target="_blank" rel="noopener">Увеличить карту ↗</a><a href="'+full+'" download>Скачать карту PNG ↓</a></div></div>';
 }).join('');
 return '<section class="panel lm-panel"><h2>География генетической линии</h2>'+tabs+views+
  '<p class="muted lm-note">Цвет показывает долю носителей этой ветви и её дочерних ветвей среди участников базы из каждой страны или региона. Выборка не отражает частоту среди всего населения. Шкала подбирается для каждой карты отдельно.</p>'+credits.replace(source,'../../methodology.html')+'</section>';
}
export const credits='<small class="lm-attribution"><span>Пересчёт Генопоиска по данным </span><a href="'+source+'">FTDNAStat</a> (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>) · <span>Границы </span><a href="https://www.naturalearthdata.com/">Natural Earth</a></small>';
