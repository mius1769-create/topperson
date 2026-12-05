import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const archive = 'D:/Денис/Генопоиск/Знаменитые личности/TopPerson_портреты';
const people = JSON.parse(fs.readFileSync(path.join(root, 'data/people.json'), 'utf8'));
const photoFile = path.join(root, 'data/photos.json');
const photos = JSON.parse(fs.readFileSync(photoFile, 'utf8'));
const ids = new Set(people.map(person => String(person.id)));
photos.local ??= {};
photos.manual ??= {};
let added = 0;
let skipped = 0;

for (const name of fs.readdirSync(archive)) {
  const match = /^manual-(\d+)\.(jpg|png|webp)$/i.exec(name);
  if (!match) continue;
  const [, id, ext] = match;
  const notes = path.join(archive, `manual-${id}.txt`);
  if (!ids.has(id) || !fs.existsSync(notes)) {
    console.warn(`SKIP ${name}: unknown ID or missing source note`);
    skipped++;
    continue;
  }
  const attribution = fs.readFileSync(notes, 'utf8').trim();
  if (!/источник\s*:|source\s*:/i.test(attribution) || !/прав[ао]\s+публикации\s*:|publication rights\s*:/i.test(attribution)) {
    console.warn(`SKIP ${name}: specify Источник: and Право публикации: in ${path.basename(notes)}`);
    skipped++;
    continue;
  }
  const bytes = fs.readFileSync(path.join(archive, name));
  const valid = ext.toLowerCase() === 'png' ? bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))
    : ext.toLowerCase() === 'webp' ? bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP'
    : bytes[0] === 0xff && bytes[1] === 0xd8;
  if (!valid || bytes.length > 8_000_000) {
    console.warn(`SKIP ${name}: invalid or oversized image`);
    skipped++;
    continue;
  }
  const asset = `assets/manual-${id}.${ext.toLowerCase()}`;
  fs.writeFileSync(path.join(root, asset), bytes);
  photos.local[id] = asset;
  photos.manual[id] = { attribution };
  added++;
  console.log(`ADDED ${id} ${name}`);
}

fs.writeFileSync(photoFile, JSON.stringify(photos, null, 2) + '\n');
console.log(`Added ${added}; skipped ${skipped}; existing records preserved.`);
