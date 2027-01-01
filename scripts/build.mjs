import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {applyReview} from '../review-policy.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const originalPeople=JSON.parse(fs.readFileSync(path.join(root,'data/people.json'),'utf8'));
const notable=[...JSON.parse(fs.readFileSync(path.join(root,'data/ftdnastat-notables.json'),'utf8')).records,...JSON.parse(fs.readFileSync(path.join(root,'data/editorial-additions.json'),'utf8'))];
const genopoisk=JSON.parse(fs.readFileSync(path.join(root,'data/genopoisk-public.json'),'utf8'));
const sourcePeople=[...originalPeople,...notable.map(entry=>entry.person),...genopoisk.records.map(entry=>entry.person)];
const review=JSON.parse(fs.readFileSync(path.join(root,'data/subclade-review.json'),'utf8'));
const biographies={...JSON.parse(fs.readFileSync(path.join(root,'data/biographies.json'),'utf8')),...Object.fromEntries(notable.map(entry=>[entry.person.id,entry.biography])),...Object.fromEntries(genopoisk.records.map(entry=>[entry.person.id,entry.biography])),...Object.fromEntries(Object.entries(genopoisk.updates).map(([id,entry])=>[id,entry.biography]))};
const stories=JSON.parse(fs.readFileSync(path.join(root,'data/stories-ru.json'),'utf8'));
for(const [id,ru] of Object.entries(stories)){
 if(!biographies[id]||!Array.isArray(ru)||!(ru.length===2||(ru.length>=5&&ru.length<=7))||ru.some(s=>typeof s!=='string'||s.trim().length<=5))throw Error('Biography '+id);
 biographies[id].ru=ru;
}
const byId=new Map(review.records.map(r=>[r.id,r]));
const rootAudit=JSON.parse(fs.readFileSync(path.join(root,'data/root-audit.json'),'utf8'));
const discoverReview=JSON.parse(fs.readFileSync(path.join(root,'data/discover-review.json'),'utf8')).records;
const catalogAudit=JSON.parse(fs.readFileSync(path.join(root,"data/catalog-audit.json"),"utf8"));
const people=sourcePeople.map(p=>{
 const reviewed={...applyReview(p,byId.get(p.id)),...(genopoisk.updates[p.id]?.person||{})};
 const audit=rootAudit[String(p.id)];
 if(audit){const {urls=[],methodEn,...fields}=audit;Object.assign(reviewed,fields);if(methodEn)reviewed.method=methodEn;reviewed.urls=[...new Set(methodEn?[...urls,...reviewed.urls]:[...reviewed.urls,...urls])];}
 const discover=discoverReview[p.id];
 if(discover){
  const predicted=discover.grade==='P';
  Object.assign(reviewed,{previousSource:reviewed.source,source:'FTDNA Discover',reviewGrade:discover.grade,reviewSuggested:discover.reportedBranch,reviewVerdict:discover.methodRu,method:discover.methodEn,status:predicted?'Discover prediction':'Published by FTDNA Discover',discoverAttribution:true,discoverPredicted:predicted,group:discover.group,branch:predicted?reviewed.branch:discover.reportedBranch,candidateBranch:predicted?discover.reportedBranch:null,urls:[...new Set([discover.url,...reviewed.urls])],reviewUrls:[discover.url]});
  if(predicted)delete reviewed.treeUrl;else reviewed.treeUrl=discover.url.replace('/notable','/tree');
 }
 const fix=catalogAudit[p.id];
 if(fix){Object.assign(reviewed,fix.fields);if(fix.noteRu){reviewed.contextRu=fix.noteRu;reviewed.contextEn=fix.noteEn;if(fix.fields.reviewGrade)reviewed.reviewVerdict=fix.noteRu;}if(fix.urls)reviewed.urls=[...new Set([...reviewed.urls,...fix.urls])];}
 return biographies[p.id]?{...reviewed,biography:biographies[p.id]}:reviewed;
});
const translations=JSON.parse(fs.readFileSync(path.join(root,'data/translations.json'),'utf8'));
for(const entry of notable){translations.ru[entry.person.id]=entry.translation;translations.en[entry.person.id]={name:entry.person.name,knownFor:entry.person.knownFor,method:entry.person.method,sample:'',status:entry.person.status}}
for(const entry of genopoisk.records){translations.ru[entry.person.id]=entry.translation;translations.en[entry.person.id]={name:entry.person.name,knownFor:entry.person.knownFor,method:entry.person.method,sample:'',status:entry.person.status}}
for(const [id,entry] of Object.entries(genopoisk.updates)){translations.ru[id]={...translations.ru[id],...entry.translation};translations.en[id]={...translations.en[id],method:entry.person.method,sample:entry.person.sample,status:entry.person.status}}
for(const [id,audit] of Object.entries(rootAudit)){if(audit.methodEn)translations.en[id]={...translations.en[id],method:audit.methodEn};if(audit.method||audit.sample){const previous=translations.ru[id]||{};translations.ru[id]={...previous,...(audit.method?{method:audit.method}:{}),...(audit.sample?{sample:audit.sample}:{})};}}
for(const [id,d] of Object.entries(discoverReview)){
 const predicted=d.grade==='P';
 translations.ru[id]={...translations.ru[id],method:d.methodRu,status:predicted?'предикция по данным FTDNA Discover':'по данным FTDNA Discover'};
 translations.en[id]={...translations.en[id],method:d.methodEn,status:predicted?'Discover prediction':'Published by FTDNA Discover'};
}
for(const [id,a] of Object.entries(catalogAudit)){if(a.nameRu){translations.ru[id]={...translations.ru[id],name:a.nameRu};translations.en[id]={...translations.en[id],name:a.nameEn};}}
const photos=JSON.parse(fs.readFileSync(path.join(root,'data/photos.json'),'utf8'));
const ids=new Set();
for(const p of people){
 if(!Number.isInteger(p.id)||ids.has(p.id))throw Error('Duplicate or invalid ID: '+p.id);
 ids.add(p.id);
 for(const key of ['name','type','group','branch','source'])if(!p[key])throw Error(`Record ${p.id} missing ${key}`);
 if(!['Y','MT'].includes(p.type))throw Error(`Record ${p.id} invalid type`);
 for(const u of p.urls||[])if(new URL(u).protocol!=='https:')throw Error(`Record ${p.id} invalid source URL`);
 if(p.treeUrl){const u=new URL(p.treeUrl);if(u.protocol!=='https:'||!['www.yfull.com','yfull.com','discover.familytreedna.com'].includes(u.hostname))throw Error(`Record ${p.id} invalid tree URL`)}
}
const publicPeople=people.filter(p=>!p.unpublished);
fs.writeFileSync(path.join(root,'data.js'),'window.HAPLO_SOURCE_COUNT='+sourcePeople.length+';\nwindow.HAPLO_RECORDS='+JSON.stringify(publicPeople)+';\n');
fs.writeFileSync(path.join(root,'translations.js'),'window.HAPLO_TRANSLATIONS='+JSON.stringify(translations)+';\n');
fs.writeFileSync(path.join(root,'photos.js'),'const PHOTOS='+JSON.stringify(photos)+';\nfor(const r of window.HAPLO_RECORDS||[]){if(PHOTOS.commons[r.id]){r.photo=PHOTOS.commons[r.id].local||PHOTOS.commons[r.id].url;r.photoCredit=PHOTOS.commons[r.id].credit;r.photoLicense=PHOTOS.commons[r.id].license;r.photoSource="Wikimedia Commons";r.photoAttribution=PHOTOS.commons[r.id].attribution;r.photoAttributionEn=PHOTOS.commons[r.id].attributionEn;r.photoLicenseUrl=PHOTOS.commons[r.id].licenseUrl;r.photoNote=PHOTOS.commons[r.id].note;r.photoNoteRu=PHOTOS.commons[r.id].noteRu}if(PHOTOS.local[r.id]){r.photo=PHOTOS.local[r.id];r.photoCredit=null;r.photoLicense=null;r.photoSource="Project archive"}if(PHOTOS.manual?.[r.id]){r.photoAttribution=PHOTOS.manual[r.id].attribution;r.photoAttributionEn=PHOTOS.manual[r.id].attributionEn;r.photoNote=PHOTOS.manual[r.id].note||r.photoNote;r.photoNoteRu=PHOTOS.manual[r.id].noteRu||r.photoNoteRu}}\n');
// Static homepage alternatives always use the same portrait registry as the catalog.
const homeFile=path.join(root,'classic.html');
const home=fs.readFileSync(homeFile,'utf8').replace(/(data-person-id="(\d+)"[^>]*><img src=")[^"]+(")/g,(match,lead,id,tail)=>{const src=photos.local[id]||photos.commons[id]?.local||photos.commons[id]?.url;return src?lead+src+tail:match;});
fs.writeFileSync(homeFile,home);
console.log(`Built ${publicPeople.length} public records; ${people.length-publicPeople.length} withheld`);

if(process.env.GITHUB_ACTIONS==='true'||process.env.TREE_DIR){
 const {refresh}=await import('./distributions.mjs');
 try{await refresh(publicPeople)}catch(error){
  if(process.env.TREE_DIR)throw error;
  console.warn('Using bundled branch geography:',error.message);
 }
}
await import('./build-person-pages.mjs');
