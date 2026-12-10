import fs from 'node:fs';
import vm from 'node:vm';
import {exactClade,parseCladePage,recordSnps,snpFromInput} from '../cousins-core.js';

const context={window:{}};
vm.runInNewContext(fs.readFileSync(new URL('../data.js',import.meta.url),'utf8'),context);
vm.runInNewContext(fs.readFileSync(new URL('../display-records.js',import.meta.url),'utf8'),context);
const people=context.window.HAPLO_DISPLAY_RECORDS.filter(p=>p.type==='Y'&&(['A','B','A/B'].includes(p.reviewGrade)||p.source==='FTDNAStat'));
const original=new Map([...JSON.parse(fs.readFileSync(new URL('../data/people.json',import.meta.url))),...JSON.parse(fs.readFileSync(new URL('../data/ftdnastat-notables.json',import.meta.url))).records.map(x=>x.person)].map(p=>[p.id,p]));
const indexCache=new Map(),pageCache=new Map();
async function index(letter){if(!indexCache.has(letter))indexCache.set(letter,fetch(`https://ftdnastat.github.io/search/clade-${letter.toLowerCase()}.json`,{signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw Error(`index HTTP ${r.status}`);return r.json()}));return indexCache.get(letter)}
async function page(slug){if(!pageCache.has(slug))pageCache.set(slug,fetch(`https://ftdnastat.github.io/en/clade/${slug}/`,{signal:AbortSignal.timeout(15000)}).then(r=>{if(!r.ok)throw Error(`page HTTP ${r.status}`);return r.text()}).then(parseCladePage));return pageCache.get(slug)}
const records={};let next=0;
async function worker(){while(next<people.length){const person=people[next++],prefix=person.branch.split('-')[0];const tokens=[...new Set([...recordSnps(original.get(person.id)?.branch),...recordSnps(person.branch)])].reverse();
  for(const snp of tokens){try{const hit=exactClade(await index(snp[0]),snpFromInput(`${prefix}-${snp}`));if(!hit)continue;const parsed=await page(hit[1]);if(!parsed.path.some(p=>p.snp===snp))continue;records[person.id]={reportedBranch:person.branch,matchedBranch:hit[0],path:parsed.path};break}catch(error){console.warn(person.id,snp,error.message)}}
  console.log(person.id,person.branch,'→',records[person.id]?.matchedBranch||'unresolved');
 }}
await Promise.all(Array.from({length:4},worker));
fs.writeFileSync(new URL('../data/kin-paths.json',import.meta.url),JSON.stringify({retrieved:new Date().toISOString().slice(0,10),records},null,2)+'\n');
console.log(`Saved ${Object.keys(records).length}/${people.length} catalog paths`);
