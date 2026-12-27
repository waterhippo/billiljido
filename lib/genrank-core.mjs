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

const PRICE = /(?<![\d,.~∼-])(?:\d{1,3}(?:,\d{3})+\s*원대?|\d{1,3}만\s*(?:\d천\s*)?원대?)(?!\s*(?:이하|미만|이상|초과))/;
const norm = (s) => s.toLowerCase().replace(/[^0-9a-z가-힣]/g, '');
const plainText = (s) => s.replace(/\(\[[^\]]*\]\([^)]*\)\)/g, '').replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\[[\d,\s]+\]/g, '').replace(/[*_`\\]/g, '');
const bare = (s) => s.replace(/^[\s#>•·-]+/, '').replace(/^\d+[.)]\s*/, '').trim();

/**
 * 답에서 이 이름을 설명한 한 줄과 거기 적힌 값. 다른 제품이 섞인 줄과 표는 쓰지 않는다.
 * "이름: 설명", "이름은 설명", "쓰임새: 이름" 다음 줄의 설명, 이 세 가지 모양만 읽는다.
 * @param {string} text @param {string} name @param {string[]} others
 * @returns {{ text: string, price: string | null } | null}
 */
export function reasonFor(text, name, others = []) {
  const key = norm(name), rivals = others.map(norm).filter((o) => o && !key.includes(o));
  const mixed = (s) => rivals.some((o) => norm(s).includes(o));
  const lines = plainText(text).split('\n').map(bare).filter(Boolean);
  for (const [i, line] of lines.entries()) {
    const at = line.toLowerCase().indexOf(name.toLowerCase());
    if (at < 0 || line.includes('|') || mixed(line) || (at > 0 && !/[:：—–-]\s*$/.test(line.slice(0, at)))) continue;
    const rest = line.slice(at + name.length).replace(/^\s*\([^)]*\)/, '');
    let why = rest.match(/^\s*[:：—–-]\s*(.+)$/)?.[1] ?? rest.match(/^\s[가-힣 ]{2,10}\s*[:：—–]\s*(.+)$/)?.[1] ?? rest.match(/^[은는]\s+(.+)$/)?.[1];
    if (!why && rest.trim().length < 4 && lines[i + 1] && !mixed(lines[i + 1]) && !lines[i + 1].includes('|')) why = lines[i + 1];
    why = why?.replace(/^(?:주요\s*)?(?:특징|장점|추천\s*이유|이유|설명)\s*[:：]\s*/, '').trim();
    if (!why || why.length < 12 || !/[가-힣]{2}/.test(why) || /[:：]$/.test(why)) continue;
    const first = why.split(/(?<=[^\d][.!?])\s+/).reduce((s, x) => (s.length < 25 ? `${s} ${x}`.trim() : s), '');
    if (!/[.!]$/.test(first) || /제가|https?:|\[/.test(first)) continue; // 상품명이나 링크, 답한 AI의 혼잣말
    return { text: first.length > 90 ? `${first.slice(0, 90).trim()}…` : first, price: `${line} ${why}`.match(PRICE)?.[0] ?? null };
  }
  return null;
}

/** 이번 주 횟수를 앞선 3주의 평균과 견준다. 한 번 넘게 차이 날 때만 말한다. */
export function trendOf(now, month) {
  const before = (month - now) / 3;
  return month === now ? 'new' : now - before > 1 ? 'up' : before - now > 1 ? 'down' : null;
}

const GUIDE = /(?:구매|구입|선택|고르|고를|살 때|사기 전).{0,14}(?:팁|기준|포인트|체크|방법|요령|법|확인|보세요|가이드)/;
/** 답의 "고르는 기준" 부분에서 "이름: 설명" 줄만 뽑는다 */
export function tipsOf(text) {
  const out = []; let on = false;
  for (const raw of plainText(text).split('\n')) {
    if (!raw.trim()) continue;
    const line = bare(raw), listed = /^\s*(?:[-*•·]|\d+[.)])\s/.test(raw.replace(/\*\*/g, ''));
    const m = line.match(/^([가-힣A-Za-z0-9 ·/,()]{2,22})\s*[:：]\s*(.{15,})$/);
    if (on && listed && m) {
      const s = m[2].split(/(?<=[^\d][.!?])\s+/).reduce((a, x) => (a.length < 28 ? `${a} ${x}`.trim() : a), '');
      if (/[.!]$/.test(s) && s.length <= 110 && !/제가|https?:|\[|\|/.test(s)) out.push({ title: m[1].trim(), text: s });
    } else if (!listed || GUIDE.test(line)) on = GUIDE.test(line) && line.length < 60;
  }
  return out;
}

// 물건을 파는 곳이지 고를 제품이 아니다
const SHOPS = new Set(['당근', '당근마켓', '쿠팡', '네이버', '중고나라', '번개장터']);
/** 이번 주 답에 나온 브랜드·제품을 최근 4주 동안 나온 횟수 순으로. GenRank 순위나 판매량이 아니다. */
export function picksOf(results, week) {
  const all = new Map(); let of = 0;
  for (const r of results) {
    const names = new Map((r.entities ?? []).map((e) => [e.id, e])), months = new Map(), trials = new Map(), voices = new Map();
    for (const c of r.cells_4w?.cells ?? []) {
      months.set(c.entity_id, (months.get(c.entity_id) ?? 0) + c.mentions);
      if (c.mentions) voices.set(c.entity_id, [...(voices.get(c.entity_id) ?? []), c.model_id]);
      trials.set(c.entity_id, (trials.get(c.entity_id) ?? 0) + c.trials);
    }
    of += Math.max(0, ...trials.values());
    for (const [id, n] of months) {
      const e = names.get(id);
      if (!e || !n || SHOPS.has(e.name)) continue;
      const p = all.get(e.slug) ?? { name: e.name, slug: e.slug, month: 0, now: 0, ai: [], why: null };
      p.month += n; p.ai = [...new Set([...p.ai, ...(voices.get(id) ?? [])])]; all.set(e.slug, p);
    }
    for (const a of r.responses) {
      if (a.status !== 'ok' || !a.response_text || a.week_start !== week) continue;
      const list = [...new Map((a.entities ?? []).map((e) => [e.slug, e])).values()];
      for (const e of list) {
        const p = all.get(e.slug);
        if (!p) continue;
        p.now++;
        const why = p.why?.price ? null : reasonFor(a.response_text, e.name, list.filter((o) => o.slug !== e.slug).map((o) => o.name));
        if (why && (!p.why || why.price)) p.why = { ...why, model: r.models.find((m) => m.model_id === a.model_id)?.name ?? a.model_id, slug: r.question.slug };
      }
    }
  }
  return { of, list: [...all.values()].filter((p) => p.now > 0).sort((a, b) => b.month - a.month || b.now - a.now || Number(!!b.why) - Number(!!a.why) || a.name.localeCompare(b.name, 'ko')).slice(0, 10)
    .map(({ ai, ...p }) => ({ ...p, ai: ai.length, trend: trendOf(p.now, p.month) })) };
}

/** 첫 질문과 AI마다 먼저 말한 이름. 대화창으로 보여 준다 */
export function chatOf(r, week) {
  if (!r || r.week_start !== week) return null;
  const replies = r.responses.filter((a) => a.status === 'ok' && a.response_text && a.week_start === week).map((a) => {
    const names = [...new Map((a.entities ?? []).filter((e) => !SHOPS.has(e.name)).sort((x, y) => (x.rank ?? 99) - (y.rank ?? 99)).map((e) => [e.slug, e.name])).values()];
    return { ai: a.model_id, names: names.slice(0, 3), more: Math.max(0, names.length - 3), borrow: !!borrowSentence(a.response_text) };
  });
  return { slug: r.question.slug, text: r.question.text, replies };
}

const quartile = (list, q) => [...list].sort((a, b) => a - b)[Math.round((list.length - 1) * q)];
/** 답마다 하나씩 돌아가며 주제가 겹치지 않게 3개까지 */
function spread(groups) {
  const topic = (s) => norm(s).replace(/확인하기|확인|기준|고려|필수|선택/g, '').slice(0, 2);
  const seen = new Set(), out = [];
  for (const i of [0, 1]) for (const g of groups) {
    const t = g[i], k = t && topic(t.title);
    if (t && !seen.has(k) && out.length < 3) { seen.add(k); out.push(t); }
  }
  return out;
}

export function derive(bulk, week) {
  const bySlug = new Map(bulk.results.map((r) => [r.question.slug, r]));
  const items = {};
  for (const item of ITEMS) {
    const questions = [], tips = [], mentions = [], prices = [], bands = [], named = new Map();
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
        tips.push(tipsOf(a.response_text).slice(0, 2).map((t) => ({ ...t, model: names.get(a.model_id) ?? a.model_id, slug })));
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
      picks: picksOf(item.questions.map((s) => bySlug.get(s)).filter((r) => r?.week_start === week), week),
      price: prices.length >= 5 ? { median: median(prices), count: prices.length, low: quartile(prices, 0.25), high: quartile(prices, 0.75), list: [...prices].sort((a, b) => a - b) } : null,
      tips: spread(tips), chat: chatOf(bySlug.get(item.questions[0]), week),
      // 답에 나온 이름과 그 답의 개수. GenRank 순위가 아니다.
      named: [...named.values()].sort((a, b) => b.answers - a.answers || a.name.length - b.name.length || a.name.localeCompare(b.name, 'ko')).slice(0, 40),
    };
  }
  const all = Object.values(items);
  const answers = all.reduce((s, i) => s + i.answers, 0);
  if (!answers) throw new Error('GenRank: 답변이 비어 있음');
  return { week, panel: Math.max(...bulk.results.map((r) => r.models.length)), answers, mentions: all.reduce((s, i) => s + i.mentions.length, 0), items };
}

/** 요청 1번으로 모든 물건의 한 주치를 받는다. */
export async function fetchWeek(key, week, fetcher) {
  const slugs = ITEMS.flatMap((i) => i.questions).join(',');
  const bulk = await call(`/questions/results?slugs=${slugs}&language=ko`, key, fetcher);
  return derive(bulk, week);
}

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
