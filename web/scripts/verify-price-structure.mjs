import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { browser, staticServer } from './browser-helpers.mjs';
const evidence=new URL('../../docs/codex/validation-display/',import.meta.url);await mkdir(evidence,{recursive:true});
const server=await staticServer(),instance=await browser(),checks=[];
const check=(name,ok)=>checks.push({name,pass:Boolean(ok)});
try {
 const page=await instance.newPage({viewport:{width:1440,height:1000},reducedMotion:'reduce'});
 await page.goto(server.url+'/pricing/daily/');
 check('Daily parent categories visible',await page.getByRole('heading',{name:/日常单价/}).count()===1&&await page.getByRole('heading',{name:/按月服务/}).count()===1);
 check('Daily notes outside price tables',await page.locator('.price-table tr.note').count()===0);
 for(const tier of ['Basic 日常代理','Plus 包含版本活动','Pro 包含版本活动与高难挑战']) {
  const group=page.locator(`[data-price-section="${tier}"]`);
  check(`${tier} owns its service range`,await group.locator('.price-notes-card').filter({has:page.getByRole('heading',{name:'服务范围',exact:true})}).count()===1&& (await group.innerText()).includes('每日领取一次探索派遣'));
 }
 const pro=page.locator('[data-price-section="Pro 包含版本活动与高难挑战"]');
 check('Refund note keeps its detail child',await pro.locator('.price-note-list li').filter({hasText:'按约定服务清单中未完成项目退款'}).locator('ul li').filter({hasText:'详情跳转至高难挑战定价页面'}).count()===1);
 check('Monthly conditions outside price cells' ,await page.locator('.price-table td:last-child').filter({hasText:'必须消耗历练点'}).count()===0);
 await page.goto(server.url+'/pricing/endgame/');
 for(const name of ['第 9 ~ 11 层','第 12 层','月谕模式 / 卓越模式','更低难度'])check(`Challenge group: ${name}`,await page.getByRole('heading',{name,exact:true}).count()===1);
 check('Challenge notes outside price tables',await page.locator('.price-table tr.note').count()===0);
 const floor12=page.locator('[data-price-section="第 12 层"]');
 check('Floor 12 keeps both challenge targets',await floor12.getByRole('cell',{name:/满星通关/}).count()===1&&await floor12.getByRole('cell',{name:/完成挑战/}).count()===1);
 const theater=page.locator('.price-document').filter({has:page.getByRole('heading',{name:'幻想真境剧诗',exact:true})});
 check('Theater has no repeated completion heading',await theater.getByRole('heading',{name:'完成挑战',exact:true}).count()===0);
 const onslaught=page.locator('.price-document').filter({has:page.getByRole('heading',{name:'幽境危战',exact:true})});
 check('Onslaught difficulty titles appear once in price rows',await onslaught.getByRole('heading',{name:/^难度 [1-6]/}).count()===0&&await onslaught.getByRole('cell',{name:'难度 1 普通',exact:true}).count()===1);
 await page.goto(server.url+'/pricing/explore/mondstadt/map/');
 check('Mondstadt detail prefix',await page.getByText(/技忆团块和摹忆因子详情：/).count()>0);
 check('Map notes outside price tables',await page.locator('.price-table tr.note').count()===0);
 await page.goto(server.url+'/pricing/explore/liyue/map/');
 const chenyu=page.locator('#version-4-4');
 check('Cangling carp is final version note', (await chenyu.locator('.price-note-list > li').last().innerText()).trim()==='包含苍灵鲤');
 await page.goto(server.url+'/pricing/explore/snezhnaya/story/');
 check('7.2 labels omit 第七章',!(await page.locator('#version-7-2').innerText()).includes('第七章'));
 await page.goto(server.url+'/price-sheet/');
 check('Exported price sheet has no explanatory table rows',await page.locator('.price-table tr.note').count()===0);
 for(const [device,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]) {
  await page.setViewportSize(viewport);
  for(const [name,path] of [['daily','/pricing/daily/'],['endgame','/pricing/endgame/'],['mondstadt-map','/pricing/explore/mondstadt/map/'],['liyue-map','/pricing/explore/liyue/map/'],['snezhnaya-story','/pricing/explore/snezhnaya/story/']]) {
   await page.goto(server.url+path,{waitUntil:'networkidle'});
   check(`${device} structure layout: ${name}`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   await page.screenshot({path:new URL(`${device}-${name}.png`,evidence).pathname,fullPage:true});
  }
 }
 const phase=process.argv.includes('--before')?'before':'after';
 await writeFile(new URL(`structure-${phase}.json`,evidence),JSON.stringify({phase,checks},null,2));
 console.log(JSON.stringify({phase,passed:checks.filter(c=>c.pass).length,total:checks.length,failed:checks.filter(c=>!c.pass)},null,2));
 assert.ok(checks.every(c=>c.pass),'Pricing document structure regression');
}finally{await instance.close();await server.close()}
