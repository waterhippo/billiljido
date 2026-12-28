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
 * 사지 않은 영수증. 화면과 그림이 같은 내용을 쓴다. 위치나 개인 메모는 넣지 않는다.
 * @param {{ items: { key: string, name: string, want: string, choice: string, place: any, price: number | null }[] }} plan
 */
export function receiptOf({ items }) {
  const need = items.filter((i) => i.want === 'need');
  const borrow = need.filter((i) => i.choice === 'borrow' && i.place), buy = need.filter((i) => i.choice === 'buy');
  const think = need.filter((i) => !borrow.includes(i) && !buy.includes(i));
  const fee = (i) => i.place.items[i.key].fee;
  const fees = sumFees(borrow.map((i) => ({ key: i.key, place: i.place.id, fee: fee(i) })));
  const diff = difference(borrow.map((i) => ({ key: i.key, price: i.price, fee: fee(i) })));
  const name = (k) => items.find((i) => i.key === k).name;
  const places = [...new Map(borrow.map((i) => [i.place.id, i.place])).values()];
  return {
    borrow, buy, think, have: items.filter((i) => i.want === 'have'), skip: items.filter((i) => i.want === 'skip'),
    places, fees, diff,
    headline: !need.length ? '새로 살 물건이 없어요' : borrow.length === need.length ? `준비물 ${need.length}개, 하나도 사지 않아요` : borrow.length ? `준비물 ${need.length}개 중 ${borrow.length}개는 사지 않아요` : '아직 빌리기로 한 물건이 없어요',
    left: diff.left.map((l) => ({ name: name(l.key), text: LEFT[l.why] })),
    compared: diff.keys.map(name),
  };
}
