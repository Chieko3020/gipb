import type { APIRoute } from 'astro';
import { corePaths } from '../data/model';
export const GET: APIRoute = () => new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[...corePaths,'/news/','/records/','/service-notes/'].map(path=>`<url><loc>https://gipb.chieko3020.cn${path}</loc></url>`).join('')}</urlset>`,{headers:{'Content-Type':'application/xml'}});
