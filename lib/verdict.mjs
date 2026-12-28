export const won = (n) => `${n.toLocaleString('ko-KR')}원`;
export function feeText(fee) {
  if (!fee) return '전화로 확인';
  if (fee.year != null) return `연회비 ${won(fee.year)}`;
  const [a, b] = fee.per;
  if (b === 0) return '무료';
  return a === b ? `한 번에 ${won(a)}` : a === 0 ? `무료~${won(b)}` : `${won(a)}~${won(b)}`;
}
/** 어떤 물건을 골라도 돈을 내지 않는 곳만 무료로 본다 */
export const isFree = (fee) => fee?.per?.[1] === 0;
/** 여러 대여처의 요금을 한마디로. 한 번 요금이 연회비보다 먼저다 */
export function lowestFee(fees) {
  if (fees.length && fees.every(isFree)) return '무료';
  const per = fees.filter((f) => f?.per).map((f) => f.per[0]);
  if (per.length) return Math.min(...per) === 0 ? '무료부터' : `${won(Math.min(...per))}부터`;
  const year = fees.filter((f) => f?.year != null).map((f) => f.year);
  return year.length ? `연 ${won(Math.min(...year))}부터` : '전화 문의';
}

