import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const input=process.argv[2],dryRun=process.argv.includes('--dry-run');if(!input)throw Error('Usage: node scripts/add-approved.mjs path/to/approved-person.json [--dry-run]');
const candidate=JSON.parse(fs.readFileSync(input,'utf8'));
const peoplePath=path.join(root,'data/people.json'),translationsPath=path.join(root,'data/translations.json');
const people=JSON.parse(fs.readFileSync(peoplePath,'utf8')),translations=JSON.parse(fs.readFileSync(translationsPath,'utf8'));
for(const key of ['name','years','knownFor','type','group','branch','method','status','source','urls','ru','en'])if(!candidate[key])throw Error('Missing '+key);
if(!['Y','MT'].includes(candidate.type))throw Error('type must be Y or MT');
if(!Array.isArray(candidate.urls)||!candidate.urls.length)throw Error('At least one evidence URL required');
for(const u of candidate.urls)if(new URL(u).protocol!=='https:')throw Error('Evidence URL must use HTTPS');
if(candidate.treeUrl){const u=new URL(candidate.treeUrl);if(u.protocol!=='https:'||!['www.yfull.com','yfull.com','discover.familytreedna.com'].includes(u.hostname))throw Error('Tree link must point to YFull or FTDNA Discover over HTTPS');}
if(candidate.photo&&!candidate.photo.startsWith('assets/'))throw Error('Approved photo must be a local assets/ path');
if(candidate.photo&&(!candidate.photoCredit||!candidate.photoLicense))throw Error('Photo credit and license are required');
for(const language of ['ru','en'])for(const key of ['name','knownFor','method','status'])if(!candidate[language]?.[key])throw Error(`Missing ${language}.${key}`);
if(people.some(p=>p.name.toLowerCase()===candidate.name.toLowerCase()&&p.type===candidate.type&&p.branch===candidate.branch))throw Error('Potential duplicate record');
const id=Math.max(...people.map(p=>p.id))+1;
const {ru,en,...record}=candidate;record.id=id;record.sample=record.sample||'';record.photo=record.photo||'';
people.push(record);translations.ru[id]=ru;translations.en[id]=en;
if(!dryRun){fs.writeFileSync(peoplePath,JSON.stringify(people,null,2)+'\n');fs.writeFileSync(translationsPath,JSON.stringify(translations,null,2)+'\n');}
console.log(`${dryRun?'Validated':'Added'} approved person ${id}${dryRun?' (dry run)':'—run node scripts/build.mjs'}`);
