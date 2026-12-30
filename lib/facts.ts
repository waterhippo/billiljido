import { ITEMS, PLACES, findRegion, fullName } from './data';
import type { Week } from './genrank';
import { HOME_URL, questionUrl } from './links';
import { findingOf, productsOf } from './plan';
import { won } from './verdict.mjs';

/** 첫 화면의 "이번 주에 찾은 것" 한 줄. href: 근거가 펼쳐지는 화면, src: 그 숫자가 나온 GenRank.com 질문 */
export type Fact = { key: string; text: string; href: string; src: string };

/** 요금이 무료라고 확인된 곳 */
const free = (key: string) => PLACES.filter((p) => { const per = p.items[key]?.fee?.per; return per && per.every((v) => v === 0); }).length;

/**
 * AI 답과 대여 목록을 맞대야만 나오는 사실. 숫자는 모두 그 주의 답과 대여 목록에서 센다.
 * 1. AI는 빌리라고 거의 말하지 않는데, 물건은 공공 대여처에 있다
 * 2. AI 답에 적힌 사는 값과, 무료로 빌려주는 곳의 수
 * 3. AI가 말한 이름 가운데 대여 목록에 같은 이름으로 있는 것
 */
export function factsOf(w: Week): Fact[] {
  const facts: Fact[] = [], have = ITEMS.filter((i) => PLACES.some((p) => p.items[i.key]));
  const said = ITEMS.flatMap((i) => w.items[i.key]?.mentions ?? [])[0];
  if (w.answers > 0 && w.mentions * 5 < w.answers && have.length) facts.push({
    key: 'rent', href: '/about', src: said ? questionUrl(said.slug) : HOME_URL,
    text: `AI 답 ${w.answers}개 중 빌리라고 말한 답은 ${w.mentions}개예요. 물은 물건 ${ITEMS.length}종은 ${have.length === ITEMS.length ? '모두' : `${have.length}종이`} 공공 대여처에 있어요`,
  });
  // 사는 값이 가장 큰 물건 가운데 무료로 빌려주는 곳이 있는 것
  // 질문마다 따로 센 값을 쓴다. 그 질문의 상세 화면에 같은 값이 나온다
  const [gap] = ITEMS.flatMap((i) => {
    const d = w.items[i.key], n = free(i.key);
    if (!d || !n) return [];
    const own = Object.entries(d.byQuestion ?? {}).flatMap(([slug, x]) => (x.price ? [{ slug, price: x.price }] : []));
    return (own.length ? own : d.price ? [{ slug: d.questions[0].slug, price: d.price }] : []).map((x) => ({ ...x, item: i, n, all: PLACES.filter((p) => p.items[i.key]).length }));
  }).sort((a, b) => b.price.median - a.price.median);
  if (gap) facts.push({
    key: 'price', href: `/q/${gap.slug}`, src: questionUrl(gap.slug),
    text: `${gap.item.name}: ${gap.price.from ? `AI 답 ${gap.price.from}개에` : 'AI 답에'} 적힌 값은 ${won(gap.price.median)}쯤인데, 빌려주는 ${gap.all}곳 중 ${gap.n}곳은 무료예요`,
  });
  const f = findingOf(w);
  if (f) {
    const named = ITEMS.reduce((n, i) => n + (w.items[i.key]?.named.length ?? 0), 0);
    const same = ITEMS.reduce((n, i) => n + productsOf(i.key, w.items[i.key]).filter((p) => p.hits.some((h) => h.level === 'name')).length, 0);
    facts.push({
      key: 'name', href: `/item/${f.item.key}`, src: questionUrl(f.week.questions[0].slug),
      text: `AI가 말한 제품 이름 ${named}개 중 ${same}개가 대여 목록에 있어요. ${f.item.name} ${f.rows.length}가지는 ${fullName(findRegion(f.place.regions[0])!)} 한 곳에 있어요`,
    });
  }
  return facts;
}
/** 다음 측정 주. 측정은 주마다 한 번이다 */
export function nextWeek(week: string) { const d = new Date(`${week}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 7); return d.toISOString().slice(0, 10); }
