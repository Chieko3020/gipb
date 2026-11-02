import { mkdir, copyFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import { browser, staticServer } from './browser-helpers.mjs';
const output = new URL('../public/downloads/full-price-list.png', import.meta.url);
const evidence = new URL('../../docs/codex/validation/', import.meta.url);
await mkdir(new URL('../public/downloads/',import.meta.url),{recursive:true});
await mkdir(evidence,{recursive:true});
const server = await staticServer(); const instance = await browser();
try {
  const page = await instance.newPage({viewport:{width:1600,height:1000},deviceScaleFactor:1});
  await page.goto(`${server.url}/price-sheet/`,{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready);
  const dimensions = await page.evaluate(()=>({width:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight, tasks:document.querySelectorAll('.task-table tbody tr').length, priceRows:document.querySelectorAll('.price-table tbody tr').length}));
  await page.screenshot({path:output.pathname,fullPage:true});
  for (const [name,top] of [['start',0],['middle',Math.floor(dimensions.height/2)],['end',dimensions.height]]) {
    await page.evaluate(y=>window.scrollTo(0,y),top);
    await page.screenshot({path:new URL(`long-image-${name}.png`,evidence).pathname});
  }
  const metadata = await sharp(output.pathname).metadata();
  if (metadata.width !== 1600 || metadata.height !== dimensions.height || dimensions.tasks !== 83) throw new Error('Long-image dimensions or task coverage mismatch');
  await copyFile(output,new URL('full-price-list.png',evidence));
  await mkdir(new URL('../dist/downloads/',import.meta.url),{recursive:true});
  await copyFile(output,new URL('../dist/downloads/full-price-list.png',import.meta.url));
  await writeFile(new URL('long-image.json',evidence),JSON.stringify({...dimensions,format:metadata.format,output:'web/public/downloads/full-price-list.png'},null,2));
  console.log(`Exported complete price image: ${metadata.width}×${metadata.height}; ${dimensions.tasks} task entries; ${dimensions.priceRows} price/note rows`);
} finally { await instance.close(); await server.close(); }
