const bar=document.querySelector('.shelf-tools');
const query=bar.querySelector('input'),filter=bar.querySelector('select');
const cards=[...document.querySelectorAll('[data-person]')];
const clean=s=>s.toLowerCase().replace(/ё/g,'е').replace(/[\s‑–—-]+/g,'');
function refresh(){
 let n=0;
 for(const card of cards){
  const show=clean(card.textContent).includes(clean(query.value))&&(!filter.value||(filter.value==='both'?card.querySelectorAll('.strand').length===2:card.querySelector('.'+filter.value)));
  card.hidden=!show;if(show)n++;
 }
 bar.querySelector('output').textContent=query.value||filter.value?'Найдено: '+n:'';
}
query.oninput=filter.onchange=refresh;
refresh();
