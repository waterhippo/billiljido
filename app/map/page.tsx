import type { Metadata } from 'next';
import { Explorer } from '@/components/explorer';
import { aiItems } from '@/lib/ai';
import { getWeek } from '@/lib/genrank';
export const revalidate = 21600;
export const metadata: Metadata = { alternates: { canonical: '/map' }, title: '물건별 빌리는 곳 지도', description: '캠핑용품, 공구, 장난감처럼 가끔 쓰는 물건을 빌려주는 공공기관을 지도에서 찾고 요금과 전화번호를 확인하세요.' };
export default async function MapPage() {
  const w = await getWeek();
  return <Explorer ai={aiItems(w)} week={w.week} stale={w.stale} answers={w.answers} mentions={w.mentions} />;
}
