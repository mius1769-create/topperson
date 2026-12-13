// Build a standalone PNG locally; no genetic input is sent to any server.
export function matchCard(model){
 const c=document.createElement('canvas');c.width=1080;c.height=1350;const g=c.getContext('2d');
 const ru=model.lang!=='en',T=(a,b)=>ru?a:b;
 const bg=g.createLinearGradient(0,0,1080,1350);bg.addColorStop(0,'#eaf5ee');bg.addColorStop(1,'#c8e5d7');g.fillStyle=bg;g.fillRect(0,0,1080,1350);
 const box=(x,y,w,h,r,fill)=>{g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill()};
 const text=(s,x,y,size,color='#183b36',weight='600',max=900)=>{g.font=weight+' '+size+'px Arial,sans-serif';g.fillStyle=color;g.textAlign='left';g.fillText(String(s),x,y,max)};
 const wrap=(s,x,y,size,max=900,step=size*1.25,color='#183b36',weight='600')=>{g.font=weight+' '+size+'px Arial,sans-serif';let line='',n=0;for(const word of String(s).split(/\s+/)){const next=line?line+' '+word:word;if(line&&g.measureText(next).width>max){text(line,x,y+n*step,size,color,weight,max);n++;line=word}else line=next;}if(line)text(line,x,y+n*step,size,color,weight,max);return y+(n+1)*step};
 text('ГЕНОПОИСК  /  '+T('ЛИНИИ ИСТОРИИ','LINES OF HISTORY'),70,85,28,'#197761','700');
 text(T('Генетическое совпадение','Genetic lineage match'),70,170,49,'#183b36','700');
 text(model.dna,72,218,30,'#407467');
 box(55,258,970,750,32,'#ffffff');
 text(T('МОЯ ЛИНИЯ','MY LINEAGE'),92,320,26,'#48776a');text(model.userLine,92,386,52,'#183b36','700',890);
 text(T('ИЗВЕСТНАЯ ПЕРСОНА','NOTABLE PERSON'),92,475,26,'#48776a');wrap(model.name,92,533,42,890,48,'#183b36','700');text(model.personLine,92,640,35,'#38695b');
 box(92,682,896,132,20,'#e1f1e8');text(model.broad?T('ОБЩАЯ ГАПЛОГРУППА','SHARED HAPLOGROUP'):T('ОБЩИЙ УЗЕЛ','SHARED NODE'),120,729,24,'#297b65');text(model.shared,120,788,45,'#174e40','700',840);
 text(T('Возраст узла (TMRCA)','Node age (TMRCA)'),92,868,26,'#48776a');text(model.age||T('Нет подтверждённой оценки','No verified estimate'),92,925,37,'#183b36','700');if(model.range)text(model.range,92,970,25,'#48776a','400');
 wrap(T('Общая ветвь не доказывает близкое родство. Датировка относится к узлу дерева, а не к конкретной паре людей.','A shared branch does not prove close kinship. The date describes the tree node, not the two individuals.'),70,1080,28,940,36,'#345e53','400');
 text('top.genopoisk.ru',70,1280,34,'#197761','700');
 return c;
}
export async function showMatchCard(model){
 const canvas=matchCard(model),blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));if(!blob)throw Error('PNG export failed');
 const url=URL.createObjectURL(blob),ru=model.lang!=='en',T=(a,b)=>ru?a:b;
 const dialog=document.createElement('dialog');dialog.className='match-share-dialog';dialog.setAttribute('aria-label',T('Карточка совпадения','Match card'));
 const title=document.createElement('h2');title.textContent=T('Поделиться генетическим совпадением','Share genetic match');
 const img=document.createElement('img');img.src=url;img.alt=title.textContent;
 const actions=document.createElement('div');actions.className='match-share-actions';const download=document.createElement('a');download.href=url;download.download='genopoisk-match.png';download.textContent=T('Скачать PNG','Download PNG');actions.append(download);
 const file=new File([blob],'genopoisk-match.png',{type:'image/png'});if(navigator.canShare?.({files:[file]})){const share=document.createElement('button');share.textContent=T('Поделиться','Share');share.onclick=async()=>{try{await navigator.share({files:[file],title:title.textContent})}catch(e){if(e.name!=='AbortError')download.click()}};actions.append(share)}
 const close=document.createElement('button');close.textContent=T('Закрыть','Close');close.onclick=()=>dialog.close();actions.append(close);dialog.append(title,img,actions);document.body.append(dialog);dialog.addEventListener('close',()=>{URL.revokeObjectURL(url);dialog.remove()},{once:true});dialog.showModal();
}
