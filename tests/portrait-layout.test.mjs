import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const photos=JSON.parse(fs.readFileSync(new URL('../data/photos.json',import.meta.url),'utf8'));
test('legacy green-ring portraits use attributed ordinary images',()=>{for(const id of ["2","3","4","5","14","15","27","40","42","43","46","50","63","64","73","74","81","84","87","88","91","93","97","98","102","105","106","107","113","114","115","117","119","120","121","123","124","130","137","138","142","143","146","147","148","155","156","157","158","163","164","167","174","175","180","184","205","206","207","209","210","215","216","218","224","228","231","238","242","246","247","248","249","252","254","255","257","258","259","260"]){assert.ok(!photos.local[id], 'legacy local override '+id);assert.ok(photos.commons[id]?.credit&&photos.commons[id]?.license, 'portrait source '+id);}});
test('portrait styles never crop source images',()=>{for(const f of ['style.css','person.css','tree.css','cousins.css','catalog.html'])assert.ok(!fs.readFileSync(new URL('../'+f,import.meta.url),'utf8').includes('object-fit:cover'),f);});
