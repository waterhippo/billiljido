import type { Metadata } from 'next';
import { Planner } from '@/components/planner';
import { orderOf } from '@/lib/feed';
import { getWeek } from '@/lib/genrank';
import { planItem, startOf, topicOf } from '@/lib/plan';

export const revalidate = 21600;
export const metadata: Metadata = { alternates: { canonical: '/' } };

/** 처음 화면은 질문 목록이다. PC에서는 오른쪽에 첫 질문을 미리 펼쳐 둔다 */
export default async function Home() {
  const w = await getWeek(), s = orderOf(w)[0], items = s.items.map((k) => planItem(k, w));
  return <Planner preview topic={topicOf(s)} items={items} start={startOf(s, items)!.region} week={w.week} stale={w.stale} lead={w.leads[s.key]} />;
}
