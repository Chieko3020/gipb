import sharp from 'sharp';
import { readdir, mkdir } from 'node:fs/promises';
const source = new URL('../../images/', import.meta.url);
const output = new URL('../public/images/', import.meta.url);
await mkdir(output, { recursive: true });
for (const name of await readdir(source)) {
  if (!name.endsWith('.png')) continue;
  await sharp(new URL(name, source).pathname).resize({ width: 1672, withoutEnlargement: true }).webp({ quality: 84, effort: 6 }).toFile(new URL(name.replace('.png','.webp'), output).pathname);
  console.log(name);
}
