import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Planner } from '@/components/planner';
import { ITEMS, findItem, placesFor } from '@/lib/data';
import { getWeek } from '@/lib/genrank';
import { itemTopic, matchOf, planItem, startOf } from '@/lib/plan';

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => ITEMS.map((i) => ({ item: i.key }));
type P = { params: Promise<{ item: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const item = findItem((await params).item), t = item && itemTopic(item.key, await getWeek());
  if (!item || !t) return {};
  return {
    title: t.topic.hook,
    description: `“${t.lead.text}” AI 답 ${t.lead.answers}개 중 ${t.lead.said}개가 ${t.lead.say} 살 때와 빌릴 때를 견줘 봤어요. 빌릴 곳 ${placesFor(item.key).length}곳.`,
    alternates: { canonical: `/item/${item.key}` },
  };
}

/** 물건 글의 상세: AI 답, 사면·빌리면, 지도와 빌릴 곳, 인증 */
export default async function ItemPost({ params }: P) {
  const item = findItem((await params).item);
  if (!item) notFound();
  const w = await getWeek(), t = itemTopic(item.key, w), items = [planItem(item.key, w, t?.lead.slug)], at = t && startOf(t.topic, items);
  if (!t || !at) notFound();
  return <Planner key={item.key} topic={t.topic} items={items} by={Object.fromEntries(t.leads.map((l) => [l.slug, [planItem(item.key, w, l.slug)]]))} start={at.region} week={w.week} stale={w.stale} lead={t.lead} leads={t.leads} match={matchOf(w, [item.key])} />;
}
