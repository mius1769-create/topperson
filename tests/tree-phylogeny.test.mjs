import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paths,labels} from '../tree-paths.js';
import {buildCatalogTree} from '../tree-model.js';
test('Saudi branch nests beneath J1 and J1a, not alongside J1',()=>{
 const path=Object.values(paths).find(x=>x.at(-1)==='J-FTT109');
 assert.ok(path.indexOf('J-M267')<path.indexOf('J-CTS12238'));
 assert.ok(path.indexOf('J-CTS12238')<path.indexOf('J-P58'));
 assert.ok(path.indexOf('J-P58')<path.indexOf('J-FTT109'));
 assert.equal(labels['J-CTS12238'],'J1a (J-CTS12238)');
});
test('catalog retains all records and separates unresolved ones',()=>{
 const id=Object.keys(paths).find(k=>paths[k].at(-1)==='J-FTT109');
 const root=buildCatalogTree([{id,branch:'J-FTT109'},{id:-1,branch:'X-unknown'}],paths,labels,'Y-DNA');
 assert.equal(root.count,2);assert.equal(root.children.get('Не установлено на дереве').count,1);
 let n=root;while(n.children.size&& !n.people.length)n=[...n.children.values()][0];
 assert.equal(n.name,'J-FTT109');
});
