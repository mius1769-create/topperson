import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {places} from '../map-places.js';
test('map locations refer to public records and include source, coordinates and place type',()=>{const c={window:{}};for(const p of ['data.js','display-records.js'])vm.runInNewContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),c);const ids=new Set(c.window.HAPLO_DISPLAY_RECORDS.map(p=>p.id));assert.equal(new Set(places.map(p=>p.id)).size,places.length);for(const p of places){assert.ok(ids.has(p.id),String(p.id));assert.ok(Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180);assert.equal(new URL(p.source).protocol,'https:');assert.ok(p.ru&&p.en&&p.precision);assert.equal(p.kind,'birth');if(p.geoSource)assert.equal(new URL(p.geoSource).protocol,'https:')}});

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
test('disputed and withheld IDs never appear on the geographical map',()=>{for(const id of [24,120,123,125,126,239,240,241])assert.ok(!places.some(p=>p.id===id));assert.ok(places.length>=100)});
