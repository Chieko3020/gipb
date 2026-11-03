import assert from 'node:assert/strict';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {browser,staticServer} from './browser-helpers.mjs';
const catalog=JSON.parse(await readFile(new URL('../src/data/catalog.json',import.meta.url),'utf8'));
const news=JSON.parse(await readFile(new URL('../src/data/news.json',import.meta.url),'utf8'));
const amount=row=>Number(row.quote.match(/^[\d.]+/)[0]);
const rows=doc=>doc.sections.flatMap(section=>section.rows);
const north=catalog.regions.find(r=>r.id==='snezhnaya');
const main=rows(north.main).filter(row=>row.version==='7.2');
assert.deepEqual(news.sections[0].rows,main,'News main prices match formal catalog');
assert.deepEqual(news.sections[1].rows,rows(north.versions.at(-1)).filter(row=>row.kind!=='total'),'News map prices match formal catalog');
const mapRows=news.sections[1].rows;
const task=mapRows.find(row=>row.label==='完成任务 晶流与石箱的古歌谣');
assert.deepEqual(mapRows.filter(row=>row.depth===1).map(row=>[row.label,amount(row)]),[['新基捷城',40],['如翼之峰',40],['完成任务 晶流与石箱的古歌谣',40]]);
assert.deepEqual(task,{label:'完成任务 晶流与石箱的古歌谣',quote:'40 元',depth:1,kind:'quote'});
const children=mapRows.slice(mapRows.indexOf(task)+1);
assert.deepEqual(children.map(row=>row.label),['长峡深处的晶石城','先使大地张开裂口','遗留悲响的旧街','映向仇雠的镜影']);
assert.ok(children.every(row=>row.kind==='quote'&&row.depth===2&&amount(row)===10));
assert.equal(children.reduce((sum,row)=>sum+amount(row),0),amount(task),'Four child quotes split the parent task');
assert.equal(mapRows.filter(row=>row.depth===1).reduce((sum,row)=>sum+amount(row),0),120,'Map summary excludes task children');
assert.equal(main.filter(row=>row.depth===1).reduce((sum,row)=>sum+amount(row),0),60);
for(let i=0;i<main.length;){const parent=main[i++];let sum=0;while(i<main.length&&main[i].depth>parent.depth)sum+=amount(main[i++]);assert.equal(sum,amount(parent),'Subtasks split each parent quote');}
assert.deepEqual([north.mainMilli,north.mapMilli,north.totalMilli,north.discountMilli],[180000,385000,565000,508500]);
const evidence=new URL('../../docs/codex/validation-news-map/',import.meta.url);await mkdir(evidence,{recursive:true});
const server=await staticServer(),instance=await browser(),checks=[];
const check=(name,condition)=>{checks.push({name,pass:Boolean(condition)});assert.ok(condition,name)};
try{
 const page=await instance.newPage({reducedMotion:'reduce'});
 for(const [device,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
  await page.setViewportSize(viewport);
  for(const region of catalog.regions){
   await page.goto(server.url+`/pricing/explore/${region.id}/map/`);
   const summary=page.locator('.price-document').first();
   const expected=region.versions.map(v=>rows(v).find(row=>row.kind==='total').quote);
   const summaryRows=summary.locator('.price-table tbody tr');
   check(`${device} ${region.id} version totals and final total`,await summaryRows.count()===expected.length+1);
   let sum=0;
   for(const [i,version] of region.versions.entries()){
    const total=rows(version).find(row=>row.kind==='total');sum+=amount(total);
    check(`${device} ${region.id} ${version.version} summary amount`,(await summaryRows.nth(i).innerText()).includes(total.quote));
    const block=page.locator(`#version-${version.version.replaceAll('.','-')}`);
    const notes=rows(version).filter(row=>row.kind==='note');
    check(`${device} ${region.id} ${version.version} one note card`,await block.locator('.price-notes-card').count()===(notes.length?1:0));
    const text=await block.innerText();for(const note of notes)check(`${device} retained note ${region.id}/${version.version}/${note.label}`,text.includes(note.label));
   }
   check(`${device} ${region.id} sum excludes child prices`,sum*1000===region.mapMilli);
   check(`${device} ${region.id} layout`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.goto(server.url+'/pricing/explore/snezhnaya/map/');
  const map=page.locator('#version-7-2');
  check(`${device} 7.2 120/108`,(await map.innerText()).includes('120 元')&&(await map.innerText()).includes('108'));
  check(`${device} 7.2 four depth-2 tasks`,await map.locator('.price-table tr.depth-2').count()===4);
  for(const row of [task,...children]){
   const entry=map.locator('.price-table tbody tr').filter({hasText:row.label});
   check(`${device} 7.2 ${row.label} original/current price`,(await entry.innerText()).includes(row.quote)&&await entry.locator('.discount-label').innerText()===`九折 ¥${amount(row)*0.9}`);
  }
  check(`${device} 7.0 necessary dwelling subtasks priced`,await page.locator('#version-7-0 .price-table tr.depth-3').count()===3);
  check(`${device} 7.0 dwelling notes removed`,!(await page.locator('#version-7-0 .price-notes-card').innerText()).includes('雪原上的猎手'));
  await page.goto(server.url+'/pricing/explore/snezhnaya/story/');
  check(`${device} 7.2 ten parent/child rows`,await page.locator('#version-7-2 .price-table tbody tr').count()===10);
  check(`${device} 7.1 both rows discounted`,await page.locator('#version-7-1 .discount-label').count()===2);
  for(const route of ['/','/news/']){
   await page.goto(server.url+route);
   const card=page.locator('[data-news]');
   check(`${device} ${route} one complete news card`,await card.count()===1);
   for(const row of news.sections.flatMap(s=>s.rows))check(`${device} ${route} news ${row.label}`,(await card.innerText()).includes(row.label));
   check(`${device} ${route} news quote row count`,await card.locator('.price-table tbody tr').count()===17);
   check(`${device} ${route} no pending tasks`,!(await card.innerText()).includes('具体任务待更新'));
   const summary=card.locator('.news-summary');
   check(`${device} ${route} summary table present`,await summary.count()===1);
   check(`${device} ${route} summary three rows`,await summary.locator('tbody tr').count()===3);
   const summaryLabels=await summary.locator('tbody th').allInnerTexts();
   check(`${device} ${route} summary row labels`,summaryLabels.join('|')==='主线任务|地图探索|总计');
   const summaryCurrent=await summary.locator('tbody tr td:last-child').allInnerTexts();
   check(`${device} ${route} summary discounted totals`,summaryCurrent.join('|')==='¥54|¥108|¥162');
   check(`${device} ${route} summary fits without inner scroll`,await summary.locator('.overview-table').evaluate(el=>el.scrollWidth<=el.clientWidth+1));
   check(`${device} ${route} summary before main table`,await page.evaluate(()=>{
    const summaryNode=document.querySelector('.news-summary'),mainNode=document.querySelector('[data-price-section="主线任务"]');
    return Boolean(summaryNode&&mainNode&&(summaryNode.compareDocumentPosition(mainNode)&Node.DOCUMENT_POSITION_FOLLOWING));
   }));
   if(route==='/news/'){
    const summaryOriginal=await summary.locator('tbody tr td:first-of-type').allInnerTexts();
    check(`${device} ${route} summary original totals`,summaryOriginal.join('|')==='¥60|¥120|¥180');
   } else {
    check(`${device} ${route} summary current only`,await summary.locator('tbody tr td').count()===3);
   }
   check(`${device} ${route} layout`,await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   if(route==='/')check(`${device} news before services`,await page.evaluate(()=>Boolean(document.querySelector('[data-news]').compareDocumentPosition(document.querySelector('[aria-labelledby="services-title"]'))&Node.DOCUMENT_POSITION_FOLLOWING)));
   await page.screenshot({path:new URL(`${device}-${route==='/'?'home':'news'}.png`,evidence).pathname,fullPage:true});
  }
 }
 for(const route of ['/','/pricing/explore/','/pricing/explore/snezhnaya/','/pricing/explore/snezhnaya/map/','/pricing/explore/snezhnaya/story/','/price-sheet/']){
  await page.goto(server.url+route);check(`No obsolete map placeholder ${route}`,!(/7\.2\s*地图(?:探索)?(?:尚)?待更新|地图(?:探索)?\s*截至\s*7\.0|地图当前仅7\.0/.test(await page.locator('body').innerText())));
 }
 await page.goto(server.url+'/pricing/explore/natlan/map/');check('Natlan 5.8 current pyro oculi',(await page.locator('#version-5-8').innerText()).includes('包含当前地图火神瞳'));
 await page.goto(server.url+'/price-sheet/');check('Long image HTML includes 7.2 map and all summaries',await page.getByRole('heading',{name:'7.2 至冬地图探索',exact:true}).count()===1&&await page.getByRole('cell',{name:/版本总计/}).count()===catalog.regions.reduce((n,r)=>n+r.versions.length,0));
 for(const row of [task,...children])check(`Long image HTML includes ${row.label}`,(await page.locator('body').innerText()).includes(row.label));
 check('News discoverable in sitemap',(await (await fetch(server.url+'/sitemap.xml')).text()).includes('/news/'));
 await writeFile(new URL('news-map-results.json',evidence),JSON.stringify({checks,total:checks.length,passed:checks.filter(c=>c.pass).length},null,2));
 console.log(`PASS: ${checks.length} news/map regression checks, desktop/mobile, formal/news parity and parent-child arithmetic`);
}finally{await instance.close();await server.close()}
