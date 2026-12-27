/** GenRank API 응답에서 화면에 쓸 숫자를 만든다. sync 스크립트와 서버가 함께 쓴다. */
import { ITEMS } from './items.mjs';

const BASE = 'https://www.genrank.com/api/v2';

export async function call(path, key, fetcher = fetch) {
  const res = await fetcher(`${BASE}${path}`, {
    headers: { authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(20000),
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`GenRank ${path.split('?')[0]} ${res.status}`);
  return res.json();
}

/** 가장 최근에 측정이 끝난 전국 회차의 주 */
export async function latestWeek(key, fetcher) {
  const { runs } = await call('/runs?language=ko', key, fetcher);
  const done = runs.filter((r) => r.status === 'completed' && r.scope === 'national').map((r) => r.week_start).sort();
  if (!done.length) throw new Error('GenRank: 측정이 끝난 주가 없음');
  return done.at(-1);
}

// "빌리브나인", "아이빌리브", "빌리지" 같은 이름은 빌리라는 말이 아니다.
const BORROW = /대여|렌탈|렌트(?!카)|빌려|빌리(?:는|세요|면|기|시|고)|빌릴|빌린/;

/** 빌리는 방법을 말한 문장. 없으면 null */
export function borrowSentence(text) {
  const plain = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/\[[\d,\s]+\]/g, '');
  const s = plain.split(/(?<=[.!?])\s+|\n+/).find((x) => BORROW.test(x));
  return s ? s.replace(/^[-#\s]+/, '').trim() : null;
}

/** "119,000원"처럼 원 단위까지 적힌 가격. "10만 원대" 같은 어림값과 5천 원 미만은 뺀다. */
export function exactPrices(text) {
  return [...text.matchAll(/(?<![\d,])(\d{1,3}(?:,\d{3})+)\s*원/g)].map((m) => Number(m[1].replaceAll(',', ''))).filter((n) => n >= 5000);
}

/** "4만 원대"처럼 가격대로 적힌 값. 예산을 되묻는 "(예: 5만 원대…)"는 뺀다. */
export function bandPrices(text) {
  return [...text.replace(/\(예[^)]*\)/g, '').matchAll(/(?<!\d[,.]?|[~∼-]\s*)(\d{1,3})만\s*원대/g)].map((m) => Number(m[1]) * 10000);
}

export function median(list) {
  if (!list.length) return null;
  const s = [...list].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

export function derive(bulk, week) {
  const bySlug = new Map(bulk.results.map((r) => [r.question.slug, r]));
  const items = {};
  for (const item of ITEMS) {
    const questions = [], mentions = [], prices = [], bands = [], named = new Map();
    let answers = 0;
    for (const slug of item.questions) {
      const r = bySlug.get(slug);
      if (!r || r.week_start !== week) continue; // 이번 주에 재지 않은 질문은 세지 않는다
      const names = new Map(r.models.map((m) => [m.model_id, m.name]));
      let n = 0;
      for (const a of r.responses) {
        if (a.status !== 'ok' || !a.response_text || a.week_start !== week) continue;
        n++;
        const quote = borrowSentence(a.response_text);
        if (quote) mentions.push({ slug, model: names.get(a.model_id) ?? a.model_id, quote });
        prices.push(...exactPrices(a.response_text));
        bands.push(...bandPrices(a.response_text));
        for (const e of new Map((a.entities ?? []).map((x) => [x.slug, x])).values()) {
          const seen = named.get(e.slug) ?? { name: e.name, slug: e.slug, answers: 0 };
          seen.answers++;
          named.set(e.slug, seen);
        }
      }
      answers += n;
      questions.push({ slug, text: r.question.text, answers: n });
    }
    if (prices.length < 5) prices.push(...bands); // 정확한 값이 모자랄 때만 가격대를 더한다
    items[item.key] = {
      questions, answers, mentions,
      price: prices.length >= 5 ? { median: median(prices), count: prices.length } : null,
      // 답에 나온 이름과 그 답의 개수. GenRank 순위가 아니다.
      named: [...named.values()].sort((a, b) => b.answers - a.answers || a.name.length - b.name.length || a.name.localeCompare(b.name, 'ko')).slice(0, 40),
    };
  }
  const all = Object.values(items);
  const answers = all.reduce((s, i) => s + i.answers, 0);
  if (!answers) throw new Error('GenRank: 답변이 비어 있음');
  return { week, answers, mentions: all.reduce((s, i) => s + i.mentions.length, 0), items };
}

/** 요청 1번으로 모든 물건의 한 주치를 받는다. */
export async function fetchWeek(key, week, fetcher) {
  const slugs = ITEMS.flatMap((i) => i.questions).join(',');
  const bulk = await call(`/questions/results?slugs=${slugs}&language=ko`, key, fetcher);
  return derive(bulk, week);
}

const norm = (s) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
/**
 * 대여 목록의 물품명에 AI 답에 나온 이름이 그대로 들어 있는 것
 * @param {{ name: string, slug: string, answers: number }[]} named
 * @param {string[]} models
 * @returns {{ name: string, slug: string, answers: number, model: string }[]}
 */
export function sameNames(named, models) {
  return named.flatMap((n) => {
    const key = norm(n.name);
    const model = key.length >= 3 && models.find((m) => norm(m).includes(key));
    return model ? [{ ...n, model }] : [];
  });
}
