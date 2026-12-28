/**
 * 하고 싶은 일과 그때 살펴볼 물건. 물건 묶음은 빌릴지도가 골랐고, AI에게는 물건마다 따로 물었다.
 * hook: 첫 문장, bridge: AI 답 다음에 빌릴지도가 잇는 말, later: 필요한 사람만 고르게 처음에는 빼 두는 물건.
 */
export const SITUATIONS = [
  { key: 'camping', name: '첫 캠핑', hook: '첫 캠핑, 장비부터 사려고요?', bridge: '그래서 어디서 빌릴 수 있는지 공공 대여 목록에서 찾아봤어요.',
    items: ['tent', 'camping-chair', 'fire-pit', 'camping-heater'], later: [] },
  { key: 'house-party', name: '친구들과 집들이', hook: '친구들 오는 날, 보드게임을 살 건가요?', bridge: '보드게임 카페에 가지 않아도 돼요. 빌려서 집에서 할 수 있는 곳을 찾아봤어요.',
    items: ['board-game', 'speaker', 'projector'], later: [] },
  { key: 'kids', name: '아이와 주말', hook: '이번 주말, 아이랑 뭐 하고 놀죠?', bridge: 'AI가 말한 게임을 사기 전에, 빌릴 수 있는지 공공 대여 목록에서 찾아봤어요.',
    items: ['board-game', 'toy', 'stroller'], later: [] },
  { key: 'home-cinema', name: '홈시네마', hook: '집에서 영화 한 편, 빔프로젝터를 살까요?', bridge: '집에서 크게 보고 싶다면, 빔프로젝터와 스피커를 빌릴 수 있는 곳을 찾아봤어요.',
    items: ['projector', 'speaker'], later: [] },
  { key: 'interior', name: '셀프 인테리어', hook: '선반 하나 달려고 드릴을 살까요?', bridge: '무엇을 만들든 드릴과 공구가 먼저 필요해요. 빌릴 수 있는 곳을 찾아봤어요.',
    items: ['drill', 'tool-set'], later: [] },
  { key: 'travel', name: '오랜만의 여행', hook: '일 년에 한 번 가는 여행, 캐리어를 살까요?', bridge: '가성비 좋은 것도 몇만 원이에요. 일 년에 몇 번 안 쓴다면, 빌릴 수 있는 곳을 찾아봤어요.',
    items: ['suitcase', 'stroller'], later: ['stroller'] },
];
/** @param {string} key */
export const findSituation = (key) => SITUATIONS.find((s) => s.key === key);
