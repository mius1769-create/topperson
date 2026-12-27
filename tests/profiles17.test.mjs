import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const page=id=>readFileSync('person/'+id+'/index.html','utf8');
test('Profile actions and lineage metadata survive generation',()=>{
 const ids=readdirSync('person').filter(id=>/^\d+$/.test(id));
 assert.ok(ids.length>600);
 for(const id of ids){
  const html=page(id);
  for(const token of ['class="profile17" data-id="'+id+'"','id="save-png"','id="share"','id="person-feedback"','class="choose"','data-cached='])
   assert.ok(html.includes(token),id+' missing '+token);
 }
 const darwin=page(292);
 for(const token of ['R-M269','spread-ring','Генетическая родословная','То же обозначение ветви','Нижележащие ветви','&quot;mean&quot;'])
  assert.ok(darwin.includes(token),token);
 for(const id of [2,164])assert.ok(page(id).includes('pair-lines'));
});
