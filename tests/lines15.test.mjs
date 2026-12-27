import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
test('New homepage retains navigation, public records and local images',()=>{
 const html=read('index.html');
 for(const url of ['#mine','#people','#map','#tree','#about','classic.html#add','guide.html','weekly/'])assert.ok(html.includes('href="'+url+'"'),url);
 assert.ok(html.includes('analytics.js'));
 const data=JSON.parse(read('lines15/records.js').slice(8,-1));
 const ids=read('records.csv').trim().split(/\r?\n/).slice(1).map(line=>line.split('"')[1]);
 assert.deepEqual(data.map(p=>p.i).sort(),ids.sort());
 for(const p of data)if(p.img)assert.ok(fs.existsSync(new URL('../'+p.img,import.meta.url)),p.i);
});
