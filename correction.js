(function(){
 window.HAPLO_CORRECTION_BUTTON=function(person,lang='ru'){
 const tr=(a,b)=>lang==='ru'?a:b;
 const trigger=document.createElement('button');trigger.type='button';trigger.className='correction-button';trigger.textContent=tr('Предложить исправление','Suggest a correction');
 trigger.onclick=e=>{
 e.preventDefault();e.stopPropagation();
 const d=document.createElement('dialog');d.className='correction-dialog';d.setAttribute('aria-labelledby','note-title');
 d.innerHTML='<form><div class="correction-head"><h2 id="note-title"></h2><button class="correction-close" type="button">×</button></div><p></p><label><span></span><textarea rows="5" name="text" required minlength="8" maxlength="2000"></textarea></label><label><span></span><input type="url" name="source" placeholder="https://" maxlength="500" pattern="https://.+"></label><input hidden name="website"><p class="correction-note"></p><button class="correction-submit"></button><p role="status"></p></form>';
 const f=d.querySelector('form'),close=f.querySelector('button'),send=f.querySelector('.correction-submit'),status=f.querySelector('[role=status]');
 f.querySelector('h2').textContent=trigger.textContent;
 f.querySelector('p').textContent=person.name+' · '+person.branch;
 close.setAttribute('aria-label',tr('Закрыть','Close'));close.onclick=()=>d.close();
 f.querySelectorAll('span').forEach((el,i)=>el.textContent=i?tr('Публичный источник (HTTPS)','Public source (HTTPS)'):tr('Что исправить и почему? От 8 символов','What needs fixing and why? At least 8 characters'));
 f.querySelector('.correction-note').textContent=tr('Сообщение увидит редакция. Не указывайте контакты, номера образцов и частные результаты ДНК.','Editors will review this message. Do not include contact details, sample IDs or private DNA data.');
 send.textContent=tr('Отправить в редакцию','Send to the editors');
 f.onsubmit=async ev=>{
 ev.preventDefault();send.disabled=true;
 try{
 const body=new URLSearchParams(new FormData(f));body.set('card',person.id);
 const r=await fetch('https://editor.genopoisk.ru/feedback',{method:'POST',credentials:'omit',referrerPolicy:'no-referrer',body,signal:AbortSignal.timeout(15000)});
 const result=await r.json();if(!r.ok||!result.ok)throw Error();
 status.textContent=tr('Обращение принято. Спасибо!','Received. Thank you!');send.hidden=true;
 f.querySelectorAll('textarea,input').forEach(n=>n.disabled=true);
 document.dispatchEvent(new Event('note-sent'))
 }catch{send.disabled=false;status.textContent=tr('Отправка не подтверждена. Отправьте текст и ссылку на карточку по адресу genopoisk@mail.ru или повторите позже.','Delivery not confirmed. Email the correction and page URL to genopoisk@mail.ru or retry later.')}
 };
 d.onclose=()=>{d.remove();trigger.focus()};document.body.append(d);d.showModal()
 };return trigger
 };
 const slot=document.getElementById('person-feedback');if(slot)slot.append(window.HAPLO_CORRECTION_BUTTON(slot.dataset))
})();
