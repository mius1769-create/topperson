import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {places} from '../map-places.js';
test('map locations refer to public records and include source, coordinates and place type',()=>{const c={window:{}};for(const p of ['data.js','display-records.js'])vm.runInNewContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),c);const ids=new Set(c.window.HAPLO_DISPLAY_RECORDS.map(p=>p.id));assert.equal(places.length,ids.size);assert.equal(new Set(places.map(p=>p.id)).size,places.length);for(const p of places){assert.ok(ids.has(p.id),String(p.id));assert.ok(Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180);assert.equal(new URL(p.source).protocol,'https:');assert.ok(p.ru&&p.en&&p.precision);assert.ok(['birth','find','family','origin','burial','relic','capital'].includes(p.kind));if(p.geoSource)assert.equal(new URL(p.geoSource).protocol,'https:')}});

import {birthYear,groupKey,countryKey,groupColor,matchesMap,clusterPoints} from '../map-core.js';
test('map filters birth year, present-day country, DNA group and selected lineage IDs independently',()=>{
 const p={id:1,type:'Y',group:'R1a',years:'c. 1750–1810'},loc={en:'Town, Country',ru:'Город, Страна',lat:10,lon:20};
 assert.equal(birthYear('c. 3300–3250 BCE'),-3300);assert.equal(birthYear('13th c.'),null);assert.equal(birthYear('b. 1948'),1948);assert.equal(birthYear('d. c. 1153 BCE'),null);
 assert.equal(countryKey(loc),'Country');assert.equal(groupKey(p),'Y:R1a');assert.ok(matchesMap(p,loc,{country:'Country',group:'Y:R1a',until:1750,ids:new Set([1])}));
 for(const opts of [{country:'Elsewhere'},{group:'MT:R1a'},{until:1749},{ids:new Set([2])}])assert.equal(matchesMap(p,loc,opts),false);
 assert.equal(matchesMap(p,null),false);assert.match(groupColor('Y:R1a'),/^#[0-9a-f]{6}$/i);
});
test('clustering preserves every record including coinciding coordinates and separates distant points',()=>{
 const rows=[{p:{id:1},loc:{lat:1,lon:1}},{p:{id:2},loc:{lat:1,lon:1}},{p:{id:3},loc:{lat:1,lon:100}}];
 const clusters=clusterPoints(rows,p=>({x:p.lon,y:p.lat}),20);
 assert.equal(clusters.length,2);assert.deepEqual(clusters.map(c=>c.items.map(x=>x.p.id)),[[1,2],[3]]);assert.equal(clusters[0].lat,1);
});
test('withheld IDs never appear on the geographical map',()=>{for(const id of [24,120,125,126,239,240,241])assert.ok(!places.some(p=>p.id===id));assert.ok(places.length>=100)});


import {mapDnaMode,clusterGroups,mapGroupName} from '../map-core.js';
test('combined DNA map respects explicit modes and single-lineage selections',()=>{
 const rows=[{id:1,type:'Y'},{id:2,type:'MT'}];
 assert.equal(mapDnaMode(null,rows),'ALL');
 assert.equal(mapDnaMode(null,rows,new Set([2])),'MT');
 assert.equal(mapDnaMode(null,rows,new Set([1,2])),'ALL');
 assert.equal(mapDnaMode('MT',rows),'MT');
 assert.equal(mapDnaMode('Y',rows,new Set([2])),'Y');
});
test('every group in each DNA type has its own fixed color and mixed clusters retain group counts',()=>{
 const c={window:{}};for(const p of ['data.js','display-records.js'])vm.runInNewContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),c);
 for(const type of ['Y','MT']){
  const keys=[...new Set(c.window.HAPLO_DISPLAY_RECORDS.filter(p=>p.type===type).map(groupKey))];
  const colors=keys.map(groupColor);
  assert.equal(new Set(colors).size,keys.length);
  assert.ok(colors.every(col=>col!=='#475569'));
 }
 const items=[{p:{type:'Y',group:'R1a'}},{p:{type:'Y',group:'R1b'}},{p:{type:'Y',group:'R1a'}}];
 assert.deepEqual(clusterGroups(items),[['Y:R1a',2],['Y:R1b',1]]);
});

test('map filters combine all parent and descendant Y groups without mutating detailed records',()=>{
 const y=group=>({type:'Y',group,branch:'original'});
 const loc={en:'Town, Country',ru:'Город, Страна',lat:10,lon:20};
 for(const [root,groups] of Object.entries({E:['E','E1b','E1b1a','E1b1b'],G:['G','G2','G2a','G2a2b'],I:['I','I1','I2','I2a','I2a1','I2a1a'],J:['J','J1','J2'],Q:['Q','Q1b']})){
  for(const group of groups){const p=y(group);assert.equal(groupKey(p),'Y:'+root);assert.ok(matchesMap(p,loc,{group:'Y:'+root}));assert.equal(p.group,group);assert.equal(p.branch,'original')}
  assert.deepEqual(clusterGroups(groups.map(group=>({p:y(group)}))),[['Y:'+root,groups.length]]);
 }
 assert.equal(groupKey(y('R1a')),'Y:R1a');assert.equal(groupKey(y('R1b')),'Y:R1b');
 assert.equal(mapGroupName({type:'MT',group:'G2'}),'G2');
});
test('expanded map includes people without portraits and distinguishes placeholders',()=>{
 assert.ok(places.length>=243);
 for(const id of [212,280])assert.ok(places.some(p=>p.id===id),String(id));
 assert.ok(!places.some(p=>p.id===236));
 const byId=new Map(places.map(p=>[p.id,p]));
 for(const id of [11,59,253,263,267,298])assert.equal(byId.get(id).kind,'capital');
 for(const p of places.filter(p=>p.kind==='capital')){assert.equal(p.precision,'placeholder');assert.ok(p.basis&&p.geoSource)}
 assert.equal(byId.get(123).ru,'Прага, Чехия');
 assert.equal(byId.get(297).precision,'uncertain');
 for(const id of [480,541,522])assert.equal(byId.get(id).kind,'find');
 const code=fs.readFileSync(new URL('../catalog.js',import.meta.url),'utf8');
 assert.ok(code.includes('mapPersonCard(p,null)'));
});

import {mapYears,formatMapYear} from '../map-core.js';
test('map chronology includes unmapped prehistoric catalog entries and full BCE years',()=>{
 assert.equal(birthYear('c. 35000 BCE'),-35000);
 assert.equal(birthYear('† 1146'),null);
 assert.equal(birthYear('168?–1751'),null);
 assert.deepEqual(mapYears([{years:'c. 35000 BCE'},{years:'941 CE – 1014'},{years:'b. 1948'}],2026),[-35000,941,1948,2026]);
 assert.match(formatMapYear(-35000,'ru'),/до н. э./);
 assert.ok(matchesMap({years:'c. 3300–3250 BCE'},{en:'Place'},{until:-3000}));
 assert.equal(matchesMap({years:'c. 3300–3250 BCE'},{en:'Place'},{until:-3400}),false);
});

test('compact map cards omit unknown birthplace badges and portrait annotations',()=>{
 const code=fs.readFileSync(new URL('../catalog.js',import.meta.url),'utf8').split('function mapPersonCard')[1].split('function personPopup')[0];
 assert.ok(code.includes('if(loc)card.append(place)'));
 assert.ok(code.includes('if(sources.childElementCount)'));
 assert.doesNotMatch(code,/photoNote|photoCredit|Место рождения уточняется/);
});

test('combined view preserves findspots and both DNA records for the same person',()=>{
 assert.equal(mapDnaMode('ALL',[{id:1,type:'Y'}],new Set([1])),'ALL');
 const byId=new Map(places.map(p=>[p.id,p]));
 for(const [a,b] of [[314,207],[638,130],[2,164]]){
  assert.equal(byId.get(a).lat,byId.get(b).lat);
  assert.equal(byId.get(a).lon,byId.get(b).lon);
 }
 assert.equal(byId.get(2).kind,'find');
 assert.equal(byId.get(661).kind,'birth');
 assert.equal(byId.get(661).precision,'region');
 assert.match(byId.get(661).ru,/Нива-3/);
});
