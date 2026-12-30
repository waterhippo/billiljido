import { findItem, type Place } from './data';
import { won } from './verdict.mjs';

/** 글에 적힌 조건을 물건별로 읽어 한 줄로 */
export function bringText(p: Place, keys: string[]) {
  const own = keys.map((k) => p.items[k]), deposits = keys.filter((k) => p.items[k].deposit).map((k) => `${findItem(k)!.name} 보증금 ${won(p.items[k].deposit!)}`);
  return [own.some((s) => s.id) && '신분증', ...deposits].filter(Boolean).join(', ');
}
