import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {groupSummary,branchSummary} from '../scripts/branch-summary.mjs';
test('Napoleon uses the current exact branch and group, not original E-M34',()=>{
 assert.match(groupSummary('Y','E1b1b'),/E-M215/);
 const html=branchSummary({type:'Y',group:'E1b1b',branch:'E-BY36878'});
 assert.match(html,/E-BY36878/);assert.match(html,/Италия<\/span><b>2<\/b>/);assert.doesNotMatch(html,/E-M34/);
 assert.match(html,/состав базы, а не частоты/);
});
test('unresolved branch never substitutes adjacent statistics',()=>{
 const html=branchSummary({type:'Y',group:'E',branch:'E-DOESNOTEXIST'});
 for(const panel of [html,groupSummary('Y','UNKNOWN'),branchSummary({type:'Y',group:'E1b1b',branch:'E-M215'})]){
  assert.match(panel,/Пока нет подробной информации/);
  assert.doesNotMatch(panel,/<meter|выгрузк|Источник статистики/);
 }
});
test('static person and haplogroup page contain readable summaries',()=>{
 const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');
 assert.match(read('person/119/index.html'),/О субкладе E-BY36878/);
 assert.match(read('haplogroup/y/e1b1b/index.html'),/О гаплогруппе E1b1b/);
});
