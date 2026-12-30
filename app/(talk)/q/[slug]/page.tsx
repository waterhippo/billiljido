import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Planner } from '@/components/planner';
import { ITEMS, placesFor } from '@/lib/data';
import { getWeek, type Week } from '@/lib/genrank';
import { itemTopic, matchOf, planItem, startOf } from '@/lib/plan';
import { saidText } from '@/lib/said';
import genrank from '@/data/app/genrank.json';

export const revalidate = 21600;
/** 물건 질문마다 주소 하나. 대표 질문은 /item/물건이 맡는다 */
const find = (slug: string, w: Week) => ITEMS.flatMap((i) => { const t = itemTopic(i.key, w), lead = t?.leads.find((l) => l.slug === slug); return t && lead ? [{ item: i, t, lead }] : []; })[0];
export const generateStaticParams = () => ITEMS.flatMap((i) => (genrank as unknown as Week).items[i.key]?.questions.map((q) => ({ slug: q.slug })) ?? []);
type P = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: P): Promise<Metadata> {
  const { slug } = await params, x = find(slug, await getWeek());
  if (!x) return {};
  return {
    title: `“${x.lead.text}” ${x.item.name}, 꼭 사야 할까요?`,
    description: `“${x.lead.text}” ${saidText(x.lead)}. 살 때와 빌릴 때를 견줘 봤어요. 빌릴 곳 ${placesFor(x.item.key).length}곳.`,
    alternates: { canonical: `/q/${slug}` },
  };
}

export default async function Question({ params }: P) {
  const { slug } = await params, w = await getWeek(), x = find(slug, w);
  if (!x) notFound();
  const items = [planItem(x.item.key, w, slug)], at = startOf(x.t.topic, items), t = x.t;
  if (!at) notFound();
  return <Planner key={slug} pick={slug} topic={x.t.topic} items={items} by={Object.fromEntries(t.leads.map((l) => [l.slug, [planItem(x.item.key, w, l.slug)]]))} start={at.region} week={w.week} stale={w.stale} lead={x.t.lead} leads={x.t.leads} match={matchOf(w, [x.item.key])} />;
}
