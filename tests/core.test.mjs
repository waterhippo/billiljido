import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { itemOf, ITEMS } from '../lib/items.mjs';
import { REGIONS } from '../lib/regions.mjs';
import { borrowSentence, exactPrices, bandPrices, median, derive, latestWeek, reasonFor, picksOf, tipsOf, missingItems } from '../lib/genrank-core.mjs';
import { feeText, isFree, lowestFee } from '../lib/verdict.mjs';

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
  assert.deepEqual(exactPrices('코스트코 판매가가 37만 9,900원이고, 다른 곳은 1만 6,900원'), [379900, 16900], '만 단위와 나눠 적은 값');
  assert.deepEqual(exactPrices('1,000원~5,000원대의 저렴한 가격\n- 12,900원'), [12900], '범위의 끝은 세지 않고 목록 표시는 범위가 아니다');
  assert.deepEqual(exactPrices('정가 119,630원, 할인가 62,470원\n최저가는 119,000원입니다(최저가 119,000원)'), [62470, 119000], '정가와 같은 줄의 같은 값');
  assert.deepEqual(bandPrices('예산을 알려주시면 10만 원대 / 20만 원대로 좁혀드릴게요. 이 제품은 7만 원대입니다.'), [70000], '예산을 말하는 문장');
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([1, 2]), 2);
  assert.equal(median([]), null);
});
test('요금을 말로 적는다', () => {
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
  assert.equal(lowestFee([{ per: [0, 0] }, { per: [0, 0] }]), '무료');
  assert.equal(lowestFee([{ per: [0, 0] }, null]), '무료부터');
});
test('빈 답과 실패한 답은 세지 않고, 비어 있으면 멈춘다', () => {
  const r = (status, text) => ({ status, week_start: '2026-12-27', response_text: text, model_id: 'm', entities: [{ name: 'A', slug: 'a' }] });
  const bulk = { results: [{ week_start: '2026-09-27', question: { slug: 'sports-camping-best-general-2', text: 'old' }, models: [], responses: [r('ok', '빌려 쓰세요.')] }, { week_start: '2026-12-27', question: { slug: 'sports-camping-best-general', text: 'q' }, models: [], responses: [r('ok', '빌려 쓰세요.'), r('empty', ''), r('failed', '빌려')] }] };
  const d = derive(bulk, '2026-12-27');
  assert.equal(d.answers, 1);
  assert.equal(d.mentions, 1);
  assert.deepEqual(d.items.tent.named, [{ name: 'A', slug: 'a', answers: 1, why: null }]);
  assert.equal(d.items['camping-chair'].answers, 0, '지난 측정은 세지 않는다');
  assert.throws(() => derive({ results: [] }, 'w'));
});
test('질문이 여럿이면 질문마다 따로 센다', () => {
  const a = (text, entities) => ({ status: 'ok', week_start: 'w', response_text: text, model_id: 'm', entities });
  const e = (name) => ({ id: name, slug: name, name });
  const r = (slug, responses) => ({ week_start: 'w', question: { slug, text: slug }, models: [{ model_id: 'm', name: 'M' }], responses });
  const d = derive({ results: [
    r('budget-projectors-ko', [a('가 드릴은 89,000원입니다.', [e('가')]), a('가 드릴이 좋습니다. 가 드릴은 99,000원입니다.', [e('가'), e('가')]), a('', [e('가')]), { ...a('가', [e('가')]), status: 'error' }]),
    r('electronics-projectors-best-general', [a('나 드릴은 200,000원입니다.', [e('나')]), { ...a('나', [e('나')]), week_start: 'old' }]),
  ] }, 'w').items.projector;
  const [x, y] = ['budget-projectors-ko', 'electronics-projectors-best-general'].map((s) => d.byQuestion[s]);
  assert.deepEqual([d.answers, x.answers, y.answers], [3, 2, 1], '본문이 있는 이번 주 정상 답만');
  assert.deepEqual([x.named.map((n) => n.name + n.answers), y.named.map((n) => n.name + n.answers)], [['가2'], ['나1']], '한 답에서 같은 이름은 한 번, 다른 질문의 이름은 섞지 않는다');
  assert.deepEqual([x.questions.length, d.questions.length], [1, 2]);
  assert.equal(derive({ results: [r('budget-projectors-ko', [a('가', [e('가')])])] }, 'w').items.projector.byQuestion, undefined, '질문이 하나면 전체가 곧 그 질문');
});
test('사는 값은 두 답 이상에 적힌 가격만 쓴다', () => {
  const a = (text) => ({ status: 'ok', week_start: 'w', response_text: text, model_id: 'm', entities: [] });
  const table = '| A | 69,900원 |\n| B | 108,000원 |\n| C | 129,000원 |\n| D | 159,000원 |\n| E | 98,000원 |';
  const of = (responses) => derive({ results: [{ week_start: 'w', question: { slug: 'home-tools-best-cordless-drill', text: 'q' }, models: [], responses }] }, 'w').items.drill.price;
  assert.equal(of([a(table), a('가격 이야기가 없는 답입니다.')]), null, '답 하나의 표');
  assert.deepEqual([of([a(table), a('F는 89,000원입니다.')]).from, of([a(table), a('F는 89,000원입니다.')]).count], [2, 6]);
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
  assert.deepEqual(picksOf([r], 'w').map((x) => x.name), ['나', '가']);
  assert.deepEqual(picksOf([r], 'w').map((x) => [x.month, x.now]), [[3, 1], [1, 1]], '4주 동안 나온 횟수와 이번 주 답의 수');
});
test('추천은 아끼는 돈과 빌릴 곳의 수로 정한다', async () => {
  const { recommend, breakEven } = await import('../lib/recommend.mjs');
  const x = (key, price, low, places) => ({ key, price, low, places });
  assert.deepEqual(recommend([x('값모름', null, 0, 9), x('한곳', 90000, 0, 1), x('많음', 90000, 0, 100), x('없음', 90000, 0, 0), x('비쌈', 5000, 9000, 50)]), ['많음', '한곳', '비쌈', '값모름']);
  assert.equal(breakEven(159000, { per: [0, 10000] }), 16);
  assert.equal(breakEven(159000, { per: [0, 0] }), null);
  assert.equal(breakEven(null, { per: [0, 1000] }), null);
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

test('모든 지역에 지도 윤곽이 있다', async () => {
  const { AREAS, REST } = await import('../lib/korea.mjs');
  for (const s of ['서울', '인천', '대구', '광주', '대전']) assert.ok(REST[s] || REGIONS.some((r) => r.sido === s), `${s}가 바깥 도에 묶이지 않는다`);
  assert.deepEqual(Object.keys(AREAS).sort(), REGIONS.map((r) => r.key).sort());
  for (const [k, a] of Object.entries(AREAS)) assert.ok(a.c[0] > a.box[0] && a.c[0] < a.box[2] && a.c[1] > a.box[1] && a.c[1] < a.box[3], k);
});
test('모든 물건은 한 종류에만 들어간다', async () => {
  const { ITEMS, GROUPS } = await import('../lib/items.mjs');
  assert.deepEqual(GROUPS.flatMap((g) => g.items).sort(), ITEMS.map((i) => i.key).sort());
});

test('공유누리 글에서 확실한 것만 옮긴다', async () => {
  const { areaOf, cleanName, feeOf, keyOf, phoneOf, hoursOf, daysOf } = await import('../lib/eshare.mjs');
  assert.equal(cleanName('원터치텐트(서창동) C58-3'), '원터치텐트');
  assert.equal(cleanName('중흥1동행정복지센터(패밀리 텐트)'), '패밀리 텐트');
  assert.equal(keyOf({ rsrcNm: '줄톱(합정동 두꺼비공구함)' }), null);
  assert.equal(keyOf({ rsrcNm: '유모차 소독기' }), null);
  assert.equal(keyOf({ rsrcNm: '전동드릴(합정동 두꺼비공구함)' }), 'drill');
  assert.deepEqual(areaOf('전남광주통합특별시 서구 화운로 94'), { sido: '광주', name: '서구' });
  assert.deepEqual(areaOf('전남광주통합특별시 광양시 중마로 1'), { sido: '전남', name: '광양시' });
  assert.deepEqual(feeOf({ freeYn: 'N', atpn: '대 여 료 : 2,000 원, 연체료 1,000원' }), { per: [2000, 2000] });
  assert.equal(feeOf({ freeYn: 'N', atpn: '1일 대여료 : 500원' }), null);
  assert.equal(feeOf({ freeYn: 'Y', atpn: '대여료: 2,000원' }), null);
  assert.equal(phoneOf('담당 010-1234-5678', '서울'), null);
  assert.equal(phoneOf('※ 문의 : 671-6336', '광주'), '062-671-6336');
  assert.equal(phoneOf('문의 전화 : 062) 954-6222', '광주'), '062-954-6222');
  assert.equal(hoursOf('운영기간 : 평일 9:00~18:00'), '평일 09:00~18:00');
  assert.equal(daysOf('대여기간 : 3 일 (1회 연장)'), 3);
});
test('가기 전에 챙길 것은 글에 분명히 적힌 것만 옮긴다', async () => {
  const { bringOf } = await import('../lib/eshare.mjs');
  assert.deepEqual(bringOf('대여방법 : 신분증 지참 후 방문 ○ 보증금 : 5,000원 납부'), { id: 1, deposit: 5000 });
  assert.deepEqual(bringOf('남구에 주민등록이 되어 있는 사람. 보증금 1만원'), { live: 1, deposit: 10000 });
  assert.deepEqual(bringOf('이용대상 : 동작구민 또는 직장인'), { live: 1 });
  assert.deepEqual(bringOf('대여 보증금 : 무료'), {});
  assert.deepEqual(bringOf('드릴은 보증금 10,000원, 텐트는 보증금 5,000원'), {}, '금액이 여럿이면 비운다');
  assert.deepEqual(bringOf('신분증은 필요 없습니다. 시민 누구나 문의'), {});
});
test('물건마다 자기 자원의 예약 번호와 대여 기간을 쓴다', () => {
  const by = new Map(JSON.parse(fs.readFileSync(new URL('../data/rental/eshare.json', import.meta.url))).rows.map((r) => [r.no, r]));
  let n = 0;
  for (const p of JSON.parse(fs.readFileSync(new URL('../data/app/places.json', import.meta.url)))) {
    if (p.lat != null) assert.ok(p.lat > 33 && p.lat < 39 && p.lon > 124 && p.lon < 132, p.name);
    for (const [k, s] of Object.entries(p.items)) if (s.web) { n++; assert.equal(by.get(s.web)?.item, k, p.name + ' ' + k); }
  }
  assert.ok(n > 300);
});

test('공구 세트 풀어 보기: 낱개 공구 이름과 답에서 센 공구', async () => {
  const { partOf, partsSaid } = await import('../lib/parts.mjs');
  assert.equal(partOf('빠루망치'), 'hammer');
  assert.equal(partOf('고무망치'), null);
  assert.equal(partOf('롱노우즈플라이어'), 'pliers');
  assert.equal(partOf('전동드라이버'), 'power-driver');
  assert.equal(partOf('정밀드라이버세트'), 'screwdriver');
  assert.equal(partOf('전기톱'), null);
  assert.equal(partOf('공구세트'), null);
  const said = partsSaid([{ text: '기본 구성품인 망치, 드라이버, 줄자가 들어 있는지 확인하세요.\n전동 드라이버는 따로 보세요.', model: 'a', slug: 'q' }, { text: '데스크톱 옆에 둘 줄자', model: 'b', slug: 'q' }]);
  assert.deepEqual(said.parts.map((p) => [p.key, p.answers]), [['tape', 2], ['screwdriver', 1], ['hammer', 1], ['power-driver', 1]]);
  assert.equal(said.quote.text, '기본 구성품인 망치, 드라이버, 줄자가 들어 있는지 확인하세요.');
  // 낱개 공구는 공유누리 자료에 있는 번호만 가리킨다
  const nos = new Set(JSON.parse(fs.readFileSync(new URL('../data/rental/eshare.json', import.meta.url))).rows.filter((r) => r.part).map((r) => r.no));
  for (const p of JSON.parse(fs.readFileSync(new URL('../data/app/places.json', import.meta.url)))) for (const no of Object.values(p.items['tool-set']?.parts ?? {})) assert.ok(no === '' || nos.has(no), no);
});
test('덜 모인 주: 지난번에 답이 있던 물건이 비면 그 주를 쓰지 않는다', () => {
  const saved = { items: { tent: { answers: 6 }, drill: { answers: 6 }, toy: { answers: 0 } } };
  assert.deepEqual(missingItems(saved, { items: { tent: { answers: 5 }, drill: { answers: 0 } } }), ['drill'], '빈 물건과 아예 없는 물건');
  assert.deepEqual(missingItems(saved, { items: { tent: { answers: 1 }, drill: { answers: 2 } } }), [], '원래 답이 없던 물건은 따지지 않는다');
});
