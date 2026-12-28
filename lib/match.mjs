/** AI 답에 나온 이름과 대여 목록에 적힌 이름을 맞댄다. 확인되지 않은 특징은 짐작하지 않는다. */

/** 가까운 순서. 화면에는 이 말로 보여 준다 */
export const LEVELS = ['name', 'version', 'brand', 'tip', 'use'];
export const LEVEL_TEXT = { name: '이름이 같아요', version: '다른 버전이에요', brand: '브랜드가 같아요', tip: '고르는 기준에 맞아요', use: '쓰임새가 같아요' };

/** 물건 종류를 적은 말. 이름을 견줄 때만 뺀다. 모델 번호, 크기, 판본은 남긴다 */
const KIND = {
  tent: /텐트/g, 'camping-chair': /캠핑|체어|의자/g, 'camping-heater': /캠핑|난로|팬히터/g, 'fire-pit': /bbq|바베큐|화로대|그릴/gi, drill: /전동|충전|드릴/g,
  'tool-set': /가정용|공구\s*(?:세트|셋트|함)/g, projector: /빔?\s*프로젝터/g, suitcase: /여행용|캐리어|가방/g, stroller: /유모차/g, 'board-game': /보드게임|게임$/g, speaker: /블루투스|스피커/g, toy: /장난감/g,
};
const EDITION = /^(?:디럭스|주니어|미니|오리지널|클래식|익스트림|프로|플러스)$/;
const flat = (s) => s.toLowerCase().replace(/딜럭스/g, '디럭스').replace(/[^0-9a-z가-힣]/g, '');
const core = (s, item) => flat(s.trim().replace(KIND[item] ?? /$^/, ' ').trim());

/** 목록과 답에 표기가 갈리는 브랜드. 적힌 글자가 확인될 때만 브랜드 일치로 본다 */
const BRANDS = [
  ['보쉬', /보쉬|bosch/i], ['디월트', /디[월웰윌]트|dewalt/i], ['스탠리', /스[탠텐]리|stanley/i], ['계양', /계양|게양/], ['스마토', /스마토|smato/i],
  ['코베아', /코베아|kovea/i], ['샘소나이트', /샘소나이트|samsonite/i], ['브리츠', /브리츠|britz/i], ['LG', /(?<![a-z])LG(?![a-z])/i], ['밀워키', /밀워키|milwaukee/i], ['마끼다', /마[끼키]다|makita/i],
];
/** @param {string} s @returns {string | null} */
export const brandOf = (s) => BRANDS.find(([, re]) => re.test(s))?.[0] ?? null;

/**
 * 제품 이름 하나와 등록된 이름 하나를 견준다. 두 글자 이름("젠가")은 전체가 똑같을 때만 인정한다.
 * @param {string} name @param {string} model @param {string} item
 * @returns {'name' | 'version' | null}
 */
export function sameProduct(name, model, item) {
  const a = core(name, item), whole = core(model, item);
  if (a.length < 2) return null;
  // "빔프로젝터(미니)(LG/PF610P)"처럼 괄호 밖이 종류뿐이면 괄호 안도 하나씩 본다
  const outside = core(model.replace(/[([][^)\]]*[)\]]/g, ' '), item);
  const names = outside ? [whole] : [whole, ...[...model.matchAll(/[([]([^)\]]*)[)\]]/g)].map((m) => core(m[1], item))];
  if (names.includes(a)) return 'name';
  const [short, long] = a.length < whole.length ? [a, whole] : [whole, a];
  return short.length >= 3 && long.startsWith(short) && EDITION.test(long.slice(short.length)) ? 'version' : null;
}

/** 답의 고르는 기준과, 그 기준을 등록된 이름에서 바로 확인할 수 있는 말. 조건이 붙거나 짐작이 필요한 것은 넣지 않는다 */
const CLUES = {
  tent: [[/설치/, /원터치|팝업/]],
  'camping-chair': [[/접이식|릴렉스/, /접이식|릴렉스|폴딩/]],
  drill: [[/해머\s*드릴/, /해머|햄머|함마/], [/충전식|무선/, /충전|무선/]],
  projector: [[/휴대|소형/, /미니/]],
};

/**
 * 한 물건의 답과 대여처를 맞대어 제품마다 찾은 곳을 모두 남긴다. 가까운 순, 많이 나온 순.
 * @param {string} item
 * @param {{ named: any[], brands?: any[], tips: any[] }} data
 * @param {{ id: string, items: Record<string, { models: string[] }> }[]} places
 */
export function matchesOf(item, data, places) {
  const stock = places.flatMap((p) => (p.items[item]?.models ?? []).map((model) => ({ place: p.id, model })));
  const found = [];
  const add = (level, base, hits) => { if (hits.length) found.push({ ...base, level, hits }); };
  for (const n of data.named) {
    const hits = stock.flatMap((s) => { const level = sameProduct(n.name, s.model, item); return level ? [{ ...s, level }] : []; });
    add(hits.some((h) => h.level === 'name') ? 'name' : 'version', n, hits);
  }
  for (const b of data.brands ?? []) add('brand', b, stock.filter((s) => brandOf(s.model) === b.name).map((s) => ({ ...s, level: 'brand' })));
  for (const t of data.tips) {
    const clue = CLUES[item]?.find(([said]) => said.test(`${t.title} ${t.text}`));
    if (clue) add('tip', { name: t.title, slug: null, answers: 1, why: { text: t.text, price: null, model: t.model, slug: t.slug } }, stock.filter((s) => clue[1].test(s.model)).map((s) => ({ ...s, level: 'tip' })));
  }
  return found.sort((a, b) => LEVELS.indexOf(a.level) - LEVELS.indexOf(b.level) || b.answers - a.answers);
}

/** 한 곳에서 이름까지 같은 제품이 가장 많이 나온 사례. 등록된 물건 하나는 한 번만 센다 */
export function bestFinding(items) {
  const all = new Map();
  for (const { key, products } of items) for (const p of products) for (const h of p.hits) {
    if (h.level !== 'name') continue;
    const id = `${key}/${h.place}`, f = all.get(id) ?? { item: key, place: h.place, rows: [] };
    if (!f.rows.some((r) => r.model === h.model)) f.rows.push({ name: p.name, answers: p.answers, model: h.model });
    all.set(id, f);
  }
  const sum = (f) => f.rows.reduce((s, r) => s + r.answers, 0);
  return [...all.values()].sort((a, b) => b.rows.length - a.rows.length || sum(b) - sum(a))[0] ?? null;
}
