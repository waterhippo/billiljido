import 'server-only';
import { unstable_cache } from 'next/cache';
import snapshot from '@/data/app/genrank.json';
import { fetchWeek, latestWeek } from './genrank-core.mjs';

export type Named = { name: string; slug: string; answers: number };
/** month: 최근 4주 답 가운데 이 이름이 나온 수, now: 이번 주, ai: 4주 동안 이 이름을 말한 AI 서비스 수 */
export type Pick = { name: string; slug: string; month: number; now: number; ai: number; trend: 'new' | 'up' | 'down' | null; why: { text: string; price: string | null; model: string; slug: string } | null };
export type Tip = { title: string; text: string; model: string; slug: string };
export type Chat = { slug: string; text: string; replies: { ai: string; names: string[]; more: number; borrow: boolean }[] };
export type ItemWeek = {
  questions: { slug: string; text: string; answers: number }[]; answers: number;
  mentions: { slug: string; model: string; quote: string }[]; price: { median: number; count: number; low: number; high: number; list: number[] } | null; tips: Tip[]; chat: Chat | null; named: Named[]; picks: { of: number; list: Pick[] };
};
export type Week = { week: string; panel: number; answers: number; mentions: number; items: Record<string, ItemWeek> };

// 주 확인은 6시간에 한 번, 한 주치 수치는 주마다 한 번만 요청한다.
const currentWeek = unstable_cache(() => latestWeek(process.env.GENRANK_API_KEY!), ['genrank-latest-week'], { revalidate: 21600 });
const weekData = (week: string) =>
  unstable_cache(() => fetchWeek(process.env.GENRANK_API_KEY!, week) as Promise<Week>, ['genrank-week-v4', week], { revalidate: false })();

type Result = Week & { stale: boolean };
const saved = snapshot as Week;
let recent: { at: number; result: Promise<Result> } | null = null;

async function load(): Promise<Result> {
  try {
    const week = await currentWeek();
    return week <= saved.week ? { ...saved, stale: false } : { ...(await weekData(week)), stale: false };
  } catch (e) {
    console.error('GenRank 갱신 실패:', e instanceof Error ? e.message : e);
    return { ...saved, stale: true };
  }
}

/**
 * 새 주가 나왔으면 받아 오고, 안 되면 저장해 둔 주를 쓴다. stale이면 화면에 알린다.
 * 빌드는 페이지 수만큼 API를 부르게 되므로 저장해 둔 주만 쓴다.
 * 여러 페이지가 함께 갱신돼도 10분 안에는 결과 하나를 나눠 쓴다(실패도 포함해 한도를 아낀다).
 */
export function getWeek(): Promise<Result> {
  if (!process.env.GENRANK_API_KEY || process.env.NEXT_PHASE === 'phase-production-build') return Promise.resolve({ ...saved, stale: false });
  if (!recent || Date.now() - recent.at > 600000) recent = { at: Date.now(), result: load() };
  return recent.result;
}
