import test from 'node:test';
import assert from 'node:assert/strict';
import {normalize,suggestions} from '../lookup.js';
test('Variants of the same marker',()=>{
 for(const a of ['R M417','R‑M417','r-m417','R–M417'])assert.equal(normalize(a),'rm417');
 assert.equal(normalize('Р1а'),'r1a');
 assert.notEqual(normalize('R-M417'),normalize('R-M418'));
});
test('Suggest names but never silently guess a marker',()=>{
 assert.deepEqual(suggestions('Пушкен',['Александр Пушкин']),['Александр Пушкин']);
 assert.deepEqual(suggestions('R-M418',['R-M417']),[]);
 assert.deepEqual(suggestions('Пушикн',['Пушкин']),['Пушкин']);
});
test('a shared surname retains all matching people',()=>{
 const names=['Иван Пушкин','Пётр Пушкин','Анна Пушкина','Лев Пушкин','Олег Пушкин'];
 assert.deepEqual(suggestions('Пушкен',names),names.filter(n=>!n.endsWith('а')));
});
