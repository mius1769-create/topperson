window.bindProfileShare=function(){
document.getElementById('share')?.addEventListener('click',async()=>{const url=new URL('/person/'+document.getElementById('save-png').dataset.id+'/',location.origin).href;const status=document.getElementById('share-status');try{if(navigator.share){await navigator.share({title:document.title,url});return}await navigator.clipboard.writeText(url);status.textContent='Ссылка скопирована'}catch(e){if(e.name!=='AbortError')status.textContent=url}});
document.getElementById('save-png')?.addEventListener('click',async event=>{
 const d=event.currentTarget.dataset;
 const canvas=document.createElement('canvas');
 canvas.width=1080;canvas.height=1350;
 const c=canvas.getContext('2d');
 function line(text,y,size,color='#fff',family='Arial',width=920){
  do{c.font=size--+'px '+family}while(c.measureText(text).width>width&&size>24);
  c.fillStyle=color;c.fillText(text,80,y,width);
 }
 function wrap(text,y){
  c.font='32px Arial';let row='';
  for(const word of text.split(/\s+/)){
   if(c.measureText(row+' '+word).width>910){line(row,y,32);row='';y+=43}
   row+=(row?' ':'')+word;
  }
  line(row,y,32);return y+55;
 }
 const g=c.createLinearGradient(0,0,1080,1350);
 g.addColorStop(0,'#303035');g.addColorStop(1,'#151518');c.fillStyle=g;c.fillRect(0,0,1080,1350);
 const gold='#ff8058',mint='#f4cfaa';
 line('Л И Н И И   И С Т О Р И И',104,34,gold);
 for(let i=0;i<34;i++){
  const x=82+i*28,y=293+Math.cos(i*.32)*94,z=586-y;
  c.strokeStyle='#928478';c.lineWidth=2;c.beginPath();c.moveTo(x,y);c.lineTo(x,z);c.stroke();
  for(const [h,color] of [[y,mint],[z,gold]]){c.fillStyle=color;c.beginPath();c.arc(x,h,7,0,7);c.fill()}
 }
 line(d.name,545,82,'#fff','Arial');line(d.years,614,41,mint);
 line(d.line,764,66,gold,'Arial');
 let y=wrap('Основание · '+d.method,858);
 if(d.status&&d.status!==d.method)y=wrap('Статус · '+d.status,y);
 line('Источник · '+d.source,Math.max(1080,Math.min(y+15,1135)),32,mint);
 c.fillStyle='#928478';c.fillRect(80,1180,920,2);
 line('top.genopoisk.ru/person/'+d.id+'/',1252,36,gold);
 line('Генопоиск   /   Общая ветвь не доказывает близкого родства',1306,28,mint);
 const a=document.createElement('a');a.download='history-'+d.id+'.png';a.href=canvas.toDataURL();a.click();
});


};window.bindProfileShare();