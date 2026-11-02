import catalog from './catalog.json';
export { catalog };
export type Region = (typeof catalog.regions)[number];
export type Service = (typeof catalog.services)[number];
export interface PriceRow { label: string; quote: string; depth: number; kind: string; version?: string }
export interface PriceDocument { title: string; presentation?: string; sections: { title: string; level: number; rows: PriceRow[] }[] }
export const money = (milli: number) => new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 3 }).format(milli / 1000);
export const regionUrl = (id: string, part?: string) => `/pricing/explore/${id}/${part ? `${part}/` : ''}`;
export const serviceUrl = (id: string) => `/pricing/${id}/`;
export const corePaths = ['/', '/pricing/', ...catalog.services.map(s => serviceUrl(s.id)), ...catalog.regions.flatMap(r => [regionUrl(r.id), ...['story', 'map', 'other'].map(p => regionUrl(r.id, p))])];

const promotionRegion = catalog.regions.find(region => region.id === 'snezhnaya')!;
export const promotionPolicy = catalog.snezhnayaPromotion;
export const quoteMilli = (quote: string) => {
  const match = quote.match(/^(\d+)(?:\.(\d{1,3}))?\s*元/);
  if (!match) throw new Error(`Expected a monetary quote: ${quote}`);
  return Number(match[1]) * 1000 + Number((match[2] || '').padEnd(3, '0'));
};
export const promotionalMilli = (amount: number) => Math.round(amount * promotionPolicy.numerator / promotionPolicy.denominator);
const allMainRows: PriceRow[] = promotionRegion.main.sections.flatMap(section => section.rows);
const mainRows = allMainRows.filter(row => row.kind === 'quote' && row.depth === 1);
export const promotionMainVersions = [...new Set(mainRows.map(row => row.version!))].map(version => {
  const rows = allMainRows.filter(row => row.kind === 'quote' && row.version === version);
  const originalMilli = rows.filter(row => row.depth === 1).reduce((total, row) => total + quoteMilli(row.quote), 0);
  const discounted = promotionPolicy.mainVersions.includes(version);
  return { version, rows, originalMilli, discounted, currentMilli: discounted ? promotionalMilli(originalMilli) : originalMilli };
});
const mainCurrentMilli = promotionMainVersions.reduce((total, version) => total + version.currentMilli, 0);
const mapCurrentMilli = promotionRegion.versions.reduce((total, version) => {
  const originalMilli = quoteMilli(version.sections.flatMap(section => section.rows).find(row => row.kind === 'total')!.quote);
  return total + (promotionPolicy.mapVersions.includes(version.version) ? promotionalMilli(originalMilli) : originalMilli);
}, 0);
export const promotionQuote = { region: promotionRegion, mainCurrentMilli, mapCurrentMilli, totalCurrentMilli: mainCurrentMilli + mapCurrentMilli };
export const currentRegionTotal = (region: Region) => region.id === promotionRegion.id ? promotionQuote.totalCurrentMilli : region.totalMilli;
