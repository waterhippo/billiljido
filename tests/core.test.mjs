import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { itemOf, ITEMS } from '../lib/items.mjs';
import { REGIONS } from '../lib/regions.mjs';
import { borrowSentence, exactPrices, bandPrices, median, derive, latestWeek, sameNames, reasonFor, picksOf, tipsOf, trendOf } from '../lib/genrank-core.mjs';
import { verdict, feeText, addDays, returnIcs, isFree, lowestFee } from '../lib/verdict.mjs';

test('이름이 비슷한 다른 물건을 섞지 않는다', () => {
  assert.equal(itemOf('닌텐도 스위치 게임팩(마리오 레드8 )'), null);
  assert.equal(itemOf('접이식 핸드캐리어'), null);
  assert.equal(itemOf('반려동물캐리어'), null);
  assert.equal(itemOf('뽀로로 볼텐트'), null);
  assert.equal(itemOf('드릴비트세트'), null);
  assert.equal(itemOf('휠체어(경량)'), null);
  assert.equal(itemOf('충전햄머드릴 DM18BL'), 'drill');
  assert.equal(itemOf('텐트(코베아 아이거)'), 'tent');
  assert.equal(itemOf("캐리어(28')"), 'suitcase');
});
test('브랜드 이름은 빌리라는 말로 세지 않는다', () => {
  assert.equal(borrowSentence('빌리브나인 메탈프레임을 추천해요. 아이빌리브 절충형도 좋아요.'), null);
  assert.equal(borrowSentence('좋은 드릴입니다. 주민센터에서 **빌려** 쓰세요. 끝.'), '주민센터에서 빌려 쓰세요.');
});
test('가격은 원 단위로 적힌 것만 센다', () => {
  assert.deepEqual(exactPrices('119,000원, 10만 원대, 배송비 3,000원, 1,050,000원'), [119000, 1050000]);
  assert.deepEqual(bandPrices('4만 원대, 23만원대, 20~30만 원대, 5만 원 이하 (예: 5만 원대, 10만 원대)'), [40000, 230000]);
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2]), 2);
  assert.equal(median([]), null);
});
test('빌릴지 살지', () => {
  assert.equal(verdict({ uses: 1, price: 100000, fee: { per: [0, 3000] } }).saved, 97000);
  assert.equal(verdict({ uses: 10, price: 15900, fee: { per: [1000, 2000] } }).kind, 'buy');
  assert.equal(verdict({ uses: 'often', price: null, fee: null }).kind, 'buy');
  assert.equal(verdict({ uses: 'often', price: null, fee: { year: 10000 }, isToy: true }).kind, 'borrow');
  assert.deepEqual(verdict({ uses: 1, price: 50000, fee: null }), { kind: 'borrow', cost: null, saved: null });
  assert.equal(feeText({ per: [0, 0] }), '무료');
});
test('무료만 필터는 돈을 내는 물건이 섞인 곳과 요금을 모르는 곳을 뺀다', () => {
  assert.equal(isFree({ per: [0, 0] }), true);
  assert.equal(isFree({ per: [0, 10000] }), false);
  assert.equal(isFree({ year: 10000 }), false);
  assert.equal(isFree(null), false);
});
test('여러 곳의 가장 낮은 요금', () => {
  assert.equal(lowestFee([null, { per: [1000, 2000] }, { per: [0, 0] }]), '무료부터');
  assert.equal(lowestFee([{ per: [2000, 2000] }, { per: [1000, 3000] }]), '1,000원부터');
  assert.equal(lowestFee([{ year: 10000 }, null]), '연 10,000원부터');
  assert.equal(lowestFee([null]), '전화 문의');
});
test('반납일과 달력 파일', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  const ics = returnIcs({ id: 'x', item: '텐트', place: '광산, 센터', due: '2026-12-31' });
  assert.match(ics, /DTSTART;VALUE=DATE:20261231\r\nDTEND;VALUE=DATE:20270101/);
  assert.match(ics, /광산\\, 센터/);
});
test('빈 답과 실패한 답은 세지 않고, 비어 있으면 멈춘다', () => {
  const r = (status, text) => ({ status, week_start: '2026-12-27', response_text: text, model_id: 'm', entities: [{ name: 'A', slug: 'a' }] });
  const bulk = { results: [{ week_start: '2026-09-27', question: { slug: 'sports-camping-best-general-2', text: 'old' }, models: [], responses: [r('ok', '빌려 쓰세요.')] }, { week_start: '2026-12-27', question: { slug: 'sports-camping-best-general', text: 'q' }, models: [], responses: [r('ok', '빌려 쓰세요.'), r('empty', ''), r('failed', '빌려')] }] };
  const d = derive(bulk, '2026-12-27');
  assert.equal(d.answers, 1);
  assert.equal(d.mentions, 1);
  assert.deepEqual(d.items.tent.named, [{ name: 'A', slug: 'a', answers: 1 }]);
  assert.equal(d.items['camping-chair'].answers, 0, '지난 측정은 세지 않는다');
  assert.throws(() => derive({ results: [] }, 'w'));
});
test('추천 이유는 그 제품만 설명한 줄에서 뽑는다', () => {
  const t = '1. **A사 X1**: 가볍고 조용해서 처음 쓰는 사람에게 맞습니다. 가격은 49,000원입니다.\n- **B사 Y2**: A사 X1보다 힘이 세다는 평가가 많습니다.\n| C사 Z3 | 비쌈 |';
  assert.deepEqual(reasonFor(t, 'A사 X1', ['B사 Y2']), { text: '가볍고 조용해서 처음 쓰는 사람에게 맞습니다.', price: '49,000원' });
  assert.equal(reasonFor(t, 'B사 Y2', ['A사 X1']), null, '다른 제품과 견준 줄');
  assert.equal(reasonFor(t, 'C사 Z3'), null, '표');
  assert.equal(reasonFor('**1. 캠핑용: D사 Q**\n   한 판이 30분 안팎이며, 운보다 전략이 중요한 제품입니다.', 'D사 Q').text, '한 판이 30분 안팎이며, 운보다 전략이 중요한 제품입니다.');
  assert.equal(reasonFor('- D사 Q 해머드릴: 가정용 드릴 중 성능이 높다는 평가가 많습니다.', 'D사 Q').text, '가정용 드릴 중 성능이 높다는 평가가 많습니다.');
  assert.equal(reasonFor('D사 Q\nD사 Q 초경량 접이식 여행용 유모차', 'D사 Q'), null, '상품명');
  assert.equal(reasonFor('D사 Q: 30만 원 이하의 합리적인 값에 살 수 있습니다.', 'D사 Q').price, null);
  assert.equal(reasonFor('D사 Q보다 나은 제품을 찾는다면 다른 것도 보세요.', 'D사 Q'), null);
});
test('살 제품은 이번 주에 나온 것만 4주 횟수 순으로', () => {
  const e = (id) => ({ id, slug: id, name: id });
  const r = { question: { slug: 'q' }, models: [{ model_id: 'm', name: 'M' }], entities: ['가', '나', '다', '당근'].map(e),
    cells_4w: { cells: [['가', 1], ['나', 3], ['다', 2], ['당근', 4]].map(([entity_id, mentions]) => ({ entity_id, model_id: 'm', trials: 4, mentions })) },
    responses: [{ status: 'ok', week_start: 'w', model_id: 'm', response_text: 'x', entities: ['가', '나', '당근'].map(e) }] };
  const p = picksOf([r], 'w');
  assert.equal(p.of, 4);
  assert.deepEqual(p.list.map((x) => [x.name, x.month, x.now, x.ai, x.trend]), [['나', 3, 1, 1, null], ['가', 1, 1, 1, 'new']]);
});
test('추천은 아끼는 돈과 빌릴 곳의 수로 정한다', async () => {
  const { recommend, breakEven } = await import('../lib/recommend.mjs');
  const x = (key, price, low, places) => ({ key, price, low, places });
  assert.deepEqual(recommend([x('값모름', null, 0, 9), x('한곳', 90000, 0, 1), x('많음', 90000, 0, 100), x('없음', 90000, 0, 0), x('비쌈', 5000, 9000, 50)]), ['많음', '한곳', '비쌈', '값모름']);
  assert.equal(breakEven(159000, { per: [0, 10000] }), 16);
  assert.equal(breakEven(159000, { per: [0, 0] }), null);
  assert.equal(breakEven(null, { per: [0, 1000] }), null);
});
test('대화에는 이번 주 답만, 먼저 말한 이름부터', async () => {
  const { chatOf } = await import('../lib/genrank-core.mjs');
  const a = (week_start, rank) => ({ status: 'ok', week_start, model_id: 'm', response_text: '이웃에게 빌려 쓰세요.', entities: [{ slug: 'b', name: 'B', rank: 2 }, { slug: 'a', name: 'A', rank }] });
  assert.deepEqual(chatOf({ week_start: 'w', question: { slug: 'q', text: '?' }, responses: [a('w', 1), a('old', 1)] }, 'w').replies, [{ ai: 'm', names: ['A', 'B'], more: 0, borrow: true }]);
});
test('오름세는 한 번 넘게 차이 날 때만 말한다', () => {
  assert.equal(trendOf(6, 16), 'up');
  assert.equal(trendOf(2, 12), 'down');
  assert.equal(trendOf(3, 13), null);
});
test('고르는 기준은 그 제목 아래 줄에서만 뽑는다', () => {
  const t = '- 보쉬: 이 줄은 제품 설명이라 뽑지 않아야 합니다.\n\n**아파트 구매 팁**\n- **배터리 호환**: 같은 브랜드의 다른 공구와 배터리를 나눠 쓸 수 있는지 확인하세요.\n\n도움이 되셨나요?\n- 예산: 알려 주시면 더 좁혀서 추천해 드리겠습니다.';
  assert.deepEqual(tipsOf(t).map((x) => x.title), ['배터리 호환']);
});
test('측정이 끝난 주만 쓴다', async () => {
  const f = async () => ({ ok: true, json: async () => ({ runs: [{ status: 'running', scope: 'national', week_start: '2027-01-03' }, { status: 'completed', scope: 'national', week_start: '2026-12-27' }] }) });
  assert.equal(await latestWeek('k', f), '2026-12-27');
});
test('대여소 자료가 온전하다', () => {
  const places = JSON.parse(fs.readFileSync('data/app/places.json', 'utf8'));
  const keys = new Set(REGIONS.map((r) => r.key));
  assert.equal(new Set(places.map((p) => p.id)).size, places.length);
  for (const p of places) {
    assert.ok(p.name && p.src && p.regions.every((r) => keys.has(r)), JSON.stringify(p));
    assert.match(p.asOf, /^20\d\d-\d\d-\d\d$/, p.name);
    if (p.phone) assert.match(p.phone, /^0\d{1,2}-\d{3,4}-\d{4}$/, p.name);
    for (const it of Object.values(p.items)) assert.ok(it.qty === null || it.qty > 0 || it.models.length, p.name);
    for (const it of Object.values(p.items)) if (it.fee?.per) assert.ok(it.fee.per.every(Number.isFinite), p.name);
  }
  for (const r of REGIONS) assert.ok(places.some((p) => p.regions.includes(r.key)), r.key);
  for (const i of ITEMS) assert.ok(places.some((p) => p.items[i.key]), i.key);
});
test('AI 답의 제품과 대여 목록의 같은 이름을 찾는다', () => {
  const n = [{ name: '디월트 DCD7781P2', slug: 'x', answers: 3 }, { name: '보쉬 GO 3', slug: 'y', answers: 2 }];
  assert.deepEqual(sameNames(n, ['핸드드릴(충전)(디월트 DCD7781P2)', '충전드릴 보쉬']).map((x) => x.slug), ['x']);
});

test('모든 지역에 지도 윤곽이 있다', async () => {
  const { AREAS, REST } = await import('../lib/korea.mjs');
  for (const s of ['서울', '인천', '대구', '광주', '대전']) assert.ok(REST[s], `${s}가 바깥 도에 묶이지 않는다`);
  assert.deepEqual(Object.keys(AREAS).sort(), REGIONS.map((r) => r.key).sort());
  for (const [k, a] of Object.entries(AREAS)) assert.ok(a.c[0] > a.box[0] && a.c[0] < a.box[2] && a.c[1] > a.box[1] && a.c[1] < a.box[3], k);
});
test('모든 물건은 한 종류에만 들어간다', async () => {
  const { ITEMS, GROUPS } = await import('../lib/items.mjs');
  assert.deepEqual(GROUPS.flatMap((g) => g.items).sort(), ITEMS.map((i) => i.key).sort());
});
