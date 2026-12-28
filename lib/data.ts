import places from '@/data/app/places.json';
import { ITEMS } from './items.mjs';
import { REGIONS, fullName, km } from './regions.mjs';

export type Fee = { per: number[]; year?: undefined } | { year: number; per?: undefined } | null;
export type Stock = { models: string[]; qty: number | null; fee: Fee };
export type Place = {
  id: string; regions: string[]; name: string; items: Record<string, Stock>; src: string;
  addr?: string; phone?: string; hours?: string; days?: number; who?: string; web?: string; note?: string; q?: string | null; asOf: string;
};
export type Region = (typeof REGIONS)[number];
export type Item = (typeof ITEMS)[number];

export const PLACES = places as unknown as Place[];
export { ITEMS, REGIONS, fullName, km };
export const findItem = (key: string) => ITEMS.find((i) => i.key === key);
export const findRegion = (key: string) => REGIONS.find((r) => r.key === key);

/** 요금이 확인되고, 전화할 수 있고, 많이 갖춘 곳부터 */
export function placesFor(item: string, region?: string) {
  const score = (p: Place) => (p.items[item].fee ? 4 : 0) + (p.phone ? 2 : 0) + Math.min(p.items[item].qty ?? 1, 50) / 50 - (p.note ? 3 : 0);
  return PLACES.filter((p) => p.items[item] && (!region || p.regions.includes(region))).sort((a, b) => score(b) - score(a));
}
export const findPlace = (id: string) => PLACES.find((p) => p.id === id);
/** 지역까지 붙인 이름 */
export const placeName = (p: Place) => `${fullName(findRegion(p.regions[0])!)} ${p.name}`;
export const regionsFor = (item: string) => REGIONS.filter((r) => PLACES.some((p) => p.items[item] && p.regions.includes(r.key)));
export const itemsIn = (region: string) => ITEMS.filter((i) => PLACES.some((p) => p.items[i.key] && p.regions.includes(region)));
export const mapUrl = (p: Place) => (p.q === null ? null : `https://map.naver.com/p/search/${encodeURIComponent(p.q ?? p.addr ?? p.name)}`);
export const sourceUrl = (src: string) => `https://www.data.go.kr/data/${src}/fileData.do`;
/** 날짜 가운데에서 줄이 바뀌지 않게 띄어쓰기를 붙인다 */
export const dateText = (d: string) => { const [y, m, day] = d.split('-').map(Number); return `${y}년\u00a0${m}월\u00a0${day}일`; };
export const weekText = (w: string) => `${dateText(w)}\u00a0주\u00a0측정`;

export const SITE = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
