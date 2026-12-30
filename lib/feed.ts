import type { Lead, Week } from './genrank';
import { closeness, itemTopic, planItem, regionsWith, situationsOf, startOf, topPlace, topicOf, type Topic } from './plan';
import { ITEMS } from './items.mjs';

/** 목록의 한 줄: GenRank 질문 하나와, 그 답에 나온 준비물. also: 같은 질문을 다루는 물건 상세 */
export type Post = { href: string; cats: string[]; topic: string; lead: Pick<Lead, 'slug' | 'text' | 'week' | 'answers' | 'said' | 'say' | 'scope'>; also?: string };
/** 준비물 묶음. tops: 이름이 가까운 곳을 먼저 고르느라 기본 순서와 달라진 지역만 적는다 */
export type Kit = { keys: string[]; prices: Record<string, number | null>; start: string; tops: Record<string, string> };

/** 근거가 센 상황부터. 목록의 첫 줄과 PC의 첫 상세가 같은 순서를 쓴다 */
export function orderOf(w: Week) {
  const strength = (l: Lead) => l.said / l.answers;
  return situationsOf(w).sort((a, b) => strength(w.leads[b.key]) - strength(w.leads[a.key]) || w.leads[b.key].answers - w.leads[a.key].answers);
}

function kitOf(topic: Topic, w: Week, slug?: string): Kit | null {
  const items = topic.items.map((k) => planItem(k, w, slug)), start = startOf(topic, items);
  if (!start) return null;
  const keys = topic.items.filter((k) => !topic.later.includes(k)), { score } = closeness(items), tops: Kit['tops'] = {};
  for (const r of regionsWith(keys)) { const best = topPlace(r.key, keys, score)!; if (best.id !== topPlace(r.key, keys)!.id) tops[r.key] = best.id; }
  return { keys, prices: Object.fromEntries(items.map((i) => [i.key, i.price?.median ?? null])), start: start.region, tops };
}

/** 상황마다 대표 질문을 한 번씩 먼저, 그다음 물건 질문 */
export function feedOf(w: Week) {
  const situations = orderOf(w), used = new Set(situations.map((s) => w.leads[s.key].slug)), kits: Record<string, Kit> = {}, posts: Post[] = [];
  // 물건 질문은 질문마다 준비물 묶음을 따로 둔다. 가격과 가까운 제품이 질문마다 다르다
  const add = (topic: Topic, lead: Lead, href: string, cats: string[], own = false) => {
    const id = own ? `${topic.key}:${lead.slug}` : topic.key, kit = (kits[id] ??= kitOf(topic, w, own ? lead.slug : undefined)!);
    if (!kit) return void delete kits[id];
    const { slug, text, week, answers, said, say, scope } = lead;
    posts.push({ href, cats, topic: id, lead: { slug, text, week, answers, said, say, scope } });
  };
  for (const s of situations) add(topicOf(s), w.leads[s.key], `/plan/${s.key}`, [s.key]);
  for (const i of ITEMS) {
    const t = itemTopic(i.key, w), cats = situations.filter((s) => s.items.some((k) => k === i.key)).map((s) => s.key);
    // 상황에 이미 쓴 질문은 두 번 싣지 않는다
    if (t && used.has(t.lead.slug)) posts.find((p) => p.lead.slug === t.lead.slug)!.also = `/item/${i.key}`;
    if (t && cats.length) for (const l of t.leads) if (!used.has(l.slug)) add(t.topic, l, l === t.lead ? `/item/${i.key}` : `/q/${l.slug}`, cats, true);
  }
  return { posts, kits, cats: situations.map((s) => ({ key: s.key, name: s.name })) };
}
