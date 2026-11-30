import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {browser,staticServer} from './browser-helpers.mjs';
const data=JSON.parse(await readFile(new URL('../src/data/catalog.json',import.meta.url),'utf8'));
const news=JSON.parse(await readFile(new URL('../src/data/news.json',import.meta.url),'utf8'));
assert.deepEqual(data.snezhnayaPromotion.mainVersions,['7.0','7.1','7.2']);
assert.deepEqual(data.snezhnayaPromotion.mapVersions,['7.0','7.2']);
const server=await staticServer(),instance=await browser(),results=[];
const evidence=new URL('../../docs/codex/validation-navigation-offer/',import.meta.url);await mkdir(evidence,{recursive:true});
const nav=[['首页','/'],['最近更新','/news/'],['合作记录','/records/'],['服务与定价','/pricing/'],['服务说明','/service-notes/']];
try{
 const page=await instance.newPage({reducedMotion:'reduce'});
 const routes=['/','/news/','/records/','/service-notes/','/pricing/',...data.services.map(s=>`/pricing/${s.id}/`),...data.regions.flatMap(r=>[`/pricing/explore/${r.id}/`,...['story','map','other'].map(p=>`/pricing/explore/${r.id}/${p}/`)])];
 for(const width of [320,390,760,1440]){
  await page.setViewportSize({width,height:1000});
  for(const route of [...new Set(routes)]){
   assert.equal((await page.goto(server.url+route)).status(),200,route);
   const links=page.locator('nav[aria-label="主导航"] a');
   assert.deepEqual(await links.evaluateAll(a=>a.map(e=>[e.textContent,e.getAttribute('href')])),nav);
   const current=route.startsWith('/pricing/')?'/pricing/':route;
   assert.deepEqual(await page.locator('nav[aria-label="主导航"] a[aria-current="page"]').evaluateAll(a=>a.map(e=>e.getAttribute('href'))),[current]);
   assert.equal(await page.locator('nav[aria-label="主导航"] a.active').getAttribute('href'),current);
   for(const link of await links.all()){
    assert.ok(await link.isVisible());
    const box=await link.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=width,`nav bounds ${width} ${route}`);
    await link.focus();assert.equal(await link.evaluate(e=>e===document.activeElement),true);
   }
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),`overflow ${width} ${route}`);
   assert.equal(await page.locator('a[href="/#service-notes"]').count(),0);
   results.push({width,route});
  }
  for(const route of ['/','/news/']){
   await page.goto(server.url+route);const card=page.locator('[data-news]');
   const quoteRows=news.sections.flatMap(s=>s.rows).filter(r=>r.kind!=='note');
   const cells=card.locator('.price-table tbody tr td:last-child');assert.equal(await cells.count(),quoteRows.length);
   for(const [index,row] of quoteRows.entries()){
    const current=Number(row.quote.match(/^[\d.]+/)[0])*0.9;
    const cell=cells.nth(index);
    if(route==='/')assert.equal((await cell.innerText()).trim(),`${current} 元`,`${row.label} current only`);
    else {assert.ok((await cell.innerText()).includes(row.quote));assert.equal(await cell.locator('.discount-label').innerText(),`九折 ¥${current}`)}
   }
   assert.equal(quoteRows.length,20);
   assert.ok(!(await card.innerText()).includes('具体任务待更新'));
   const summary=card.locator('.news-summary');
   assert.equal(await summary.locator('tbody tr').count(),3);
   assert.deepEqual(await summary.locator('tbody tr td:last-child').allInnerTexts(),['¥54','¥153','¥207']);
   if(route==='/news/')assert.deepEqual(await summary.locator('tbody tr td:first-of-type').allInnerTexts(),['¥60','¥170','¥230']);
   else assert.equal(await summary.locator('tbody tr td').count(),3);
   if(route==='/'){
    assert.equal(await page.locator('.offer-card a').count(),1);assert.equal(await page.locator('.offer-card a').getAttribute('href'),'/pricing/explore/snezhnaya/');
    assert.equal(await page.locator('.notes-grid').count(),0);assert.equal(await page.locator('#contact').count(),1);
   }
   await page.screenshot({path:new URL(`${width}-${route==='/'?'home':'news'}.png`,evidence).pathname,fullPage:true});
  }
  await page.goto(server.url+'/service-notes/');assert.equal(await page.locator('h1').count(),1);assert.equal(await page.locator('.notes-grid article').count(),3);assert.equal(await page.locator('.notice-strip a').count(),1);assert.equal(await page.locator('#contact').count(),1);assert.equal(await page.locator('.breadcrumb a[href="/"]').count(),1);
  await page.screenshot({path:new URL(`${width}-service-notes.png`,evidence).pathname,fullPage:true});
 }
 for(const [route,amount] of [['/pricing/explore/snezhnaya/',553.5],['/pricing/explore/snezhnaya/story/',162],['/pricing/explore/snezhnaya/map/',391.5]]){
  await page.goto(server.url+route);assert.equal(await page.locator('.summary-price strong').innerText(),`¥${amount}`);
 }
 await page.goto(server.url+'/pricing/explore/snezhnaya/story/');assert.equal(await page.locator('#version-7-1 .discount-label').count(),2);assert.ok((await page.locator('#version-7-1').innerText()).includes('54'));
 await page.goto(server.url+'/price-sheet/');assert.ok((await page.locator('body').innerText()).includes('553.5'));assert.ok((await page.locator('body').innerText()).includes('7.1主线：原价60元→54元'));
 assert.ok((await (await fetch(server.url+'/sitemap.xml')).text()).includes('/service-notes/'));
 await writeFile(new URL('results.json',evidence),JSON.stringify({pageVisits:results.length,results},null,2));
 console.log(`PASS: navigation/offer regression, ${results.length} route/width visits, original/current news prices, 7.1 and totals, moved notes, sitemap`);
}finally{await instance.close();await server.close()}
