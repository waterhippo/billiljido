/** 공유누리 물품 자료를 대여처 자료로 바꾸는 규칙. 글에서 확실히 읽히는 것만 옮기고 나머지는 비워 둔다. */
import { itemOf } from './items.mjs';
import { partOf } from './parts.mjs';

const SIDO = [[/^서울/, '서울'], [/^부산/, '부산'], [/^대구/, '대구'], [/^인천/, '인천'], [/^광주/, '광주'], [/^대전/, '대전'], [/^울산/, '울산'], [/^세종/, '세종'], [/^경기/, '경기'], [/^강원/, '강원'],
  [/^충(?:청)?북/, '충북'], [/^충(?:청)?남/, '충남'], [/^전(?:라)?북/, '전북'], [/^전(?:라)?남/, '전남'], [/^경(?:상)?북/, '경북'], [/^경(?:상)?남/, '경남'], [/^제주/, '제주']];
/** 주소의 시도와 시군구. 통합된 전남광주는 광주의 다섯 구만 광주로 적는다 */
export function areaOf(addr) {
  const [a = '', b = ''] = addr.trim().split(/\s+/);
  const sido = /^전남광주/.test(a) ? (/^(?:동|서|남|북|광산)구$/.test(b) ? '광주' : '전남') : SIDO.find(([re]) => re.test(a))?.[1];
  if (sido === '세종') return { sido, name: '세종시' };
  return sido && /[시군구]$/.test(b) ? { sido, name: b } : null;
}

export const plain = (s) => (s ?? '').replace(/<[^>]*>/g, ' ').replace(/&#?\w+;/g, ' ').replace(/[\u200b\s]+/g, ' ').trim();
const PLACE = '(?:동|센터|도서관|문화관|대여소|공구함|주민센터)';
/** 이름에 붙은 장소, 관리 번호를 뗀다: "원터치텐트(서창동) C58-3" → "원터치텐트" */
export function cleanName(s) {
  const n = plain(s), inner = n.match(new RegExp(`^[^([]*(?:센터|연합회|생활물품)\\s*\\(([^)]+)\\)$`));
  if (inner) return inner[1].trim();
  return n.replace(new RegExp(`[([][^)\\]]*${PLACE}[^)\\]]*[)\\]]`, 'g'), ' ').replace(/\(\s*(?:관리번호)?\s*\d{2,}\s*\)/g, ' ').replace(/(^|[\s)\]])[A-Z]\d{1,3}(?:-\d+)*\s*$/, '$1').replace(/^\S+동\s+공구대여소\s+/, '').replace(/\s+/g, ' ').trim();
}

// 이름은 비슷하지만 집으로 빌려 가는 그 물건이 아닌 것
const NOT = /소독|살균|고정팩|행사|천막|스탠드|스텐드|케이블|안마|장수|휄체어|민원인|노트북|장바구니|놀이|토이|장난감|영실업|콩순이|리틀|의사|드릴\s*(?:날|비트)/;
const MUST = { 'camping-chair': /캠핑|체어|릴렉스|경량|폴딩|좌식|피크닉/, speaker: /블루투스|휴대/ };
/** 공구 세트를 풀어 본 낱개 공구(망치, 펜치…). 다루는 물건에 들지 않을 때만 본다 */
export function toolOf(r) {
  const name = cleanName(r.rsrcNm);
  return keyOf(r) || itemOf(name) || NOT.test(name) ? null : partOf(name);
}
export function keyOf(r) {
  if (/장난감\s*(?:도서관|은행)/.test(`${r.rsrcNm} ${r.lcInsttNm ?? ''} ${r.daddr ?? ''}`)) return /와이파이|놀이터|회의|강의|주차/.test(r.rsrcNm) && !/장난감,/.test(r.rsrcNm) ? null : 'toy';
  const name = cleanName(r.rsrcNm), key = itemOf(name);
  return !key || NOT.test(name) || (MUST[key] && !MUST[key].test(name)) ? null : key;
}

/** 무료 표시와 글이 서로 다르거나, 하루 단위 요금이거나, 금액이 여럿이면 비워 둔다 */
export function feeOf(r) {
  const t = plain(`${r.rsrcIntr ?? ''} ${r.atpn ?? ''}`).replace(/(\d)\s*,\s*(\d{3})/g, '$1$2');
  const said = [...t.matchAll(/(?:대\s*여\s*(?:료|요\s*금)|사\s*용\s*료|이\s*용\s*료|이용\s*요금)\s*[:：]?\s*((?:1?\s*일|하루|일당|1\s*회)?)\s*(\d{3,6})\s*원/g)];
  const year = t.match(/연\s*회\s*비\s*[:：]?\s*(\d{4,6})\s*원/);
  if (r.freeYn === 'Y') return said.length || year ? null : { per: [0, 0] };
  if (year) return { year: +year[1] };
  const sums = [...new Set(said.map((m) => +m[2]))];
  return sums.length === 1 && !said.some((m) => /일|하루/.test(m[1])) && !/1\s*일\s*(?:대여|사용|이용)료/.test(t) ? { per: [sums[0], sums[0]] } : null;
}

const CODE = { 서울: '02', 부산: '051', 대구: '053', 인천: '032', 광주: '062', 대전: '042', 울산: '052', 세종: '044', 경기: '031', 강원: '033', 충북: '043', 충남: '041', 전북: '063', 전남: '061', 경북: '054', 경남: '055', 제주: '064' };
/** 기관 전화만. 개인 휴대전화(010)는 옮기지 않는다 */
export function phoneOf(text, sido) {
  const t = plain(text).replace(/\s*-\s*/g, '-').replace(/\((0\d{1,2})\)\s*|(?<!\d)(0\d{1,2})\)\s*/g, '$1$2-');
  const full = [...t.matchAll(/(?<![\d-])(0\d{1,2})-(\d{3,4})-(\d{4})(?!\d)/g)].find((m) => !/^01/.test(m[1]));
  if (full) return full[0];
  const local = t.match(/(?:문의|전화|연락처)[^\d]{0,12}(\d{3,4}-\d{4})(?!-?\d)/);
  return local ? `${CODE[sido]}-${local[1]}` : null;
}
export const daysOf = (text) => { const m = plain(text).match(/대여\s*기간\s*[은는]?\s*[:：]?\s*(?:최대\s*)?(\d{1,2})\s*일/); return m && +m[1] ? +m[1] : null; };
export function hoursOf(text) {
  const m = plain(text).match(/(평일|월\s*[~-]\s*금|화\s*[~-]\s*토|월요일\s*[~-]\s*금요일|화요일\s*[~-]\s*토요일)[^\d]{0,14}(\d{1,2})\s*:\s*(\d{2})\s*[~-]\s*(\d{1,2})\s*:\s*(\d{2})/);
  return m ? `${/^화/.test(m[1]) ? '화~토' : '평일'} ${m[2].padStart(2, '0')}:${m[3]}~${m[4].padStart(2, '0')}:${m[5]}` : null;
}
/** 기관 이름에서 앞의 시도, 시군구를 뗀다 */
export function placeNameOf(r, area) {
  const cut = (s) => s.replace(/^\[[^\]]*\]/, '').replace(/샌터|세터/, '센터').replace(/\(\d+\)$/, '').replace(/^(?:전남광주통합특별시|서울특별시|\S{2,3}광역시|세종특별자치시|\S{2,3}특별자치도|경기도|충청[남북]도|전라[남북]도|경상[남북]도)\s*/, '').replace(new RegExp(`^${area.name}(?!청|장난감|립)\\s*`), '').trim();
  const toy = plain(r.rsrcNm).match(/^\S*장난감\s?도서관(?:\s?\S+점)?$/);
  if (toy) return cut(toy[0]);
  let n = cut(plain(r.lcInsttNm) || plain(r.rsrcInstNm)).replace(/\s*\d+층.*$/, '');
  const inside = cut(plain(r.daddr)).replace(/\s*(?:내|지하|별관|본관)?\s*\d+층.*$/, '').trim();
  if (!n || /(?:과|국|실|팀)$/.test(n)) n = /(?:센터|도서관|복지관|대여소|회관)$/.test(inside) ? inside : n || `${area.name}청`;
  if (n === area.name) n += '청';
  if (/^물품공유센터/.test(n)) n = `${area.name} ${n}`;
  if (/^(?:\S+구 )?[가-힣\d.,·]+(?:동|읍|면)$/.test(n)) n += /행정복지/.test(`${r.daddr}`) || area.sido !== '서울' ? ' 행정복지센터' : ' 주민센터';
  return n;
}
/** 같은 건물인지 볼 때 쓰는 주소 */
export const roadOf = (addr) => plain(addr).replace(/\(.*$/, '').replace(/^\S+\s+/, '').replace(/\s+/g, '');
/** 가기 전에 챙길 것: 신분증(id), 사는 곳 조건(live), 보증금(deposit). 금액이 여럿이거나 필요 없다고 적혔으면 비운다 */
export function bringOf(text) {
  const t = plain(text).replace(/(\d)\s*,\s*(\d{3})/g, '$1$2').replace(/(\d)\s*만\s*원/g, '$10000원');
  const sums = [...new Set([...t.matchAll(/보증금\s*[:：은는]?\s*(?:\(?현금\)?\s*)?(\d{4,6})\s*원/g)].map((m) => +m[1]))];
  return {
    ...(/신분증(?!은?\s*(?:필요\s*없|불필요))/.test(t) && { id: 1 }),
    ...(/주민등록이?\s*(?:되어|된|돼)|에\s*(?:거주|주소)|(?:대\s*상|자\s*격)\s*[:：]?[^○❍▪※.]{0,24}(?:[가-힣]구민|시민|군민|주민|거주)|[가-힣](?:구민|주민|시민)(?:에\s*한|만\s)/.test(t) && { live: 1 }),
    ...(sums.length === 1 && { deposit: sums[0] }),
  };
}
