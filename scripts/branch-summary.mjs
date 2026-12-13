// Derived counts from FTDNAStat data package 2026.12.13 (CC BY 4.0 compilation).
// Original source terms apply. Counts are aggregated across descendant nodes.
import fs from 'node:fs';
const data=JSON.parse(fs.readFileSync(new URL('../data/branch-summary.json',import.meta.url),'utf8'));
const fmt=n=>n.toLocaleString('ru-RU');
const regions=new Intl.DisplayNames(['ru'],{type:'region'});
const countries={Italy:'IT',Germany:'DE',Poland:'PL',England:'GB',Scotland:'GB',Wales:'GB', 'Russian Federation':'RU','United States':'US',Ireland:'IE',France:'FR',Ukraine:'UA',Sweden:'SE',Norway:'NO',Finland:'FI',Spain:'ES',Turkey:'TR',India:'IN',China:'CN','Saudi Arabia':'SA',Portugal:'PT',Canada:'CA',Hungary:'HU',Belarus:'BY',Lithuania:'LT',Netherlands:'NL',Greece:'GR',Iran:'IR','United Kingdom':'GB',Romania:'RO',Pakistan:'PK',Armenia:'AM',Iraq:'IQ',Israel:'IL',Bulgaria:'BG',Czechia:'CZ','Czech Republic':'CZ',Denmark:'DK',Austria:'AT',Switzerland:'CH',Australia:'AU'};
const country=n=>({England:'Англия',Scotland:'Шотландия',Wales:'Уэльс'}[n]|| (countries[n]?regions.of(countries[n]):n));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function details(key){
 const n=data.nodes[key];if(!n)return '';
 const known=n.known;
 return '<p>Обозначение на дереве FTDNA: <strong>'+esc(n.name)+'</strong>.'+(n.parent?' Родительская ветвь: '+esc(n.parent)+'.':'')+'</p>'+
 (n.age?'<p>По оценке Discover общий предок ныне известных линий этой ветви жил примерно <strong>'+fmt(n.age)+' лет до 1950 года</strong> (TMRCA). Это не дата появления мутации и не возраст родства конкретных людей.</p>':'<p>Оценка возраста общего предка в выгрузке отсутствует.</p>')+
 '<p>В ветви и её ответвлениях учтено тестов FTDNA: <strong>'+fmt(n.kits)+'</strong>.</p>'+
 (known&&n.countries.length?'<figure style="margin:1em 0"><figcaption><strong>Наиболее частые указанные страны происхождения предков</strong></figcaption>'+n.countries.map(([name,count])=>'<div style="margin:.5em 0"><span>'+esc(country(name))+' — '+fmt(count)+'</span><meter style="display:block;width:100%;height:1em;accent-color:#197b68" min="0" max="'+known+'" value="'+count+'">'+count+'</meter></div>').join('')+'<small>Из '+fmt(known)+' записей с указанной географией; без географии — '+fmt(n.unknown)+'. Это состав базы, а не частоты среди населения.</small></figure>':'<p>Географических данных недостаточно для диаграммы.</p>')+
 (n.image?'<details><summary>Инфографика FTDNAStat</summary><figure style="margin:1em 0"><a href="https://ftdnastat.github.io/en/clade/'+encodeURIComponent(n.name.toLowerCase())+'/" target="_blank" rel="noopener noreferrer"><img loading="lazy" decoding="async" style="width:100%;height:auto" src="'+esc(n.image)+'" alt="Инфографика FTDNAStat: '+esc(n.name)+'"></a><figcaption><small>FTDNAStat · оригинальная англоязычная карточка, данные могут обновляться отдельно.</small></figcaption></figure></details>':'')+
 (key.startsWith('Y:')?'<p><a href="https://discover.familytreedna.com/y-dna/'+encodeURIComponent(n.name)+'/story" target="_blank" rel="noopener noreferrer">Подробнее в FamilyTreeDNA Discover ↗</a></p>':'');
}
const credit='<p class="muted"><small>Источник статистики: <a href="https://ftdnastat.github.io/en/data/" target="_blank" rel="noopener noreferrer">FTDNAStat / FamilyTreeDNA</a>, сборка 13.12.2026. <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">CC BY 4.0 (компиляция)</a>.</small></p>';
export function groupSummary(type,group){
 const key=data.groups[type+':'+group];
 return '<section class="panel"><h2>О гаплогруппе '+esc(group)+'</h2><p>Гаплогруппа — большая ветвь генетического древа, объединяющая людей с общими наследуемыми мутациями. '+(type==='Y'?'Y-ДНК передаётся по прямой отцовской линии от отца к сыну.':'Митохондриальная ДНК передаётся от матери детям и прослеживает прямую материнскую линию.')+' Это лишь одна линия предков человека, а не его национальность или всё происхождение.</p>'+ (key?details(key):'<p>Однозначное соответствие обозначения узлу текущей выгрузки не установлено. Числа и география пока не приводятся.</p>')+credit+'</section>';
}
export function branchSummary(p){
 const key=data.branches[p.type+':'+p.branch],group=data.groups[p.type+':'+p.group];
 return '<section class="panel"><h2>О субкладе '+esc(p.branch)+'</h2><p>Субклад — более конкретная ветвь гаплогруппы, выделенная по наследуемым мутациям. Чем точнее определён субклад, тем точнее можно установить положение линии на древе. '+(p.branch.endsWith('*')?'Звёздочка означает, что более глубокая ветвь не установлена в доступной атрибуции. ':'')+'</p>'+ (key&&key===group?'<p>В карточке указана та же ветвь, что и в общей справке. Более глубокое положение не установлено.</p>':key?details(key):'<p>Для указанного обозначения не найден однозначный узел в выгрузке FTDNAStat. Не подменяем его статистикой соседней ветви.</p>')+credit+'</section>';
}
