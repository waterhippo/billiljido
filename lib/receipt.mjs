import { difference, sumFees } from './combo.mjs';
import { won } from './verdict.mjs';

const range = ([a, b]) => (a === b ? won(a) : `${a === 0 ? '무료' : won(a)}~${won(b)}`);
/** 요금 합을 한마디로. 아는 요금이 없으면 null */
export function feesText(fees) {
  if (!fees.known.length) return null;
  return fees.high === 0 ? '무료' : range([fees.low, fees.high]);
}
/** 사는 가격에서 빌리는 요금을 뺀 값. 음수면 사는 쪽이 쌀 수 있다 @param {number[]} r */
export function rangeText([low, high]) {
  if (high <= 0) return `사는 게 ${range([-high, -low])} 더 쌀 수 있어요`;
  return low < 0 ? `많게는 ${won(high)} 덜 들지만, 사는 게 더 쌀 수도 있어요` : range([low, high]);
}
const LEFT = { price: '사는 가격을 몰라요', fee: '빌리는 요금을 몰라요', year: '한 번 요금이 아니라 연회비예요' };

/**
 * 빌릴 물건들의 값. 목록, 상세, 영수증이 모두 이 값을 쓴다.
 * all: 전부 한 번씩 빌리는 요금, partial: 요금을 모르는 물건이 섞였는지. keys/buy/rent/range: 두 값을 다 아는 물건끼리만 견준 것
 * @param {{ key: string, price: number | null, fee: any }[]} list
 */
export function compare(list) {
  const fees = sumFees(list.map((x) => ({ ...x, place: null })));
  return { ...difference(list), total: list.length, fees, all: feesText(fees), partial: fees.known.length < list.length };
}
/** 빌리는 값 싼 순서: 요금을 다 아는 것, 일부만 아는 것, 모르는 것 */
export const cheapOf = (c) => (c.all ? c.fees.high + (c.partial ? 1e8 : 0) : Infinity);

/**
 * 사지 않은 영수증. 화면과 그림이 같은 내용을 쓴다. 위치나 개인 메모는 넣지 않는다.
 * @param {{ items: { key: string, name: string, choice: string, place: any, price: number | null }[] }} plan
 */
export function receiptOf({ items }) {
  const need = items.filter((i) => i.choice !== 'skip');
  // 빌리고 싶지만 곳을 못 찾은 것(lost)은 사기로 했다고 적지 않는다
  const want = need.filter((i) => i.choice === 'borrow'), borrow = want.filter((i) => i.place), lost = want.filter((i) => !i.place), buy = need.filter((i) => i.choice === 'buy');
  const fee = (i) => i.place.items[i.key].fee;
  const fees = sumFees(borrow.map((i) => ({ key: i.key, place: i.place.id, fee: fee(i) })));
  const diff = difference(borrow.map((i) => ({ key: i.key, price: i.price, fee: fee(i) })));
  const name = (k) => items.find((i) => i.key === k).name;
  const places = [...new Map(borrow.map((i) => [i.place.id, i.place])).values()];
  return {
    borrow, buy, lost, skip: items.filter((i) => i.choice === 'skip'),
    places, fees, diff,
    headline: !need.length ? '새로 살 물건이 없어요' : borrow.length === need.length ? `준비물 ${need.length}개, 모두 빌릴 계획이에요` : borrow.length ? `준비물 ${need.length}개 중 ${borrow.length}개는 빌릴 계획이에요` : lost.length ? '빌릴 곳을 아직 못 찾았어요' : `준비물 ${need.length}개는 사기로 했어요`,
    left: diff.left.map((l) => ({ name: name(l.key), text: LEFT[l.why] })),
    compared: diff.keys.map(name),
  };
}
