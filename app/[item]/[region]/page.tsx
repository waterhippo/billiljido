import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Explorer } from '@/components/explorer';
import { aiItems } from '@/lib/ai';
import { getWeek } from '@/lib/genrank';
import { ITEMS, findItem, findRegion, fullName, placesFor, regionsFor } from '@/lib/data';

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => ITEMS.flatMap((i) => regionsFor(i.key).map((r) => ({ item: i.key, region: r.key })));
type P = { params: Promise<{ item: string; region: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const p = await params, item = findItem(p.item), region = findRegion(p.region);
  if (!item || !region) return {};
  const ps = placesFor(item.key, region.key);
  return {
    title: `${fullName(region)} ${item.name} 대여`,
    description: `${fullName(region)}에서 ${item.name}${item.josa} 빌릴 수 있는 공공 대여소 ${ps.length}곳: ${ps.slice(0, 3).map((x) => x.name).join(', ')}. 요금과 연락처를 확인하세요.`,
    alternates: { canonical: `/${item.key}/${region.key}` },
  };
}

export default async function RegionPage({ params }: P) {
  const p = await params, item = findItem(p.item), region = findRegion(p.region);
  if (!item || !region) notFound();
  const w = await getWeek();
  return <Explorer key={`${item.key}-${region.key}`} ai={aiItems(w)} total={{ answers: w.answers, mentions: w.mentions, panel: w.panel }} week={w.week} stale={w.stale} item={item.key} region={region.key} />;
}
