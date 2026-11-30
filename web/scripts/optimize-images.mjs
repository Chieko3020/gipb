import sharp from 'sharp';
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// 地区插画与首页主视觉：压缩为 1672 宽 WebP。
// 合作记录截图：原图通常为手机长截图，保持原宽，仅转 WebP。
const jobs = [
  { source: new URL('../../images/', import.meta.url), output: new URL('../public/images/', import.meta.url), width: 1672, quality: 84 },
  { source: new URL('../../images/records/', import.meta.url), output: new URL('../public/images/records/', import.meta.url), width: 1080, quality: 84, manifest: true },
];

for (const { source, output, width, quality, manifest } of jobs) {
  if (!existsSync(source)) continue;
  await mkdir(output, { recursive: true });
  for (const name of await readdir(source)) {
    if (!name.endsWith('.png')) continue;
    const input = new URL(name, source);
    const target = new URL(name.replace(/\.png$/, '.webp'), output);
    if (existsSync(target)) {
      const [sourceInfo, targetInfo] = await Promise.all([stat(input), stat(target)]);
      if (targetInfo.mtimeMs >= sourceInfo.mtimeMs) continue;
    }
    await sharp(fileURLToPath(input)).resize({ width, withoutEnlargement: true }).webp({ quality, effort: 6 }).toFile(fileURLToPath(target));
    console.log(name);
  }
  if (manifest) {
    const entries = [];
    for (const name of await readdir(source)) {
      if (!name.endsWith('.png')) continue;
      const target = new URL(name.replace(/\.png$/, '.webp'), output);
      if (!existsSync(target)) continue;
      const metadata = await sharp(fileURLToPath(target)).metadata();
      entries.push({ file: name.replace(/\.png$/, '.webp'), width: metadata.width, height: metadata.height });
    }
    await writeFile(new URL('manifest.json', output), JSON.stringify(entries, null, 2) + '\n');
  }
}
