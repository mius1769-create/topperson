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

test('Genopoisk profiles terminate at supplied clades',()=>{for(const [id,branch] of Object.entries({651:'R-M417',652:'J-PF1292',224:'G-S19451',654:'R0',655:'N-L1026',656:'R-M420',657:'R-YP728',658:'N-Y10932',659:'N-CTS8173'}))assert.equal(paths[id].at(-1),branch);});

test('broad mtDNA assignments are attached at conservative ancestral nodes',()=>{assert.equal(paths[130].at(-1),'R');assert.deepEqual(paths[176],['RSRS']);});

test('Tolkien is placed on the documented R-Y42738 branch',()=>{
 assert.equal(paths[660].at(-1),'R-Y42738');
 assert.ok(paths[660].includes('R-Z92'));
 assert.ok(paths[660].includes('R-YP350'));
});
test('Discover placements and provisional R1a branches remain distinct',async()=>{
 const {tentativePaths}=await import('../tree-paths.js');
 for(const [id,leaf] of [[91,'R-BY172059'],[95,'R-FT148920'],[82,'R-FTB35148']]){
  assert.equal(paths[id].at(-1),leaf);
  assert.ok(paths[id].includes(id===82?'R-M343':'R-M420'));
 }
 for(const [id,leaf] of [[93,'R-YP417'],[94,'R-M458'],[96,'R-S18681']]){
  assert.equal(tentativePaths[id].at(-1),leaf);
  assert.equal(paths[id].at(-1),'R-M420');
 }
 assert.equal(paths[88].at(-1),'R-M420');
 assert.equal(tentativePaths[88],undefined);
});
