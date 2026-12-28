import type { Metadata } from 'next';
import Link from 'next/link';
import { GenRankMark } from '@/components/chat-room';
import { Feed, type Post } from '@/components/feed';
import { Matching } from '@/components/matching';
import { ITEMS, findItem, findRegion, fullName, weekText } from '@/lib/data';
import { getWeek, type Lead, type Week } from '@/lib/genrank';
import { findingOf, itemTopic, planItem, situationsOf, startOf, topicOf, versusOf, type Topic } from '@/lib/plan';

export const revalidate = 21600;
export const metadata: Metadata = { alternates: { canonical: '/' } };

/** 글 하나: GenRank의 질문과 답에, 가장 많이 빌릴 수 있는 한 곳의 사면·빌리면을 붙인다 */
function postOf(topic: Topic, lead: Lead, w: Week, href: string, cats: string[]): Post | null {
  const items = topic.items.map((k) => planItem(k, w)), at = startOf(topic, items);
  if (!at) return null;
  const where = `${fullName(findRegion(at.region)!)} ${at.place.name}`;
  return {
    id: `${topic.key}:${lead.slug}`, href, cats, title: topic.hook, tags: topic.items.map((k) => findItem(k)!.name), lead, weekText: weekText(lead.week),
    where: at.total > 1 ? `${where} 한 곳에 준비물 ${at.total}개 중 ${at.solved}개` : where, versus: versusOf(items, at.keys, at.fees, at.place.name),
  };
}

export default async function Home() {
  const w = await getWeek(), found = findingOf(w);
  // 상황은 근거가 센 순서. 이 순서가 피드의 첫 순서다
  const strength = (l: Lead) => l.said / l.answers;
  const situations = situationsOf(w).sort((a, b) => strength(w.leads[b.key]) - strength(w.leads[a.key]) || w.leads[b.key].answers - w.leads[a.key].answers);
  const used = new Set(situations.map((s) => w.leads[s.key].slug));
  const posts = [
    ...situations.map((s) => postOf(topicOf(s), w.leads[s.key], w, `/plan/${s.key}`, [s.key])),
    // 물건은 질문마다 글 하나. 그 물건이 든 상황에 모두 나오고, 전체에서는 맨 앞 상황에 한 번 나온다
    ...ITEMS.flatMap((i) => {
      const t = itemTopic(i.key, w), cats = situations.filter((s) => s.items.some((k) => k === i.key)).map((s) => s.key);
      // 상황 글에 이미 쓴 질문은 두 번 싣지 않는다
      return t && cats.length ? t.leads.filter((l) => !used.has(l.slug)).map((l) => postOf(t.topic, l, w, `/item/${i.key}${l === t.lead ? '' : `#${l.slug}`}`, cats)) : [];
    }),
  ].filter((p): p is Post => !!p);
  const where = found && fullName(findRegion(found.place.regions[0])!);
  return (
    <div className="feed">
      <div className="feed-lead">
        <h1>AI는 뭐라고 답했을까요?</h1>
        <p><a href="https://www.genrank.com" target="_blank" rel="noreferrer"><GenRankMark />GenRank.com</a>이 AI에게 물은 질문 {posts.length}개와 답이에요. 살 때와 동네에서 빌릴 때로 견줘&nbsp;봤어요.</p>
        {w.stale && <p className="source"><b>새 자료를 받지 못해 지난번에 저장한 자료를 보여&nbsp;드려요.</b></p>}
      </div>
      <Feed posts={posts} cats={situations.map((s) => ({ key: s.key, name: s.name }))} />
      {found && <section className="post home-found"><h2>AI 답에 나온 {found.item.name} {found.rows.length}가지를 {where}의 한 곳에서 찾았어요</h2>
        <Matching rows={found.rows} place={found.place.name} />
        <p className="muted">AI 답 {found.week.answers}개와 공공 보유 목록을 맞대어 봤어요. {!found.place.items[found.item.key].fee && '요금은 자료에 없어 전화로 확인해야\u00a0해요.'}</p>
      </section>}
      <p className="source">출처: <a href="https://www.genrank.com" target="_blank" rel="noreferrer">GenRank.com</a> {weekText(w.week)}, 공공데이터포털 <Link href="/about">자세히</Link></p>
    </div>
  );
}
