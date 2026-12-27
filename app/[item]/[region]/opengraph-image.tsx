import { og, size as s } from '@/lib/og';
import { ITEMS, REGIONS, findItem, findRegion, fullName, placesFor } from '@/lib/data';
export const size = s; export const contentType = 'image/png'; export const alt = '지역별 공공 대여소 안내';
export default async function Image({ params }: { params: Promise<{ item: string; region: string }> }) {
  const p = await params, i = findItem(p.item) ?? ITEMS[0], r = findRegion(p.region) ?? REGIONS[0];
  return og(`${fullName(r)}에서 ${i.name} 빌리는 곳 ${placesFor(i.key, r.key).length}곳`, '출처: GenRank.com, 공공데이터포털', [r.key]);
}
