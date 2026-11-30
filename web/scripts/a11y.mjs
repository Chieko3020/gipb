import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
import { browser, staticServer } from './browser-helpers.mjs';
const server=await staticServer(), instance=await browser();const results=[];
try{
 for(const [name,viewport] of [['desktop',{width:1440,height:1000}],['mobile',{width:390,height:844}]]){
  const context=await instance.newContext({viewport});const page=await context.newPage();
  for(const route of ['/','/news/','/records/','/service-notes/','/pricing/sidequest/','/pricing/explore/snezhnaya/map/']){
   await page.goto(server.url+route,{waitUntil:'networkidle'});
   const result=await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
   const violations=result.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>({target:n.target,summary:n.failureSummary}))}));
   results.push({viewport:name,route,violations});
   console.log(name,route,violations.map(v=>`${v.id}(${v.nodes.length})`).join(', ')||'PASS');
  }
  await context.close();
 }
 await writeFile(new URL('../../docs/codex/validation/a11y-results.json',import.meta.url),JSON.stringify(results,null,2));
 if(results.some(r=>r.violations.length))process.exitCode=1;
}finally{await instance.close();await server.close()}
