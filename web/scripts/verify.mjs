import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { browser, staticServer } from './browser-helpers.mjs';
const data=JSON.parse(await readFile(new URL('../src/data/catalog.json',import.meta.url),'utf8'));
const expected={mondstadt:[60000,420000,480000],liyue:[200000,620000,820000],inazuma:[100000,630000,730000],sumeru:[250000,1160000,1410000],fontaine:[200000,800000,1000000],natlan:[270000,800000,1070000],'nod-krai':[400000,570000,970000],snezhnaya:[180000,435000,615000]};
for(const r of data.regions) assert.deepEqual([r.mainMilli,r.mapMilli,r.totalMilli],expected[r.id],r.id);
assert.equal(data.regions.find(r=>r.id==='snezhnaya').discountMilli,553500);
assert.deepEqual([data.tasks.story.length,data.tasks.tribe.length,data.tasks.hangout.length],[58,6,19]);
assert.equal(data.services.length,6); assert.equal(data.regions.length,8);
assert.ok(!JSON.stringify(data).includes('圣牌'),'Cancelled service remains in catalog');
assert.ok(!JSON.stringify(data).includes('HTTP'),'Research diagnostic leaked into public catalog');
const paths=['/','/records/','/pricing/',...data.services.map(s=>`/pricing/${s.id}/`),...data.regions.flatMap(r=>[`/pricing/explore/${r.id}/`,...['story','map','other'].map(part=>`/pricing/explore/${r.id}/${part}/`)])];
assert.equal(new Set(paths).size,41);
const evidence=new URL('../../docs/codex/validation/',import.meta.url);await mkdir(evidence,{recursive:true});
const server=await staticServer(), instance=await browser();
const results=[], errors=[], links=new Set();
try {
 for(const [device,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
  const context=await instance.newContext({viewport,reducedMotion:'reduce'});
  const page=await context.newPage();page.on('pageerror',e=>errors.push(`${device}: ${e.message}`));
  page.on('response',r=>{if(r.url().startsWith(server.url)&&r.status()>=400)errors.push(`${device}: ${r.status()} ${r.url()}`)});
  for(const route of paths){
   const response=await page.goto(server.url+route,{waitUntil:'networkidle'});assert.equal(response.status(),200,route);
   await page.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,document.body.scrollHeight)});await page.waitForTimeout(60);await page.evaluate(()=>window.scrollTo(0,0));
   const metrics=await page.evaluate(()=>({title:document.title,h1:document.querySelectorAll('h1').length,width:innerWidth,scroll:document.documentElement.scrollWidth,images:[...document.images].filter(i=>i.complete&&i.naturalWidth===0).map(i=>i.src),links:[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))}));
   assert.equal(metrics.h1,1,`one h1 ${route}`);assert.ok(metrics.title.includes('Struna')||metrics.title.includes('STRUNA'),route);assert.ok(metrics.scroll<=metrics.width+1,`horizontal overflow ${device} ${route}: ${metrics.scroll}/${metrics.width}`);assert.deepEqual(metrics.images,[],`broken images ${route}`);
   for(const href of metrics.links) if(href.startsWith('/')&&!href.startsWith('//')) links.add(href);
   results.push({device,route,status:response.status(),title:metrics.title,viewport:metrics.width,documentWidth:metrics.scroll});
   if(['/','/records/','/pricing/','/pricing/sidequest/','/pricing/explore/','/pricing/explore/snezhnaya/','/pricing/explore/snezhnaya/map/'].includes(route))await page.screenshot({path:new URL(`${device}-${route.replaceAll('/','-')||'home'}.png`,evidence).pathname,fullPage:true});
  }
  await page.goto(server.url+'/pricing/sidequest/');assert.equal(await page.locator('.task-table tbody tr').count(),83);if(device==='mobile'){const table=page.locator('.task-section .table-scroll').first();await table.focus();await page.keyboard.press('ArrowRight');await page.waitForTimeout(100);assert.ok(await table.evaluate(el=>el.scrollLeft>0),'Mobile table must support keyboard horizontal scrolling');assert.ok(await page.locator('.table-scroll-hint').first().isVisible(),'Mobile table scroll cue');}
  await page.goto(server.url+'/pricing/explore/snezhnaya/');assert.ok((await page.locator('body').innerText()).includes('553.5'));
  await page.goto(server.url+'/pricing/explore/snezhnaya/story/');
  const mainText=await page.locator('body').innerText();assert.ok(mainText.includes('162'));assert.ok(mainText.includes('坏灭肇始之时'));assert.ok(mainText.includes('寄自彼岸的昨日'));assert.equal(await page.locator('#version-7-2 .price-table tbody tr').count(),10);assert.equal(await page.locator('#version-7-1 .price-table tbody tr').count(),2);assert.equal(await page.locator('#version-7-1 .discount-label').count(),2);assert.equal(await page.locator('#version-7-2 .discount-label').count(),10);assert.ok(!mainText.includes('7.2主线待更新'));
  await context.close();
 }
 // Every internal target, including hash jumps, resolves against the produced build.
 const linkPage=await instance.newPage();
 for(const link of links){
  const [target,hash]=link.split('#');const response=await fetch(server.url+target);assert.equal(response.status,200,`Internal link ${link}`);
  if(hash){await linkPage.goto(server.url+target);assert.equal(await linkPage.locator(`[id="${decodeURIComponent(hash)}"]`).count(),1,`Anchor ${link}`)}
 }
 await linkPage.close();
 const context=await instance.newContext({permissions:['clipboard-read','clipboard-write']});const page=await context.newPage();
 await page.goto(server.url+'/');await page.getByRole('button',{name:'复制微信 Struna0423'}).click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'Struna0423');assert.ok((await page.locator('[role=status]').innerText()).includes('已复制'));
 await page.getByRole('button',{name:'复制QQ 2994056620'}).click();assert.equal(await page.evaluate(()=>navigator.clipboard.readText()),'2994056620');
 assert.equal(await page.locator('a[href="mailto:suzune@chieko3020.xyz"]').count(),1);
 const downloadPromise=page.waitForEvent('download');await page.locator('a[download]').first().click();const download=await downloadPromise;assert.ok(download.suggestedFilename().endsWith('.png'));assert.equal(await download.failure(),null);
 await context.close();
 const failureContext=await instance.newContext();await failureContext.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:()=>Promise.reject(new Error('Denied'))},configurable:true}));
 const failurePage=await failureContext.newPage();await failurePage.goto(server.url+'/');await failurePage.getByRole('button',{name:'复制微信 Struna0423'}).click();assert.ok((await failurePage.locator('[role=status]').innerText()).includes('请手动复制'));await failureContext.close();
 const keyboardContext=await instance.newContext();const keyboardPage=await keyboardContext.newPage();await keyboardPage.goto(server.url+'/');await keyboardPage.keyboard.press('Tab');assert.equal(await keyboardPage.evaluate(()=>document.activeElement?.textContent),'跳至正文');await keyboardContext.close();
 const missing=await fetch(server.url+'/not-a-route/');assert.equal(missing.status,404);
 const image=await sharp(new URL('../public/downloads/full-price-list.png',import.meta.url).pathname).metadata();assert.equal(image.width,1600);assert.ok(image.height>5000);
 assert.deepEqual(errors,[],'Browser page errors or failed resources');
 await writeFile(new URL('browser-results.json',evidence),JSON.stringify({checkedAt:new Date().toISOString(),routes:40,browserVisits:results.length,viewports:['1440×1000','390×844'],internalTargets:links.size,clipboard:['wechat','qq','denied fallback'],download:true,keyboardSkip:true,longImage:{width:image.width,height:image.height},errors,results},null,2));
 console.log(`PASS: 41 routes × 2 viewports (${results.length} browser visits), ${links.size} internal targets, 83 task rows, clipboard success/failure, long-image download, keyboard skip, 404; no page errors.`);
} finally{await instance.close();await server.close()}
