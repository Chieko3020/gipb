import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
let sourceCommit = 'unversioned';
try { sourceCommit = execFileSync('git',['rev-parse','HEAD'],{cwd:new URL('../../',import.meta.url),encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim(); } catch { /* A source archive can also be built. */ }
const contentSha256 = createHash('sha256').update(await readFile(new URL('../src/data/catalog.json',import.meta.url))).digest('hex');
await writeFile(new URL('../public/build-info.json',import.meta.url),JSON.stringify({sourceCommit,contentSha256,builtAt:new Date().toISOString()},null,2)+'\n');
