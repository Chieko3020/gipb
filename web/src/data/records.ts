import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

export interface RecordShot {
  src: string;
  index: string;
  title: string;
  width?: number;
  height?: number;
  thumb?: string;
}

// 合作记录截图放在 images/records/，构建前由 optimize-images.mjs 转为 WebP。
// 文件名约定：序号-标题.webp（例如 01-阿蕾奇诺角色养成（首单）.webp），序号决定展示顺序。
// Astro 打包后 import.meta.url 会指向构建产物，这里以工作目录定位 public；
// 同时兼容在仓库根目录或 web/ 下启动构建的情况。
const directory = [resolve(process.cwd(), 'public/images/records'), resolve(process.cwd(), 'web/public/images/records')].find((candidate) => existsSync(candidate)) ?? resolve(process.cwd(), 'public/images/records');

const dimensions = (): Map<string, { width?: number; height?: number; thumb?: string | null }> => {
  try {
    const entries = JSON.parse(readFileSync(resolve(directory, 'manifest.json'), 'utf8')) as { file: string; width?: number; height?: number; thumb?: string | null }[];
    return new Map(entries.map((entry) => [entry.file, entry]));
  } catch {
    return new Map();
  }
};

const parse = (file: string, position: number, sizes: Map<string, { width?: number; height?: number; thumb?: string | null }>): RecordShot => {
  const base = file.replace(/\.(webp|png|jpe?g)$/i, '');
  const matched = base.match(/^(\d+)[-_ ]+(.+)$/);
  const index = matched ? matched[1] : String(position + 1).padStart(2, '0');
  const title = (matched ? matched[2] : base).replace(/[_]+/g, ' ').trim();
  const size = sizes.get(file);
  return { src: `/images/records/${file}`, thumb: size?.thumb ? `/images/records/${size.thumb}` : undefined, index, title, width: size?.width, height: size?.height };
};

const load = (): RecordShot[] => {
  let files: string[] = [];
  try {
    files = readdirSync(directory).filter((file) => /\.(webp|png|jpe?g)$/i.test(file));
  } catch {
    return [];
  }
  const sizes = dimensions();
  return files
    .map((file, position) => ({ file, position }))
    .sort((a, b) => a.file.localeCompare(b.file, 'zh-CN', { numeric: true }))
    .map(({ file, position }) => parse(file, position, sizes));
};

export const recordShots = load();
