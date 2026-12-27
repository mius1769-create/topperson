import {cardSource} from '../card-sources.js';
import fs from 'node:fs';
import {groupKey,groupColor} from '../map-core.js';
import {evidence,methods,levels} from '../evidence.js';
export function discovery({root,people,localized,subclade,esc,base,jsonld,tr,paths,archive}){
 const date=new Date().toISOString().slice(0,10);
 const caption=date.split('-').reverse().join('.');
 const sections=(file,id,body)=>{
  const path=root+'/'+file;
  const text=fs.readFileSync(path,'utf8');
  const tag='<!-- '+id+' -->';
  const end='<!-- /'+id+' -->';
  if(!text.includes(tag)||!text.includes(end))throw Error(id);
  fs.writeFileSync(path,text.split(tag)[0]+tag+body+end+text.split(end)[1]);
 };
 const feed=archive.map(a=>'<item><title>'+esc(a.listName)+'</title><link>'+esc(a.listUrl)+'</link><guid>'+esc(a.listUrl)+'</guid></item>');
 fs.writeFileSync(root+'/weekly.xml','<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Линии истории · Персона недели</title><link>'+base+'weekly/</link><description>Еженедельные истории известных людей</description>'+feed.join('')+'</channel></rss>');
 const csvCell=v=>'"'+String(v).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
 const records=people.map(p=>{
  const v=localized(p),e=evidence(p,v);
  return [p.id,v.name,p.type,p.group,subclade(p),methods[e.method][0],levels[e.level][0],p.urls[0],base+'person/'+p.id+'/'].map(csvCell).join(',');
 });
 fs.writeFileSync(root+'/records.csv','\uFEFFID,Имя,ДНК,Гаплогруппа,Субклад,Основание,Достоверность,Источник,Карточка\r\n'+records.join('\r\n'));
 const names=new Set();
 const items=people.map(p=>{
  const v=localized(p),dna=subclade(p),{method,level}=evidence(p,v);
  for(const s of [v.name,tr.en?.[p.id]?.name,p.group,dna,...(paths[p.id]||[])])if(s)names.add(s);
  const source=p.urls.find(cardSource);
  return '<article class="static-person"><a href="person/'+p.id+'/"><strong>'+esc(v.name)+'</strong><br>'+esc(p.type==='Y'?'Y-ДНК':'мтДНК')+' · '+esc([...new Set([p.group,dna])].join(' · '))+'</a><p>'+methods[method][0]+' · '+levels[level][0]+'</p>'+(source?'<a href="'+esc(source)+'">Источник ↗</a>':'')+'</article>';
 });
 const list='<datalist id="suggestions">'+[...names].sort().map(s=>'<option value="'+esc(s)+'"></option>').join('')+'</datalist>';
 const schema=jsonld({'@context':'https://schema.org','@type':'Dataset',name:'Линии истории — каталог ДНК-записей',description:'Публичные сведения о генетических линиях известных людей с источниками и оценкой достоверности.',url:base+'catalog.html',dateModified:date,creator:{'@type':'Organization',name:'Генопоиск',url:'https://genopoisk.ru/'}});
 sections('catalog.html','DIRECTORY',schema+list+'<section id="directory" data-date="'+caption+'"><p>Каталог на '+caption+' · '+people.length+' ДНК-записей</p><div class="catalog-grid">'+items.join('')+'</div></section>');
 const cards=[97,184,292,27].map(id=>{
  const p=people.find(p=>p.id===id);
  if(!p)return '';
  const v=localized(p);
  return '<a class="sample" style="--branch:'+groupColor(groupKey(p))+'" href="person/'+id+'/"><span class="sample-face">'+esc(v.name[0])+(p.photo?'<img alt="" src="'+esc(p.photo)+'">':'')+'</span><span><b data-en="'+esc(tr.en?.[id]?.name||p.name)+'">'+esc(v.name)+'</b><small data-en="'+(p.type==='Y'?'Y-DNA':'mtDNA')+' · '+esc(subclade(p))+'">'+(p.type==='Y'?'Y-ДНК':'мтДНК')+' · '+esc(subclade(p))+'</small></span></a>';
 }).join('');
 const searchData=people.map(p=>[p.id,localized(p).name,tr.en?.[p.id]?.name||p.name,p.years,p.type,subclade(p)]);
 const index='<script type="application/json" id="person-index">'+JSON.stringify(searchData).replace(/</g,'\\u003c')+'</script>';
 sections('classic.html','EXAMPLES','<div class="samples">'+cards+'</div>'+list+index);
 const home=root+'/classic.html';
 fs.writeFileSync(home,fs.readFileSync(home,'utf8').replace(/data-stat="total">[^<]*/,'data-stat="total">'+people.length));
}
