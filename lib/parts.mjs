/**
 * 공구 세트를 풀어 본 낱개 공구. AI 답이 세트에 든 공구로 말한 이름과, 대여 목록에서 그 공구를 찾는 이름을 한곳에 둔다.
 * said: AI 답에서 세는 말, match: 대여 목록의 물품명, skip: 이름은 비슷하지만 다른 물건.
 */
export const PARTS = [
  { key: 'screwdriver', name: '드라이버', said: /(?<!전동\s?|충전\s?)드라이버/, match: /드라이버|드라이바/, skip: /전동|충전|전기|무선|임팩|비트|골프|함마/ },
  { key: 'tape', name: '줄자', said: /줄자/, match: /줄자/, skip: /레이저/ },
  { key: 'hammer', name: '망치', said: /망치|장도리/, match: /망치|장도리/, skip: /고무|우레탄|돌망치|오함마|전동|드릴|텐트/ },
  { key: 'pliers', name: '펜치', said: /펜치|플라이어/, match: /펜치|뺀치|뻰치|플라이어|롱\s?노우?즈/, skip: /스트리퍼|압착|리벳|바이스|그립|락킹|워터\s?펌프|스냅링/ },
  { key: 'wrench', name: '몽키스패너', said: /몽키|멍키/, match: /몽키|멍키/, skip: /^$/ },
  { key: 'power-driver', name: '전동 드라이버', said: /(?:전동|충전)\s?드라이버/, match: /(?:전동|충전|전기|무선)\s?드라이버/, skip: /비트/ },
  { key: 'hex', name: '육각렌치', said: /육각\s?렌치|L\s?렌치|육각\s?키/, match: /육각\s?렌[치찌]|L\s?(?:형|자)?\s?렌치|엘\s?렌치|볼\s?렌치|육각\s?키/i, skip: /^$/ },
  { key: 'nipper', name: '니퍼', said: /니퍼/, match: /니퍼|닛퍼|니빠/, skip: /손톱|발톱/ },
  { key: 'cutter', name: '커터칼', said: /커터\s?칼/, match: /커터\s?칼|컷터\s?칼|카터\s?칼/, skip: /^$/ },
  { key: 'saw', name: '톱', said: /(?<![가-힣])(?:미니|쇠|실)?\s?톱(?=[,·\s)과와을를이도]|$)/m, match: /톱/, skip: /전기|전동|충전|체인|직소|컷쏘|원형|톱날|엔진|절단기|톱밥|손톱|발톱|전정|전지|고지|톱니/ },
  { key: 'level', name: '수평계', said: /수평계|수평기/, match: /수평계|수평기|수평자|수평대/, skip: /레이저/ },
];

/** 대여 목록의 물품명이 어느 낱개 공구인지. 세트로 묶인 것은 공구 세트이지 낱개가 아니다 */
export function partOf(name) {
  if (!name || /세트|셋트|공구함/.test(name) && !/드라이버|렌치/.test(name)) return null;
  return PARTS.find((p) => p.match.test(name) && !p.skip.test(name))?.key ?? null;
}
export const findPart = (key) => PARTS.find((p) => p.key === key);

/**
 * 공구 세트를 물은 답이 세트에 든 공구로 말한 이름과 그 답의 수, 그리고 공구를 가장 많이 늘어놓은 한 문장.
 * @param {{ text: string, model: string, slug: string }[]} answers
 */
export function partsSaid(answers) {
  const parts = PARTS.map((p) => ({ key: p.key, answers: answers.filter((a) => p.said.test(a.text)).length })).filter((p) => p.answers > 0).sort((a, b) => b.answers - a.answers);
  let quote = null;
  for (const a of answers) for (const raw of a.text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').split(/(?<=[.!?])\s+|\n+/)) {
    const s = raw.replace(/^[\s#>•·-]+/, '').replace(/\s*\([^)]*출처[^)]*\)/, '').trim(), n = PARTS.filter((p) => p.said.test(s)).length;
    if (n >= 3 && s.length <= 110 && /[.!]$/.test(s) && !/https?:|\|/.test(s) && n > (quote?.n ?? 0)) quote = { n, text: s, model: a.model, slug: a.slug };
  }
  return { parts, quote: quote && { text: quote.text, model: quote.model, slug: quote.slug } };
}
