import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Explorer } from '@/components/explorer';
import { aiItems } from '@/lib/ai';
import { getWeek } from '@/lib/genrank';
import { ITEMS, findItem, fullName, placesFor, regionsFor } from '@/lib/data';

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => ITEMS.map((i) => ({ item: i.key }));
type P = { params: Promise<{ item: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const item = findItem((await params).item);
  if (!item) return {};
  const rs = regionsFor(item.key);
  return {
    title: `${item.name} 빌리는 곳 ${placesFor(item.key).length}곳`,
    description: `${item.name}${item.josa} 사기 전에 빌릴 수 있는 공공 대여소를 ${rs.slice(0, 4).map(fullName).join(', ')}${rs.length > 4 ? ` 등 ${rs.length}개 지역` : ''}에서 찾아보세요. 요금과 전화번호를 함께 보여 드립니다.`,
    alternates: { canonical: `/${item.key}` },
  };
}

export default async function ItemPage({ params }: P) {
  const item = findItem((await params).item);
  if (!item) notFound();
  const w = await getWeek();
  return <Explorer key={item.key} ai={aiItems(w)} total={{ answers: w.answers, mentions: w.mentions, panel: w.panel }} week={w.week} stale={w.stale} item={item.key} />;
}
