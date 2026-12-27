import type { Metadata } from 'next';
import { Explorer } from '@/components/explorer';
import { aiItems } from '@/lib/ai';
import { getWeek } from '@/lib/genrank';
export const revalidate = 21600;
export const metadata: Metadata = { alternates: { canonical: '/' } };
export default async function Home() {
  const w = await getWeek();
  return <Explorer ai={aiItems(w)} total={{ answers: w.answers, mentions: w.mentions, panel: w.panel }} week={w.week} stale={w.stale} />;
}
