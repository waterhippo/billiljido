/**
 * 서비스가 다루는 물건. GenRank 카테고리와 질문, 대여 목록에서 찾는 이름을 한곳에 둔다.
 * match: 대여 목록의 물품명에서 이 물건을 찾는 식, skip: 이름은 비슷하지만 다른 물건.
 */
export const ITEMS = [
  { key: 'tent', name: '캠핑 텐트', short: '캠핑텐트', josa: '를', category: 'products-sports-camping', match: /텐트/, skip: /볼텐트|그라운드시트|망치|놀이/,
    questions: ['sports-camping-best-general'] },
  { key: 'camping-chair', name: '캠핑 의자', short: '캠핑의자', josa: '를', category: 'products-sports-camping', match: /체어|의자/, skip: /사각|휠체어|^등받이 의자|^의자$/,
    questions: ['sports-camping-best-general-2'] },
  { key: 'camping-heater', name: '캠핑 난로', short: '캠핑난로', josa: '를', category: 'products-sports-camping', match: /난로|팬히터/, skip: /^$/,
    questions: ['sports-camping-best-general-3'] },
  { key: 'fire-pit', name: '화로대·그릴', short: '화로대', josa: '을', category: 'products-home-grills', match: /화로대|그릴/, skip: /테이블|체어/,
    questions: ['home-grills-best-charcoal-grill-2'] },
  { key: 'drill', name: '전동드릴', short: '전동드릴', josa: '을', category: 'products-home-tools', match: /드릴|(?<!게)임팩|임펙/, skip: /비트|비터|기리|드릴날|소켓|드릴세트|타카/,
    questions: ['home-tools-best-cordless-drill'] },
  { key: 'tool-set', name: '공구 세트', short: '공구세트', josa: '를', category: 'products-home-tools', match: /공구\s*세트|공구\s*셋트|공구함/, skip: /^$/,
    questions: ['home-tools-transactional-hand-tools', 'tool-kits-beginner-diyers-ko'] },
  { key: 'projector', name: '빔프로젝터', short: '프로젝터', josa: '를', category: 'products-electronics-projectors', match: /프로젝터/, skip: /^스크린/,
    questions: ['budget-projectors-ko', 'electronics-projectors-best-general', 'portable-mini-projectors-camping-travel-ko'] },
  { key: 'suitcase', name: '여행 캐리어', short: '캐리어', josa: '를', category: 'products-fashion-luggage', match: /캐리어|여행용\s*가방/, skip: /반려|공룡|핸드캐리어/,
    questions: ['fashion-luggage-best-size-capacity', 'fashion-luggage-transactional-size-capacity', 'budget-friendly-suitcases-ko'] },
  { key: 'stroller', name: '유모차', short: '유모차', josa: '를', category: 'products-baby-strollers', match: /유모차/, skip: /^$/,
    questions: ['lightweight-strollers-travel-ko', 'strollers-offer-value-money-ko'] },
  { key: 'board-game', name: '보드게임', short: '보드게임', josa: '을', category: 'products-baby-boardgames', match: /보드게임|루미큐브|할리갈리|다빈치코드|펭귄얼음|해적룰렛/, skip: /^$/,
    questions: ['board-games-families-kids-ko', 'baby-boardgames-best-general'] },
  { key: 'speaker', name: '블루투스 스피커', short: '스피커', josa: '를', category: 'products-electronics-speakers', match: /스피커|^블루투스\(/, skip: /마이크/,
    questions: ['electronics-speakers-best-general'] },
  { key: 'toy', name: '아이 장난감', short: '장난감', josa: '을', category: 'products-baby-toys', match: /^장난감$/, skip: /^$/,
    questions: ['baby-toys-best-general', 'budget-friendly-toy-brands-ko'] },
];

export function itemOf(name) {
  return ITEMS.find((i) => i.match.test(name) && !i.skip.test(name))?.key ?? null;
}

/** 화면에서 묶어 보여 주는 종류 */
export const GROUPS = [
  { name: '캠핑', items: ['tent', 'camping-chair', 'fire-pit', 'camping-heater'] },
  { name: '공구', items: ['drill', 'tool-set'] },
  { name: '아이', items: ['stroller', 'toy', 'board-game'] },
  { name: '여행·모임', items: ['suitcase', 'projector', 'speaker'] },
];
