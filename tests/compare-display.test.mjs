import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {paths} from '../tree-paths.js';
test('the recorded Nevsky paternal line descends from the Rurikid node',()=>{
 const ancestor=paths[429], child=paths[578];
 assert.deepEqual(child.slice(0,ancestor.length),ancestor);
 assert.deepEqual(child.slice(ancestor.length-1),['N-Y10931','N-Y618602','N-VL11']);
 assert.deepEqual(child,paths[343]);
});
test('catalog omits the resource strip',()=>{
 const html=fs.readFileSync(new URL('../catalog.html',import.meta.url),'utf8');
 assert.doesNotMatch(html,/resource-links|Скачать CSV|Мои заявки на GitHub|Персона недели · RSS|История изменений ↗/);
});
