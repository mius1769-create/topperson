(function(){
 const recipient='genopoisk@mail.ru';
 window.HAPLO_CORRECTION_BUTTON=function(person,lang='ru'){
 const ru=lang==='ru',button=document.createElement('button');button.type='button';button.className='correction-button';button.textContent=ru?'Предложить исправление':'Suggest a correction';
 button.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();open(person,ru,button)});return button;
 };
 function open(person,ru,trigger){
 document.getElementById('correction-dialog')?.remove();
 const d=document.createElement('dialog');d.id='correction-dialog';d.className='correction-dialog';d.setAttribute('aria-labelledby','correction-title');
 const tr=(a,b)=>ru?a:b;
 d.innerHTML='<form><div class="correction-head"><h2 id="correction-title"></h2><button type="button" class="correction-close" aria-label="'+tr('Закрыть','Close')+'">×</button></div><p class="correction-person"></p><label><span></span><input name="branch" required maxlength="100"></label><label><span></span><input name="email" type="email" required maxlength="254"></label><label><span></span><textarea name="reason" required maxlength="3000" rows="5"></textarea></label><label><span></span><input name="source" type="url" maxlength="500"></label><p class="correction-note"></p><button type="submit" class="correction-submit"></button><p class="correction-status" role="status"></p></form>';
 const f=d.querySelector('form');d.querySelector('h2').textContent=tr('Предложить исправление','Suggest a correction');
 d.querySelector('.correction-person').textContent=person.name+' · '+person.branch;
 const labels=[tr('Предлагаемый субклад *','Proposed subclade *'),tr('Ваша электронная почта *','Your email *'),tr('Почему нужно изменить данные? *','Why should the data change? *'),tr('Ссылка на источник (если есть)','Evidence link (optional)')];d.querySelectorAll('label span').forEach((n,i)=>n.textContent=labels[i]);
 d.querySelector('.correction-note').textContent=tr('Заявка будет подготовлена для отправки на '+recipient+' в вашей почтовой программе. Данные не публикуются автоматически.','Your email app will prepare a message to '+recipient+'. The information is not published automatically.');
 d.querySelector('.correction-submit').textContent=tr('Открыть письмо','Open email draft');
 d.querySelector('.correction-close').onclick=()=>d.close();d.addEventListener('click',e=>{if(e.target===d)d.close()});d.addEventListener('close',()=>{d.remove();trigger.focus()},{once:true});
 f.addEventListener('submit',e=>{e.preventDefault();const fields=new FormData(f);const body=[tr('Персона','Person')+': '+person.name,'ID: '+person.id,tr('Текущий субклад','Current subclade')+': '+person.branch,tr('Новый субклад','Proposed subclade')+': '+fields.get('branch'),tr('Обратная связь','Reply email')+': '+fields.get('email'),tr('Обоснование','Reason')+': '+fields.get('reason'),tr('Источник','Source')+': '+fields.get('source')].join('\n');location.href='mailto:'+recipient+'?subject='+encodeURIComponent(tr('TopPerson: исправление — ','TopPerson: correction — ')+person.name)+'&body='+encodeURIComponent(body);d.querySelector('.correction-status').textContent=tr('Проверьте письмо и отправьте его из почтовой программы.','Review and send the draft from your email app.');});
 document.body.append(d);d.showModal();f.elements.branch.focus();
 }
})();
