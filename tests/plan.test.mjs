import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { bestFinding, brandOf, matchesOf, sameProduct } from '../lib/match.mjs';
import { combosFor, difference, sumFees } from '../lib/combo.mjs';
import { cheapOf, compare, feesText, rangeText, receiptOf } from '../lib/receipt.mjs';
import { SITUATIONS } from '../lib/situations.mjs';
import { LEADS } from '../lib/leads.mjs';
import { leadsOf } from '../lib/genrank-core.mjs';
import { ITEMS } from '../lib/items.mjs';

const read = (f) => JSON.parse(fs.readFileSync(new URL(`../data/app/${f}.json`, import.meta.url)));
const places = read('places'), week = JSON.parse(fs.readFileSync(new URL('./fixtures/2026-12-27.json', import.meta.url)));
const at = (name) => places.find((p) => p.name === name);
const products = (key) => matchesOf(key, week.items[key], places);

test('상황의 물건은 모두 다루는 물건이다', () => {
  for (const s of SITUATIONS) for (const k of [...s.items, ...s.later]) assert.ok(ITEMS.some((i) => i.key === k), k);
});
test('상황마다 말을 여는 질문이 있다', () => { for (const s of SITUATIONS) assert.ok(LEADS[s.key], s.key); });
test('말을 여는 질문은 자기 측정 주의 답만 세고, 그 말을 한 답만 센다', () => {
  const a = (text, week = 'w1', status = 'ok') => ({ status, week_start: week, model_id: 'm', response_text: text });
  const bulk = { results: [{ week_start: 'w1', question: { slug: 'outdoor-choose-general', text: 'q' }, models: [{ model_id: 'm', name: 'M' }],
    responses: [a('- **장비**: 처음에는 장비 대여가 되는 캠핑장에서 하루 지내 보세요.'), a('아이빌리브 텐트를 사세요.'), a('빌려 쓰세요.', 'w0'), a('', 'w1', 'failed')] }] };
  const l = leadsOf(bulk).camping;
  assert.deepEqual([l.week, l.answers, l.said], ['w1', 2, 1]);
  assert.deepEqual(l.quotes, [{ model: 'M', text: '장비: 처음에는 장비 대여가 되는 캠핑장에서 하루 지내 보세요.' }]);
  assert.equal(leadsOf({ results: [] }).camping, undefined, '없는 질문을 0개로 적지 않는다');
});
test('이름 맞추기: 같은 이름, 다른 버전, 두 글자 이름', () => {
  const b = (n, m) => sameProduct(n, m, 'board-game');
  assert.equal(b('할리갈리', '보드게임(할리갈리)'), 'name');
  assert.equal(b('할리갈리', '할리갈리[디럭스]'), 'version');
  assert.equal(b('할리갈리 딜럭스', '할리갈리[디럭스]'), 'name');
  assert.equal(b('다빈치 코드', '다빈치코드'), 'name');
  assert.equal(b('젠가', '보드게임(젠가)'), 'name');
  assert.equal(b('젠가', '보드게임(젠가 주니어)'), null, '두 글자는 전체가 같을 때만');
  assert.equal(b('카탄', '보드게임(할리갈리)'), null);
  assert.equal(b('보드게임', '보드게임(할리갈리)'), null, '종류 이름은 제품이 아니다');
  assert.equal(sameProduct('LG PF610P', '빔프로젝터(미니)(LG/PF610P)', 'projector'), 'name');
  assert.equal(sameProduct('보쉬 GSR 18V', '충전드릴 보쉬GSR18V-60C', 'drill'), null, '모델 번호가 다르다');
  assert.equal(brandOf('충전함마드릴 디윌트 DCD785M2'), '디월트');
  assert.equal(brandOf('텐트(4인용)'), null);
});
test('사례 A: 화정4 공유센터에서 게임 5종, 요금은 모른다', () => {
  const f = bestFinding([{ key: 'board-game', products: products('board-game').map((p) => ({ ...p, hits: p.hits.filter((h) => h.place === at('화정4 공유센터').id) })) }]);
  assert.equal(f.place, at('화정4 공유센터').id);
  assert.deepEqual(f.rows.map((r) => [r.name, r.answers]).sort(), [['꼬치의 달인', 1], ['달무티', 2], ['루미큐브', 2], ['젠가', 1], ['할리갈리', 8]]);
  const fees = sumFees([{ key: 'board-game', place: 'x', fee: at('화정4 공유센터').items['board-game'].fee }]);
  assert.equal(feesText(fees), null, '모르는 요금을 무료로 말하지 않는다');
});
test('사례 B: 광산공유센터에서 의자를 뺀 세 가지는 3,000~14,000원', () => {
  const near = places.filter((p) => p.regions.includes('gwangju-gwangsan'));
  const { singles, pairs } = combosFor(near, ['tent', 'fire-pit', 'camping-heater']);
  assert.equal(singles[0].places[0].name, '광산공유센터');
  assert.equal(singles[0].solved.length, 3);
  assert.deepEqual(pairs, [], '한 곳으로 충분하면 두 곳을 권하지 않는다');
  assert.equal(feesText(singles[0].fees), '3,000원~14,000원');
  const tent = products('tent');
  assert.ok(tent.some((p) => p.level === 'brand' && p.name === '코베아' && p.answers === 3));
  assert.ok(tent.some((p) => p.level === 'tip' && p.hits.some((h) => h.model === '텐트 원터치 팝업(3~4인용)')));
});
test('금액은 양쪽을 다 아는 물건만 견준다', () => {
  const p = at('광산공유센터'), of = (key) => ({ key, price: week.items[key].price?.median ?? null, fee: p.items[key].fee });
  const d = difference([of('camping-chair'), of('fire-pit'), of('tent')]);
  assert.equal(d.buy, 134850);
  assert.deepEqual(d.range, [129850, 133850]);
  assert.deepEqual(d.left, [{ key: 'tent', why: 'price' }]);
  assert.equal(difference([{ key: 'a', price: 1000, fee: null }]).range, null);
  assert.equal(difference([{ key: 'a', price: 1000, fee: { year: 10000 } }]).left[0].why, 'year');
  assert.equal(rangeText([-3000, -1000]), '사는 게 1,000원~3,000원 더 쌀 수 있어요');
});
test('두 곳은 더 많이 해결할 때만, 물건 하나는 한 곳에만', () => {
  const s = (o) => Object.fromEntries(Object.entries(o).map(([k, fee]) => [k, { models: [], qty: 1, fee }]));
  const a = { id: 'a', items: s({ x: null, y: { per: [0, 0] } }) }, b = { id: 'b', items: s({ y: { per: [500, 500] }, z: null }) }, c = { id: 'c', items: s({ x: null }) };
  const { singles, pairs } = combosFor([a, b, c], ['x', 'y', 'z']);
  assert.equal(singles[0].solved.length, 2);
  assert.deepEqual(pairs.map((p) => p.id), ['a+b', 'b+c']);
  assert.deepEqual(pairs[0].assign, { x: 'a', y: 'a', z: 'b' });
  assert.deepEqual(combosFor([], ['x']), { singles: [], pairs: [] });
  assert.equal(combosFor([a, c], ['x'], (p) => (p.id === 'c' ? 4 : 0)).singles[0].id, 'c', '먼저 찾기로 한 제품이 있는 곳');
});
test('영수증은 고른 대로 세고, 빌릴 곳이 없으면 산다고 하지 않고 못 찾았다고 적는다', () => {
  const p = at('광산공유센터'), it = (key, choice, place = p) => ({ key, name: key, choice, place, price: week.items[key].price?.median ?? null });
  const r = receiptOf({ items: [it('camping-chair', 'skip'), it('fire-pit', 'borrow'), it('tent', 'buy'), it('camping-heater', 'borrow', null)] });
  assert.deepEqual([r.borrow.length, r.buy.length, r.lost.length, r.skip.length], [1, 1, 1, 1]);
  assert.equal(r.headline, '준비물 3개 중 1개는 빌릴 계획이에요');
  assert.deepEqual(r.compared, ['fire-pit']);
  assert.equal(receiptOf({ items: [it('tent', 'borrow', null)] }).headline, '빌릴 곳을 아직 못 찾았어요');
  assert.equal(receiptOf({ items: [it('tent', 'skip')] }).headline, '새로 살 물건이 없어요');
});
test('첫 캠핑: 4개 대여료와 2개 비교를 섞지 않는다', () => {
  const p = at('광산공유센터'), c = compare(['tent', 'camping-chair', 'fire-pit', 'camping-heater'].map((key) => ({ key, price: week.items[key].price?.median ?? null, fee: p.items[key].fee })));
  assert.deepEqual([c.total, c.all, c.partial], [4, '3,000원~17,000원', false]);
  assert.deepEqual([c.keys, c.buy, c.rent, c.range], [['camping-chair', 'fire-pit'], 134850, [1000, 5000], [129850, 133850]]);
});
test('사는 값을 몰라도 빌리는 값은 남고, 모르는 요금은 싼 것으로 치지 않는다', () => {
  const free = { per: [0, 0] };
  assert.deepEqual([compare([{ key: 'a', price: null, fee: free }]).all, compare([{ key: 'a', price: null, fee: free }]).range], ['무료', null]);
  const part = compare([{ key: 'a', price: 1000, fee: free }, { key: 'b', price: 1000, fee: null }]);
  assert.equal(part.partial, true);
  assert.ok(cheapOf(compare([{ key: 'a', price: null, fee: { per: [500, 500] } }])) < cheapOf(part));
  assert.ok(cheapOf(part) < cheapOf(compare([{ key: 'a', price: 1, fee: null }])));
});
