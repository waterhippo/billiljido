import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Planner } from '@/components/planner';
import { ITEMS, findItem } from '@/lib/data';
import { getWeek } from '@/lib/genrank';
import { itemTopic, planItem, startOf } from '@/lib/plan';

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => ITEMS.map((i) => ({ item: i.key }));
type P = { params: Promise<{ item: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const i = findItem((await params).item);
  return i ? { title: `${i.name}, 사지 않은 영수증 만들기`, robots: { index: false }, alternates: { canonical: `/item/${i.key}` } } : {};
}

export default async function Make({ params }: P) {
  const item = findItem((await params).item);
  if (!item) notFound();
  const w = await getWeek(), t = itemTopic(item.key, w), items = [planItem(item.key, w, t?.lead.slug)], at = t && startOf(t.topic, items);
  if (!t || !at) notFound();
  return <Planner key={item.key} view="make" topic={t.topic} items={items} by={Object.fromEntries(t.leads.map((l) => [l.slug, [planItem(item.key, w, l.slug)]]))} start={at.region} week={w.week} stale={w.stale} lead={t.lead} leads={t.leads} />;
}
