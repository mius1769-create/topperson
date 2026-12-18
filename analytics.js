// Only consented, parameter-free page visits and named events.
const COUNTER_ID=115087629;
if(COUNTER_ID>0){
 const consentKey='history-analytics-consent';
 const clean=url=>{try{const u=new URL(url,location.origin);return u.origin+u.pathname}catch{return ''}};
 function activate(){
  if(window.ym)return;
  window.ym=function(){(window.ym.a=window.ym.a||[]).push(arguments)};window.ym.l=Date.now();
  const script=document.createElement('script');script.async=true;script.src='https://mc.yandex.ru/metrika/tag.js?id='+COUNTER_ID;document.head.append(script);
  ym(COUNTER_ID,'init',{defer:true,clickmap:false,trackLinks:false,webvisor:false,accurateTrackBounce:false});
  ym(COUNTER_ID,'hit',clean(location.href),{referer:clean(document.referrer),title:'Линии истории'});
  const goal=name=>ym(COUNTER_ID,'reachGoal',name);
  document.addEventListener('click',event=>{const target=event.target.closest('a,button');if(!target)return;const href=target.getAttribute('href')||'';
   if(target.id==='save-png')goal('download_png');
   if(target.dataset.test&&['ybase','strelka','mt','fullmt'].includes(target.dataset.test))goal('test_'+target.dataset.test);
   if(/person\/\d+/.test(location.pathname)&&/^\.\.\/\d+\//.test(href))goal('profile_next');
   if(href.split('?')[0].endsWith('cousins.html'))goal('open_line');
   if(href.startsWith('https://genopoisk.ru/'))goal('test_site');
   if(href.startsWith('https://t.me/gnpsk'))goal('test_person');
   if(target.id==='share-line')goal('share_line');
   if(target.id==='share'||target.closest('.match-share-actions'))goal('share_card');
  });
  for(const name of ['note-sent','empty-query','found-line'])document.addEventListener(name,()=>goal(name.replace('-','_')));
  document.addEventListener('proposal-ready',()=>goal('proposal_draft'));
  document.addEventListener('submit',event=>{if(event.target.id==='subclade-form')goal('search_line');if(event.target.id==='compare-form')goal('compare_people')});
 }
 if(localStorage.getItem(consentKey)==='yes')activate();
 else if(!localStorage.getItem(consentKey)){
  const bar=document.createElement('aside');bar.className='analytics-consent';bar.setAttribute('aria-label','Настройки статистики');bar.style.cssText='position:fixed;bottom:12px;left:12px;right:12px;z-index:1000;background:white;color:#193b40;border:1px solid #b5cfc4;border-radius:12px;padding:14px;max-width:500px;margin:auto;box-shadow:0 6px 24px #0002';
  const text=document.createElement('p');text.textContent='Разрешить Яндекс Метрике собирать статистику посещений? Поисковые запросы не включаются в цели.';bar.append(text);
  for(const [label,value] of [['Разрешить','yes'],['Отклонить','no']]){const btn=document.createElement('button');btn.textContent=label;btn.style.cssText='margin-right:10px;padding:9px 12px;border-radius:8px;border:1px solid #438576;background:white;color:#165944;cursor:pointer';btn.onclick=()=>{localStorage.setItem(consentKey,value);bar.remove();if(value==='yes')activate()};bar.append(btn)}document.body.append(bar)
 }
}
