import {writeFileSync} from 'node:fs';
import {join} from 'node:path';

export function writeCatalog({out,entries,cards,esc,credits,head,people,version}){
 const style='<style>h2,.listing{overflow-wrap:anywhere}header{padding-bottom:14px}input,select,button{color:#191a1c;padding:11px 9px;border:1px solid #79776e;background:#fffefa;border-radius:4px;font:inherit;min-width:0;max-width:100%}button{cursor:pointer}input{flex:1 1 285px}form,.filters{display:flex;gap:9px;flex-wrap:wrap;margin:10px 0}output{display:block;font-size:15px;padding:12px 0}.listing{color:inherit;display:grid;grid-template-columns:minmax(120px,1fr) 2fr minmax(95px,1fr);align-items:center;gap:9px;padding:15px 4px;border-top:1px solid #ccccc4;text-decoration:none}.listing:hover{background:#fffefa;color:#191a1c}.listing b{font-size:20px}.listing small{display:block}.listing[hidden]{display:none}.listing em{font-size:14px;font-style:normal;color:#974321}nav{margin:0 0 15px}footer{padding:22px 0}.listing span:last-child{text-align:right}@media(max-width:680px){.listing{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.listing span:nth-child(2){grid-column:1/-1;grid-row:2}.listing span:last-child{grid-row:1;grid-column:2}select{font-size:15px}}</style>';
 const safeHead=head+style+'<style>.lm-geo{display:flex;flex-wrap:wrap;gap:8px}.lm-geo [aria-pressed=true]{background:#191a1c;color:white}.lm-parent{border-left:4px solid #f25838;padding-left:12px}.lm-border{font-size:15px}</style><script>('+geo.toString()+')()</script>';
 const top='<header><b>ГЕНОПОИСК / ЛИНИИ ИСТОРИИ</b>';
 const ready=entries.filter(row=>!row.reason),distinct=new Set(ready.map(r=>r.path));
 const records=entries.flatMap(r=>r.matches.map(p=>({p,r})));
 if(records.length!==people.length||new Set(records.map(({p})=>p.i)).size!==people.length)throw Error('Incomplete gallery');
 const back='<a href="index.html">Все линии</a>';
 const method='<p>Цвет показывает долю носителей ветви с учётом дочерних ветвей среди участников базы из каждой страны. Эти доли не отражают частоты во всём населении. У карт разные шкалы.</p>';
 const links=entries.map((r,i)=>{
  const title=esc(r.name);
  const nav='<nav>'+back+(i?'<a href="'+entries[i-1].href+'">← Предыдущая</a>':'')+(i<entries.length-1?'<a href="'+entries[i+1].href+'">Следующая →</a>':'')+'</nav>';
  writeFileSync(join(out,r.href),safeHead.replace('Атлас линий',title)+top+'</header>'+nav+cards[i]+'<footer>'+method+credits+'</footer></html>');
  const names=r.matches.map(p=>esc(p.n));
  return '<a class="listing" data-dna="'+r.dna+'" data-ready="'+(r.fallback?2:Number(!r.reason))+'" data-alias="'+esc(r.canonical||'')+'" href="'+r.href+'"><span><small>'+(r.dna==='Y'?'Y-ДНК':'мтДНК')+'</small><b>'+title+'</b></span><span>'+(names.join(', ')||'Контрольная ветвь без персоны')+'</span><span>'+(r.fallback?'Родительская ветвь · '+esc(r.fallback.name):r.reason?'<em>'+esc(r.reason)+'</em>':'Открыть карту →')+'</span></a>';
 });
 const bars='<form><input type="search" aria-label="Поиск по имени или ветви" placeholder="Фамилия или ветвь"><select aria-label="Линия"><option value="">Обе линии</option><option value="Y">Y-ДНК</option><option value="mt">мтДНК</option></select><select aria-label="Наличие карты"><option value="">Все записи</option><option value="1">Своя карта</option><option value="2">Родительская ветвь</option><option value="0">Без карты</option></select><button type="reset">Сбросить</button></form><output aria-live="polite"></output>';
 const script='<script>('+filters.toString()+')()</script>';
 const available=records.filter(({r})=>!r.reason).length;
 const intro='<h1>География генетических линий</h1><p>На '+esc(version)+' · '+distinct.size+' карт · '+available+' из '+people.length+' ДНК-записей со своей картой · '+records.filter(({r})=>r.fallback).length+' с картой родительской ветви</p><p>Выберите ветвь для просмотра карты и таблицы стран. Для пропущенных ветвей указана причина. <a href="records.csv" download>Скачать список персон CSV ↓</a></p>';
 writeFileSync(join(out,'index.html'),safeHead+top+intro+bars+'</header><main>'+links.join('')+'</main><footer>'+method+credits+'</footer>'+script+'</html>');
 const csv=items=>items.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(';');
 const lines=records.sort((a,b)=>a.p.n.localeCompare(b.p.n,'ru')).map(({p,r})=>csv([p.i,p.n,r.dna,r.name,r.canonical||'',p.v,r.fallback?'Родительская ветвь '+r.fallback.name:r.reason||'Есть карта',r.href,'https://top.genopoisk.ru/#person/'+Number(p.i)]));
 writeFileSync(join(out,'records.csv'),'\uFEFF'+csv(['ID','Персона','ДНК','Ветвь','Узел в источнике','Достоверность','Статус карты','Страница атласа','Карточка сайта'])+'\r\n'+lines.join('\r\n'));
}
function geo(){
 document.addEventListener('click',e=>{
  const button=e.target.closest('.lm-geo button');if(!button)return;
  const {img,png,width,height,view}=button.dataset;
  const article=button.closest('article'),image=article.querySelector('img');
  image.src=img;image.width=+width;image.height=+height;
  article.querySelectorAll('.pic,.actions a').forEach(a=>a.href=png);
  article.querySelectorAll('.lm-geo button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
  const note=article.querySelector('.lm-border');if(note)note.hidden=view!=='regional';
 });
}

function filters(){
 const form=document.querySelector('form'),[query,dna,state]=form.elements;
 const normalize=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[\s\-‐‑–—]/g,'');
 const links=[...document.querySelectorAll('.listing')].map(el=>({el,terms:normalize(el.textContent+el.dataset.alias)}));
 function update(){
  let count=0;
  const term=normalize(query.value);
  for(const {el,terms} of links){
   el.hidden=(!terms.includes(term)||!!dna.value&&dna.value!==el.dataset.dna||!!state.value&&state.value!==el.dataset.ready);
   if(!el.hidden)count++;
  }
  document.querySelector('output').textContent=count?'Найдено обозначений — '+count:'Совпадений нет. Проверьте запрос или сбросьте фильтры.';
  location.replace('#'+new URLSearchParams({q:query.value,d:dna.value,s:state.value}));
 }
 const args=new URLSearchParams(location.hash.slice(1));
 query.value=args.get('q')||'';dna.value=args.get('d')||'';state.value=args.get('s')||'';
 form.oninput=update;form.onreset=()=>setTimeout(update,0);form.onsubmit=e=>{e.preventDefault();update()};
 update();
}
