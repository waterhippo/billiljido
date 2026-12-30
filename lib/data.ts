import places from '@/data/app/places.json';
import { ITEMS } from './items.mjs';
import { REGIONS, fullName, km } from './regions.mjs';

export type Fee = { per: number[]; year?: undefined } | { year: number; per?: undefined } | null;
/** web: 공유누리 자원 번호. photos: models의 차례마다 공유누리 사진 번호와 자원 번호. id: 신분증, live: 사는 곳 조건, deposit: 보증금 */
export type Stock = { models: string[]; qty: number | null; fee: Fee; web?: string; days?: number; id?: 1; live?: 1; deposit?: number; photos?: Record<number, [id: number, no: string]>;
  /** 공구 세트만: 낱개로 빌려주는 공구와 그 공유누리 자원 번호(파일에서 온 것은 빈 글자). models가 비었으면 세트 없이 낱개만 있는 곳 */
  parts?: Record<string, string> };
export type Place = {
  id: string; regions: string[]; name: string; items: Record<string, Stock>; src: string;
  addr?: string; phone?: string; hours?: string; days?: number; who?: string; web?: string; note?: string; q?: string | null; asOf: string; lat?: number; lon?: number;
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
export const ESHARE_URL = 'https://www.eshare.go.kr';
export const sourceUrl = (src: string) => (src === 'eshare' ? ESHARE_URL : `https://www.data.go.kr/data/${src}/fileData.do`);
export const sourceName = (src: string) => (src === 'eshare' ? '공유누리' : `공공데이터포털 파일 ${src}`);
/** 그 물건의 공유누리 원문. 전화로 받는 곳이 많아 달력이 늘 '예약불가'로 나오니 빌릴 수 있는 날이라고 부르지 않는다 */
export const bookUrl = (no: string) => `${ESHARE_URL}/UserPortal/Upv/UprResrcFacl/index.do?rsrc_no=${no}`;
/** 그 이름으로 올라온 물건의 사진 */
export const photoOf = (s: Stock | undefined, model: string | undefined) => (s && model ? s.photos?.[s.models.indexOf(model)] : undefined);
export const photoUrl = (id: number) => `${ESHARE_URL}/UserPortal/Upv/${id}/fileDetail.do?file_sn=1`;
/** 날짜 가운데에서 줄이 바뀌지 않게 띄어쓰기를 붙인다 */
export const dateText = (d: string) => { const [y, m, day] = d.split('-').map(Number); return `${y}년\u00a0${m}월\u00a0${day}일`; };
export const weekText = (w: string) => `${dateText(w)}\u00a0주\u00a0측정`;

export const SITE = process.env.NEXT_PUBLIC_SITE_URL
  ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000');
