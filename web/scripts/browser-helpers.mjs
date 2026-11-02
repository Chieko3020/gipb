import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';
export async function browser() {
  const cached = '/home/ubuntu/.cache/ms-playwright/chromium-1248/chrome-linux64/chrome';
  const executablePath = existsSync(chromium.executablePath()) ? chromium.executablePath() : existsSync(cached) ? cached : undefined;
  return chromium.launch({ headless: true, executablePath, args: ['--no-sandbox'] });
}
export async function staticServer() {
  const root = new URL('../dist/', import.meta.url).pathname;
  const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml','.xml':'application/xml','.txt':'text/plain','.json':'application/json'};
  const server = createServer(async (req,res) => {
    try {
      const decoded = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
      let file = path.resolve(root, '.' + decoded);
      if (!file.startsWith(path.resolve(root) + path.sep) && file !== path.resolve(root)) { res.writeHead(403).end(); return; }
      const info = await stat(file).catch(()=>null);
      if (info?.isDirectory()) file = path.join(file,'index.html');
      const data = await readFile(file).catch(()=>null);
      if (!data) { res.writeHead(404).end('Not found'); return; }
      res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(data);
    } catch { res.writeHead(400).end('Bad request'); }
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1', resolve));
  return { url: `http://127.0.0.1:${server.address().port}`, close: () => new Promise(resolve => server.close(resolve)) };
}
