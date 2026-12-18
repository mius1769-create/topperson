import {suggestions} from './lookup.js?v=20';
const bar=document.querySelector('.shelf-tools');
const query=bar.querySelector('input'),filter=bar.querySelector('select');
const cards=[...document.querySelectorAll('[data-person]')];
const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[\s‑–—-]+/g,'');
function refresh(){
 const name=c=>c.querySelector('.identity strong').textContent;
 const exact=c=>clean(c.textContent).includes(clean(query.value));
 const close=new Set(cards.some(exact)?[]:suggestions(query.value,cards.map(name)));
 let n=0;
 for(const card of cards){
  const show=(exact(card)||close.has(name(card)))&&(!filter.value||(filter.value==='both'?card.querySelectorAll('.strand').length===2:card.querySelector('.'+filter.value)));
  card.hidden=!show;if(show)n++;
 }
 bar.querySelector('output').textContent=query.value||filter.value?'Найдено: '+n:'';
}
query.oninput=filter.onchange=refresh;
refresh();
