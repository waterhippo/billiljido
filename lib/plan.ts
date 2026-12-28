import { cut } from './ai-text';
import { combosFor } from './combo.mjs';
import { ITEMS, PLACES, REGIONS, findItem, findPlace, type Place } from './data';
import type { ItemWeek, Lead, Tip, Week, Why } from './genrank';
import { josa } from './ko.mjs';
import { feesText } from './receipt.mjs';
import { won } from './verdict.mjs';
import { LEVELS, bestFinding, matchesOf } from './match.mjs';
import { SITUATIONS } from './situations.mjs';

export type Level = 'name' | 'version' | 'brand' | 'tip' | 'use';
/** 답에 나온 제품(또는 고르는 기준)과, 그것을 찾은 대여처 전부 */
export type Product = { name: string; slug: string | null; answers: number; why: Why | null; level: Level; hits: { place: string; model: string; level: Level }[] };
export type PlanItem = {
  key: string; answers: number; questions: { slug: string; text: string }[]; products: Product[]; tips: Tip[]; mentions: ItemWeek['mentions'];
  /** 답에는 나왔지만 대여 목록에는 없는 이름 */
  absent: { name: string; slug: string; answers: number; why: Why | null }[];
  price: ItemWeek['price'];
};
export type Situation = (typeof SITUATIONS)[number];
/** 피드의 글 하나가 다루는 것: 상황(물건 여럿)이나 물건 하나 */
export type Topic = { key: string; name: string; hook: string; bridge: string; items: string[]; later: string[]; path: string };
export const topicOf = (s: Situation): Topic => ({ ...s, items: [...s.items], later: [...s.later], path: `/plan/${s.key}` });

/**
 * 물건 글: 그 물건을 물은 질문마다 하나. 그 질문의 답에서 가장 많이 나온 제품으로 말을 연다.
 * 답의 수는 그 물건을 물은 질문 전체의 답이다. 맨 앞이 대표 질문(가장 많이 나온 제품)이다.
 */
export function itemTopic(key: string, w: Week): { topic: Topic; lead: Lead; leads: Lead[] } | null {
  const d = w.items[key], item = findItem(key)!;
  if (!d?.answers || !d.questions.length) return null;
  const leads = d.questions.map((q): Lead => {
    const top = d.named.find((n) => n.why?.slug === q.slug), tip = d.tips.find((t) => t.slug === q.slug), said = d.mentions.find((m) => m.slug === q.slug);
    const quotes = top ? [{ model: top.why!.model, text: `${top.name}: ${top.why!.text}` }] : tip ? [{ model: tip.model, text: `${tip.title}: ${tip.text}` }] : said ? [{ model: said.model, text: cut(said.quote) }] : [];
    const name = top ?? d.named[0];
    return { slug: q.slug, text: q.text, week: w.week, answers: d.answers, said: name ? name.answers : d.answers, say: name ? `${josa(name.name, '을', '를')} 말했어요` : `${josa(item.name, '을', '를')} 추천했어요`, quotes };
  }).sort((a, b) => b.said - a.said);
  return {
    topic: { key: `item-${key}`, name: item.name, hook: `${item.name}, 꼭 사야 할까요?`, bridge: `사기 전에, ${josa(item.name, '을', '를')} 빌려주는 곳을 공공 대여 목록에서 찾아봤어요.`, items: [key], later: [], path: `/item/${key}` },
    lead: leads[0], leads,
  };
}

const near = (level: Level) => LEVELS.length - 1 - LEVELS.indexOf(level);
export const productsOf = (key: string, d: ItemWeek) => matchesOf(key, d, PLACES) as Product[];

export function planItem(key: string, w: Week): PlanItem {
  const d = w.items[key], products = productsOf(key, d), hit = new Set(products.map((p) => p.name));
  return {
    key, answers: d.answers, questions: d.questions, products, tips: d.tips, price: d.price,
    mentions: d.mentions.map((m) => ({ ...m, quote: cut(m.quote) })),
    absent: d.named.filter((n) => n.why && !hit.has(n.name)).slice(0, 3).map((n) => ({ ...n, slug: n.slug! })),
  };
}

/** 대여처마다 물건마다 가장 가까운 일치 */
export function closeness(items: PlanItem[], favor: Record<string, string> = {}) {
  const best = new Map<string, { product: Product; model: string; level: Level }>();
  for (const i of items) for (const p of i.products) for (const h of p.hits) {
    const id = `${h.place}/${i.key}`, old = best.get(id);
    const wins = (x: { product: Product; level: Level }) => (favor[i.key] === x.product.name ? 10 : 0) + near(x.level);
    if (!old || wins({ product: p, level: h.level }) > wins(old)) best.set(id, { product: p, model: h.model, level: h.level });
  }
  const at = (place: string, key: string) => best.get(`${place}/${key}`) ?? null;
  const score = (p: Place, key: string) => { const b = at(p.id, key); return b ? near(b.level) + (favor[key] === b.product.name ? 10 : 0) : 0; };
  return { at, score };
}

export type Combo = { id: string; places: Place[]; assign: Record<string, string>; solved: string[]; missing: string[]; order: number[]; fees: { low: number; high: number; known: string[]; unknown: string[]; year: { key: string; place: string; fee: number }[] } };
export const findCombos = (places: Place[], keys: string[], score: (p: Place, k: string) => number) => combosFor(places, keys, score) as { singles: Combo[]; pairs: Combo[] };

/** 지역을 고르기 전에 보여 줄 예: 가장 많이 해결하는 곳. 같으면 이름까지 같은 제품이 있는 곳, 요금을 아는 곳 순 */
export function startOf(s: Pick<Topic, 'items' | 'later'>, items: PlanItem[]) {
  const keys = s.items.filter((k) => !s.later.some((l) => l === k)), { score, at } = closeness(items);
  const exact = (c: Combo) => c.solved.filter((k) => at(c.places[0].id, k)?.level === 'name').length;
  const [combo] = findCombos(PLACES.filter((p) => keys.some((k) => p.items[k])), keys, score).singles
    .sort((a, b) => b.solved.length - a.solved.length || exact(b) - exact(a) || b.fees.known.length - a.fees.known.length);
  if (!combo) return null;
  return { region: combo.places[0].regions[0], place: combo.places[0], solved: combo.solved.length, total: keys.length, keys: combo.solved, fees: combo.fees };
}

/** 사면 얼마, 빌리면 얼마. 빌릴 수 있는 물건끼리만 견준다 */
export function versusOf(items: PlanItem[], solved: string[], fees: Combo['fees'] | null, where: string) {
  const priced = items.filter((i) => solved.includes(i.key) && i.price), sum = priced.reduce((n, i) => n + i.price!.median, 0);
  return {
    buy: priced.length ? `약 ${won(sum)}` : null,
    buyNote: !solved.length ? '견줄 물건이 없어요' : !priced.length ? 'AI 답에 가격이 적히지 않았어요' : `AI 답에 적힌 가격의 가운데값${priced.length < solved.length ? `, ${solved.length}개 중 ${priced.length}개만 알아요` : ''}`,
    rent: fees ? (feesText(fees) as string | null) : null,
    // 막대로 견줄 값: 둘 다 알 때만
    bar: priced.length && fees?.known.length ? { buy: sum, low: fees.low, high: fees.high } : null,
    rentNote: fees ? `${where}, 한 번 빌릴 때${fees.unknown.length && fees.known.length ? `. ${fees.unknown.length}개는 전화로 확인` : ''}` : '이 지역에는 빌릴 곳이 없어요',
  };
}

/** 근거가 있는 상황만 보여 준다 */
export const situationsOf = (w: Week) => SITUATIONS.filter((s) => w.leads[s.key] && s.items.every((k) => w.items[k]?.answers > 0));

/** 이번 주 발견: 답에 나온 제품을 한 곳에서 가장 많이 찾은 사례 */
export function findingOf(w: Week) {
  const f = bestFinding(ITEMS.map((i) => ({ key: i.key, products: productsOf(i.key, w.items[i.key]) })));
  if (!f) return null;
  const situation = SITUATIONS.find((s) => s.items.includes(f.item))!;
  return { ...(f as { rows: { name: string; answers: number; model: string }[] }), item: findItem(f.item)!, place: findPlace(f.place)!, situation, week: w.items[f.item] };
}
export const itemsOfRegion = (region: string, keys: string[]) => keys.filter((k) => PLACES.some((p) => p.items[k] && p.regions.includes(region)));
export const regionsWith = (keys: string[]) => REGIONS.filter((r) => itemsOfRegion(r.key, keys).length > 0);
