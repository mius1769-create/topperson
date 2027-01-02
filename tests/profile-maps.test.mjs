import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {indexMaps,findMap,mapPanel} from '../tools/map-generator/profiles.mjs';

test('Lineage maps require exact matches within each DNA type',()=>{
 const y={name:'R-M269',dna:'Y',path:'assets/maps/y-dna/r-m269.webp',png:'assets/maps/y-dna/r-m269.png',version:'2026.12.01'};
 const mt={name:'H1',dna:'mt',path:'assets/maps/mt-dna/h1.webp',png:'assets/maps/mt-dna/h1.png',version:'2026.12.01'};
 const maps=new Map([['Y:R-M269',y],['MT:H1',mt]]);
 assert.equal(findMap(maps,{type:'MT',branch:'H1*'}),undefined);
 assert.equal(findMap(maps,{type:'MT',branch:'H1'}),mt);
 assert.equal(findMap(maps,{type:'Y',branch:'R-M269'},'R-M2690'),undefined);
 assert.equal(findMap(maps,{type:'MT',branch:'R-M269'}),undefined);
 assert.equal(findMap(maps,{type:'MT',branch:'H1a'}),undefined);
 assert.equal(mapPanel(undefined,y),'');
 const both=mapPanel(y,mt);
 assert.ok(both.includes('aria-pressed="true"')&&both.includes('aria-pressed="false"'));
 assert.equal(both.match(/<img [^>]* src=/g).length,1);
 assert.ok(both.includes('data-src="../../assets/maps/mt-dna/h1.webp"'));
 assert.ok(!mapPanel(y).includes('lm-switch'));
 const fallback=mapPanel({...y,name:'R-child',fallback:{name:y.name,levels:2},world:y,regional:y});
 assert.match(fallback,/data-parent="R-M269" data-levels="2"/);
 assert.match(fallback,/data-view="regional"/);
 assert.match(fallback,/data-view="world"/);
 assert.ok(fallback.includes('Фактический контроль не показан'));
 assert.match(mapPanel({...y,name:'R-deep',fallback:{name:y.name,levels:6}}),/data-levels="6"/);
 const para=mapPanel({...mt,name:'H1*',fallback:{name:mt.name,levels:0,kind:'paragroup'}});
 assert.match(para,/data-child="H1\*" data-parent="H1" data-levels="0" data-kind="paragroup"/);
 assert.ok(para.includes('включая дочерние ветви'));
});

test('Published panel and exact branch agree across all generated cards',{skip:!existsSync('data/map-manifest.json')},()=>{
 const maps=indexMaps('.'),records=JSON.parse(readFileSync('lines15/records.js','utf8').slice(8,-1));
 for(const p of records){
  const expected=findMap(maps,{type:p.t,branch:p.s});
  const html=readFileSync('person/'+p.i+'/index.html','utf8');
  const start=html.indexOf('class="panel lm-panel"');
  assert.equal(start!==-1,!!expected,'Card '+p.i+' · '+p.s);
  if(!expected)continue;
  const panel=html.slice(start,html.indexOf('</section>',start));
  const first=panel.split('<div class="lm-view"')[1];
  if(expected.fallback)assert.ok(first.includes('data-parent="'+expected.fallback.name+'"')&&first.includes('data-child="'+expected.name+'"'),p.i);
  for(const item of [expected.regional,expected.world].filter(Boolean)){
   assert.ok(first.includes('data-img="../../'+item.path+'"')&&first.includes('data-png="../../'+item.png+'"'),p.i);
  }
  if(p.proposed||p.v==='Предикция / спорная атрибуция')assert.ok(panel.includes('lm-caution'),p.i);
  const pair=records.find(x=>x.i===p.other);
  if(pair){
   const second=findMap(maps,{type:pair.t,branch:pair.s});
   assert.equal(panel.includes('lm-switch'),!!second,p.i);
   if(second)assert.ok(panel.includes('data-src="../../'+second.path+'"')&&panel.includes('href="../../'+second.png+'" download'),p.i);
  }
  assert.ok(start>html.indexOf('class="spread"')&&start<html.indexOf('Генетическая родословная'));
  assert.ok(panel.includes('src="../../'+expected.path+'"')&&panel.includes('href="../../'+expected.png+'" download'));
  assert.ok(panel.includes('loading="lazy"')&&panel.includes('CC BY 4.0')&&panel.includes('Natural Earth'));
 }
});
