import 'server-only';
import { unstable_cache } from 'next/cache';
import snapshot from '@/data/app/genrank.json';
import { fetchWeek, latestWeek } from './genrank-core.mjs';

/** 답에 나온 이름, 그 답의 개수, 설명한 줄 */
export type Named = { name: string; slug: string | null; answers: number; why: Why | null };
export type Why = { text: string; price: string | null; model: string; slug: string };
/** 이번 주 답에 나온 제품. 최근 4주 동안 많이 나온 순서로 온다 */
export type Pick = { name: string; slug: string; why: Why | null };
export type Tip = { title: string; text: string; model: string; slug: string };
export type ItemWeek = {
  questions: { slug: string; text: string }[]; answers: number;
  mentions: { slug: string; model: string; quote: string }[]; price: { median: number; count: number; low: number; high: number; list: number[] } | null; tips: Tip[]; named: Named[]; brands: Named[]; picks: Pick[];
  /** 공구 세트만: 답이 세트에 든 공구로 말한 이름과 그 답의 수, 공구를 가장 많이 늘어놓은 문장 */
  parts?: { parts: { key: string; answers: number }[]; quote: { text: string; model: string; slug: string } | null };
};
/** 상황의 말을 여는 질문. week는 이 질문을 잰 주, scope는 여러 질문의 답을 함께 셌을 때 그 범위 */
export type Lead = { slug: string; text: string; week: string; answers: number; said: number; say: string; scope?: string; quotes: { model: string; text: string }[] };
export type Week = { week: string; panel: number; answers: number; mentions: number; items: Record<string, ItemWeek>; leads: Record<string, Lead> };

// 주 확인은 6시간에 한 번, 한 주치 수치는 주마다 한 번만 요청한다.
const currentWeek = unstable_cache(() => latestWeek(process.env.GENRANK_API_KEY!), ['genrank-latest-week'], { revalidate: 21600 });
const weekData = (week: string) =>
  unstable_cache(() => fetchWeek(process.env.GENRANK_API_KEY!, week) as Promise<Week>, ['genrank-week-v10', week], { revalidate: false })();

type Result = Week & { stale: boolean };
const saved = snapshot as Week;
let recent: { at: number; result: Promise<Result> } | null = null;

async function load(): Promise<Result> {
  try {
    const week = await currentWeek();
    if (week <= saved.week) return { ...saved, stale: false };
    const fresh = await weekData(week);
    // 덜 모인 주를 "답이 없다"로 읽지 않는다. 물건마다 답이 모일 때까지 지난주를 쓴다
    const missing = Object.keys(saved.items).filter((k) => saved.items[k].answers && !fresh.items[k]?.answers);
    if (missing.length) throw new Error(`${week} 주에 답이 없는 물건: ${missing.join(', ')}`);
    return { ...fresh, leads: { ...saved.leads, ...fresh.leads }, stale: false };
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
