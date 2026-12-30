/** GenRank API 응답에서 화면에 쓸 숫자를 만든다. sync 스크립트와 서버가 함께 쓴다. */
import { ITEMS } from './items.mjs';
import { BORROW, LEADS } from './leads.mjs';
import { brandOf } from './match.mjs';
import { partsSaid } from './parts.mjs';

const BASE = 'https://www.genrank.com/api/v2';

async function call(path, key, fetcher = fetch) {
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


/** 빌리는 방법을 말한 문장. 없으면 null */
export function borrowSentence(text) {
  const plain = text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\*\*/g, '').replace(/\[[\d,\s]+\]/g, '');
  const s = plain.split(/(?<=[.!?])\s+|\n+/).find((x) => BORROW.test(x));
  return s ? s.replace(/^[-#\s]+/, '').trim() : null;
}

/**
 * "119,000원"처럼 원 단위까지 적힌 가격. "10만 원대" 같은 어림값과 5천 원 미만은 뺀다.
 * "37만 9,900원"은 379,900원으로 읽는다. 범위의 끝("1,000원~5,000원")과 치르지 않는 "정가"는 세지 않고,
 * 한 줄에 같은 값이 두 번 적혀 있으면 한 번만 센다.
 */
export function exactPrices(text) {
  return text.split('\n').flatMap((line) => [...new Set([...line.matchAll(/(?<![\d,])(?:(\d{1,3})만\s*)?(\d{1,3}(?:,\d{3})+)\s*원/g)].flatMap((m) => {
    const before = line.slice(0, m.index);
    if (/(?:[~∼]|[\d원대]\s*[-–])\s*$/.test(before) || /정가\s*(?:는|가|은|이)?\s*$/.test(before)) return [];
    return [Number(m[1] ?? 0) * 10000 + Number(m[2].replaceAll(',', ''))];
  }))]).filter((n) => n >= 5000);
}

/** "4만 원대"처럼 가격대로 적힌 값. 예산을 되묻는 "(예: 5만 원대…)"와 예산을 말하는 문장은 뺀다. */
export function bandPrices(text) {
  const said = text.replace(/\(예[^)]*\)/g, '').split(/\n|(?<=[.!?])\s+/).filter((s) => !/예산/.test(s)).join('\n');
  return [...said.matchAll(/(?<!\d[,.]?|[~∼-]\s*)(\d{1,3})만\s*원대/g)].map((m) => Number(m[1]) * 10000);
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
  const all = new Map();
  for (const r of results) {
    const names = new Map((r.entities ?? []).map((e) => [e.id, e]));
    for (const c of r.cells_4w?.cells ?? []) {
      const e = names.get(c.entity_id);
      if (!e || !c.mentions || SHOPS.has(e.name)) continue;
      const p = all.get(e.slug) ?? { name: e.name, slug: e.slug, month: 0, now: 0, why: null };
      p.month += c.mentions; all.set(e.slug, p);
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
  return [...all.values()].filter((p) => p.now > 0).sort((a, b) => b.month - a.month || b.now - a.now || Number(!!b.why) - Number(!!a.why) || a.name.localeCompare(b.name, 'ko')).slice(0, 10)
    .map(({ name, slug, why, month, now }) => ({ name, slug, why, month, now }));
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

/**
 * 상황마다 말을 여는 질문: 답의 수, 그 말을 한 답의 수, 실제 문장 둘.
 * 물건 질문과 측정한 주가 다를 수 있어서 질문마다 자기 주를 적는다.
 */
export function leadsOf(bulk) {
  const out = {};
  const sentence = (text, re) => plainText(text).split(/(?<=[.!?])\s+|\n+/).map((s) => bare(s).replace(/\s+\d+\s*\.$/, '.'))
    .find((s) => re.test(s) && s.length >= 18 && s.length <= 120 && /[.!]$/.test(s) && !/[|[]|https?:/.test(s));
  for (const [key, l] of Object.entries(LEADS)) {
    const r = bulk.results.find((x) => x.question.slug === l.slug);
    const ok = r?.responses.filter((a) => a.status === 'ok' && a.response_text && a.week_start === r.week_start) ?? [];
    if (!ok.length) continue;
    const names = new Map(r.models.map((m) => [m.model_id, m.name]));
    const hit = ok.filter((a) => l.word.test(a.response_text));
    const quotes = hit.flatMap((a) => { const s = sentence(a.response_text, l.word); return s ? [{ model: names.get(a.model_id) ?? a.model_id, text: s }] : []; }).slice(0, 2);
    out[key] = { slug: l.slug, text: r.question.text, week: r.week_start, answers: ok.length, said: hit.length, say: l.say, quotes };
  }
  return out;
}

/**
 * 질문들(rs)의 이번 주 답을 한 물건의 집계로 모은다. 질문 하나만 넘기면 그 질문만의 집계가 된다.
 * 전체와 질문별이 같은 규칙을 쓰도록 이 함수 하나로 센다.
 */
function collect(item, rs, week) {
    const questions = [], tips = [], mentions = [], prices = [], bands = [], named = new Map(), brands = new Map(), texts = [];
    let answers = 0, exact = 0, either = 0; // 가격이 적힌 답의 수: 정확한 값이 있는 답, 가격대라도 있는 답
    for (const r of rs) {
      const slug = r.question.slug;
      const names = new Map(r.models.map((m) => [m.model_id, m.name]));
      for (const a of r.responses) {
        if (a.status !== 'ok' || !a.response_text || a.week_start !== week) continue;
        answers++;
        texts.push({ text: a.response_text, model: names.get(a.model_id) ?? a.model_id, slug });
        const quote = borrowSentence(a.response_text);
        if (quote) mentions.push({ slug, model: names.get(a.model_id) ?? a.model_id, quote });
        tips.push(tipsOf(a.response_text).slice(0, 2).map((t) => ({ ...t, model: names.get(a.model_id) ?? a.model_id, slug })));
        const ex = exactPrices(a.response_text), ba = bandPrices(a.response_text);
        prices.push(...ex); bands.push(...ba);
        exact += Number(ex.length > 0); either += Number(ex.length + ba.length > 0);
        const list = [...new Map((a.entities ?? []).map((x) => [x.slug, x])).values()], said = new Set();
        /** 이름이 나온 답을 세고, 그 이름을 설명한 줄을 하나 남긴다. 가격까지 적힌 줄이 먼저다 */
        const count = (all, id, e, base, explain = true) => {
          const seen = all.get(id) ?? { ...base, answers: 0, why: null };
          seen.answers++;
          const why = !explain || seen.why?.price ? null : reasonFor(a.response_text, e.name, list.filter((o) => o.slug !== e.slug).map((o) => o.name));
          if (why && (!seen.why || why.price)) seen.why = { ...why, model: names.get(a.model_id) ?? a.model_id, slug: r.question.slug };
          all.set(id, seen);
        };
        for (const e of list) {
          count(named, e.slug, e, { name: e.name, slug: e.slug });
          const b = brandOf(e.name);
          // 제품 하나를 설명한 말을 브랜드 전체의 장점으로 옮기지 않는다
          if (b && !said.has(b)) { said.add(b); count(brands, b, e, { name: b, slug: e.name === b ? e.slug : null }, e.name === b); }
        }
      }
      questions.push({ slug, text: r.question.text });
    }
    const from = prices.length < 5 ? either : exact;
    if (prices.length < 5) prices.push(...bands); // 정확한 값이 모자랄 때만 가격대를 더한다
    return {
      questions, answers, mentions,
      picks: picksOf(rs, week),
      // 답 하나의 표에서만 나온 가격은 쓰지 않는다. 적어도 두 답에 적혀 있어야 한다
      price: prices.length >= 5 && from >= 2 ? { median: median(prices), count: prices.length, from, low: quartile(prices, 0.25), high: quartile(prices, 0.75), list: [...prices].sort((a, b) => a - b) } : null,
      tips: spread(tips),
      // 답에 나온 이름과 그 답의 개수. GenRank 순위가 아니다.
      named: [...named.values()].sort((a, b) => b.answers - a.answers || a.name.length - b.name.length || a.name.localeCompare(b.name, 'ko')),
      // 같은 브랜드의 여러 제품이 한 답에 나와도 한 번만 센다
      brands: [...brands.values()].sort((a, b) => b.answers - a.answers || a.name.localeCompare(b.name, 'ko')),
      // 공구 세트는 답이 세트에 든 공구로 말한 이름을 센다. 낱개로 빌릴 수 있는지 대여 목록과 맞댄다
      ...(item.key === 'tool-set' && { parts: partsSaid(texts) }),
    };
}

export function derive(bulk, week) {
  const bySlug = new Map(bulk.results.map((r) => [r.question.slug, r]));
  const items = {};
  for (const item of ITEMS) {
    // 이번 주에 재지 않은 질문은 세지 않는다
    const rs = item.questions.map((s) => bySlug.get(s)).filter((r) => r?.week_start === week);
    items[item.key] = {
      ...collect(item, rs, week),
      // 질문이 여럿이면 질문마다 따로 센 값도 둔다. 한 질문의 화면에 다른 질문의 제품과 가격을 섞지 않으려는 것
      ...(rs.length > 1 && { byQuestion: Object.fromEntries(rs.map((r) => [r.question.slug, collect(item, [r], week)])) }),
    };
  }
  const all = Object.values(items);
  const answers = all.reduce((s, i) => s + i.answers, 0);
  if (!answers) throw new Error('GenRank: 답변이 비어 있음');
  return { week, panel: Math.max(...bulk.results.map((r) => r.models.length)), answers, mentions: all.reduce((s, i) => s + i.mentions.length, 0), items, leads: leadsOf(bulk) };
}

/** 지난번에는 답이 있었는데 이번에는 없는 물건. 덜 모인 주를 "답이 없다"로 읽지 않으려고 본다 */
export const missingItems = (saved, fresh) => Object.keys(saved.items).filter((k) => saved.items[k].answers && !fresh.items[k]?.answers);

/** 요청 1번으로 모든 물건의 한 주치를 받는다. */
export async function fetchWeek(key, week, fetcher) {
  const slugs = [...new Set([...ITEMS.flatMap((i) => i.questions), ...Object.values(LEADS).map((l) => l.slug)])].join(',');
  const bulk = await call(`/questions/results?slugs=${slugs}&language=ko`, key, fetcher);
  return derive(bulk, week);
}
