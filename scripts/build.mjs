import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const people=JSON.parse(fs.readFileSync(path.join(root,'data/people.json'),'utf8'));
const translations=JSON.parse(fs.readFileSync(path.join(root,'data/translations.json'),'utf8'));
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
fs.writeFileSync(path.join(root,'data.js'),'window.HAPLO_RECORDS='+JSON.stringify(people)+';\n');
fs.writeFileSync(path.join(root,'translations.js'),'window.HAPLO_TRANSLATIONS='+JSON.stringify(translations)+';\n');
fs.writeFileSync(path.join(root,'photos.js'),'const PHOTOS='+JSON.stringify(photos)+';\nfor(const r of window.HAPLO_RECORDS||[]){if(PHOTOS.commons[r.id]){r.photo=PHOTOS.commons[r.id].local||PHOTOS.commons[r.id].url;r.photoCredit=PHOTOS.commons[r.id].credit;r.photoLicense=PHOTOS.commons[r.id].license;r.photoSource="Wikimedia Commons"}if(PHOTOS.local[r.id]){r.photo=PHOTOS.local[r.id];r.photoCredit=null;r.photoLicense=null;r.photoSource="Project archive"}if(PHOTOS.manual?.[r.id]){r.photoAttribution=PHOTOS.manual[r.id].attribution;r.photoAttributionEn=PHOTOS.manual[r.id].attributionEn}}\n');
console.log(`Built ${people.length} records`);
