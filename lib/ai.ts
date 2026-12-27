import { ITEMS, findRegion, fullName, placesFor } from './data';
import type { Week } from './genrank';
import { sameNames } from './genrank-core.mjs';

export type AiItem = {
  price: { median: number; count: number } | null; answers: number;
  mentions: { slug: string; model: string; quote: string }[];
  questions: { slug: string; text: string; answers: number }[];
  named: { name: string; slug: string; answers: number }[];
  same: { name: string; slug: string; where: string; model: string }[];
};
const cut = (s: string) => (s.length > 130 ? `${s.slice(0, 130)}…` : s);

/** 화면에 필요한 값만 브라우저로 보낸다 */
export const aiItems = (w: Week): Record<string, AiItem> => Object.fromEntries(ITEMS.map((i) => {
  const d = w.items[i.key];
  const same = new Map(placesFor(i.key).flatMap((p) => sameNames(d.named, p.items[i.key].models)
    .map((s) => [s.slug, { name: s.name, slug: s.slug, model: s.model.trim(), where: `${fullName(findRegion(p.regions[0])!)} ${p.name}` }] as const)));
  return [i.key, {
    price: d.price, answers: d.answers, questions: d.questions,
    mentions: d.mentions.map((m) => ({ ...m, quote: cut(m.quote) })),
    named: d.named.slice(0, 3), same: [...same.values()].slice(0, 5),
  }];
}));
