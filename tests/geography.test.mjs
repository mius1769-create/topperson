import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {places} from '../map-places.js';
test('map locations refer to public records and include source, coordinates and place type',()=>{const c={window:{}};for(const p of ['data.js','display-records.js'])vm.runInNewContext(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),c);const ids=new Set(c.window.HAPLO_DISPLAY_RECORDS.map(p=>p.id));assert.equal(new Set(places.map(p=>p.id)).size,places.length);for(const p of places){assert.ok(ids.has(p.id),String(p.id));assert.ok(Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180);assert.equal(new URL(p.source).protocol,'https:');assert.ok(p.ru&&p.en&&p.precision);assert.equal(p.kind,'birth');if(p.geoSource)assert.equal(new URL(p.geoSource).protocol,'https:')}});
