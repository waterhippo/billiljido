/** 물건마다 하나씩 그린 선 그림. 상황은 대표 물건의 그림을 쓴다 */
const PATHS: Record<string, string> = {
  tent: 'M12 5 3 19h18L12 5Zm0 0-1.500-2M12 5l1.500-2M12 12l-4 7M12 12l4 7',
  'camping-chair': 'M6 4l2 10h9M17 14l1.500-6M8 14l8 6M16 14l-8 6M6.800 8H17',
  'camping-heater': 'M7 9h10v10H7zM9 19v2M15 19v2M9 9V6a3 3 0 0 1 6 0v3M10.500 12v4M13.500 12v4',
  'fire-pit': 'M4 12h16l-3 6H7l-3-6ZM8 18l-1 3M16 18l1 3M12 9c2-1.500 1.500-3.500 0-6-1.500 2.500-3 4-1.500 6',
  drill: 'M3 6h11v6H3zM14 7.500h3v3h-3M17 9h4M6 12l-1 8h5l.5-5H12v-3',
  'tool-set': 'M3 9h18v10H3zM9 9V6h6v3M3 13h18M12 12v2.500',
  projector: 'M3 8h18v9H3zM6 17v2M18 17v2M6 11h3M6 14h3M18 12.500a2.500 2.500 0 1 1-5 0 2.500 2.500 0 0 1 5 0Z',
  suitcase: 'M6 8h12v11H6zM9.500 8V3h5v5M10 11.500v4M14 11.500v4M8.500 19v2M15.500 19v2',
  stroller: 'M4 11h15a7.500 7.500 0 0 0-7.500-7.500V11M4 11a7 7 0 0 0 7 6h2a6 6 0 0 0 6-6l2-4M10.500 19.500a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0ZM17 19.500a1.500 1.500 0 1 1-3 0 1.500 1.500 0 0 1 3 0Z',
  'board-game': 'M5 5h14v14H5zM9 9h.01M15 9h.01M12 12h.01M9 15h.01M15 15h.01',
  speaker: 'M7 3h10v18H7zM15 14.500a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM12 7.500h.01',
  toy: 'M4 13h7v7H4zM13 13h7v7h-7zM8.500 4h7v7h-7z',
};
export const ItemIcon = ({ item }: { item: string }) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={PATHS[item]} /></svg>
);
