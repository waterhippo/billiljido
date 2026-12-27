/**
 * 빌릴지 살지 정하는 규칙. 화면에도 같은 말로 적어 둔다.
 * uses: 1 | 3 | 10 | 'often', price: 사려던 가격(원) 또는 null
 * fee: { per: [최소, 최대] } 한 번 요금 | { year } 연회비 | null 모름
 */
export function verdict({ uses, price, fee, isToy = false }) {
  if (uses === 'often' && !isToy) return { kind: 'buy', reason: 'often' };
  const times = uses === 'often' ? 12 : uses;
  const cost = !fee ? null : fee.year != null ? fee.year : fee.per[1] * times;
  if (cost != null && price && cost >= price) return { kind: 'buy', reason: 'cost', cost };
  return { kind: 'borrow', cost, saved: cost != null && price ? price - cost : null };
}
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
  const per = fees.filter((f) => f?.per).map((f) => f.per[0]);
  if (per.length) return Math.min(...per) === 0 ? '무료부터' : `${won(Math.min(...per))}부터`;
  const year = fees.filter((f) => f?.year != null).map((f) => f.year);
  return year.length ? `연 ${won(Math.min(...year))}부터` : '전화 문의';
}
export function addDays(iso, n) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
const esc = (s) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
/** @param {{ id: string, item: string, place: string, phone?: string, due: string }} loan */
export function returnIcs({ id, item, place, phone, due }) {
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//billiljido//KO', 'BEGIN:VEVENT', `UID:${id}@billiljido`,
    `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g, '')}`,
    `DTSTART;VALUE=DATE:${due.replaceAll('-', '')}`, `DTEND;VALUE=DATE:${addDays(due, 1).replaceAll('-', '')}`,
    `SUMMARY:${esc(`${item} 반납`)}`, `DESCRIPTION:${esc([place, phone].filter(Boolean).join(' '))}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:내일 반납', 'TRIGGER:-PT15H', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
