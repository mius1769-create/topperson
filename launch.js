const rows=window.HAPLO_DISPLAY_RECORDS||[];
const stats=document.querySelector('[data-launch-stats]');
if(stats&&rows.length){
 const count=t=>rows.filter(p=>p.type===t).length;
 for(const [key,value] of Object.entries({total:rows.length,y:count('Y'),mt:count('MT')})){
  const el=stats.querySelector('[data-stat="'+key+'"]');if(el)el.textContent=value.toLocaleString('ru-RU');
 }
}
