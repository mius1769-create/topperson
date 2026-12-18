import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {paths,tentativePaths,labels} from '../tree-paths.js';
const c=vm.createContext({window:{}});
for(const f of ['data.js','display-records.js','translations.js','photos.js'])vm.runInContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),c);
test('all six curator decisions are visible, localized, provisional and do not link YFull',()=>{
 const expected={464:['Род Чачба (Шервашидзе)','R-FTB9922'],465:['Род Дадиани','G-Y69247'],466:['Микадзе','G-Z31460'],467:['Геловани','G-Z6692'],468:['Род Ачба','G-FTA56892'],669:['Нестор Аполлонович Лакоба','G-Y93425']};
 for(const [id,[name,branch]] of Object.entries(expected)){
  const p=c.window.HAPLO_DISPLAY_RECORDS.find(x=>x.id===Number(id));
  assert.equal(c.window.HAPLO_TRANSLATIONS.ru[id].name,name);
  assert.equal(c.window.HAPLO_SUBCLADE_LABEL(p),branch);
  assert.equal(p.candidateBranch,branch);
  assert.ok(p.excludeFromKin);
  assert.ok((labels[tentativePaths[id].at(-1)]||tentativePaths[id].at(-1)).includes(branch));
  assert.ok(!paths[id].includes(branch));
  if(id!=='669'){assert.equal(p.years,'');assert.equal(p.knownFor,'');assert.equal(p.recordKind,'family');}
  const html=fs.readFileSync(new URL('../person/'+id+'/index.html',import.meta.url),'utf8');
  assert.ok(html.includes(name)&&html.includes(branch));
  assert.ok(!/href="https?:\/\/(?:www\.)?yfull\.com/i.test(html));
 }
 assert.match(c.window.HAPLO_DISPLAY_RECORDS.find(x=>x.id===468).photo,/Gerb_Anchabadze\.svg/);
});
