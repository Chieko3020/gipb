import catalog from './catalog.json';
export { catalog };
export type Region = (typeof catalog.regions)[number];
export type Service = (typeof catalog.services)[number];
export interface PriceRow { label: string; quote: string; depth: number; kind: string }
export interface PriceDocument { title: string; sections: { title: string; level: number; rows: PriceRow[] }[] }
export const money = (milli: number) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 }).format(milli / 1000);
export const regionUrl = (id: string, part?: string) => `/pricing/explore/${id}/${part ? `${part}/` : ''}`;
export const serviceUrl = (id: string) => `/pricing/${id}/`;
export const corePaths = ['/', '/pricing/', ...catalog.services.map(s => serviceUrl(s.id)), ...catalog.regions.flatMap(r => [regionUrl(r.id), ...['story', 'map', 'other'].map(p => regionUrl(r.id, p))])];
