// Disabled until the site owner supplies a verified counter ID.
const COUNTER_ID=0;
if(COUNTER_ID>0){
 const consentKey='history-analytics-consent';
 const clean=url=>{try{const u=new URL(url,location.origin);return u.origin+u.pathname}catch{return ''}};
 function activate(){
  if(window.ym)return;
  window.ym=function(){(window.ym.a=window.ym.a||[]).push(arguments)};window.ym.l=Date.now();
  const script=document.createElement('script');script.async=true;script.src='https://mc.yandex.ru/metrika/tag.js';document.head.append(script);
  ym(COUNTER_ID,'init',{defer:true,clickmap:false,trackLinks:false,webvisor:false,accurateTrackBounce:false});
  ym(COUNTER_ID,'hit',clean(location.href),{referer:clean(document.referrer),title:'Линии истории'});
  const goal=name=>ym(COUNTER_ID,'reachGoal',name);
  document.addEventListener('click',event=>{const target=event.target.closest('a,button');if(!target)return;const href=target.getAttribute('href')||'';
   if(href.startsWith('https://genopoisk.ru/'))goal('test_site');
   if(href.startsWith('https://t.me/gnpsk'))goal('test_person');
   if(target.id==='share'||target.closest('.match-share-actions'))goal('share_card');
  });
  document.addEventListener('submit',event=>{if(event.target.id==='subclade-form')goal('search_line');if(event.target.id==='compare-form')goal('compare_people')});
 }
 if(localStorage.getItem(consentKey)==='yes')activate();
 else if(!localStorage.getItem(consentKey)){
  const bar=document.createElement('aside');bar.setAttribute('aria-label','Настройки статистики');bar.style.cssText='position:fixed;bottom:12px;left:12px;right:12px;z-index:1000;background:white;color:#193b40;border:1px solid #b5cfc4;border-radius:12px;padding:14px;max-width:640px;margin:auto;box-shadow:0 6px 24px #0002';
  const text=document.createElement('p');text.textContent='Разрешить обезличенную статистику посещений? Поисковые значения и параметры URL не передаются в целях.';bar.append(text);
  for(const [label,value] of [['Разрешить','yes'],['Отклонить','no']]){const btn=document.createElement('button');btn.textContent=label;btn.style.marginRight='12px';btn.onclick=()=>{localStorage.setItem(consentKey,value);bar.remove();if(value==='yes')activate()};bar.append(btn)}document.body.append(bar)
 }
}
