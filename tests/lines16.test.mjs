import {test} from 'node:test';
import assert from 'node:assert/strict';
import {similar,code,dated} from '../lines15/lookup.js';
test('Names tolerate one typo, insertion, deletion or transposition',()=>{
 for(const input of ['пешкин','пушкн','пушкинн','пукшин'])assert.ok(similar(input,'пушкин'));
 assert.equal(similar('пешкон','пушкин'),false);
 assert.equal(code(' G–СTS342 '),'G-CTS342');
});
test('Lookup uses the selected node and refuses a date from another node',async t=>{
 t.mock.method(globalThis,'fetch',async url=>{
 assert.match(url,/\/clade\/g-cts342\//);
 return new Response('<nav class="path"><span><b>G-M201</b></span></nav><th class="discover">Discover</th><td>—</td><td>1000 900 1100</td>');
 });
 await assert.rejects(dated('G-CTS342','Y'),/Unverified/);
});
