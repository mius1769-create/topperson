// Report country labels as supplied. Do not merge regional and national entries.
const codes=new Map();
const enNames=new Intl.DisplayNames('en',{type:'region',fallback:'none'});
const ruNames=new Intl.DisplayNames('ru',{type:'region'});
for(let a=65;a<=90;a++)for(let b=65;b<=90;b++){
 const iso=String.fromCharCode(a,b),name=enNames.of(iso);
 if(name)codes.set(name,iso);
}
const aliases={Macedonia:'Македония','Russian Federation':'Россия',Turkey:'Турция',England:'Англия',Scotland:'Шотландия',Wales:'Уэльс','Northern Ireland':'Северная Ирландия','Czech Republic':'Чехия','United States (Native American)':'США (коренные народы)','Italy (Sardinia)':'Сардиния','Italy (Sicily)':'Сицилия','Saint Kitts and Nevis':'Сент-Китс и Невис','Russia (Republic of Adygea)':'Адыгея','Russia (Republic of Bashkortostan)':'Башкортостан','Russia (Republic of Mordovia)':'Мордовия','Russia (Republic of Tatarstan)':'Татарстан','Russia (Republic of Dagestan)':'Дагестан','Russia (Republic of Chechnya)':'Чечня','Russia (Republic of Ingushetia)':'Ингушетия','Russia (Republic of Karachay-Cherkessia)':'Карачаево-Черкесия','Portugal (Azores)':'Азорские острова','Spain (Galicia)':'Галисия','Spain (Catalonia)':'Каталония'};
export const country=k=>Object.hasOwn(aliases,k)?aliases[k]:codes.has(k)?ruNames.of(codes.get(k)):k;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
export function distribution(node,byId){
 const totals=new Map();
 const add=n=>{
  for(const [name,count] of Object.entries(n.countries||{})){
   if(name&&name!=='Unknown Origin'&&Number.isSafeInteger(count)&&count>0)totals.set(name,(totals.get(name)||0)+count);
  }
 };
 add(node);
 const subtree=!totals.size;
 if(subtree){
  const todo=[node],seen=new Set([node.id]);
  while(todo.length){
   for(const id of todo.pop().children||[]){
    const child=byId.get(id);
    if(child&&!seen.has(id)){seen.add(id);add(child);todo.push(child)}
   }
  }
 }
 const rows=[...totals].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'en'));
 if(!rows.length)return null;
 return {name:node.name,subtree,rows};
}
export function distributionHTML(data,lang='ru'){
 const ru=lang==='ru',tr=(a,b)=>ru?a:b;
 if(!data?.rows?.length)return '<p>'+tr('Пока нет данных о географии этой ветви.','No geographic data yet for this branch.')+'</p>';
 const rows=data.rows,total=rows.reduce((s,x)=>s+x[1],0),visible=rows.slice(0,5);
 const rest=rows.slice(5);
 if(rest.length)visible.push([tr('Остальные','Other'),rest.reduce((s,x)=>s+x[1],0)]);
 const palette=['#126854','#3da995','#3978ab','#8561a3','#c8812f','#c2d4d1'];
 const fmt=n=>n.toLocaleString(lang),pct=n=>n*100/total;
 const noun=ru?({one:'тест',few:'теста',many:'тестов'}[new Intl.PluralRules('ru').select(total)]):total===1?'test':'tests';
 let sum=0;
 const stops=visible.map(([,n],i)=>{
  const start=pct(sum);sum+=n;
  return palette[i]+' '+start+'% '+pct(sum)+'%';
 });
 const row=([name,n],i)=>{
  const label=esc(ru?country(name):name);
  const percent=pct(n)<0.1?'&lt;0'+(ru?',':'.')+'1':pct(n).toLocaleString(lang,{maximumFractionDigits:1});
  return '<li style="--key:'+palette[i]+'"><span>'+label+'</span><b>'+fmt(n)+'</b><span>'+percent+'%</span></li>';
 };
 const more=rest.length?'<details><summary>'+tr('Остальные страны и регионы','Other countries and regions')+' ('+rest.length+')</summary><ul>'+rest.map(r=>row(r,5)).join('')+'</ul></details>':'';
 return '<figure class="spread"><figcaption>'+tr('География субклада','Subclade geography')+' · '+esc(data.name)+'</figcaption>'+
 '<div class="spread-grid"><div class="spread-ring" style="background:conic-gradient('+stops.join(',')+')"><div><b>'+fmt(total)+'</b>'+noun+'</div></div><ul>'+visible.map(row).join('')+'</ul></div>'+more+
 '<p>'+(data.subtree?tr('Включены дочерние ветви. ','Includes descendant branches. '):tr('Только эта ветвь. ','This branch only. '))+
 tr('Учитываются тесты с указанным происхождением предков. Это состав базы, а не частоты среди населения.','Only tests with reported ancestral origins are included. Shares describe the sample, not population frequencies.')+'</p></figure>';
}
