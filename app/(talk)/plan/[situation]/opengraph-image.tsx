import { findItem, findRegion, fullName } from '@/lib/data';
import { getWeek } from '@/lib/genrank';
import { og, size as s } from '@/lib/og';
import { planItem, startOf } from '@/lib/plan';
import { SITUATIONS, findSituation } from '@/lib/situations.mjs';
export const size = s; export const contentType = 'image/png'; export const alt = '상황별 준비물 안내';
export const dynamicParams = false;
export const generateStaticParams = () => SITUATIONS.map((x) => ({ situation: x.key }));
export default async function Image({ params }: { params: Promise<{ situation: string }> }) {
  const x = findSituation((await params).situation)!, w = await getWeek(), at = startOf(x, x.items.map((k) => planItem(k, w)))!;
  return og(x.hook.replace(', ', ',\n'), `${fullName(findRegion(at.region)!)} 한 곳에서 ${at.total > 1 ? `${at.total}개 중 ${at.solved}개` : findItem(x.items[0])!.name} 찾았어요\n출처: GenRank.com, 공공데이터포털, 공유누리`, [at.region]);
}
