/**
 * 상황마다 말을 여는 GenRank 질문과, 그 답에서 세는 말.
 * say는 화면에 적는 말이다. "권했다"가 아니라 "말했다"로만 적는다.
 */
// "빌리브나인", "아이빌리브", "빌리지" 같은 이름은 빌리라는 말이 아니다.
export const BORROW = /대여|렌탈|렌트(?!카)|빌려|빌리(?:는|세요|면|기|시|고)|빌릴|빌린/;
export const LEADS = {
  camping: { slug: 'outdoor-choose-general', word: BORROW, say: '빌리는 방법을 말했어요' },
  'house-party': { slug: 'social-best-general', word: /보드\s*게임/, say: '보드게임을 말했어요' },
  kids: { slug: 'board-games-families-kids-ko', word: /할리갈리/, say: '할리갈리를 말했어요' },
  'home-cinema': { slug: 'social-best-general-3', word: /홈\s*시네마|영화\s*(?:몰아|고르|보기)/, say: '집에서 영화 보기를 말했어요' },
  interior: { slug: 'creative-best-general', word: /목공/, say: '목공을 말했어요' },
  travel: { slug: 'budget-friendly-suitcases-ko', word: /만\s?원/, say: '몇만 원대 가격을 말했어요' },
};
