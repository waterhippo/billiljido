'use client';
import { useSyncExternalStore } from 'react';
import { PLACES, findRegion, km, type Place, type Region } from './data';

/** 고른 지역은 목록과 모든 상세가 함께 쓴다. 이 브라우저에만 남기고, 내 위치는 저장하지도 보내지도 않는다 */
type Me = { lat: number; lon: number };
const KEY = 'region', listeners = new Set<() => void>();
let region: string | null | undefined, me: Me | null = null;
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
function read() {
  if (region === undefined) { try { const v = localStorage.getItem(KEY); region = v && findRegion(v) ? v : null; } catch { region = null; } }
  return region;
}
export const useRegion = () => useSyncExternalStore(listen, read, () => null);
export const useMe = () => useSyncExternalStore(listen, () => me, () => null);
export function setRegion(key: string | null) {
  region = key;
  try { if (key) localStorage.setItem(KEY, key); else localStorage.removeItem(KEY); } catch { /* 저장이 막힌 브라우저에서는 이번 화면에만 */ }
  listeners.forEach((f) => f());
}

const FAR = 60; // km. 이보다 먼 곳은 권하지 않는다
export const isNear = (d: number) => d <= FAR;
/** 직선거리를 말로 */
export const kmText = (d: number) => (d < 1 ? '1km 안쪽' : `약 ${d < 10 ? d.toFixed(1) : Math.round(d)}km`);
/** 대여처의 실제 위치로 잰다. 위치를 모르는 곳만 있으면 지역의 가운데로 잰다 */
function distance(from: Me, r: Region, keys: string[]) {
  const spots = PLACES.filter((p): p is Place & Me => p.lat != null && p.regions.includes(r.key) && keys.some((k) => p.items[k]));
  return Math.min(...(spots.length ? spots : [r]).map((p) => km(from, p)));
}
/** 그 물건을 빌려주는 곳이 있는 지역만 견준다. 빈 지역의 가운데가 가깝다고 그곳을 고르지 않는다 */
const lends = (r: Region, keys: string[]) => PLACES.some((p) => p.regions.includes(r.key) && keys.some((k) => p.items[k]));
/**
 * 지역을 고른 적이 없고 위치를 이미 허락해 둔 브라우저에서는 묻지 않고 내 주변으로 연다.
 * 허락한 적이 없으면 화면을 열자마자 묻지 않는다. 그때는 서울의 예를 보여 주고 "내 주변"을 누를 때 묻는다
 */
export function locateIfAllowed(regions: Region[], keys: string[], done: (key: string) => void) {
  if (read() || !navigator.geolocation || !navigator.permissions) return;
  navigator.permissions.query({ name: 'geolocation' }).then((p) => { if (p.state === 'granted' && !read()) locate(regions, keys, () => {}, done); }, () => {});
}
/** 가장 가까운 지역을 고르고, 무슨 일이 있었는지 한 문장으로 돌려준다 */
export function locate(regions: Region[], keys: string[], say: (text: string) => void, done: (key: string) => void) {
  if (!navigator.geolocation) return say('이 브라우저에서는 위치를 알 수 없어요. 지역을 직접 골라 주세요.');
  say('가까운 곳을 찾고 있어요.');
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    const here = { lat: coords.latitude, lon: coords.longitude };
    const [best] = regions.filter((r) => lends(r, keys)).map((r) => ({ key: r.key, d: distance(here, r, keys) })).sort((a, b) => a.d - b.d);
    if (!best) return say('빌릴 수 있는 지역이 없어요.');
    if (!isNear(best.d)) return say(`가장 가까운 곳도 ${kmText(best.d)} 떨어져 있어요. 지역을 직접 골라 주세요.`);
    me = here; done(best.key); say('');
  }, () => say('위치를 확인하지 못했어요. 지역을 직접 골라 주세요.'), { timeout: 8000, maximumAge: 600000 });
}
