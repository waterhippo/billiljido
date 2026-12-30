'use client';
import { useSyncExternalStore } from 'react';
import { PLACES, findRegion, km, type Place, type Region } from './data';

/** 고른 지역은 목록과 모든 상세가 함께 쓴다. 이 브라우저에만 남기고, 내 위치는 저장하지도 보내지도 않는다 */
type Me = { lat: number; lon: number };
const KEY = 'region', LIST = 'regions', NONE: string[] = [], listeners = new Set<() => void>();
let picked: string[] | undefined, focus: string | null = null, me: Me | null = null;
const listen = (f: () => void) => { listeners.add(f); return () => { listeners.delete(f); }; };
/** 고른 지역들. 예전에 하나만 적어 둔 브라우저에서는 그 하나로 시작한다 */
function readAll() {
  if (picked === undefined) {
    try {
      const v: unknown = JSON.parse(localStorage.getItem(LIST) ?? 'null'), one = localStorage.getItem(KEY);
      const list = Array.isArray(v) ? v.filter((k): k is string => typeof k === 'string' && !!findRegion(k)) : one && findRegion(one) ? [one] : [];
      picked = list.length ? list : NONE;
    } catch { picked = NONE; }
  }
  return picked;
}
/** 상세는 한 지역을 기준으로 보여 준다. 여러 곳을 골랐으면 목록에서 그 질문에 보인 지역(setFocus), 없으면 먼저 고른 곳 */
const read = () => { const all = readAll(); return focus && all.includes(focus) ? focus : all[0] ?? null; };
export function setFocus(key: string | null) { if (focus === key) return; focus = key; listeners.forEach((f) => f()); }
export const useRegion = () => useSyncExternalStore(listen, read, () => null);
export const useRegions = (): readonly string[] => useSyncExternalStore(listen, readAll, () => NONE);
export const useMe = () => useSyncExternalStore(listen, () => me, () => null);
export function setRegions(keys: readonly string[]) {
  picked = keys.length ? [...new Set(keys)] : NONE;
  try {
    if (picked.length) { localStorage.setItem(LIST, JSON.stringify(picked)); localStorage.setItem(KEY, picked[0]); }
    else { localStorage.removeItem(LIST); localStorage.removeItem(KEY); }
  } catch { /* 저장이 막힌 브라우저에서는 이번 화면에만 */ }
  listeners.forEach((f) => f());
}
export const setRegion = (key: string | null) => setRegions(key ? [key] : []);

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
