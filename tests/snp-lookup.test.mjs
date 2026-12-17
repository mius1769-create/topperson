import test from 'node:test';
import assert from 'node:assert/strict';
import {aliasRows,candidates,markerKey} from '../snp-lookup.js';
import {snpFromInput} from '../cousins-core.js';
test('TSV quoted and plain JSON aliases, repeated SNP, alternative branches',()=>{
 const rows=['y\t1\tR-S1388\tZ39163\t316129\t"[""Y17690""]"\t1645','y\t2\tR-Z39163\tZ39163\t316129\t["Y17690"]\t899'];
 const nodes=[];
 aliasRows(rows.join('\r\n'),(alias,id,name)=>{assert.equal(alias,'Y17690');nodes.push({id,name})});
 assert.equal(candidates([...nodes,...nodes],'Y17690').length,2);
 assert.equal(candidates(nodes,'R-Y17690').length,2);
 assert.equal(candidates(nodes,'Z39163').length,2);
 assert.deepEqual(candidates(nodes,'R-Z39163'),[nodes[1]]);
 assert.deepEqual(candidates(nodes,'I-Y17690'),[]);
});
test('hyphen variants, legacy names and long haplogroup prefixes',()=>{
 for(const [input,snp] of [['R‑A2072','A2072'],['GHIJK-F1329','F1329'],['IMS-JST002613-27','IMS-JST002613-27'],['DYS643-NULL','DYS643-NULL'],['N-Tat','TAT']]){
  assert.equal(markerKey(snpFromInput(input).input),snp);
 }
});
