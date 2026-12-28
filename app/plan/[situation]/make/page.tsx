import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Planner } from '@/components/planner';
import { getWeek } from '@/lib/genrank';
import { planItem, startOf, topicOf } from '@/lib/plan';
import { SITUATIONS, findSituation } from '@/lib/situations.mjs';

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => SITUATIONS.map((s) => ({ situation: s.key }));
type P = { params: Promise<{ situation: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const s = findSituation((await params).situation);
  return s ? { title: `${s.name}, 사지 않은 영수증 만들기`, robots: { index: false }, alternates: { canonical: `/plan/${s.key}` } } : {};
}

/** 만들기: 상세에서 정한 대로 영수증, 릴스 영상, 게시물 그림을 만든다 */
export default async function Make({ params }: P) {
  const s = findSituation((await params).situation), w = await getWeek();
  if (!s || !w.leads[s.key]) notFound();
  const items = s.items.map((k) => planItem(k, w));
  return <Planner key={s.key} view="make" topic={topicOf(s)} items={items} start={startOf(s, items)!.region} week={w.week} stale={w.stale} lead={w.leads[s.key]} />;
}
