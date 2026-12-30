import { og, size as s } from '@/lib/og';
import { ITEMS, findItem, findRegion, fullName, placesFor, regionsFor } from '@/lib/data';
export const size = s; export const contentType = 'image/png'; export const alt = '지역별 공공 대여소 안내';
/** 있는 조합만 미리 그린다. 없는 주소로 그림을 계속 그리게 하지 못한다 */
export const dynamicParams = false;
export const generateStaticParams = () => ITEMS.flatMap((i) => regionsFor(i.key).map((r) => ({ item: i.key, region: r.key })));
export default async function Image({ params }: { params: Promise<{ item: string; region: string }> }) {
  const p = await params, i = findItem(p.item)!, r = findRegion(p.region)!;
  return og(`${fullName(r)}에서 ${i.name} 빌리는 곳 ${placesFor(i.key, r.key).length}곳`, '출처: GenRank.com, 공공데이터포털, 공유누리', [r.key]);
}
