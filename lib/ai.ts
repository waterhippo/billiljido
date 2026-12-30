import { ITEMS, findPlace, placeName } from './data';
import type { Pick, Tip, Week } from './genrank';
import { cut } from './ai-text';
import { productsOf } from './plan';

export type AiItem = {
  price: { median: number; count: number; from?: number; low: number; high: number; list: number[] } | null; tips: Tip[];
  mentions: { slug: string; model: string; quote: string }[];
  questions: { slug: string; text: string }[];
  picks: Pick[];
  same: { slug: string; where: string }[];
};

/** 화면에 필요한 값만 브라우저로 보낸다 */
export const aiItems = (w: Week): Record<string, AiItem> => Object.fromEntries(ITEMS.map((i) => {
  const d = w.items[i.key];
  // 추천 제품 가운데 대여 목록에도 있는 것
  const same = productsOf(i.key, d).filter((p) => p.slug && (p.level === 'name' || p.level === 'version')).map((p) => {
    const ids = [...new Set(p.hits.map((h) => h.place))];
    return { slug: p.slug!, where: `${placeName(findPlace(ids[0])!)}${ids.length > 1 ? ` 등 ${ids.length}곳` : ''}` };
  });
  return [i.key, {
    price: d.price, tips: d.tips, questions: d.questions, picks: d.picks, same,
    mentions: d.mentions.map((m) => ({ ...m, quote: cut(m.quote) })),
  }];
}));
