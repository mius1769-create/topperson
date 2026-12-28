import {createRequire} from 'node:module';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH||'playwright');
const url=process.env.PILOT_URL||'http://127.0.0.1:8765/';
const regions=process.argv.includes('--regions');
const all=regions||process.argv.includes('--all');
const out=resolve(all?'../map-all-qa':'../map-pilot-qa');mkdirSync(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
const report=[];
try{
 for(const [path,width,lang] of [['#person/292',390,'ru'],['person/292/',390,'ru'],['#person/292',1440,'en'],['person/292/',1440,'ru'],['#person/12',390,'ru'],['#person/640',390,'ru']]){
  const page=await browser.newPage({viewport:{width,height:930}});
  await page.addInitScript(lang=>{localStorage.linesLang=lang;localStorage.setItem('history-analytics-consent','no')},lang);
  const requests=[],errors=[];
  page.on('pageerror',err=>errors.push(err.message));
  page.on('request',req=>requests.push(req.url()));
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,route=>route.abort());
  await page.goto(url+path,{waitUntil:'domcontentloaded'});
  const panel=page.locator('.lm-panel');
  await panel.waitFor({timeout:6000});
  await panel.scrollIntoViewIfNeeded();
  await page.locator('.lm-view img').evaluate(el=>el.decode());
  await page.evaluate(()=>document.fonts.ready);
  const image=await page.locator('.lm-view img').evaluate(el=>{
   const entry=performance.getEntriesByName(el.src).at(-1);
   return {src:el.src,width:el.naturalWidth,renderedWidth:el.clientWidth,bytes:entry?.encodedBodySize,ms:entry?.duration,scrollWidth:document.documentElement.scrollWidth};
  });
  assert.equal(image.scrollWidth,width);
  assert.match(image.src,new RegExp(path.endsWith('/12')?'g-m201':path.endsWith('/640')?'r-l1029':'r-m269'));
  assert.ok(image.width>0&&image.bytes>0);
  assert.equal(await page.locator('.lm-caution').count(),/\/(12|640)$/.test(path)?1:0);
  if(lang==='en')assert.equal(await panel.locator('h2').textContent(),'Geography of the genetic lineage');
  const key=(path.includes('#')?'spa':'direct')+'-'+path.split('/')[1]+'-'+width;
  await panel.screenshot({path:join(out,key+'.png')});
  const maps=requests.filter(r=>r.includes('/assets/maps/'));
  assert.equal(maps.length,1);
  assert.equal(requests.filter(r=>r.includes('ftdnastat.github.io')).length<=1,true);
  const prior=requests.length;
  await panel.locator('.lm-links .lm-open').click();
  const dialog=panel.locator('dialog');
  await dialog.locator('img').evaluate(el=>el.decode());
  await dialog.locator('img').click();await page.keyboard.press('Escape');
  await dialog.waitFor({state:'detached'});
  const [download]=await Promise.all([page.waitForEvent('download'),panel.locator('[download]').click()]);
  assert.ok(download.suggestedFilename().endsWith('.png'));
  assert.equal(await download.failure(),null);
  assert.equal(requests.slice(prior).some(s=>!s.startsWith(url)),false);
  assert.deepEqual(errors,[]);
  report.push({path,width,lang,image,external:requests.filter(r=>!r.startsWith(url))});
  console.log(key,image.bytes,image.renderedWidth);
  await page.close();
 }
 const local=await browser.newPage({viewport:{width:390,height:840}});
 if(all){
  await local.route(/^https?:\/\/(?!127\.0\.0\.1)/,route=>route.abort());
  for(const path of ['#person/40','person/148/']){
   await local.goto(url+path);
   const buttons=local.locator('.lm-switch button');
   await buttons.nth(1).click({timeout:5000});
   const active=local.locator('.lm-view:visible img');
   await active.evaluate(el=>el.decode());
   assert.match(await active.getAttribute('src'),path.startsWith('#')?/h4a/:/i-m253/);
   await buttons.first().click();
   await active.evaluate(el=>el.decode());
   assert.match(await active.getAttribute('src'),path.startsWith('#')?/i-m253/:/h4a/);
   assert.equal(await local.evaluate(()=>document.documentElement.scrollWidth),390);
  }
  if(regions){
   await local.goto(url+'#person/292');
   for(const mode of ['world','regional','main']){
    await local.locator('[data-view="'+mode+'"]').click({timeout:5000});
    await local.locator('.lm-view:visible img').evaluate(el=>el.decode());
    const link=await local.locator('.lm-view:visible [download]').getAttribute('href');
    assert.ok(link.includes('/'+({world:'world',regional:'regions',main:'y-dna'}[mode])+'/'));
    assert.equal(await local.locator('.lm-border').isVisible(),mode==='regional');
    assert.equal(await local.evaluate(()=>document.documentElement.scrollWidth),390);
    if(mode==='regional'){
     await local.locator('.lm-links .lm-open').click();
     await local.locator('dialog img').evaluate(el=>el.decode());
     await local.locator('dialog img').click();
     await local.keyboard.press('Escape');
    }
   }
  }
  await local.goto(pathToFileURL(resolve(regions?'../Genopoisk-Maps-Regions/index.html':'../Genopoisk-Maps-All/index.html')).href);
  await local.locator('input').fill('Дарвин');
  assert.equal(await local.locator('.listing:visible').count(),1);
  await local.locator('.listing:visible').click();
  await local.locator('img').evaluate(el=>el.decode());
  if(regions){
   await local.locator('[data-view="regional"]').click();
   await local.locator('img').evaluate(el=>el.decode());
   assert.equal(await local.locator('.lm-border').isVisible(),true);
  }
  await local.locator('summary').click();
  assert.equal(await local.evaluate(()=>document.documentElement.scrollWidth),390);
  console.log('Both paired cards and full gallery passed');
 }else{
 await local.goto(pathToFileURL(resolve('../Genopoisk-Maps-Pilot/index.html')).href);
 assert.equal(await local.locator('article').count(),8);
 const galleryCount=await local.locator('article img').count();
 assert.equal(await local.locator('details').count(),galleryCount);
 await local.locator('summary').first().click();
 assert.equal(await local.evaluate(()=>document.documentElement.scrollWidth),390);
 await local.locator('summary').first().click();
 for(const img of await local.locator('article img').all()){
  await img.scrollIntoViewIfNeeded();await img.evaluate(el=>el.decode());
 }
 assert.equal(await local.evaluate(()=>document.documentElement.scrollWidth),390);
 console.log('Standalone gallery images',galleryCount);
 }
 writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
}finally{await browser.close()}
