import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Planner } from '@/components/planner';
import { findItem, findRegion, fullName } from '@/lib/data';
import { getWeek } from '@/lib/genrank';
import { matchOf, planItem, startOf, topicOf } from '@/lib/plan';
import { SITUATIONS, findSituation } from '@/lib/situations.mjs';

export const revalidate = 21600;
export const dynamicParams = false;
export const generateStaticParams = () => SITUATIONS.map((s) => ({ situation: s.key }));
type P = { params: Promise<{ situation: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const s = findSituation((await params).situation);
  if (!s) return {};
  const w = await getWeek(), at = startOf(s, s.items.map((k) => planItem(k, w)))!;
  return {
    title: `${s.hook} ${s.name} 준비물`,
    description: `“${w.leads[s.key].text}” AI 답 ${w.leads[s.key].answers}개 중 ${w.leads[s.key].said}개가 ${w.leads[s.key].say} ${s.items.map((k) => findItem(k)!.name).join(', ')}. AI가 추천한 제품과 공공 대여 목록을 맞대어 봤어요. ${fullName(findRegion(at.region)!)} ${at.place.name} 한 곳에서 ${at.total}개 중 ${at.solved}개를 찾았어요.`,
    alternates: { canonical: `/plan/${s.key}` },
  };
}

export default async function PlanPage({ params }: P) {
  const s = findSituation((await params).situation);
  if (!s) notFound();
  if (!(await getWeek()).leads[s.key]) notFound();
  const w = await getWeek(), items = s.items.map((k) => planItem(k, w));
  // 답이 없는 물건은 뒤로 보내 근거가 있는 것부터 보여 준다
  items.sort((a, b) => Number(b.answers > 0) - Number(a.answers > 0));
  return <Planner key={s.key} topic={topicOf(s)} items={items} start={startOf(s, items)!.region} week={w.week} stale={w.stale} lead={w.leads[s.key]} match={matchOf(w, s.items)} />;
}
