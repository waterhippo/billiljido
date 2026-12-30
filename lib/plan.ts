import { cut } from './ai-text';
import { combosFor } from './combo.mjs';
import { ITEMS, PLACES, REGIONS, findItem, findPlace, findRegion, type Place } from './data';
import type { ItemWeek, Lead, Tip, Week, Why } from './genrank';
import { josa } from './ko.mjs';
import { compare } from './receipt.mjs';
import { LEVELS, bestFinding, matchesOf } from './match.mjs';
import { SITUATIONS } from './situations.mjs';

export type Level = 'name' | 'version' | 'brand' | 'tip' | 'use';
/** 답에 나온 제품(또는 고르는 기준)과, 그것을 찾은 대여처 전부 */
export type Product = { name: string; slug: string | null; answers: number; why: Why | null; level: Level; hits: { place: string; model: string; level: Level }[] };
export type PlanItem = {
  key: string; answers: number; /** 답에 나온 이름의 수 */ named: number; questions: { slug: string; text: string }[]; products: Product[]; tips: Tip[]; mentions: ItemWeek['mentions'];
  /** 답에는 나왔지만 대여 목록에는 없는 이름 */
  absent: { name: string; slug: string; answers: number; why: Why | null }[];
  price: ItemWeek['price'];
  /** 최근 4주 AI 답에 나온 횟수. GenRank 주소 이름(slug)마다 */
  month: Record<string, number>;
  /** 공구 세트만: 답이 세트에 든 공구로 말한 이름 */
  parts?: ItemWeek['parts'];
};
export type Situation = (typeof SITUATIONS)[number];
/** 피드의 글 하나가 다루는 것: 상황(물건 여럿)이나 물건 하나 */
export type Topic = { key: string; name: string; hook: string; bridge: string; items: string[]; later: string[]; path: string };
export const topicOf = (s: Situation): Topic => ({ ...s, items: [...s.items], later: [...s.later], path: `/plan/${s.key}` });

/**
 * 물건 글: 그 물건을 물은 질문마다 하나. 그 질문의 답에서 가장 많이 나온 제품으로 말을 연다.
 * 질문별로 센 값이 있으면 그 질문의 답만 센다. 없는 예전 자료에서는 질문 전체의 답을 세고 범위(scope)를 밝힌다.
 * 맨 앞이 대표 질문(그 말을 한 답의 비율이 가장 높은 질문, 같으면 사는 값을 견줄 수 있는 질문)이다.
 */
/** 그 질문만의 집계. 질문별 값이 없으면 전체 */
export const scoped = (d: ItemWeek, slug?: string): ItemWeek => (slug && d.byQuestion?.[slug]) || d;
export function itemTopic(key: string, w: Week): { topic: Topic; lead: Lead; leads: Lead[] } | null {
  const d = w.items[key], item = findItem(key)!;
  if (!d?.answers || !d.questions.length) return null;
  const leads = d.questions.map((q): Lead => {
    const own = d.byQuestion?.[q.slug], x = own ?? d;
    // 그 질문의 답에서 설명과 함께 나온 이름이 먼저. 질문별 값이 있으면 가장 많은 답에 나온 이름으로 말한다
    const top = x.named.find((n) => n.why?.slug === q.slug), tip = x.tips.find((t) => t.slug === q.slug), said = x.mentions.find((m) => m.slug === q.slug);
    const quotes = top ? [{ model: top.why!.model, text: `${top.name}: ${top.why!.text}` }] : tip ? [{ model: tip.model, text: `${tip.title}: ${tip.text}` }] : said ? [{ model: said.model, text: cut(said.quote) }] : [];
    const name = own ? x.named[0] : top ?? d.named[0];
    return { slug: q.slug, text: q.text, week: w.week, answers: x.answers, said: name ? name.answers : x.answers, ...(!own && d.questions.length > 1 && { scope: `${item.name} 질문 ${d.questions.length}개의 ` }), say: name ? `${josa(name.name, '을', '를')} 말했어요` : `${josa(item.name, '을', '를')} 물은 질문에 답했어요`, quotes };
  }).sort((a, b) => b.said / b.answers - a.said / a.answers || b.said - a.said || Number(!!scoped(d, b.slug).price) - Number(!!scoped(d, a.slug).price));
  return {
    topic: { key: `item-${key}`, name: item.name, hook: `${item.name}, 꼭 사야 할까요?`, bridge: '', items: [key], later: [], path: `/item/${key}` },
    lead: leads[0], leads,
  };
}

const near = (level: Level) => LEVELS.length - 1 - LEVELS.indexOf(level);
export const productsOf = (key: string, d: ItemWeek) => matchesOf(key, d, PLACES) as Product[];

/** slug를 주면 그 질문의 답만으로 제품, 가격, 기준을 만든다 */
export function planItem(key: string, w: Week, slug?: string): PlanItem {
  const d = scoped(w.items[key], slug), products = productsOf(key, d), hit = new Set(products.map((p) => p.name));
  return {
    key, answers: d.answers, named: d.named.length, questions: d.questions, products, month: Object.fromEntries(d.picks.flatMap((p) => (p.month != null ? [[p.slug, p.month]] : []))), tips: d.tips, price: d.price, ...(d.parts?.parts.length && { parts: d.parts }),
    mentions: d.mentions.map((m) => ({ ...m, quote: cut(m.quote) })),
    absent: d.named.filter((n) => n.why && !hit.has(n.name)).slice(0, 3).map((n) => ({ ...n, slug: n.slug! })),
  };
}

/** 대여처마다 물건마다 가장 가까운 일치 */
export function closeness(items: PlanItem[], favor: Record<string, string> = {}) {
  const best = new Map<string, { product: Product; model: string; level: Level }>(), names = new Map<string, Set<string>>();
  for (const i of items) for (const p of i.products) for (const h of p.hits) {
    const id = `${h.place}/${i.key}`, old = best.get(id);
    if (h.level === 'name') names.set(id, (names.get(id) ?? new Set()).add(h.model));
    const wins = (x: { product: Product; level: Level }) => (favor[i.key] === x.product.name ? 10 : 0) + near(x.level);
    if (!old || wins({ product: p, level: h.level }) > wins(old)) best.set(id, { product: p, model: h.model, level: h.level });
  }
  const at = (place: string, key: string) => best.get(`${place}/${key}`) ?? null;
  /** AI가 말한 이름 그대로 등록된 물건의 수. 가까운 정도가 같으면 이것이 많은 곳이 먼저다 */
  const same = (place: string, key: string) => names.get(`${place}/${key}`)?.size ?? 0;
  // 공구 세트는 세트가 있는 곳, 그다음 AI가 말한 공구를 낱개로 많이 갖춘 곳이 먼저다
  const said = items.find((i) => i.parts)?.parts!.parts.map((x) => x.key) ?? [];
  const tools = (p: Place, key: string) => { const s = p.items[key]; return s?.parts ? (s.models.length ? 0.5 : 0) + said.filter((k) => s.parts![k] != null).length / 50 : 0; };
  const score = (p: Place, key: string) => { const b = at(p.id, key); return (b ? near(b.level) + (favor[key] === b.product.name ? 10 : 0) + same(p.id, key) / 100 : 0) + tools(p, key); };
  return { at, score, same };
}

export type Combo = { id: string; places: Place[]; assign: Record<string, string>; solved: string[]; missing: string[]; order: number[]; fees: { low: number; high: number; known: string[]; unknown: string[]; year: { key: string; place: string; fee: number }[] } };
export const findCombos = (places: Place[], keys: string[], score: (p: Place, k: string) => number) => combosFor(places, keys, score) as { singles: Combo[]; pairs: Combo[] };

/** 위치를 모를 때 먼저 보여 주는 시도 */
export const HOME = '서울';
/** 그 물건들을 빌려주는 시도. 서울이 먼저, 그다음은 빌릴 수 있는 시군구가 많은 순, 같으면 빌려주는 곳이 많은 순 */
export function sidosWith(keys: string[]) {
  const count = new Map<string, { regions: Set<string>; places: number }>();
  for (const p of PLACES) {
    if (!keys.some((k) => p.items[k])) continue;
    for (const sido of new Set(p.regions.map((r) => findRegion(r)!.sido))) {
      const c = count.get(sido) ?? { regions: new Set<string>(), places: 0 };
      for (const r of p.regions) if (findRegion(r)!.sido === sido) c.regions.add(r);
      c.places += 1; count.set(sido, c);
    }
  }
  return [...count].sort(([a, x], [b, y]) => Number(b === HOME) - Number(a === HOME) || y.regions.size - x.regions.size || y.places - x.places).map(([sido]) => sido);
}

/**
 * 지역을 고르기 전에 보여 줄 예. 서울에서 찾고, 서울에 없으면 빌릴 수 있는 지역이 가장 많은 시도에서 찾는다.
 * 그 안에서는 가장 많이 해결하는 곳. 같으면 AI가 말한 제품이 여럿(셋 이상) 있는 곳, 요금을 아는 곳 순
 */
export function startOf(s: Pick<Topic, 'items' | 'later'>, items: PlanItem[]) {
  const keys = s.items.filter((k) => !s.later.some((l) => l === k)), { score, same } = closeness(items);
  const [sido] = sidosWith(keys), inSido = (r: string) => findRegion(r)!.sido === sido;
  const count = (c: Combo) => c.solved.reduce((n, k) => n + same(c.places[0].id, k), 0), many = (c: Combo) => (count(c) > 2 ? count(c) : 0);
  const [combo] = findCombos(PLACES.filter((p) => p.regions.some(inSido) && keys.some((k) => p.items[k])), keys, score).singles
    .sort((a, b) => b.solved.length - a.solved.length || many(b) - many(a) || b.fees.known.length - a.fees.known.length || count(b) - count(a));
  if (!combo) return null;
  return { region: combo.places[0].regions.find(inSido)!, place: combo.places[0], solved: combo.solved.length, total: keys.length, keys: combo.solved, fees: combo.fees };
}

/** 한 곳에서 빌릴 물건들의 값 */
export const costOf = (keys: string[], prices: Record<string, number | null>, place: (key: string) => Place) => compare(keys.map((key) => ({ key, price: prices[key] ?? null, fee: place(key).items[key].fee })));
export type Cost = ReturnType<typeof costOf>;

/** 그 지역에서 준비물을 가장 많이 빌릴 수 있는 한 곳 */
export const topPlace = (region: string, keys: string[], score: (p: Place, k: string) => number = () => 0) => findCombos(PLACES.filter((p) => p.regions.includes(region) && keys.some((k) => p.items[k])), keys, score).singles[0]?.places[0] ?? null;

/** 근거가 있는 상황만 보여 준다 */
export const situationsOf = (w: Week) => SITUATIONS.filter((s) => w.leads[s.key] && s.items.every((k) => w.items[k]?.answers > 0));

/** 그 발견이 이 주제의 물건이면 상세에서 이름끼리 이어 보여 준다 */
export function matchOf(w: Week, items: readonly string[]) {
  const f = findingOf(w);
  return f && items.includes(f.item.key) ? { rows: f.rows, place: f.place.id, item: f.item.key, answers: f.week.answers } : null;
}
export type Match = NonNullable<ReturnType<typeof matchOf>>;

/** 이번 주 발견: 답에 나온 제품을 한 곳에서 가장 많이 찾은 사례 */
export function findingOf(w: Week) {
  const f = bestFinding(ITEMS.map((i) => ({ key: i.key, products: productsOf(i.key, w.items[i.key]) })));
  if (!f) return null;
  const situation = SITUATIONS.find((s) => s.items.includes(f.item))!;
  return { ...(f as { rows: { name: string; answers: number; model: string }[] }), item: findItem(f.item)!, place: findPlace(f.place)!, situation, week: w.items[f.item] };
}
export const itemsOfRegion = (region: string, keys: string[]) => keys.filter((k) => PLACES.some((p) => p.items[k] && p.regions.includes(region)));
export const regionsWith = (keys: string[]) => REGIONS.filter((r) => itemsOfRegion(r.key, keys).length > 0);
