import { og, size as s } from '@/lib/og';
import { ITEMS, findItem, placesFor, regionsFor } from '@/lib/data';
export const size = s; export const contentType = 'image/png'; export const alt = '물건별 공공 대여소 안내';
export const dynamicParams = false;
export const generateStaticParams = () => ITEMS.map((i) => ({ item: i.key }));
export default async function Image({ params }: { params: Promise<{ item: string }> }) {
  const i = findItem((await params).item)!;
  return og(`${i.name} 빌리는 곳 ${placesFor(i.key).length}곳`, `${regionsFor(i.key).length}개 지역. 출처: GenRank.com, 공공데이터포털, 공유누리`, regionsFor(i.key).map((r) => r.key));
}
