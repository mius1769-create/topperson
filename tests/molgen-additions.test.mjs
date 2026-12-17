import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {paths} from '../tree-paths.js';
import {evidence} from '../evidence.js';
const c={window:{}}; for(const f of ['data.js','translations.js','display-records.js'])vm.runInNewContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),c);
const rows=c.window.HAPLO_DISPLAY_RECORDS;
test('Molgen additions and corrections have one catalog record per DNA type and expected terminal nodes',()=>{
 const expected={666:'N1b1',158:'J1c2c3',252:'J1c2c3',686:'F1d',687:'H1u2',688:'R-ARP11',689:'R-ARP11',690:'K2a2a',691:'F1b1-a3a2a',692:'F1b1-a3a2a',693:'K1a9',694:'K2a2a',695:'X2b11',696:'J',697:'J1c2c3',698:'J1c2c3',699:'J1c2c3',700:'H1u2',701:'H1u2',702:'U5',703:'U5'};
 for(const [id,branch] of Object.entries(expected)){
  const p=rows.find(p=>p.id===Number(id));assert.equal(p.branch,branch);assert.equal(paths[id].at(-1),branch);
  assert.ok(fs.existsSync(new URL('../person/'+id+'/index.html',import.meta.url)));
  assert.ok(p.urls.length>0);
 }
 assert.equal(rows.filter(p=>p.type==='MT'&&/Richard III|Ричард III/.test(p.name)).length,1);
 for(const id of [666,691,692,693,694,695,696,700,701,702,703]){
  const p=rows.find(p=>p.id===id);assert.equal(evidence(p,p).level,'uncertain');
 }
 assert.ok(paths[691].includes('F1b1'));assert.ok(paths[688].includes('R-ARP11'));assert.ok(!paths[688].includes('R-ARP10'));
});
import {mtClade,findMtKin} from '../cousins-core.js';
test('YFull hyphenated maternal notation is searchable',()=>{
 assert.equal(mtClade('F1b1-a3a2a'),'F1B1-A3A2A');
 assert.ok(findMtKin(rows,'F1b1-a3a2a').matches.some(x=>x.person.id===691));
});
